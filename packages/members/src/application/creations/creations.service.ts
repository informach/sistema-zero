import {
  creativeToolAccessRef,
  isContentFingerprint,
  PINTA_INVENTORY_READER_VERSION,
} from '@sistemazero/core/creations'
import type { PintaLessonDraftSealProof } from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  type PintaPaletteBase,
  type PintaPaletteCommitProof,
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
import type {
  StudioSealedBase,
  StudioSealedCommitProof,
  StudioSealedHead,
  StudioSealedTicket,
} from '@sistemazero/core/creations/studio-sealed-writer'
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
  CREATION_ACCESS_REF,
  CREATION_LIMITS,
  CREATION_TOOL_NAMES,
  type CreationPartRef,
  type CreationSummary,
  type CreationTool,
  creationStorageKey,
  isCreationPartHash,
  isLessonCreationTool,
  isStudioFormatTool,
  type ProductCreationTool,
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
  CreationsRepository,
  CreationUploadInput,
  StudioSealedCommitResult,
} from '../../domain/ports/creations-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { AccessCheckService } from '../access-check/access-check.service'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import type { LessonDraftAccessService } from './lesson-draft-access.service'
import {
  rememberToolOwned,
  toolOwnershipCached,
  toolOwnershipGeneration,
} from './tool-ownership-cache'

export { invalidateToolOwnership, resetToolOwnershipCacheForTests } from './tool-ownership-cache'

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

/**
 * Posse da FERRAMENTA pela CONTA (mesma leitura da rota `/members/access` e do gate
 * de produto do Pensa: grants OU communities; a chave-mestra de cursos NÃO conta).
 * Equipe interna pula. Só nas ESCRITAS que criam conteúdo (a reserva): listar, baixar
 * e apagar o que é seu não exige assinatura ativa — a criança sempre consegue trazer
 * de volta o que já guardou.
 */
async function assertToolOwned(
  accessCheck: AccessCheckService,
  accountId: string,
  tool: ProductCreationTool,
  privileged: boolean,
  now: number = Date.now(),
  audience: 'adult' | 'kids' = 'kids',
): Promise<void> {
  if (privileged) return
  // Cache curto da posse (ver `tool-ownership-cache.ts`): quem rebaixa matrícula invalida.
  if (toolOwnershipCached(accountId, tool, now, audience)) return
  const since = toolOwnershipGeneration()
  const ref = creativeToolAccessRef(CREATION_ACCESS_REF[tool], audience)
  const result = await accessCheck.execute(accountId, [ref])
  if (!result.grants.includes(ref) && !result.communities.includes(ref)) {
    throw new AccessDeniedError(`Você não tem acesso ao ${CREATION_TOOL_NAMES[tool]}`)
  }
  rememberToolOwned(accountId, tool, now, since, audience)
}

export class ListCreationsService {
  constructor(private readonly creations: CreationsRepository) {}

