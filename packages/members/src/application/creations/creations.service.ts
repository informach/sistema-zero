import { creativeToolAccessRef } from '@sistemazero/core/creations'
import type { PintaLessonDraftSealProof } from '@sistemazero/core/creations/pinta-lesson-storage'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import type {
  PintaPaletteBase,
  PintaPaletteCommitProof,
  PintaPaletteHead,
} from '@sistemazero/core/creations/pinta-palette-writer'
import type {
  StudioSealedBase,
  StudioSealedCommitProof,
  StudioSealedHead,
} from '@sistemazero/core/creations/studio-sealed-writer'
import type { RightsInterval } from '@sistemazero/core/multiplayer/hosted-play'
import type { CourseSession } from '../../domain/course/course-distribution'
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
  CREATION_TOOL_NAMES,
  type CreationSummary,
  type CreationTool,
  creationStorageKey,
  isLessonCreationTool,
  type ProductCreationTool,
  toCreationSummary,
} from '../../domain/creations/creation'
import {
  CreationNotFoundError,
  CreationReopenRequiredError,
  CreationSourceMigratingError,
} from '../../domain/creations/creation.errors'
import {
  type StudioWorkWindow,
  studioWorkWindow,
} from '../../domain/creations/studio-work-continuity'
import type { AdultToolGate } from '../../domain/creator-tools/tool-access'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { CanonicalCreationTombstonesRepository } from '../../domain/ports/canonical-creation-tombstones.port'
import type { CanonicalPrecopyOrphansRepository } from '../../domain/ports/canonical-precopy-orphans.port'
import type {
  CreationsRepository,
  CreationUploadInput,
} from '../../domain/ports/creations-repository.port'
import type { AccessCheckService } from '../access-check/access-check.service'
import {
  assertCreationCommitResult,
  CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS,
  CREATION_TOMBSTONE_COMPACT_BATCH,
  CREATION_TOMBSTONE_RETENTION_MS,
  type CreationCommitOutcome,
  type CreationDownloadTicket,
  type CreationUploadTicket,
  creationLimits,
  prepareCreationCommit,
  prepareCreationList,
  prepareCreationUpload,
  projectCreationCommit,
  projectCreationDelete,
  projectCreationDownload,
  projectCreationList,
  projectCreationReservation,
  validateCreationDelete,
} from './creation-application-rules'
import type { LessonDraftAccessService } from './lesson-draft-access.service'
import {
  rememberToolOwned,
  toolOwnershipCached,
  toolOwnershipGeneration,
} from './tool-ownership-cache'

export type {
  CreationCommitOutcome,
  CreationDownloadTicket,
  CreationPartTicket,
  CreationUploadTicket,
} from './creation-application-rules'
export {
  CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS,
  CREATION_LIST_MAX_PAGE_SIZE,
  CREATION_LIST_PAGE_SIZE,
  CREATION_TOMBSTONE_COMPACT_BATCH,
  CREATION_TOMBSTONE_RETENTION_MS,
} from './creation-application-rules'
export { invalidateToolOwnership, resetToolOwnershipCacheForTests } from './tool-ownership-cache'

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
  profileId?: string,
): Promise<void> {
  if (privileged) return
  // Cache curto da posse (ver `tool-ownership-cache.ts`): quem rebaixa matrícula invalida.
  if (profileId === undefined && toolOwnershipCached(accountId, tool, now, audience)) return
  const since = toolOwnershipGeneration()
  const ref = creativeToolAccessRef(CREATION_ACCESS_REF[tool], audience)
  const result = await accessCheck.execute(accountId, [ref], profileId, {
    adultTools: audience === 'adult',
  })
  if (!result.grants.includes(ref) && !result.communities.includes(ref)) {
    throw new AccessDeniedError(`Você não tem acesso ao ${CREATION_TOOL_NAMES[tool]}`)
  }
  if (profileId === undefined && !result.familyTool)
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
    const page = await this.creations.listPage(userId, tool, prepareCreationList(options))
    return projectCreationList(page, this.creations.audience ?? 'kids')
  }
}

