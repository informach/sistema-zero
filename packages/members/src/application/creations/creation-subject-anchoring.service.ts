import { ForbiddenError } from '@sistemazero/core/http'
import type {
  HistoryIdentityInspection,
  HistoryIdentityInspectionRequest,
  LearningSubject,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { StaffConversationRequest } from '@sistemazero/core/staff'
import { HistoryIdentitySourceUnavailableError } from '../../domain/conversations/history-identity-source'
import { StaffConversationAuthorityUnavailableError } from '../../domain/conversations/staff-conversation-authorization'
import {
  batchCreationAnchoringSubjects,
  CREATION_ANCHORING_VERSION,
  CreationAnchoringAuthUnavailableError,
  type CreationAnchoringCandidate,
  type CreationAnchoringOutcome,
  type CreationAnchoringPlanned,
  type CreationAnchoringPreview,
  CreationAnchoringPreviewSchema,
  type CreationAnchoringResult,
  type CreationAnchoringReviewReason,
  CreationAnchoringSettingsError,
  CreationAnchoringSourceClosedError,
  type CreationAnchoringStats,
  CreationAnchoringSubjectRefusedError,
  creationAnchoringModeRefusal,
  creationAnchoringOperationId,
  creationAnchoringSubjectId,
} from '../../domain/creations/creation-subject-anchoring'
import {
  JourneyHistoryIntegrityError,
  JourneyHistoryInventoryLimitError,
  JourneyHistoryReviewBusyError,
  JourneyHistoryReviewChangedError,
  JourneyHistoryReviewContext,
  JourneyHistoryReviewError,
  JourneyHistoryReviewFactsError,
  JourneyHistorySnapshotRefusedError,
  JourneyReviewApplySchema,
  type JourneyReviewCapturePolicy,
} from '../../domain/gamification/journey-history-review'
import { LearnerProfileConflictError } from '../../domain/learning/learner-profile.errors'
import { LearningEventDeliveryLifecycleUnavailableError } from '../../domain/learning/learning-event-lifecycle'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CreationSubjectAnchoringStore } from '../../domain/ports/creation-subject-anchoring.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'
import type { JourneyHistoryReviewRepository } from '../../domain/ports/journey-history-review.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'

type Actor = StaffConversationRequest['actor']
/** Decisão de 06/12: perfis arquivados convertidos (política própria e opt-in do lote V3). */
const V3_POLICY: JourneyReviewCapturePolicy = { archivedProfiles: 'convert' }
/** A janela do Auth tem até 2 s; sobra para a ida e a volta da inspeção. */
const WINDOW_USABLE_MS = 1700
const INITIAL_CHUNK = 8
const MIN_SUBJECT_BUDGET_MS = 150
/** Teto do tempo reservado a um sujeito: um sujeito lento não prende os pedaços seguintes em um. */
const MAX_SUBJECT_BUDGET_MS = 900
const MAX_CONSECUTIVE_SINGLE_FAILURES = 5
/** Folga entre a espera por trava e o `deadlock_timeout` do banco. */
const DEADLOCK_MARGIN_MS = 100

/**
 * O tempo reservado ao próximo sujeito: o mais lento recente, que decai pela metade a cada sujeito
 * (um pico não fica para sempre), com 25% de folga, entre 150 e 900 ms.
 */
export function nextCreationAnchoringBudget(recentSlowestMs: number, spentMs: number) {
  const recent = Math.max(spentMs, recentSlowestMs * 0.5)
  return {
    recent,
    budget: Math.min(MAX_SUBJECT_BUDGET_MS, Math.max(MIN_SUBJECT_BUDGET_MS, recent * 1.25)),
  }
}

type Classified =
  | { kind: 'transient' }
  | { kind: 'changed' }
  | { kind: 'busy' }
  | { kind: 'integrity' }
  | { kind: 'review'; reason: CreationAnchoringReviewReason }