  async execute(
    userId: string,
    tool: CreationTool,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<{
    audience?: 'adult'
    items: Array<CreationSummary | { itemId: string; revision: number; deletedAt: Date }>
    nextCursor: string | null
  }> {
    const limit = options.limit ?? CREATION_LIST_PAGE_SIZE
    if (!Number.isInteger(limit) || limit < 1 || limit > CREATION_LIST_MAX_PAGE_SIZE) {
      throw new ValidationError('Limite de página inválido')
    }
    const cursor = options.cursor ? decodeCreationCursor(options.cursor) : undefined
    const page = await this.creations.listPage(userId, tool, {
      limit,
      ...(cursor ? { cursor } : {}),
    })
    return {
      ...(this.creations.audience === 'adult' ? { audience: 'adult' as const } : {}),
      items: page.items.map((item) =>
        item.deletedAt
          ? { itemId: item.itemId, revision: item.revision, deletedAt: item.deletedAt }
          : item,
      ),
      nextCursor: page.nextCursor ? encodeCreationCursor(page.nextCursor) : null,
    }
  }
}

export const CREATION_LIST_PAGE_SIZE = 250
export const CREATION_LIST_MAX_PAGE_SIZE = 500
export const CREATION_TOMBSTONE_RETENTION_MS = 90 * 24 * 60 * 60_000
export const CREATION_TOMBSTONE_COMPACT_BATCH = 500

function encodeCreationCursor(cursor: { itemUpdatedAt: Date; itemId: string }): string {
  return Buffer.from(
    JSON.stringify({ at: cursor.itemUpdatedAt.toISOString(), id: cursor.itemId }),
  ).toString('base64url')
}

function decodeCreationCursor(value: string): { itemUpdatedAt: Date; itemId: string } {
  try {
    const decoded = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as {
      at?: unknown
      id?: unknown
    }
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

export class CompactCreationTombstonesService {
  constructor(
    private readonly creations: CreationsRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  execute(): Promise<{ compacted: number }> {
    const cutoff = new Date(this.clock().getTime() - CREATION_TOMBSTONE_RETENTION_MS)
    return this.creations
      .compactTombstones(cutoff, CREATION_TOMBSTONE_COMPACT_BATCH)
      .then((compacted) => ({ compacted }))
  }
}

export class ReserveCreationUploadService {
  constructor(
    private readonly creations: CreationsRepository,
    private readonly accessCheck: AccessCheckService,
    private readonly clock: () => Date,
    /** O portão dos rascunhos da fase (`lesson-*`); sem ele, esses tipos são recusados. */
    private readonly lessonDraftAccess?: Pick<LessonDraftAccessService, 'assert'>,
    private readonly adultJourney?: Pick<AdultJourneyService, 'assert'>,
  ) {}

  async assertPersonalWrite(
    tool: ProductCreationTool,
    userId: string,
    accountId: string,
    privileged: boolean,
  ) {
    if (this.creations.audience === 'adult') {
      if (!this.adultJourney) throw new AccessDeniedError('Jornada adulta indisponível.')
      await this.adultJourney.assert(userId, tool, privileged)
    }
    await assertToolOwned(
      this.accessCheck,
      accountId,
      tool,
      privileged,
      this.clock().getTime(),
      this.creations.audience ?? 'kids',
    )
  }

  async execute(input: {
    userId: string
    accountId: string
    privileged: boolean
    tool: CreationTool
    itemId: string
    name: string
    kind: string
    itemUpdatedAt: Date
    bytes: number
    thumb?: string | null
    /** A revisão que o aparelho conhece (0 = nova); ausente = sem conferência. */
    baseRevision?: number
    formatVersion?: number
    maxReadFormatVersion?: number
    paletteWrite?: PintaPaletteBase
    studioSeal?: CreationUploadInput['studioSeal']
    /** Partes referenciadas (hash de conteúdo; `bytes` só para as que o item não tem). */
    parts?: CreationUploadInput['parts']
    /** Impressão digital do conteúdo (`v1:<sha256>`), opaca aqui. */
    fingerprint?: string | null
  }): Promise<CreationUploadTicket> {
    if (isLessonCreationTool(input.tool)) {
      if (!this.lessonDraftAccess) throw new AccessDeniedError('Rascunho de fase indisponível')
      await this.lessonDraftAccess.assert({
        audience: this.creations.audience ?? 'kids',
        userId: input.userId,
        accountId: input.accountId,
        privileged: input.privileged,
        tool: input.tool,
        blockId: input.itemId,
      })
    } else {
      await this.assertPersonalWrite(input.tool, input.userId, input.accountId, input.privileged)
    }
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
      throw new ValidationError(
        'A capacidade de leitura declarada não é compatível com este formato',
      )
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

    // Quota e reserva na MESMA transação (o repositório tranca a chave do item).
    const reservation = await this.creations.reserveUpload({
      userId: input.userId,
      accountId: input.accountId,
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
      thumb,
      ...(input.baseRevision !== undefined ? { baseRevision: input.baseRevision } : {}),
      ...(parts.length > 0 ? { parts } : {}),
      contentFingerprint: input.fingerprint ?? null,
      now: this.clock(),
      limits: {
        maxItemBytes: CREATION_LIMITS.maxItemBytes,
        maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
        maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
      },
    })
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
    return {
      revision: reservation.revision,
      ...(studioTicket ? { studioSealTicket: studioTicket } : {}),
      ...(reservation.paletteTicket ? { paletteTicket: reservation.paletteTicket } : {}),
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
                userId: input.userId,
                audience: this.creations.audience ?? 'kids',
              },
              reservation.paletteTicket,
              'upload',
            )
          : creationStorageKey(
              input.userId,
              input.tool,
              input.itemId,
              reservation.revision,
              this.creations.audience ?? 'kids',
            ),
      bytes: input.bytes,
      parts: reservation.missingParts.map((part) => ({
        ...part,
        storageKey: resolveCreationPartKey(
          {
            userId: input.userId,
            tool: input.tool,
            itemId: input.itemId,
            audience: this.creations.audience ?? 'kids',
          },
          part,
        ),
      })),
    }
  }
}

export class CommitCreationUploadService {
  constructor(
    private readonly creations: CreationsRepository,
    private readonly clock: () => Date,
  ) {}

  /**
   * Promove a revisão reservada. Os bytes e os metadados vêm da RESERVA (o que foi
   * conferido na quota e assinado no PUT), nunca do corpo do commit.
   */
  async execute(input: {
    userId: string
    tool: CreationTool
    itemId: string
    revision: number
    /** Hashes das partes que o cliente PUTou nesta reserva (as faltantes). */
    uploadedParts?: readonly string[]
    verifiedPartHashes?: readonly string[]
    verifiedFormatVersion?: number
    paletteProof?: PintaPaletteCommitProof & { accountId: string }
    studioProof?: StudioSealedCommitProof
    pintaLessonProof?: PintaLessonDraftSealProof
  }): Promise<CreationCommitOutcome> {
    if (!Number.isInteger(input.revision) || input.revision <= 0) {
      throw new ValidationError('Revisão inválida')
    }
    const uploadedParts = input.uploadedParts ?? []
    if (
      isStudioFormatTool(input.tool) &&
      !input.studioProof &&
      (!input.verifiedPartHashes || input.verifiedFormatVersion === undefined)
    )
      throw new ValidationError(
        'O serviço precisa conferir o manifesto antes de confirmar o projeto',
      )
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
    const result = await this.creations.commit({
      userId: input.userId,
      tool: input.tool,
      itemId: input.itemId,
      revision: input.revision,
      storageRef: input.pintaLessonProof
        ? pintaLessonDraftSealedKey(
            input.userId,
            input.itemId,
            input.revision,
            this.creations.audience ?? 'kids',
          )
        : creationStorageKey(
            input.userId,
            input.tool,
            input.itemId,
            input.revision,
            this.creations.audience ?? 'kids',
          ),
      ...(uploadedParts.length > 0 ? { uploadedParts } : {}),
      ...(input.verifiedPartHashes ? { verifiedPartHashes: input.verifiedPartHashes } : {}),
      ...(input.verifiedFormatVersion !== undefined
        ? { verifiedFormatVersion: input.verifiedFormatVersion }
        : {}),
      ...(input.paletteProof ? { paletteProof: input.paletteProof } : {}),
      ...(input.studioProof ? { studioProof: input.studioProof } : {}),
      ...(input.pintaLessonProof ? { pintaLessonProof: input.pintaLessonProof } : {}),
      now: this.clock(),
      limits: {
        maxItemBytes: CREATION_LIMITS.maxItemBytes,
        maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
        maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
      },
    })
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
    const confirmed = result.studioSeal?.item ?? result.paletteItem
    const record = confirmed
      ? null
      : await this.creations.get(input.userId, input.tool, input.itemId)
    const item = confirmed ?? (record && toCreationSummary(record))
    if (!item) throw new CreationNotFoundError()
    const releasedStorageKeys = [
      ...(result.previousStorageRef ? [result.previousStorageRef] : []),
      ...result.releasedPartRefs.map((part) =>
        resolveCreationPartKey(
          {
            userId: input.userId,
            tool: input.tool,
            itemId: input.itemId,
            audience: this.creations.audience ?? 'kids',
          },
          part,
        ),
      ),
    ]
    return {
      item,
      previousStorageKey: result.previousStorageRef,
      releasedStorageKeys,
      ...(result.paletteHead ? { paletteHead: result.paletteHead } : {}),
      ...(result.studioSeal ? { studioSeal: result.studioSeal } : {}),
    }
  }
}

export class GetCreationDownloadService {
  constructor(private readonly creations: CreationsRepository) {}

  async execute(
    userId: string,
    tool: CreationTool,
    itemId: string,
    studioRead?: { reader: string; accountId: string },
  ): Promise<CreationDownloadTicket> {
    const record = await this.creations.get(userId, tool, itemId)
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
        pintaLessonDraftSealedKey(
          userId,
          itemId,
          record.revision,
          this.creations.audience ?? 'kids',
        )
        ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL }
        : {}),
      storageKey: record.storageRef,
      revision: record.revision,
      bytes: record.bytes,
      summary: toCreationSummary(record),
      parts: record.parts.map((part) => ({
        ...part,
        storageKey: resolveCreationPartKey(
          { userId, tool, itemId, audience: this.creations.audience ?? 'kids' },
          part,
        ),
      })),
      ...(receipt ? { studioSealReceipt: receipt } : {}),
    }
  }
}