export class CompactCreationTombstonesService {
  constructor(
    private readonly creations: CreationsRepository,
    private readonly clock: () => Date = () => new Date(),
    /**
     * Virada, lote V8: a compactação das lápides canônicas (`learning_creations`). Sem ela, a fonte
     * em `canonical` para quieta como antes.
     */
    private readonly canonical?: CanonicalCreationTombstonesRepository,
    /**
     * Virada, lote V8: a limpeza dos órfãos da pré-cópia da V4, no mesmo cron, só em `canonical` e
     * depois da mesma folga. Sem ela, a resposta é só `compacted`.
     */
    private readonly precopyOrphans?: CanonicalPrecopyOrphansRepository,
  ) {}

  /**
   * Virada, lote V1: fora do `legacy` a fonte antiga não aceita DELETE (gatilho 0219). A
   * compactação para quieta (`compacted: 0`, 200) em vez de falhar a cada passada do cron; as
   * lápides esperam a fonte voltar ou a virada levá-las.
   *
   * Virada, lote V8: em `legacy`, a compactação V1 como sempre, e só ela (a canônica nem é chamada).
   * Em `frozen`, as duas quietas. Em `canonical`, o V1 recusa antes de qualquer trabalho com o 409 de
   * reabrir, e a compactação canônica roda no lugar dele, com a mesma retenção e o mesmo lote; a
   * resposta é a mesma (`compacted`, as lápides que saíram). Depois dela, os órfãos da pré-cópia
   * vão para a fila de retirada canônica (`orphanedPrecopies`, só em `canonical`).
   */
  execute(): Promise<{ compacted: number; orphanedPrecopies?: number }> {
    const now = this.clock().getTime(),
      cutoff = new Date(now - CREATION_TOMBSTONE_RETENTION_MS)
    return this.creations.compactTombstones(cutoff, CREATION_TOMBSTONE_COMPACT_BATCH).then(
      (compacted): { compacted: number; orphanedPrecopies?: number } => ({ compacted }),
      async (error: unknown) => {
        if (error instanceof CreationReopenRequiredError) {
          const compacted = await this.compactCanonical(now, cutoff)
          if (!this.precopyOrphans) return { compacted }
          return { compacted, orphanedPrecopies: await this.retirePrecopyOrphans(now) }
        }
        if (error instanceof CreationSourceMigratingError) return { compacted: 0 }
        throw error
      },
    )
  }

  /** Lote V8: os órfãos da pré-cópia; a fonte que mudou no meio também para quieta. */
  private async retirePrecopyOrphans(now: number): Promise<number> {
    if (!this.precopyOrphans) return 0
    try {
      return await this.precopyOrphans.retire({
        limit: CREATION_TOMBSTONE_COMPACT_BATCH,
        activatedBefore: new Date(now - CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS),
        at: new Date(now),
      })
    } catch (error) {
      if (
        error instanceof CreationSourceMigratingError ||
        error instanceof CreationReopenRequiredError
      )
        return 0
      throw error
    }
  }

  /** Lote V8: a fonte que mudou no meio (a pausa ou a volta) também para quieta. */
  private async compactCanonical(now: number, cutoff: Date): Promise<number> {
    if (!this.canonical) return 0
    try {
      return await this.canonical.compact({
        cutoff,
        limit: CREATION_TOMBSTONE_COMPACT_BATCH,
        activatedBefore: new Date(now - CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS),
      })
    } catch (error) {
      if (
        error instanceof CreationSourceMigratingError ||
        error instanceof CreationReopenRequiredError
      )
        return 0
      throw error
    }
  }
}

/**
 * MP-11 (Passo 2): as fontes do Estúdio Completo deste sujeito (o mesmo escopo do jogo hospedado,
 * `HostedPlayService.intervalsOf`), para a continuidade do projeto depois do fim do direito.
 */