/** Só os erros conhecidos viram estado; o resto sobe e para a rodada (o arquivo guarda o parcial). */
export function classifyCreationAnchoringError(error: unknown): Classified {
  if (error instanceof CreationAnchoringSourceClosedError) throw error
  // Depois da virada: só este sujeito (com linhas V1 em `canonical`) fica de fora; a rodada segue.
  if (error instanceof CreationAnchoringSubjectRefusedError)
    return { kind: 'review', reason: error.refusal }
  if (error instanceof JourneyHistoryReviewChangedError) return { kind: 'changed' }
  if (error instanceof JourneyHistoryReviewBusyError) return { kind: 'busy' }
  // O limite do inventário é do sujeito (fica de fora, a rodada segue). A corrupção para a rodada:
  // gravar mais recibos num registro que não confere o próprio hash esconderia o problema.
  if (error instanceof JourneyHistoryInventoryLimitError)
    return { kind: 'review', reason: 'inventory_limit' }
  if (error instanceof JourneyHistoryIntegrityError) return { kind: 'integrity' }
  if (error instanceof JourneyHistoryReviewFactsError)
    return { kind: 'review', reason: error.problem }
  if (error instanceof JourneyHistorySnapshotRefusedError)
    return { kind: 'review', reason: error.problem }
  if (error instanceof JourneyHistoryReviewError)
    return { kind: 'review', reason: 'review_refused' }
  if (error instanceof LearnerProfileConflictError)
    return { kind: 'review', reason: 'profile_conflict' }
  if (error instanceof ForbiddenError) return { kind: 'review', reason: 'adult_closed' }
  if (
    error instanceof HistoryIdentitySourceUnavailableError ||
    error instanceof LearningEventDeliveryLifecycleUnavailableError ||
    error instanceof StaffConversationAuthorityUnavailableError ||
    error instanceof LearningIdentityUnavailableError
  )
    return { kind: 'transient' }
  throw error
}

interface Deps {
  identities: HistoryIdentitySource
  lifecycle: LearningEventDeliveryLifecycleSource
  reviews: JourneyHistoryReviewRepository
  store: CreationSubjectAnchoringStore
  clock: () => Date
  /** Relógio monotônico das medidas (ms). */
  timer?: () => number
  sleep?: (ms: number) => Promise<void>
}

interface WindowedItem {
  subject: LearningSubject
  operationId: string
}

/**
 * Virada, lote V3. Seleciona os donos V1 sem origem `creations` e os sujeitos com histórico sem
 * âncora e sem V1 (depois da virada, 09/12/2026), confere cada um no Auth (uma inspeção por pedaço
 * que cabe na janela de 2 s, até 200 ids, e um ciclo de vida por sujeito, como exige o recibo) e
 * revisa pelo caminho da Jornada, uma transação por sujeito: `creations` mais os domínios da
 * Jornada sem origem. Nunca cria a linha canônica do perfil. Em `canonical`, só o sujeito sem
 * nenhuma linha V1 (a seleção pula o dono V1 e a transação confere de novo, sob as travas).
 */