export class DeleteCreationService {
  constructor(
    private readonly creations: CreationsRepository,
    private readonly clock: () => Date,
  ) {}

  /**
   * Idempotente: apagar o que não existe (ou já foi apagado) devolve `deleted: false`.
   * `storageKey` = o blob que a lixeira soltou (o BFF apaga do R2; nunca chega ao navegador).
   */
  async execute(
    userId: string,
    tool: CreationTool,
    itemId: string,
    baseRevision: number,
    maxFormatVersion = 1,
    paletteWrite?: PintaPaletteBase & { accountId: string },
    studioSeal?: StudioSealedBase & { accountId: string },
  ): Promise<{
    deleted: boolean
    storageKey: string | null
    /** Tudo o que a lixeira soltou no R2 (blob principal + partes). */
    storageKeys: string[]
    revision: number
    paletteHead?: PintaPaletteHead
    studioHead?: StudioSealedHead
  }> {
    if (!Number.isInteger(baseRevision) || baseRevision < 0) {
      throw new ValidationError('Revisão-base inválida')
    }
    if (!Number.isInteger(maxFormatVersion) || maxFormatVersion < 1 || maxFormatVersion > 65_535) {
      throw new ValidationError('Capacidade de formato inválida')
    }
    const result = await this.creations.softDelete(
      userId,
      tool,
      itemId,
      baseRevision,
      this.clock(),
      maxFormatVersion,
      paletteWrite,
      studioSeal,
    )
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
          resolveCreationPartKey(
            { userId, tool, itemId, audience: this.creations.audience ?? 'kids' },
            part,
          ),
        ),
      ],
      revision: result.revision,
      ...(result.paletteHead ? { paletteHead: result.paletteHead } : {}),
      ...(result.studioHead ? { studioHead: result.studioHead } : {}),
    }
  }
}
