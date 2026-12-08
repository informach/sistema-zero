import { isContentFingerprint, PINTA_INVENTORY_READER_VERSION } from '@sistemazero/core/creations'
import type {
  NumberedCreationAck,
  NumberedCreationTicket,
} from '@sistemazero/core/creations/numbered-intent'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  type PintaPaletteHead,
  type PintaPaletteTicket,
  pintaPaletteBlobKey,
} from '@sistemazero/core/creations/pinta-palette-writer'
import {
  canReadStudioSealedStorage,
  resolveCreationPartKey,
  type StudioSealedReceipt,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { StudioSealedTicket } from '@sistemazero/core/creations/studio-sealed-writer'
import {
  STUDIO_PROJECT_FORMAT_VERSION,
  STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
} from '@sistemazero/core/studio'
/**
 * "Guardado na sua conta" — os casos de uso do ÍNDICE das criações (Estúdio
 * Completo e Pinta). O blob nunca passa por aqui: o BFF assina PUT/GET no R2 UGC
 * a partir da revisão/chave que estes serviços devolvem.
 *
 * Fluxo de um salvamento: `reserve` (quota + posse → revisão nova, tudo em
 * `pending_*`) → o navegador PUTa no R2 (chave da revisão) → `commit` (promove a
 * reserva: só então nome, `item_updated_at`, bytes e `storage_ref` mudam). Um
 * `commit` fora da reserva vigente é recusado: dois navegadores no mesmo item
 * disputam de forma honesta (o mais novo reserva; o velho perde o commit e reenvia)
 * — e nunca dividem a mesma chave no R2 (contador monotônico de revisões).
 */
import {
  CREATION_LIMITS,
  type CreationPartRef,
  type CreationRecord,
  type CreationSummary,
  type CreationTool,
  creationStorageKey,
  isCreationPartHash,
  isStudioFormatTool,
  toCreationSummary,
} from '../../domain/creations/creation'
import {
  CreationClientOutdatedError,
  CreationNotFoundError,
  CreationPartMissingError,
  CreationPartsNeedBytesError,
  CreationQuotaExceededError,
  CreationRevisionMismatchError,
  CreationStaleBaseError,
  StudioStorageProtocolError,
} from '../../domain/creations/creation.errors'
import { classifyPintaPaletteLibraryCreation } from '../../domain/creations/palette-library'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type {
  CreationCommitResult,
  CreationDeleteResult,
  CreationListPage,
  CreationsRepository,
  CreationUploadInput,
  CreationUploadReservation,
  StudioSealedCommitResult,
} from '../../domain/ports/creations-repository.port'
import { ValidationError } from '../../domain/shared/errors'

/** Uma parte a assinar/baixar: hash, bytes e a chave dela no R2. */
export type CreationPartTicket = CreationPartRef & { storageKey: string }

/** O que o `reserve` devolve ao BFF: a revisão, a chave que ele vai assinar e as partes FALTANTES. */
export interface CreationUploadTicket {
  pintaLessonStorage?: typeof PINTA_LESSON_STORAGE_PROTOCOL
  revision: number
  /** Native format validated and reserved, independent of the upload revision. */
  formatVersion: number
  maxReadFormatVersion?: number
  inventoryFloor?: number
  storageKey: string
  /** Eco dos tetos, para o BFF assinar `Content-Length` = bytes e negar o resto. */
  bytes: number
  /** Só as partes que o item ainda não tem (cada uma ganha um PUT assinado). */
  parts: CreationPartTicket[]
  numberedTicket?: NumberedCreationTicket
  numberedTicketHash?: string
  paletteTicket?: PintaPaletteTicket
  studioSealTicket?: StudioSealedTicket
}

/**
 * O que o `commit` devolve: o resumo público + o que a revisão nova SOLTOU no R2 (o blob
 * principal anterior e as partes que ela não referencia mais) — o BFF apaga, best-effort.
 * `previousStorageKey` continua (BFF antigo no meio do deploy); `releasedStorageKeys` é o
 * conjunto completo.
 */
export interface CreationCommitOutcome {
  item: CreationSummary
  /** Chave da revisão ANTERIOR no R2 (`null` = primeira revisão, ou retry idempotente). */
  previousStorageKey: string | null
  releasedStorageKeys: string[]
  numberedAck?: NumberedCreationAck
  paletteHead?: PintaPaletteHead
  studioSeal?: StudioSealedCommitResult
}

export interface CreationDownloadTicket {
  pintaLessonStorage?: typeof PINTA_LESSON_STORAGE_PROTOCOL
  storageKey: string
  revision: number
  bytes: number
  summary: CreationSummary
  /** As partes da revisão corrente, na ordem da linha (o BFF assina um GET para cada). */
  parts: CreationPartTicket[]
  studioSealReceipt?: StudioSealedReceipt
}

export const CREATION_LIST_PAGE_SIZE = 250
export const CREATION_LIST_MAX_PAGE_SIZE = 500
export const CREATION_TOMBSTONE_RETENTION_MS = 90 * 24 * 60 * 60_000
export const CREATION_TOMBSTONE_COMPACT_BATCH = 500
/**
 * Virada, lote V8: a compactação das lápides canônicas só começa um dia depois da ativação da fonte.
 * A desativação (a volta da V7b) exige nenhuma escrita nativa desde a ativação, e apagar uma lápide
 * conta como escrita: a compactação sozinha não fecha a volta no dia da virada.
 */
export const CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS = 24 * 60 * 60_000

export function encodeCreationCursor(cursor: { itemUpdatedAt: Date; itemId: string }): string {
  return Buffer.from(
    JSON.stringify({ at: cursor.itemUpdatedAt.toISOString(), id: cursor.itemId }),
  ).toString('base64url')
}

export function decodeCreationCursor(value: string): { itemUpdatedAt: Date; itemId: string } {
  try {
    const decoded: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    if (!decoded || typeof decoded !== 'object' || !('at' in decoded) || !('id' in decoded))
      throw new Error('cursor inválido')
    const itemUpdatedAt = typeof decoded.at === 'string' ? new Date(decoded.at) : new Date(NaN)
    if (
      !Number.isFinite(itemUpdatedAt.getTime()) ||
      typeof decoded.id !== 'string' ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(decoded.id)
    ) {
      throw new Error('cursor inválido')
    }
    return { itemUpdatedAt, itemId: decoded.id }
  } catch {
    throw new ValidationError('Cursor de página inválido')
  }
}

/** Regras puras compartilhadas. O seletor de chave só projeta um endereço; não assina ou autoriza R2. */
export type CreationUploadMetadata = Pick<
  CreationUploadInput,
  | 'tool'
  | 'itemId'
  | 'name'
  | 'kind'
  | 'itemUpdatedAt'
  | 'bytes'
  | 'parts'
  | 'baseRevision'
  | 'formatVersion'
  | 'maxReadFormatVersion'
  | 'paletteWrite'
  | 'studioSeal'
  | 'numberedIntent'
> & { thumb?: string | null; fingerprint?: string | null }
export type PreparedCreationUpload = Omit<
  CreationUploadInput,
  'userId' | 'accountId' | 'now' | 'formatVersion'
> & { formatVersion: number }
export type CreationCommitMetadata = Pick<
  Parameters<CreationsRepository['commit']>[0],
  | 'tool'
  | 'itemId'
  | 'revision'
  | 'uploadedParts'
  | 'verifiedPartHashes'
  | 'verifiedFormatVersion'
  | 'studioProof'
>
export interface CreationProjectionLocation {
  userId: string
  audience: 'kids' | 'adult'
  physicalKey(key: string): string
}
export function creationLimits() {
  return {
    maxItemBytes: CREATION_LIMITS.maxItemBytes,
    maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
    maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
  }
}
export function prepareCreationList(options: { cursor?: string; limit?: number } = {}) {
  const limit = options.limit ?? CREATION_LIST_PAGE_SIZE
  if (!Number.isInteger(limit) || limit < 1 || limit > CREATION_LIST_MAX_PAGE_SIZE) {
    throw new ValidationError('Limite de página inválido')
  }
  const cursor = options.cursor ? decodeCreationCursor(options.cursor) : undefined
  return { limit, ...(cursor ? { cursor } : {}) }
}
export function projectCreationList(page: CreationListPage, audience: 'adult' | 'kids') {
  return {
    ...(audience === 'adult' ? { audience: 'adult' as const } : {}),
    items: page.items.map((item) =>
      item.deletedAt
        ? { itemId: item.itemId, revision: item.revision, deletedAt: item.deletedAt }
        : item,
    ),
    nextCursor: page.nextCursor ? encodeCreationCursor(page.nextCursor) : null,
  }
}
export function prepareCreationUpload(input: CreationUploadMetadata): PreparedCreationUpload {
  if (
    input.fingerprint !== undefined &&
    input.fingerprint !== null &&
    !isContentFingerprint(input.fingerprint)
  ) {
    throw new ValidationError('Impressão digital do conteúdo inválida')
  }
  if (
    input.baseRevision !== undefined &&
    (!Number.isInteger(input.baseRevision) || input.baseRevision < 0)
  ) {
    throw new ValidationError('Revisão-base inválida')
  }
  const formatVersion = input.formatVersion ?? 1
  if (!Number.isInteger(formatVersion) || formatVersion < 1 || formatVersion > 65_535) {
    throw new ValidationError('Versão de formato inválida')
  }
  const reader = input.maxReadFormatVersion
  if (
    reader !== undefined &&
    ((input.tool !== 'pinta' && input.tool !== 'lesson-pinta') ||
      !Number.isInteger(reader) ||
      reader < 1 ||
      reader > (input.tool === 'lesson-pinta' ? 8 : PINTA_INVENTORY_READER_VERSION) ||
      reader < formatVersion)
  ) {
    throw new ValidationError('A capacidade de leitura declarada não é compatível com este formato')
  }
  if (
    input.tool === 'lesson-pinta' &&
    formatVersion >= 8 &&
    (formatVersion !== 8 || reader !== 8 || !input.fingerprint || (input.parts?.length ?? 0) > 0)
  )
    throw new ValidationError(
      'O desenho completo precisa de impressão, leitor compatível e arquivo único.',
    )
  if (isStudioFormatTool(input.tool) && formatVersion < STUDIO_PROJECT_FORMAT_VERSION)
    throw new CreationClientOutdatedError(STUDIO_PROJECT_FORMAT_VERSION)
  if (isStudioFormatTool(input.tool) && formatVersion > STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION)
    throw new ValidationError('Esta versão do servidor ainda não aceita esse formato de projeto')
  if (!Number.isInteger(input.bytes) || input.bytes <= 0) {
    throw new ValidationError('Tamanho do arquivo inválido')
  }
  if (input.bytes > CREATION_LIMITS.maxItemBytes) {
    throw new CreationQuotaExceededError(
      'Esse jogo ou desenho é grande demais para ser guardado na conta',
    )
  }
  if (!Number.isFinite(input.itemUpdatedAt.getTime())) {
    throw new ValidationError('Data de atualização inválida')
  }
  const parts = input.parts ?? []
  if (parts.length > CREATION_LIMITS.maxPartsPerItem) {
    throw new ValidationError('Partes demais para um item')
  }
  const seenHashes = new Set<string>()
  for (const part of parts) {
    if (!isCreationPartHash(part.hash)) throw new ValidationError('Hash de parte inválido')
    if (seenHashes.has(part.hash)) throw new ValidationError('Hash de parte repetido')
    seenHashes.add(part.hash)
    if (
      part.bytes !== undefined &&
      (!Number.isInteger(part.bytes) ||
        part.bytes <= 0 ||
        part.bytes > CREATION_LIMITS.maxItemBytes)
    ) {
      throw new ValidationError('Tamanho de parte inválido')
    }
  }
  // Corte por caractere (emoji na borda não vira meio par substituto).
  const name = Array.from(input.name.trim()).slice(0, CREATION_LIMITS.maxNameChars).join('')
  const kind = Array.from(input.kind.trim()).slice(0, CREATION_LIMITS.maxKindChars).join('')
  if (!name || !kind) throw new ValidationError('Nome ou tipo da criação ausente')
  if (
    classifyPintaPaletteLibraryCreation({
      tool: input.tool,
      itemId: input.itemId,
      kind,
    }) === 'invalid-partial'
  ) {
    throw new ValidationError('Identidade reservada da biblioteca de paletas inválida')
  }
  // Miniatura grande demais é DESCARTADA (é enfeite da lista), nunca recusa o salvamento.
  const thumb =
    typeof input.thumb === 'string' &&
    input.thumb.length > 0 &&
    input.thumb.length <= CREATION_LIMITS.maxThumbChars &&
    input.thumb.startsWith('data:image/')
      ? input.thumb
      : null

  return {
    tool: input.tool,
    itemId: input.itemId,
    name,
    kind,
    itemUpdatedAt: input.itemUpdatedAt,
    bytes: input.bytes,
    formatVersion,
    maxReadFormatVersion: reader,
    ...(input.paletteWrite ? { paletteWrite: input.paletteWrite } : {}),
    ...(input.studioSeal ? { studioSeal: input.studioSeal } : {}),
    ...(input.numberedIntent ? { numberedIntent: structuredClone(input.numberedIntent) } : {}),
    thumb,
    ...(input.baseRevision !== undefined ? { baseRevision: input.baseRevision } : {}),
    ...(parts.length ? { parts } : {}),
    contentFingerprint: input.fingerprint ?? null,
    limits: creationLimits(),
  }
}
export function projectCreationReservation(
  reservation: CreationUploadReservation,
  input: PreparedCreationUpload,
  location: CreationProjectionLocation,
): CreationUploadTicket {
  if (!reservation.ok && reservation.reason === 'client-outdated') {
    throw new CreationClientOutdatedError(reservation.requiredVersion)
  }
  if (!reservation.ok && reservation.reason === 'stale-base') {
    throw new CreationStaleBaseError(reservation.currentRevision)
  }
  if (!reservation.ok && reservation.reason === 'parts-need-bytes') {
    throw new CreationPartsNeedBytesError(reservation.hashes)
  }
  if (!reservation.ok && reservation.reason === 'item-bytes') {
    throw new CreationQuotaExceededError(
      'Esse jogo ou desenho é grande demais para ser guardado na conta',
    )
  }
  if (!reservation.ok && reservation.reason === 'account-deleting') {
    throw new AccessDeniedError('A conta está sendo excluída e não aceita novos envios')
  }
  if (!reservation.ok && reservation.reason === 'palette-library-identity') {
    throw new ValidationError('Identidade reservada da biblioteca de paletas inválida')
  }
  if (!reservation.ok) {
    throw new CreationQuotaExceededError(
      reservation.reason === 'items-per-tool'
        ? 'Sua conta chegou ao limite de criações guardadas nesta ferramenta'
        : undefined,
    )
  }
  const studioTicket = reservation.studioSealTicket
  const formatVersion = input.formatVersion,
    reader = input.maxReadFormatVersion
  const ticket: CreationUploadTicket = {
    revision: reservation.revision,
    ...(studioTicket ? { studioSealTicket: studioTicket } : {}),
    ...(reservation.paletteTicket ? { paletteTicket: reservation.paletteTicket } : {}),
    ...(reservation.numberedTicket
      ? {
          numberedTicket: reservation.numberedTicket,
          numberedTicketHash: reservation.numberedTicketHash,
        }
      : {}),
    ...(reservation.inventoryFloor === undefined
      ? {}
      : { inventoryFloor: reservation.inventoryFloor }),
    formatVersion,
    ...(input.tool === 'lesson-pinta' && formatVersion === 8
      ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL }
      : {}),
    ...(reader === undefined ? {} : { maxReadFormatVersion: reader }),
    storageKey: studioTicket
      ? studioSealedBlobKey(studioTicket.scope, studioTicket.nonce, 'upload')
      : reservation.paletteTicket
        ? pintaPaletteBlobKey(
            {
              userId: location.userId,
              audience: location.audience,
            },
            reservation.paletteTicket,
            'upload',
          )
        : creationStorageKey(
            location.userId,
            input.tool,
            input.itemId,
            reservation.revision,
            location.audience,
          ),
    bytes: input.bytes,
    parts: reservation.missingParts.map((part) => ({
      ...part,
      storageKey: resolveCreationPartKey(
        {
          userId: location.userId,
          tool: input.tool,
          itemId: input.itemId,
          audience: location.audience,
        },
        part,
      ),
    })),
  }
  return {
    ...ticket,
    storageKey: location.physicalKey(ticket.storageKey),
    parts: ticket.parts.map((part) => ({
      ...part,
      storageKey: location.physicalKey(part.storageKey),
    })),
  }
}
export function prepareCreationCommit(input: CreationCommitMetadata) {
  if (!Number.isInteger(input.revision) || input.revision <= 0) {
    throw new ValidationError('Revisão inválida')
  }
  const uploadedParts = input.uploadedParts ?? []
  if (
    isStudioFormatTool(input.tool) &&
    !input.studioProof &&
    (!input.verifiedPartHashes || input.verifiedFormatVersion === undefined)
  )
    throw new ValidationError('O serviço precisa conferir o manifesto antes de confirmar o projeto')
  if (
    input.verifiedPartHashes &&
    (input.verifiedPartHashes.length > CREATION_LIMITS.maxPartsPerItem ||
      new Set(input.verifiedPartHashes).size !== input.verifiedPartHashes.length ||
      input.verifiedPartHashes.some((hash) => !isCreationPartHash(hash)))
  )
    throw new ValidationError('Lista de recursos do manifesto inválida')
  if (uploadedParts.length > CREATION_LIMITS.maxPartsPerItem) {
    throw new ValidationError('Partes demais para um item')
  }
  for (const hash of uploadedParts) {
    if (!isCreationPartHash(hash)) throw new ValidationError('Hash de parte inválido')
  }
  return { uploadedParts }
}
export function assertCreationCommitResult(
  result: CreationCommitResult,
): asserts result is Extract<CreationCommitResult, { ok: true }> {
  if (!result.ok) {
    if (result.reason === 'account-deleting')
      throw new AccessDeniedError('A conta está em exclusão.')
    if (result.reason === 'client-outdated') {
      throw new CreationClientOutdatedError(result.requiredVersion)
    }
    if (result.reason === 'parts-missing') throw new CreationPartMissingError(result.hashes)
    if (result.reason === 'manifest-mismatch')
      throw new ValidationError('Os recursos do manifesto não correspondem à revisão reservada')
    if (result.reason === 'palette-library-identity') {
      throw new ValidationError('Identidade reservada da biblioteca de paletas inválida')
    }
    if (result.reason) {
      throw new CreationQuotaExceededError(
        result.reason === 'items-per-tool'
          ? 'Sua conta chegou ao limite de criações guardadas nesta ferramenta'
          : undefined,
      )
    }
    throw new CreationRevisionMismatchError()
  }
}
export function projectCreationCommit(
  result: Extract<CreationCommitResult, { ok: true }>,
  item: CreationSummary,
  input: { tool: CreationTool; itemId: string },
  location: CreationProjectionLocation,
): CreationCommitOutcome {
  const releasedStorageKeys = [
    ...(result.previousStorageRef ? [result.previousStorageRef] : []),
    ...result.releasedPartRefs.map((part) =>
      location.physicalKey(
        resolveCreationPartKey(
          {
            userId: location.userId,
            tool: input.tool,
            itemId: input.itemId,
            audience: location.audience,
          },
          part,
        ),
      ),
    ),
  ]
  return {
    item,
    previousStorageKey: result.previousStorageRef,
    releasedStorageKeys,
    ...(result.paletteHead ? { paletteHead: result.paletteHead } : {}),
    ...(result.numberedAck ? { numberedAck: result.numberedAck } : {}),
    ...(result.studioSeal ? { studioSeal: result.studioSeal } : {}),
  }
}
export function projectCreationDownload(
  record: CreationRecord | null,
  tool: CreationTool,
  itemId: string,
  location: CreationProjectionLocation,
  studioRead?: { reader: string; accountId: string | null },
): CreationDownloadTicket {
  if (!record || record.deletedAt !== null || !record.storageRef) {
    throw new CreationNotFoundError()
  }
  const receipt = record.studioSealReceipt
  if (receipt) {
    if (studioRead && record.accountId !== studioRead.accountId) throw new CreationNotFoundError()
    if (!canReadStudioSealedStorage(studioRead?.reader, receipt.requirements)) {
      throw new StudioStorageProtocolError()
    }
  }
  return {
    ...(tool === 'lesson-pinta' &&
    record.formatVersion === 8 &&
    record.parts.length === 0 &&
    record.storageRef ===
      pintaLessonDraftSealedKey(location.userId, itemId, record.revision, location.audience)
      ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL }
      : {}),
    storageKey: record.storageRef,
    revision: record.revision,
    bytes: record.bytes,
    summary: toCreationSummary(record),
    parts: record.parts.map((part) => ({
      ...part,
      storageKey: location.physicalKey(
        resolveCreationPartKey(
          { userId: location.userId, tool, itemId, audience: location.audience },
          part,
        ),
      ),
    })),
    ...(receipt ? { studioSealReceipt: receipt } : {}),
  }
}
export function validateCreationDelete(baseRevision: number, maxFormatVersion: number) {
  if (!Number.isInteger(baseRevision) || baseRevision < 0) {
    throw new ValidationError('Revisão-base inválida')
  }
  if (!Number.isInteger(maxFormatVersion) || maxFormatVersion < 1 || maxFormatVersion > 65_535) {
    throw new ValidationError('Capacidade de formato inválida')
  }
}
export function projectCreationDelete(
  result: CreationDeleteResult,
  tool: CreationTool,
  itemId: string,
  location: CreationProjectionLocation,
) {
  if (!result.ok && result.reason === 'client-outdated') {
    throw new CreationClientOutdatedError(result.requiredVersion)
  }
  if (!result.ok) throw new CreationStaleBaseError(result.currentRevision)
  return {
    deleted: result.deleted,
    storageKey: result.storageRef,
    storageKeys: [
      ...(result.storageRef ? [result.storageRef] : []),
      ...result.partRefs.map((part) =>
        location.physicalKey(
          resolveCreationPartKey(
            { userId: location.userId, tool, itemId, audience: location.audience },
            part,
          ),
        ),
      ),
    ],
    revision: result.revision,
    ...(result.paletteHead ? { paletteHead: result.paletteHead } : {}),
    ...(result.studioHead ? { studioHead: result.studioHead } : {}),
  }
}
