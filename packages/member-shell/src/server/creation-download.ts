import 'server-only'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  canReadStudioSealedStorage,
  isStudioSealedObjectKey,
  type StudioSealedLocator,
  StudioSealedPartRefSchema,
  type StudioSealedReceipt,
  StudioSealedReceiptSchema,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import type { CreationDownloadTicketView, CreationDownloadUrlView } from '../lib/types'
import type { r2PresignGetUgc } from './r2'

/** O blob comprimido (gzip do JSON). O `Content-Type` é ASSINADO no PUT: o navegador manda igual. */
export const CREATION_BLOB_CONTENT_TYPE = 'application/gzip'
/** TTL do GET do manifesto (5 min). */
export const CREATION_GET_TTL_SECONDS = 300
/** As partes de um projeto grande (até 33 MB) numa conexão lenta: 10 min. */
export const CREATION_PARTS_GET_TTL_SECONDS = 600

export class StudioStorageDownloadError extends Error {
  constructor() {
    super('Atualize o Estúdio para abrir esta revisão. O projeto foi preservado.')
  }
}

/**
 * Assina a descida de uma criação a partir do bilhete do members (`storageKey`, revisão, partes).
 * Uma régua só para o "Guardado na sua conta" (`creationsDownloadUrl`) e para o "Trazer da
 * equipe" do Pensa (`team-art/:missionId/:slotId/download`): mesma chave de conteúdo e TTLs. Só
 * se chama DEPOIS de o members autorizar (o bilhete é a autorização).
 */
export async function signCreationDownload(
  presignGet: typeof r2PresignGetUgc,
  ticket: CreationDownloadTicketView,
  studioReader?: { reader: string; locator: StudioSealedLocator },
  canonicalSubject?: LearningStorageIdentity,
): Promise<CreationDownloadUrlView> {
  const identity = canonicalSubject && LearningStorageIdentitySchema.parse(canonicalSubject),
    prefix = identity ? `subject-creations/v1/${identity.kind}/` : '',
    physical = (key: string) => {
      if (!identity) return key
      if (
        !key.startsWith(prefix) ||
        canonicalCreationObjectKey(identity, key.slice(prefix.length)) !== key
      )
        throw new StudioStorageDownloadError()
      return key.slice(prefix.length)
    },
    project = (key: string) => (identity ? canonicalCreationObjectKey(identity, key) : key)
  const sourceParts = ticket.parts ?? []
  const sealed = isStudioSealedObjectKey(physical(ticket.storageKey))
  for (const part of sourceParts) physical(part.storageKey)
  let studioSealReceipt: StudioSealedReceipt | undefined
  if (
    sealed ||
    ticket.studioSealReceipt !== undefined ||
    sourceParts.some((part) => isStudioSealedObjectKey(physical(part.storageKey)))
  ) {
    const receipt = StudioSealedReceiptSchema.safeParse(ticket.studioSealReceipt)
    if (
      !sealed ||
      !receipt.success ||
      !studioReader ||
      ticket.summary.tool !== 'studio' ||
      ticket.summary.itemId !== studioReader.locator.itemId ||
      ticket.summary.formatVersion !== receipt.data.requirements.projectFormat ||
      !canReadStudioSealedStorage(studioReader.reader, receipt.data.requirements)
    ) {
      throw new StudioStorageDownloadError()
    }
    const { locator } = studioReader
    if (
      ticket.storageKey !== project(studioSealedBlobKey(locator, receipt.data.nonce, 'sealed')) ||
      sourceParts.some(({ storageKey, ...reference }) => {
        const part = StudioSealedPartRefSchema.safeParse(reference)
        return (
          !part.success ||
          storageKey !==
            project(studioSealedBlobKey(locator, part.data.nonce, 'sealed', part.data.hash))
        )
      })
    ) {
      throw new StudioStorageDownloadError()
    }
    studioSealReceipt = receipt.data
  }
  const downloadUrl = await presignGet(ticket.storageKey, {
    expiresInSeconds: CREATION_GET_TTL_SECONDS,
    responseContentType: CREATION_BLOB_CONTENT_TYPE,
  })
  // Um GET assinado por PARTE (o cliente baixa só as que não tem localmente). TTL maior:
  // 33 MB de partes numa conexão de 1 Mbps levam minutos.
  const parts = await Promise.all(
    sourceParts.map(async (part) => ({
      hash: part.hash,
      bytes: part.bytes,
      url: await presignGet(part.storageKey, {
        expiresInSeconds: CREATION_PARTS_GET_TTL_SECONDS,
        responseContentType: CREATION_BLOB_CONTENT_TYPE,
      }),
    })),
  )
  return {
    downloadUrl,
    revision: ticket.revision,
    bytes: ticket.bytes,
    item: ticket.summary,
    parts,
    ...(ticket.pintaLessonStorage === undefined
      ? {}
      : { pintaLessonStorage: ticket.pintaLessonStorage }),
    ...(studioSealReceipt ? { studioSealReceipt } : {}),
    // O relógio do servidor agora: corrige o do aparelho quando o rascunho da aula decide
    // qual versão é a mais nova (a da conta tem `syncedAt` do servidor).
    serverNow: new Date().toISOString(),
  }
}