export class CreationSubjectAnchoringService {
  private readonly timer: () => number
  private readonly sleep: (ms: number) => Promise<void>
  constructor(private readonly deps: Deps) {
    this.timer = deps.timer ?? (() => performance.now())
    this.sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)))
  }

  private async assertSource() {
    const state = await this.deps.store.sourceState()
    const refusal = creationAnchoringModeRefusal(state.mode, state.startedCuts)
    if (refusal) throw new CreationAnchoringSourceClosedError(refusal)
    return state
  }

  async preview(
    actor: Actor,
    input: { operation: string; environment: 'staging' | 'local' },
  ): Promise<CreationAnchoringPreview> {
    await this.assertSource()
    const selection = await this.deps.store.select()
    if (selection.sourceMode === null)
      throw new CreationAnchoringSourceClosedError('source_missing')
    const started = this.timer(),
      stats = this.emptyStats(),
      planned: CreationAnchoringPlanned[] = [],
      needsReview: CreationAnchoringPreview['needsReview'] = []
    const items = selection.candidates.map((candidate) => ({
      ...candidate,
      operationId: creationAnchoringOperationId(input.operation, candidate.subject),
    }))
    for (const batch of batchCreationAnchoringSubjects(items))
      await this.eachInWindow(
        actor,
        batch,
        stats,
        async (item, inspection, request, lastAttempt) => {
          const outcome = await this.previewOne(item, inspection, request, stats)
          if (outcome.kind === 'integrity') {
            needsReview.push({ subject: item.subject, reason: 'integrity_failure' })
            throw new JourneyHistoryIntegrityError()
          }
          if (outcome.kind === 'planned') planned.push(outcome.planned)
          else if (outcome.kind === 'review')
            needsReview.push({ subject: item.subject, reason: outcome.reason })
          else if (lastAttempt)
            needsReview.push({ subject: item.subject, reason: 'auth_unavailable' })
          else return 'retry'
          return 'done'
        },
        (item) => needsReview.push({ subject: item.subject, reason: 'auth_inspection_failed' }),
      )
    this.finishStats(stats, items.length, started)
    return CreationAnchoringPreviewSchema.parse({
      version: CREATION_ANCHORING_VERSION,
      kind: 'previa',
      operation: input.operation,
      environment: input.environment,
      database: selection.database,
      databaseFingerprint: selection.databaseFingerprint,
      takenAt: selection.takenAt,
      sourceMode: selection.sourceMode,
      policy: V3_POLICY,
      owners: selection.owners,
      historyOnly: selection.historyOnly,
      alreadyAnchored: selection.alreadyAnchored,
      skipped: selection.skipped,
      needsReview,
      batches: batchCreationAnchoringSubjects(planned),
      stats,
    })
  }

  private async previewOne(
    item: CreationAnchoringCandidate & WindowedItem,
    inspection: HistoryIdentityInspection,
    request: HistoryIdentityInspectionRequest,
    stats: CreationAnchoringStats,
  ): Promise<
    | { kind: 'planned'; planned: CreationAnchoringPlanned }
    | { kind: 'review'; reason: CreationAnchoringReviewReason }
    | { kind: 'integrity' }
    | { kind: 'transient' }
  > {
    const selection = {
      operationId: item.operationId,
      subject: item.subject,
      domains: item.domains,
    }
    try {
      const context = await this.capture(selection, inspection, request, stats)
      if (
        item.anchor &&
        (item.anchor.creatorAccountSnapshotId !== context.creatorAccountId ||
          item.anchor.authCreatedAtUTC6 !== context.authCreatedAtUTC6)
      )
        return { kind: 'review', reason: 'anchor_mismatch' }
      const preview = await this.deps.reviews.preview(context, selection, {
        labelInventoryFailures: true,
      })
      return {
        kind: 'planned',
        planned: { ...selection, expectedSnapshots: preview.expectedSnapshots },
      }
    } catch (error) {
      const classified = classifyCreationAnchoringError(error)
      if (classified.kind === 'review' || classified.kind === 'integrity') return classified
      // Na prévia nada trava: mudança e espera não acontecem; só a janela do Auth.
      return { kind: 'transient' }
    }
  }

  private async capture(
    item: {
      operationId: string
      subject: LearningSubject
      domains: CreationAnchoringPlanned['domains']
    },
    inspection: HistoryIdentityInspection,
    request: HistoryIdentityInspectionRequest,
    stats: CreationAnchoringStats,
  ) {
    const selection = {
      operationId: item.operationId,
      subject: item.subject,
      domains: item.domains,
    }
    const lifecycle = await this.deps.lifecycle.read({
      purpose: 'learning_event_delivery_lifecycle',
      operationId: selection.operationId,
      subjects: [selection.subject],
    })
    stats.lifecycleReads++
    return JourneyHistoryReviewContext.captureFromChunk({
      inspection,
      request,
      lifecycle,
      selection,
      clock: this.deps.clock,
      policy: V3_POLICY,
    })
  }

  /**
   * Aplica a prévia, lote a lote. `result` é preenchido enquanto anda: se a rodada parar no meio,
   * quem chama ainda grava o parcial. Repetir com a mesma prévia e a mesma operação devolve os já
   * aplicados como repetidos e continua o resto.
   */
  async apply(
    actor: Actor,
    previewInput: unknown,
    input: {
      operation: string
      environment: 'staging' | 'local'
      pauseMs: number
      lockTimeoutMs: number
      /**
       * Lote V7b-admin: o tempo desta chamada (a página da administração). Acabou entre dois
       * lotes: volta sem `finishedAt`, e repetir a mesma prévia com a mesma operação devolve os
       * aplicados como repetidos e continua o resto.
       */
      budgetMs?: number
    },
    result: CreationAnchoringResult,
  ): Promise<CreationAnchoringResult> {
    const started = this.timer(),
      stats = result.stats
    let subjects = 0
    try {
      const preview = CreationAnchoringPreviewSchema.parse(previewInput)
      if (preview.operation !== input.operation)
        throw new RangeError('A operação não é a da prévia. Nada foi feito.')
      const state = await this.assertSource()
      if (
        preview.environment !== input.environment ||
        state.databaseFingerprint !== preview.databaseFingerprint
      )
        throw new RangeError('A prévia é de outro ambiente ou de outro banco. Nada foi feito.')
      if (input.lockTimeoutMs + DEADLOCK_MARGIN_MS > state.deadlockTimeoutMs)
        throw new CreationAnchoringSettingsError(
          `A espera por trava precisa ficar abaixo de ${state.deadlockTimeoutMs - DEADLOCK_MARGIN_MS} ms (o deadlock_timeout do banco menos a folga). Nada foi feito.`,
        )
      let stopped = false
      for (const batch of preview.batches) {
        if (input.budgetMs && this.timer() - started >= input.budgetMs) {
          stopped = true
          break
        }
        subjects += batch.length
        await this.eachInWindow(
          actor,
          batch,
          stats,
          async (item, inspection, request, lastAttempt) => {
            const outcome = await this.applyOne(item, inspection, request, stats, input)
            if (outcome === 'integrity') {
              result.outcomes.push(this.outcome(item, 'needs_review', 'integrity_failure'))
              throw new JourneyHistoryIntegrityError()
            }
            if (outcome === 'transient') {
              if (!lastAttempt) return 'retry'
              result.outcomes.push(this.outcome(item, 'window_expired'))
            } else result.outcomes.push(outcome)
            if (input.pauseMs > 0) await this.sleep(input.pauseMs)
            return 'done'
          },
          (item) =>
            result.outcomes.push(this.outcome(item, 'needs_review', 'auth_inspection_failed')),
        )
      }
      if (!stopped) result.finishedAt = this.deps.clock().toISOString()
    } catch (error) {
      result.stoppedBy =
        error instanceof CreationAnchoringSourceClosedError ||
        error instanceof CreationAnchoringAuthUnavailableError ||
        error instanceof CreationAnchoringSettingsError ||
        error instanceof JourneyHistoryIntegrityError
          ? error.code
          : error instanceof RangeError
            ? 'preview_mismatch'
            : 'unexpected'
      throw error
    } finally {
      this.finishStats(stats, subjects, started)
    }
    return result
  }

  static emptyResult(input: {
    operation: string
    database: string
    previewSha256: string
    pauseMs: number
    lockTimeoutMs: number
    startedAt: string
  }): CreationAnchoringResult {
    return {
      version: CREATION_ANCHORING_VERSION,
      kind: 'resultado',
      ...input,
      finishedAt: null,
      stoppedBy: null,
      outcomes: [],
      stats: {
        subjects: 0,
        inspections: 0,
        inspectionSplits: 0,
        lifecycleReads: 0,
        elapsedMs: 0,
        subjectsPerMinute: 0,
      },
    }
  }

  static previewSha256(preview: CreationAnchoringPreview) {
    return sha256Hex(JSON.stringify(CreationAnchoringPreviewSchema.parse(preview)))
  }

  private outcome(
    item: CreationAnchoringPlanned,
    state: CreationAnchoringOutcome['state'],
    reason: CreationAnchoringReviewReason | null = null,
    timing: { transactionMs: number | null; shareHeldMs: number | null } = {
      transactionMs: null,
      shareHeldMs: null,
    },
  ): CreationAnchoringOutcome {
    return {
      subject: item.subject,
      operationId: item.operationId,
      domains: item.domains,
      state,
      reason,
      transactionMs: timing.transactionMs === null ? null : Math.round(timing.transactionMs),
      shareHeldMs: timing.shareHeldMs === null ? null : Math.round(timing.shareHeldMs),
    }
  }

  private async applyOne(
    item: CreationAnchoringPlanned,
    inspection: HistoryIdentityInspection,
    request: HistoryIdentityInspectionRequest,
    stats: CreationAnchoringStats,
    input: { lockTimeoutMs: number },
  ): Promise<CreationAnchoringOutcome | 'transient' | 'integrity'> {
    // Objeto, não `let`: a hora sai de dentro de um retorno da transação.
    const timing: { lockedAt: number | null } = { lockedAt: null }
    try {
      const context = await this.capture(item, inspection, request, stats)
      const command = JourneyReviewApplySchema.parse({
        operationId: item.operationId,
        subject: item.subject,
        domains: item.domains,
        confirmPreservedHistory: true,
        expectedSnapshots: item.expectedSnapshots,
      })
      const started = this.timer()
      const applied = await this.deps.reviews.apply(context, command, {
        labelInventoryFailures: true,
        learnerProfile: 'lock_if_present',
        lockTimeoutMs: input.lockTimeoutMs,
        beforeTableLock: (tx, before) => this.deps.store.assertSourceOn(tx, before, item.subject),
        onTablesLocked: () => {
          timing.lockedAt = this.timer()
        },
      })
      const ended = this.timer()
      return this.outcome(item, applied.state, null, {
        transactionMs: ended - started,
        shareHeldMs: timing.lockedAt === null ? null : ended - timing.lockedAt,
      })
    } catch (error) {
      const classified = classifyCreationAnchoringError(error)
      if (classified.kind === 'transient' || classified.kind === 'integrity') return classified.kind
      if (classified.kind === 'review') return this.outcome(item, 'needs_review', classified.reason)
      return this.outcome(item, classified.kind)
    }
  }

  /**
   * As janelas do Auth: uma inspeção por pedaço de ids (no máximo 200, o teto do Auth), do
   * tamanho que cabe em 2 s pelo tempo medido de cada sujeito. Quando a janela vai acabar, os
   * restantes são inspecionados de novo. Uma inspeção que falha inteira é dividida até um id; o id
   * que falha sozinho sai com motivo, e cinco seguidos param a rodada (o Auth está fora).
   * `visit` devolve `retry` só na primeira tentativa de um sujeito (a janela venceu no meio).
   */
  private async eachInWindow<T extends WindowedItem>(
    actor: Actor,
    items: readonly T[],
    stats: CreationAnchoringStats,
    visit: (
      item: T,
      inspection: HistoryIdentityInspection,
      request: HistoryIdentityInspectionRequest,
      lastAttempt: boolean,
    ) => Promise<'done' | 'retry'>,
    inspectionFailed: (item: T) => void,
  ) {
    let index = 0,
      chunk = Math.min(INITIAL_CHUNK, items.length),
      singleFailures = 0,
      averageMs = 0,
      recentSlowestMs = 0,
      budget = MIN_SUBJECT_BUDGET_MS
    const retried = new Set<number>()
    while (index < items.length) {
      const slice = items.slice(index, index + Math.max(1, chunk))
      const ids = [...new Set(slice.map((item) => creationAnchoringSubjectId(item.subject)))]
      const request: HistoryIdentityInspectionRequest = { actor, ids }
      let inspection: HistoryIdentityInspection
      try {
        inspection = await this.deps.identities.inspect(request)
        stats.inspections++
      } catch {
        stats.inspections++
        const first = slice[0]
        if (slice.length > 1 || !first) {
          stats.inspectionSplits++
          chunk = Math.max(1, Math.floor(slice.length / 2))
          continue
        }
        inspectionFailed(first)
        index++
        singleFailures++
        if (singleFailures >= MAX_CONSECUTIVE_SINGLE_FAILURES)
          throw new CreationAnchoringAuthUnavailableError()
        chunk = this.chunkFor(averageMs, items.length - index)
        continue
      }
      singleFailures = 0
      const windowEnd = Date.parse(inspection.operator.validUntil)
      let processed = 0
      for (const item of slice) {
        if (processed > 0 && this.deps.clock().getTime() + budget > windowEnd) break
        const startedAt = this.timer()
        const outcome = await visit(item, inspection, request, retried.has(index))
        const spent = this.timer() - startedAt
        averageMs = averageMs ? averageMs * 0.7 + spent * 0.3 : spent
        const next = nextCreationAnchoringBudget(recentSlowestMs, spent)
        recentSlowestMs = next.recent
        budget = next.budget
        if (outcome === 'retry') {
          retried.add(index)
          break
        }
        index++
        processed++
      }
      chunk = this.chunkFor(averageMs, items.length - index)
    }
  }

  private chunkFor(averageMs: number, remaining: number) {
    const fits = averageMs > 0 ? Math.floor(WINDOW_USABLE_MS / averageMs) : INITIAL_CHUNK
    return Math.max(1, Math.min(200, remaining, fits))
  }

  private emptyStats(): CreationAnchoringStats {
    return {
      subjects: 0,
      inspections: 0,
      inspectionSplits: 0,
      lifecycleReads: 0,
      elapsedMs: 0,
      subjectsPerMinute: 0,
    }
  }
  private finishStats(stats: CreationAnchoringStats, subjects: number, started: number) {
    stats.subjects = subjects
    stats.elapsedMs = Math.round(this.timer() - started)
    stats.subjectsPerMinute =
      stats.elapsedMs > 0 ? Math.round((subjects * 60000) / stats.elapsedMs) : 0
  }
}