export interface StudioWorkContinuitySources {
  intervalsOf(
    audience: 'kids' | 'adult',
    subjectId: string,
    accountId: string,
    now: Date,
  ): Promise<readonly RightsInterval[]>
}

/** A janela do projeto do Estúdio já guardado (o que nasceu depois de T não tem continuidade). */
async function studioWindowOf(
  sources: StudioWorkContinuitySources,
  audience: 'kids' | 'adult',
  userId: string,
  accountId: string,
  workCreatedAt: Date,
  now: Date,
): Promise<StudioWorkWindow> {
  const intervals = await sources.intervalsOf(audience, userId, accountId, now)
  return studioWorkWindow({ intervals, now, workCreatedAt })
}

const STUDIO_CONSULT_ENDED = 'O prazo para abrir este projeto terminou.'

export class ReserveCreationUploadService {
  /** MP-11 (Passo 2): sem a porta, nenhuma continuidade (a posse de agora decide sozinha). */
  private continuity?: StudioWorkContinuitySources
  withStudioContinuity(sources: StudioWorkContinuitySources) {
    this.continuity = sources
    return this
  }
  constructor(
    private readonly creations: CreationsRepository,
    private readonly accessCheck: AccessCheckService,
    private readonly clock: () => Date,
    /** O portão dos rascunhos da fase (`lesson-*`); sem ele, esses tipos são recusados. */
    private readonly lessonDraftAccess?: Pick<LessonDraftAccessService, 'assert'>,
    /** Lote FA: as ferramentas do adulto (a faixa Realizador ∪ o que a conta já tinha ganhado). */
    private readonly adultTools?: AdultToolGate,
  ) {}

  async assertPersonalWrite(
    tool: ProductCreationTool,
    userId: string,
    accountId: string,
    privileged: boolean,
    /** O projeto que já existe (revisão conhecida > 0): só ele pode ter continuidade. */
    existingItemId?: string,
  ) {
    if (this.creations.audience === 'adult') {
      if (!this.adultTools || userId !== accountId)
        throw new AccessDeniedError('Use sua conta adulta.')
      await this.adultTools.assert(userId, tool === 'sonora' ? 'studio' : tool, privileged)
    }
    try {
      await assertToolOwned(
        this.accessCheck,
        accountId,
        tool,
        privileged,
        this.clock().getTime(),
        this.creations.audience ?? 'kids',
        this.creations.audience === 'adult' ? undefined : userId,
      )
    } catch (error) {
      if (
        !(error instanceof AccessDeniedError) ||
        tool !== 'studio' ||
        existingItemId === undefined ||
        !this.continuity
      )
        throw error
      // MP-11 (Passo 2): depois do fim do direito (T), editar o projeto do Estúdio que já existia
      // vale até T + 30 dias. Trabalho novo nunca; depois dos 30 dias, só abrir e exportar.
      const record = await this.creations.get(userId, 'studio', existingItemId)
      if (!record || record.deletedAt) throw error
      const now = this.clock()
      const window = await studioWindowOf(
        this.continuity,
        this.creations.audience ?? 'kids',
        userId,
        accountId,
        record.createdAt,
        now,
      )
      if (window.state === 'closed') throw new AccessDeniedError(STUDIO_CONSULT_ENDED)
      if (window.state === 'consult')
        throw new AccessDeniedError(
          'O prazo para editar este projeto terminou. Você ainda pode abrir e baixar uma cópia.',
        )
      if (window.state !== 'edit') throw error
    }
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
    /** Jornada única (J7): o tipo do sujeito e a sessão atestada (rascunho de fase). */
    subjectKind?: 'learner_profile' | 'adult_account'
    session?: CourseSession
  }): Promise<CreationUploadTicket> {
    if (input.tool === 'lesson-pensa') throw new CreationReopenRequiredError()
    if (isLessonCreationTool(input.tool)) {
      if (!this.lessonDraftAccess) throw new AccessDeniedError('Rascunho de fase indisponível')
      await this.lessonDraftAccess.assert({
        audience: this.creations.audience ?? 'kids',
        userId: input.userId,
        accountId: input.accountId,
        privileged: input.privileged,
        tool: input.tool,
        blockId: input.itemId,
        // Jornada única (J7): o adulto no curso da Jornada é decidido pela sessão dele.
        subjectKind: input.subjectKind,
        session: input.session,
      })
    } else {
      await this.assertPersonalWrite(
        input.tool,
        input.userId,
        input.accountId,
        input.privileged,
        input.baseRevision !== undefined && input.baseRevision > 0 ? input.itemId : undefined,
      )
    }
    const prepared = prepareCreationUpload(input)
    const reservation = await this.creations.reserveUpload({
      ...prepared,
      userId: input.userId,
      accountId: input.accountId,
      now: this.clock(),
    })
    return projectCreationReservation(
      reservation,
      prepared,
      legacyCreationLocation(input.userId, this.creations.audience),
    )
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
    if (input.tool === 'lesson-pensa') throw new CreationReopenRequiredError()
    const { uploadedParts } = prepareCreationCommit(input)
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
      limits: creationLimits(),
    })
    assertCreationCommitResult(result)
    const confirmed = result.studioSeal?.item ?? result.paletteItem
    const record = confirmed
      ? null
      : await this.creations.get(input.userId, input.tool, input.itemId)
    const item = confirmed ?? (record && toCreationSummary(record))
    if (!item) throw new CreationNotFoundError()
    return projectCreationCommit(
      result,
      item,
      input,
      legacyCreationLocation(input.userId, this.creations.audience),
    )
  }
}

export class GetCreationDownloadService {
  constructor(
    private readonly creations: CreationsRepository,
    /**
     * MP-11 (Passo 2): a consulta do PRÓPRIO projeto do Estúdio depois do fim do direito vai até
     * T + 90 dias. Sem a porta (Pensa, leitura da sala), a baixa é a de sempre.
     */
    private readonly consult?: {
      accessCheck: AccessCheckService
      sources: StudioWorkContinuitySources
      clock: () => Date
    },
  ) {}

  async execute(
    userId: string,
    tool: CreationTool,
    itemId: string,
    studioRead?: { reader: string; accountId: string },
    /** A pessoa baixando o que é dela (a rota do "Guardado na sua conta"). */
    owner?: { accountId: string; privileged: boolean },
  ): Promise<CreationDownloadTicket> {
    const record = await this.creations.get(userId, tool, itemId)
    if (tool === 'studio' && owner && !owner.privileged && !studioRead && this.consult && record)
      await this.assertConsult(userId, owner.accountId, record.createdAt)
    return projectCreationDownload(
      record,
      tool,
      itemId,
      legacyCreationLocation(userId, this.creations.audience),
      studioRead,
    )
  }

  /** Consultar (abrir e exportar) o projeto do Estúdio: o direito de agora ou até T + 90 dias. */
  private async assertConsult(userId: string, accountId: string, workCreatedAt: Date) {
    const consult = this.consult
    if (!consult) return
    const audience = this.creations.audience ?? 'kids'
    const now = consult.clock()
    try {
      await assertToolOwned(
        consult.accessCheck,
        accountId,
        'studio',
        false,
        now.getTime(),
        audience,
        audience === 'adult' ? undefined : userId,
      )
      return
    } catch (error) {
      if (!(error instanceof AccessDeniedError)) throw error
    }
    const window = await studioWindowOf(
      consult.sources,
      audience,
      userId,
      accountId,
      workCreatedAt,
      now,
    )
    if (window.state === 'closed') throw new AccessDeniedError(STUDIO_CONSULT_ENDED)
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
    validateCreationDelete(baseRevision, maxFormatVersion)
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
    return projectCreationDelete(
      result,
      tool,
      itemId,
      legacyCreationLocation(userId, this.creations.audience),
    )
  }
}

export function legacyCreationLocation(userId: string, audience: 'kids' | 'adult' = 'kids') {
  return { userId, audience, physicalKey: (key: string) => key }
}
