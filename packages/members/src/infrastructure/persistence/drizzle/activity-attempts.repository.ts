import type {
  ActivityAttemptCard,
  ActivityAttemptState,
  ActivityCompletionPolicy,
  CompletionMode,
  SharedLearningSessionCursor,
  SharedLearningSessionPageQuery,
} from '@sistemazero/core/activity-attempts'
import {
  ActivityAttemptStateSchema,
  RECENT_ACTIVITY_ATTEMPTS_LIMIT,
  SharedLearningSessionCursorSchema,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import type { ActivityOrigin } from '@sistemazero/core/learning-context'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, asc, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import type { JourneyCourseLease } from '../../../application/journey-executions/journey-course-authority'
import type { AccessSelection } from '../../../domain/access-rights/access-facts'
import type { OriginalWorkStart } from '../../../domain/access-rights/work-start'
import { CurrentActivityGuardian } from '../../../domain/activity-attempts/activity-guardian-context'
import type { CurrentActivityLearner } from '../../../domain/activity-attempts/activity-operation-context'
import { attemptErrors } from '../../../domain/activity-attempts/attempt'
import type { ActivityInteractionPayload } from '../../../domain/activity-attempts/interactive-response'
import { DemoOpenTiming } from '../../../domain/activity-demos/open-timing'
import {
  ActivityAccessDeniedError,
  ActivityRevisionWithdrawnError,
} from '../../../domain/activity-library/errors'
import { activityCompletionEvents } from '../../../domain/gamification/track-rewards'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { readAccessGrantEvidence } from './access-rights.repository'
import type { DrizzleActivityLibraryRepository } from './activity-library.repository'
import { lockActivityExecution } from './activity-revision-execution-lock'
import { insertActivityWorkStart } from './activity-work-start'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
import { awardLearningEvents } from './learning-award'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  activityAttemptOperations,
  activityAttempts,
  activityRevisions,
  attemptProjectRevisions,
  journeyExecutions,
  participationEvidence,
  sharedLearningParticipants,
  sharedLearningSessions,
} from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type AttemptRow = typeof activityAttempts.$inferSelect
type RevisionRow = typeof attemptProjectRevisions.$inferSelect
type EvidenceRow = typeof participationEvidence.$inferSelect

const OPEN_STATES: readonly ActivityAttemptState[] = [
  'created',
  'in_progress',
  'paused',
  'ready_for_review',
]
const EVIDENCE_LIMIT = 2_000

export type AttemptRecord = Readonly<{
  id: string
  profileId: string
  /** E5: nulos só na tentativa da escola (`institution_assignment`), feita pelo crachá. */
  creatorAccountId: string | null
  familyId: string | null
  libraryId: string
  activityId: string
  revisionId: string
  variantId: string
  origin: ActivityOrigin
  libraryLicenseId: string
  policy: ActivityCompletionPolicy
  state: ActivityAttemptState
  version: number
  completedAt: Date | null
  completionMode: CompletionMode | null
  closedReason: string | null
  predecessorAttemptId: string | null
  sharedSessionId: string | null
  startedAt: Date
  updatedAt: Date
}>
export type NewAttempt = Omit<AttemptRecord, 'version' | 'updatedAt'>

export type ProjectOwner =
  | Readonly<{ kind: 'attempt'; attemptId: string }>
  | Readonly<{ kind: 'shared'; sharedSessionId: string }>
export const ownerIdOf = (owner: ProjectOwner) =>
  owner.kind === 'attempt' ? owner.attemptId : owner.sharedSessionId

export type ProjectRevisionRecord = Readonly<{
  id: string
  stepId: string
  revision: number
  sha256: string
  bytes: number
  storageKey: string
  writerProfileId: string
  createdAt: Date
}>
export type EvidenceRecord = Readonly<{
  id: string
  attemptId: string
  kind: 'project_check' | 'participation' | 'confirmation' | 'interactive_response'
  stepId: string
  criterionId: string | null
  projectRevision: number | null
  projectSha256: string | null
  result: string
  source: string
  actorId: string
  withSupport: boolean
  statement: string | null
  /** Ausente nas evidências anteriores aos formatos interativos. */
  interactionPayload?: ActivityInteractionPayload | null
  recordedAt: Date
}>
export type NewEvidence = Omit<EvidenceRecord, 'recordedAt'> &
  Readonly<{ operationId: string; evaluatorRelease: string | null }>

export type SharedParticipantRecord = Readonly<{
  profileId: string
  position: number
  attemptId: string | null
  status: 'invited' | 'active' | 'withdrawn'
  authorizationVersion: number
}>
export type SharedSessionRecord = Readonly<{
  id: string
  familyId: string | null
  createdByAccountId: string
  libraryId: string
  activityId: string
  revisionId: string
  variantId: string
  state: 'open' | 'closed'
  operatorProfileId: string | null
  version: number
  createdAt: Date
  participants: readonly SharedParticipantRecord[]
}>

export type JourneyExecutionRecord = Readonly<{
  id: string
  profileId: string
  courseId: string
  origin: Record<string, unknown>
  coursePublicationRevisionId: string
  manifest: readonly Record<string, unknown>[]
  version: number
  createdAt: Date
}>

// O título pertence à revisão da tentativa, mesmo que já exista outra publicada.
// A coluna é gravada junto com o conteúdo na publicação. O cartão não usa o JSON da aula.
const cardColumns = {
  attemptId: activityAttempts.id,
  activityId: activityAttempts.activityId,
  libraryId: activityAttempts.libraryId,
  activityTitle: activityRevisions.title,
  state: activityAttempts.state,
  sharedSessionId: activityAttempts.sharedSessionId,
  updatedAt: activityAttempts.updatedAt,
}

function toCard(
  row: Omit<ActivityAttemptCard, 'state' | 'updatedAt'> & { state: string; updatedAt: Date },
): ActivityAttemptCard {
  return {
    ...row,
    state: ActivityAttemptStateSchema.parse(row.state),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function toAttempt(row: AttemptRow): AttemptRecord {
  return {
    id: row.id,
    profileId: row.profileId,
    creatorAccountId: row.creatorAccountId,
    familyId: row.familyId,
    libraryId: row.libraryId,
    activityId: row.activityId,
    revisionId: row.revisionId,
    variantId: row.variantId,
    origin: row.origin as unknown as ActivityOrigin,
    libraryLicenseId: row.libraryLicenseId,
    policy: row.policy as unknown as ActivityCompletionPolicy,
    state: row.state as ActivityAttemptState,
    version: row.version,
    completedAt: row.completedAt,
    completionMode: row.completionMode as CompletionMode | null,
    closedReason: row.closedReason,
    predecessorAttemptId: row.predecessorAttemptId,
    sharedSessionId: row.sharedSessionId,
    startedAt: row.startedAt,
    updatedAt: row.updatedAt,
  }
}
const toRevision = (row: RevisionRow): ProjectRevisionRecord => ({
  id: row.id,
  stepId: row.stepId,
  revision: row.revision,
  sha256: row.sha256,
  bytes: row.bytes,
  storageKey: row.storageKey,
  writerProfileId: row.writerProfileId,
  createdAt: row.createdAt,
})
const toEvidence = (row: EvidenceRow): EvidenceRecord => ({
  id: row.id,
  attemptId: row.attemptId,
  kind: row.kind as EvidenceRecord['kind'],
  stepId: row.stepId,
  criterionId: row.criterionId,
  projectRevision: row.projectRevision,
  projectSha256: row.projectSha256,
  result: row.result,
  source: row.source,
  actorId: row.actorId,
  withSupport: row.withSupport,
  statement: row.statement,
  interactionPayload: row.interactionPayload,
  recordedAt: row.recordedAt,
})

/**
 * Persistência da P1-11. Cada comando roda dentro de `inOperation`: o registro da operação nasce
 * primeiro na transação (o segundo pedido igual espera e devolve a mesma resposta), e as trocas
 * de estado conferem a versão esperada. Nenhuma chamada externa acontece com a transação aberta.
 */
export class DrizzleActivityAttemptRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  private readonly budgets = new WeakMap<Tx | Database, () => Promise<void>>()
  /** A identidade de quem aprende na transação dela (o prêmio da conclusão, G2). */
  private readonly learners = new WeakMap<Tx, LearningStorageIdentity>()

  /**
   * Trilhas por faixa (G2): a atividade concluída rende XP e moedas como uma aula, na MESMA
   * transação da conclusão (o dono, os locks e o orçamento da criança). O award também detecta a
   * trilha completa e o desafio. Só na transação aberta por `inLearnerOperation`.
   */
  async awardCompletion(tx: Tx, activityId: string, at: Date) {
    const identity = this.learners.get(tx)
    if (!identity) throw new LearningIdentityUnavailableError()
    return awardLearningEvents(tx, identity, activityCompletionEvents(activityId), at, () =>
      this.beforeSql(tx),
    )
  }
  private async beforeSql(tx: Tx | Database) {
    await this.budgets.get(tx)?.()
  }

  async inLearnerOperation<T extends Record<string, unknown>>(
    learner: CurrentActivityLearner,
    library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>,
    target: Readonly<{ revisionId: string; requireCurrent: boolean; attemptId?: string }>,
    operation: Readonly<{
      actorId: string
      operationId: string
      kind: string
      requestHash: string
    }>,
    now: Date,
    /** `beforeSql`: o orçamento da transação da criança (a licença do arquivo o usa, F2). */
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    if (operation.actorId !== learner.profileId) throw attemptErrors.notFound()
    return this.inLearnerTransaction(learner, async (tx, beforeSql) => {
      const pinned = await lockActivityExecution(tx, library, target.revisionId, beforeSql)
      if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
      if (target.requireCurrent && (!pinned.revision.current || pinned.revision.withdrawal))
        throw new ActivityAccessDeniedError()
      if (target.attemptId) {
        const attempt = await this.findAttempt(target.attemptId, tx)
        if (
          !attempt ||
          attempt.profileId !== learner.profileId ||
          attempt.revisionId !== target.revisionId
        )
          throw attemptErrors.notFound()
        if (attempt.sharedSessionId) await this.lockSession(tx, attempt.sharedSessionId)
        await this.lockAttempt(tx, attempt.id)
      }
      return this.operationInTransaction(tx, operation, now, (inner) =>
        work(inner, () => this.beforeSql(inner)),
      )
    })
  }

  private inLearnerTransaction<T>(
    learner: CurrentActivityLearner,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    learner.assertCurrent()
    return withPrivateLearningStorage(() =>
      withLearningStorageWrite(
        this.db,
        learner.storage,
        this.clock,
        async (tx, identity, _at, budget) => {
          const beforeSql = async () => {
            learner.assertCurrent()
            await budget(learner.validUntil)
            learner.assertCurrent()
          }
          this.budgets.set(tx, beforeSql)
          this.learners.set(tx, identity)
          try {
            const result = await work(tx, beforeSql)
            await beforeSql()
            return result
          } finally {
            this.budgets.delete(tx)
            this.learners.delete(tx)
          }
        },
      ),
    )
  }

  /** System protection is still scoped to the real Study owner and original deadline. */
  blockWithdrawnAttempt(
    learner: CurrentActivityLearner,
    library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>,
    attempt: AttemptRecord,
    now: Date,
  ) {
    return this.inLearnerTransaction(learner, async (tx, beforeSql) => {
      const pinned = await lockActivityExecution(tx, library, attempt.revisionId, beforeSql)
      if (attempt.profileId !== learner.profileId) throw attemptErrors.notFound()
      if (pinned.revision.withdrawal?.blocksExecution) {
        await beforeSql()
        await tx
          .update(activityAttempts)
          .set({
            state: 'blocked_by_policy',
            closedReason: 'revision_withdrawn',
            version: sql`${activityAttempts.version} + 1`,
            updatedAt: now,
          })
          .where(
            and(
              eq(activityAttempts.id, attempt.id),
              eq(activityAttempts.profileId, learner.profileId),
              inArray(activityAttempts.state, [...OPEN_STATES]),
            ),
          )
      }
    })
  }

  async openForLearner(learner: CurrentActivityLearner, activityId: string) {
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        learner.storage,
        this.clock,
        async (tx, _identity, budget) => {
          learner.assertCurrent()
          await budget(learner.validUntil)
          const attempt = await this.findOpenSolo(learner.profileId, activityId, tx)
          learner.assertCurrent()
          return attempt
        },
      ),
    )
  }

  /** A aberta primeiro; depois a última entrega de cada forma, da mais nova para a mais antiga. */
  async historyForLearner(
    learner: CurrentActivityLearner,
    activityId: string,
  ): Promise<readonly AttemptRecord[]> {
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        learner.storage,
        this.clock,
        async (tx, _identity, budget) => {
          learner.assertCurrent()
          await budget(learner.validUntil)
          const open = await this.findOpenSolo(learner.profileId, activityId, tx)
          await budget(learner.validUntil)
          const a = activityAttempts
          const delivered = await tx
            .selectDistinctOn([a.variantId])
            .from(a)
            .where(
              and(
                eq(a.profileId, learner.profileId),
                eq(a.activityId, activityId),
                isNull(a.sharedSessionId),
                eq(a.state, 'completed'),
              ),
            )
            .orderBy(a.variantId, desc(a.completedAt), asc(a.id))
          learner.assertCurrent()
          return [
            ...(open ? [open] : []),
            ...delivered
              .map(toAttempt)
              .sort((x, y) => (y.completedAt?.getTime() ?? 0) - (x.completedAt?.getTime() ?? 0)),
          ]
        },
      ),
    )
  }

  async inLearnerRead<T>(
    learner: CurrentActivityLearner,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ): Promise<T> {
    learner.assertCurrent()
    const result = await withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        learner.storage,
        this.clock,
        async (tx, _identity, budget) => {
          const beforeSql = async () => {
            learner.assertCurrent()
            await budget(learner.validUntil)
            learner.assertCurrent()
          }
          const response = await work(tx, beforeSql)
          await beforeSql()
          return response
        },
      ),
    )
    learner.assertCurrent()
    return result
  }

  async workStartEvidence(learner: CurrentActivityLearner, selection: AccessSelection) {
    learner.assertCurrent()
    if (
      selection.profileId !== learner.profileId ||
      selection.resource.kind !== 'activity_library' ||
      selection.action !== 'start'
    )
      throw attemptErrors.operation()
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        learner.storage,
        this.clock,
        async (tx, _identity, budget) => {
          const beforeSql = async () => {
            learner.assertCurrent()
            await budget(learner.validUntil)
            learner.assertCurrent()
          }
          const facts = await readAccessGrantEvidence(tx, selection, beforeSql)
          learner.assertCurrent()
          return facts
        },
      ),
    )
  }

  async insertOriginalWorkStart(tx: Tx, original: OriginalWorkStart, profileId: string) {
    const budget = this.budgets.get(tx)
    if (!budget) throw attemptErrors.operation()
    await insertActivityWorkStart(tx, original, profileId, budget)
  }

  /** Guardian purpose and coverage remain adult capabilities; no synthetic learner context. */
  private guardianBudget(
    tx: Tx,
    guardian: CurrentActivityGuardian,
    reuse: boolean,
    capturePid?: (pid: number) => void,
  ) {
    let installed = 0
    const timing = DemoOpenTiming.of(guardian)
    return async () => {
      timing?.mark('timeout')
      const remaining = Math.max(
        1,
        Math.floor(Date.parse(guardian.validUntil) - guardian.assertCurrent()),
      )
      // SET LOCAL vale até o fim desta transação. Nas leituras e na primeira abertura, reservar
      // até 5% do prazo para os comandos seguintes. Ainda conferimos a prova antes
      // de CADA comando e reduzimos os limites assim que ultrapassariam o saldo.
      if (!reuse || installed === 0 || installed > remaining) {
        const limit = reuse ? remaining - Math.floor(remaining / 20) : remaining
        const [row] =
          await tx.execute(sql`select set_config('statement_timeout', ${`${limit}ms`}, true),
          set_config('lock_timeout', ${`${limit}ms`}, true)${capturePid ? sql`, pg_backend_pid() as backend` : sql``}`)
        if (typeof row?.backend === 'number') capturePid?.(row.backend)
        installed = limit
      }
      timing?.mark('work')
      guardian.assertCurrent()
    }
  }

  async inGuardianRead<T>(
    guardian: CurrentActivityGuardian,
    profileId: string,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
    scope?: 'demo',
  ): Promise<T> {
    if (!(guardian instanceof CurrentActivityGuardian)) throw new ParentAuthorityUnavailableError()
    guardian.assertProfiles([profileId])
    const timing = DemoOpenTiming.of(guardian)
    timing?.mark('pool')
    return withPrivateLearningStorage(async () => {
      try {
        const result = await this.db.transaction(
          async (tx) => {
            const beforeSql = this.guardianBudget(tx, guardian, scope === 'demo')
            await beforeSql()
            const response = await work(tx, beforeSql)
            await beforeSql()
            timing?.mark('commit')
            return response
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        timing?.mark('app')
        guardian.assertCurrent()
        return result
      } catch (cause) {
        if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
        throw cause
      }
    })
  }

  private samplingCommit = false

  /** Staging: uma amostra apenas se o COMMIT desta abertura demorar. Nunca
   * aguardar a sonda, expor o pid ou inferir uma causa se a sessão já terminou. */
  private observeCommit(timing: DemoOpenTiming, backend: number) {
    if (this.samplingCommit) return
    let finished = false
    const timer = setTimeout(async () => {
      if (this.samplingCommit || finished) return
      this.samplingCommit = true
      try {
        const [row] = await this.db.execute(sql`
          select case
            when wait_event = 'SyncRep' then 'replication'
            when wait_event like 'WAL%' then 'wal'
            when wait_event_type = 'Lock' then 'lock'
            when wait_event_type = 'IO' then 'io'
            else 'other' end as phase
          from pg_stat_activity
          where pid = ${backend} and datname = current_database() and usename = current_user
            and state = 'active' and lower(trim(query)) in ('commit','commit;')`)
        if (!finished && typeof row?.phase === 'string') timing.commitWait = row.phase
      } catch {
        // A indisponibilidade da amostra não muda o resultado da operação.
      } finally {
        this.samplingCommit = false
      }
    }, 180)
    return () => {
      finished = true
      clearTimeout(timer)
    }
  }

  async inGuardianOperation<T extends Record<string, unknown>>(
    guardian: CurrentActivityGuardian,
    library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>,
    target: Readonly<{
      revisionId: string
      profileIds: readonly string[]
      proposedDemoId?: string
    }>,
    operation: Readonly<{
      actorId: string
      operationId: string
      kind:
        | 'shared.create'
        | 'shared.withdraw'
        | 'suggestion.create'
        | 'suggestion.withdraw'
        | 'demo.open'
        | 'demo.project'
        | 'demo.project-key'
        | 'demo.reopen'
      requestHash: string
    }>,
    now: Date,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    guardian.assertProfiles(target.profileIds)
    if (operation.actorId !== guardian.actor.userId) throw attemptErrors.sharedNotFound()
    const timing = DemoOpenTiming.of(guardian)
    timing?.mark('pool')
    let stopSample: (() => void) | undefined
    return withPrivateLearningStorage(() =>
      this.db
        .transaction(async (tx) => {
          let backend: number | undefined
          const opening = operation.kind === 'demo.open'
          const beforeSql = this.guardianBudget(
            tx,
            guardian,
            opening,
            opening && timing
              ? (pid) => {
                  backend = pid
                }
              : undefined,
          )
          this.budgets.set(tx, beforeSql)
          try {
            // A demo belongs to the adult, unlike the child's shared work or suggestion.
            // Match account removal's native lock order, then check its durable terminal fence.
            if (
              operation.kind === 'demo.open' ||
              operation.kind === 'demo.project' ||
              operation.kind === 'demo.project-key' ||
              operation.kind === 'demo.reopen'
            ) {
              const accountId = guardian.actor.userId
              await beforeSql()
              await tx.execute(
                sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`},0))`,
              )
              await beforeSql()
              await tx.execute(
                sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${accountId}`},0))`,
              )
              await beforeSql()
              await assertAdultNamespaceOpen(tx, accountId)
            }
            const pinned = await lockActivityExecution(tx, library, target.revisionId, beforeSql)
            if (
              operation.kind === 'shared.create' ||
              operation.kind === 'suggestion.create' ||
              operation.kind === 'demo.open'
            ) {
              if (pinned.revision.withdrawal?.blocksExecution)
                throw new ActivityRevisionWithdrawnError()
              if (!pinned.revision.current || pinned.revision.withdrawal)
                throw new ActivityAccessDeniedError()
            }
            if (
              (operation.kind === 'demo.project' ||
                operation.kind === 'demo.project-key' ||
                operation.kind === 'demo.reopen') &&
              pinned.revision.withdrawal?.blocksExecution
            )
              throw new ActivityRevisionWithdrawnError()
            const result = await this.operationInTransaction(
              tx,
              operation,
              now,
              (inner) => work(inner, beforeSql),
              operation.kind === 'demo.open' ? target.proposedDemoId : undefined,
            )
            await beforeSql()
            await tx.execute(sql`set constraints all immediate`)
            await beforeSql()
            if (timing && backend && !result.replayed)
              stopSample = this.observeCommit(timing, backend)
            timing?.mark('commit')
            return result
          } finally {
            this.budgets.delete(tx)
          }
        })
        .finally(() => stopSample?.())
        .then((result) => {
          timing?.mark('app')
          guardian.assertCurrent()
          return result
        })
        .catch((cause: unknown) => {
          if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
          throw cause
        }),
    )
  }

  async inOperation<T extends Record<string, unknown>>(
    operation: Readonly<{
      actorId: string
      operationId: string
      kind: string
      requestHash: string
    }>,
    now: Date,
    work: (tx: Tx) => Promise<T>,
  ): Promise<Readonly<{ response: Record<string, unknown>; replayed: boolean }>> {
    return this.db.transaction((tx) => this.operationInTransaction(tx, operation, now, work))
  }

  private async operationInTransaction<T extends Record<string, unknown>>(
    tx: Tx,
    operation: Readonly<{
      actorId: string
      operationId: string
      kind: string
      requestHash: string
    }>,
    now: Date,
    work: (tx: Tx) => Promise<T>,
    proposedDemoId?: string,
  ): Promise<Readonly<{ response: Record<string, unknown>; replayed: boolean }>> {
    // O id já é conhecido ao reservar a operação. O recibo e o início ficam
    // invisíveis até o mesmo COMMIT. Em conflito vale o id realmente aberto.
    const initial = proposedDemoId ? { demoId: proposedDemoId } : {}
    await this.beforeSql(tx)
    const [claimed] = await tx
      .insert(activityAttemptOperations)
      .values({ ...operation, response: initial, createdAt: now })
      .onConflictDoNothing()
      .returning({ operationId: activityAttemptOperations.operationId })
    if (!claimed) {
      await this.beforeSql(tx)
      const [existing] = await tx
        .select()
        .from(activityAttemptOperations)
        .where(
          and(
            eq(activityAttemptOperations.actorId, operation.actorId),
            eq(activityAttemptOperations.operationId, operation.operationId),
          ),
        )
        .limit(1)
      if (
        !existing ||
        existing.kind !== operation.kind ||
        existing.requestHash !== operation.requestHash
      )
        throw attemptErrors.operation()
      return { response: existing.response, replayed: true }
    }
    const response = await work(tx)
    if (proposedDemoId && response.demoId === proposedDemoId && Object.keys(response).length === 1)
      return { response, replayed: false }
    await this.beforeSql(tx)
    await tx
      .update(activityAttemptOperations)
      .set({ response })
      .where(
        and(
          eq(activityAttemptOperations.actorId, operation.actorId),
          eq(activityAttemptOperations.operationId, operation.operationId),
        ),
      )
    return { response, replayed: false }
  }

  async findAttempt(id: string, tx: Tx | Database = this.db): Promise<AttemptRecord | null> {
    await this.beforeSql(tx)
    const [row] = await tx
      .select()
      .from(activityAttempts)
      .where(eq(activityAttempts.id, id))
      .limit(1)
    return row ? toAttempt(row) : null
  }

  async findOpenSolo(
    profileId: string,
    activityId: string,
    tx: Tx | Database = this.db,
  ): Promise<AttemptRecord | null> {
    await this.beforeSql(tx)
    const [row] = await tx
      .select()
      .from(activityAttempts)
      .where(
        and(
          eq(activityAttempts.profileId, profileId),
          eq(activityAttempts.activityId, activityId),
          sql`${activityAttempts.sharedSessionId} is null`,
          inArray(activityAttempts.state, [...OPEN_STATES]),
        ),
      )
      .limit(1)
    return row ? toAttempt(row) : null
  }

  async suggestionAttemptFacts(
    profileId: string,
    activityIds: readonly string[],
    tx: Tx,
    beforeSql: () => Promise<void>,
  ) {
    if (activityIds.length > 20) throw attemptErrors.operation()
    const ids = [...new Set(activityIds)]
    if (ids.length === 0)
      return new Map<
        string,
        {
          states: ActivityAttemptState[]
          latest: { attemptId: string; state: ActivityAttemptState }
        }
      >()
    const selection = and(
      eq(activityAttempts.profileId, profileId),
      inArray(activityAttempts.activityId, ids),
    )
    await beforeSql()
    const states = await tx
      .select({
        activityId: activityAttempts.activityId,
        states: sql<string[]>`array_agg(distinct ${activityAttempts.state})`,
      })
      .from(activityAttempts)
      .where(selection)
      .groupBy(activityAttempts.activityId)
    await beforeSql()
    const latest = await tx
      .selectDistinctOn([activityAttempts.activityId], {
        activityId: activityAttempts.activityId,
        attemptId: activityAttempts.id,
        state: activityAttempts.state,
      })
      .from(activityAttempts)
      .where(selection)
      .orderBy(
        activityAttempts.activityId,
        desc(activityAttempts.updatedAt),
        asc(activityAttempts.id),
      )
    return new Map(
      states.map((row) => {
        const last = latest.find((item) => item.activityId === row.activityId)
        if (!last) throw attemptErrors.version()
        return [
          row.activityId,
          {
            states: row.states.map((state) => ActivityAttemptStateSchema.parse(state)),
            latest: {
              attemptId: last.attemptId,
              state: ActivityAttemptStateSchema.parse(last.state),
            },
          },
        ] as const
      }),
    )
  }

  /** O mapa conserva a conclusão mesmo quando a criança recomeça o jogo. */
  async libraryProgress(
    profileId: string,
    libraryId: string,
  ): Promise<readonly ActivityAttemptCard[]> {
    const a = activityAttempts
    const rows = await this.db
      .selectDistinctOn([a.activityId, a.state], cardColumns)
      .from(a)
      .innerJoin(activityRevisions, eq(activityRevisions.id, a.revisionId))
      .where(
        and(
          eq(a.profileId, profileId),
          eq(a.libraryId, libraryId),
          isNull(a.sharedSessionId),
          inArray(a.state, [...OPEN_STATES, 'completed', 'closed_pending_validation']),
        ),
      )
      .orderBy(a.activityId, a.state, desc(a.updatedAt), asc(a.id))
    return rows.map(toCard)
  }

  async recentAttemptCards(profileId: string): Promise<readonly ActivityAttemptCard[]> {
    const a = activityAttempts
    const rows = await this.db
      .select(cardColumns)
      .from(a)
      .innerJoin(activityRevisions, eq(activityRevisions.id, a.revisionId))
      .where(eq(a.profileId, profileId))
      .orderBy(desc(a.updatedAt), asc(a.id))
      .limit(RECENT_ACTIVITY_ATTEMPTS_LIMIT)
    return rows.map(toCard)
  }

  /**
   * Lote K (Sistema Zero Escola): a tentativa da escola no tablet, sem conta nem família (o CHECK
   * `activity_attempts_owner_check` só deixa na origem `institution_assignment`). Numa transação: a
   * aberta do perfil nesta atividade volta como está (`created: false`); senão grava. Duas ao mesmo
   * tempo caem no único `activity_attempts_open_solo_uq` e a segunda relê a que venceu.
   */
  async startSchoolAttempt(
    attempt: NewAttempt & {
      origin: Extract<ActivityOrigin, { kind: 'institution_assignment' }>
      familyId: null
      creatorAccountId: null
    },
  ): Promise<Readonly<{ attempt: AttemptRecord; created: boolean }>> {
    return this.db.transaction(async (tx) => {
      const open = await this.findOpenSolo(attempt.profileId, attempt.activityId, tx)
      if (open) return { attempt: open, created: false }
      const inserted = await this.insertAttempt(tx, attempt)
      if (inserted) return { attempt: inserted, created: true }
      const raced = await this.findOpenSolo(attempt.profileId, attempt.activityId, tx)
      if (raced) return { attempt: raced, created: false }
      throw attemptErrors.version()
    })
  }

  /** Insere a tentativa; corrida com outra aberta (índice único) devolve `null`, nunca 500. */
  async insertAttempt(tx: Tx, attempt: NewAttempt): Promise<AttemptRecord | null> {
    await this.beforeSql(tx)
    const [row] = await tx
      .insert(activityAttempts)
      .values({
        ...attempt,
        ...(attempt.origin.kind !== 'institution_assignment'
          ? await institutionalProfileOriginOn(tx, attempt.profileId, attempt.creatorAccountId)
          : {}),
        originKind: attempt.origin.kind,
        origin: attempt.origin as unknown as Record<string, unknown>,
        policy: attempt.policy as unknown as Record<string, unknown>,
        version: 1,
        updatedAt: attempt.startedAt,
      })
      .onConflictDoNothing()
      .returning()
    return row ? toAttempt(row) : null
  }

  /**
   * Troca de estado com a versão esperada e um conjunto de estados de partida. Sem linha: 404,
   * versão diferente: 409 de versão, estado fora do permitido: 409 de encerrada.
   */
  async casAttempt(
    tx: Tx,
    id: string,
    expectedVersion: number,
    from: readonly ActivityAttemptState[],
    set: Partial<Pick<AttemptRow, 'state' | 'completedAt' | 'completionMode' | 'closedReason'>>,
    now: Date,
  ): Promise<AttemptRecord> {
    await this.beforeSql(tx)
    const [row] = await tx
      .update(activityAttempts)
      .set({ ...set, version: sql`${activityAttempts.version} + 1`, updatedAt: now })
      .where(
        and(
          eq(activityAttempts.id, id),
          eq(activityAttempts.version, expectedVersion),
          inArray(activityAttempts.state, [...from]),
        ),
      )
      .returning()
    if (row) return toAttempt(row)
    const current = await this.findAttempt(id, tx)
    if (!current) throw attemptErrors.notFound()
    if (current.version !== expectedVersion) throw attemptErrors.version()
    throw attemptErrors.closed()
  }

  /** A tentativa já tem sucessora? (recomeçar só a partir da mais recente da linhagem) */
  async hasSuccessor(tx: Tx, id: string) {
    await this.beforeSql(tx)
    const [row] = await tx
      .select({ id: activityAttempts.id })
      .from(activityAttempts)
      .where(eq(activityAttempts.predecessorAttemptId, id))
      .limit(1)
    return Boolean(row)
  }

  /** Retirada por segurança: a tentativa aberta para, preservada (ação do sistema). */
  async blockAttempt(id: string, now: Date) {
    await this.db
      .update(activityAttempts)
      .set({
        state: 'blocked_by_policy',
        closedReason: 'revision_withdrawn',
        version: sql`${activityAttempts.version} + 1`,
        updatedAt: now,
      })
      .where(and(eq(activityAttempts.id, id), inArray(activityAttempts.state, [...OPEN_STATES])))
  }

  /** Criança retirada da dupla pelo responsável: a tentativa dela para, preservada. */
  async abandonForWithdrawal(tx: Tx, id: string, now: Date) {
    await this.beforeSql(tx)
    await tx
      .update(activityAttempts)
      .set({
        state: 'abandoned',
        closedReason: 'withdrawn_from_pair',
        version: sql`${activityAttempts.version} + 1`,
        updatedAt: now,
      })
      .where(and(eq(activityAttempts.id, id), inArray(activityAttempts.state, [...OPEN_STATES])))
  }

  /** Marca trabalho sem mexer na versão (salvar e declarar não disputam com as abas). */
  async touchWorking(tx: Tx, id: string, now: Date) {
    await this.beforeSql(tx)
    const [row] = await tx
      .update(activityAttempts)
      .set({
        state: sql`case when ${activityAttempts.state} in ('created', 'paused') then 'in_progress' else ${activityAttempts.state} end`,
        updatedAt: now,
      })
      .where(and(eq(activityAttempts.id, id), inArray(activityAttempts.state, [...OPEN_STATES])))
      .returning()
    if (!row) throw attemptErrors.closed()
    return toAttempt(row)
  }

  /**
   * Fatos de projeto para a decisão: a revisão mais recente de cada etapa e, por etapa e por quem
   * salvou, as duas revisões de conteúdo distinto mais recentes (bastam para saber se a pessoa
   * mudou algo em relação ao começo). Sem teto que esconda as revisões novas numa sessão longa.
   */
  async revisions(owner: ProjectOwner, tx: Tx | Database = this.db) {
    const column =
      owner.kind === 'attempt'
        ? attemptProjectRevisions.attemptId
        : attemptProjectRevisions.sharedSessionId
    const ownerId = ownerIdOf(owner)
    await this.beforeSql(tx)
    const latest = await tx
      .selectDistinctOn([attemptProjectRevisions.stepId])
      .from(attemptProjectRevisions)
      .where(eq(column, ownerId))
      .orderBy(asc(attemptProjectRevisions.stepId), desc(attemptProjectRevisions.revision))
    const ownerFilter =
      owner.kind === 'attempt' ? sql`attempt_id = ${ownerId}` : sql`shared_session_id = ${ownerId}`
    await this.beforeSql(tx)
    const authored = await tx.execute<{
      step_id: string
      writer_profile_id: string
      sha256: string
      revision: number
    }>(sql`
      select step_id, writer_profile_id, sha256, revision from (
        select step_id, writer_profile_id, sha256, max(revision) as revision,
          row_number() over (
            partition by step_id, writer_profile_id order by max(revision) desc
          ) as position
        from members.attempt_project_revisions
        where ${ownerFilter}
        group by step_id, writer_profile_id, sha256
      ) distinct_content
      where position <= 2
    `)
    const records = latest.map(toRevision)
    for (const row of authored)
      records.push({
        id: '',
        stepId: row.step_id,
        revision: Number(row.revision),
        sha256: row.sha256,
        bytes: 0,
        storageKey: '',
        writerProfileId: row.writer_profile_id,
        createdAt: new Date(0),
      })
    return records
  }

  /** Nova revisão só sobre a esperada: duas abas na mesma revisão, a segunda recebe 409. */
  async insertRevision(
    tx: Tx,
    owner: ProjectOwner,
    input: Readonly<{
      id: string
      stepId: string
      expectedRevision: number
      sha256: string
      bytes: number
      storageKey: string
      writerProfileId: string
      operationId: string
    }>,
    now: Date,
  ): Promise<ProjectRevisionRecord> {
    const column =
      owner.kind === 'attempt'
        ? attemptProjectRevisions.attemptId
        : attemptProjectRevisions.sharedSessionId
    await this.beforeSql(tx)
    const [latest] = await tx
      .select()
      .from(attemptProjectRevisions)
      .where(and(eq(column, ownerIdOf(owner)), eq(attemptProjectRevisions.stepId, input.stepId)))
      .orderBy(desc(attemptProjectRevisions.revision))
      .limit(1)
    if ((latest?.revision ?? 0) !== input.expectedRevision) throw attemptErrors.projectConflict()
    // Mesmo conteúdo da revisão mais recente: nada muda e ninguém ganha uma contribuição.
    if (latest && latest.sha256 === input.sha256) return toRevision(latest)
    await this.beforeSql(tx)
    const [row] = await tx
      .insert(attemptProjectRevisions)
      .values({
        id: input.id,
        attemptId: owner.kind === 'attempt' ? owner.attemptId : null,
        sharedSessionId: owner.kind === 'shared' ? owner.sharedSessionId : null,
        stepId: input.stepId,
        revision: input.expectedRevision + 1,
        sha256: input.sha256,
        bytes: input.bytes,
        storageKey: input.storageKey,
        writerProfileId: input.writerProfileId,
        operationId: input.operationId,
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning()
    if (!row) throw attemptErrors.projectConflict()
    return toRevision(row)
  }

  async evidence(attemptIds: readonly string[], tx: Tx | Database = this.db) {
    if (!attemptIds.length) return []
    await this.beforeSql(tx)
    const rows = await tx
      .select()
      .from(participationEvidence)
      .where(
        and(
          inArray(participationEvidence.attemptId, [...attemptIds]),
          // Respostas interativas têm leitura própria, sem teto por quantidade de eventos.
          ne(participationEvidence.kind, 'interactive_response'),
        ),
      )
      .orderBy(desc(participationEvidence.sequence))
      .limit(EVIDENCE_LIMIT)
    return rows.reverse().map(toEvidence)
  }

  async insertEvidence(tx: Tx, rows: readonly NewEvidence[], now: Date) {
    if (!rows.length) return
    await this.beforeSql(tx)
    await tx
      .insert(participationEvidence)
      .values(rows.map((row) => ({ ...row, recordedAt: now })))
      .onConflictDoNothing()
  }

  /**
   * Uma resposta atual por etapa, sempre da tentativa individual. A paginação do histórico não
   * pode esconder uma etapa concluída depois de muitos salvamentos em outra etapa.
   */
  async latestInteractions(attemptId: string, tx: Tx | Database = this.db) {
    await this.beforeSql(tx)
    const rows = await tx
      .selectDistinctOn([participationEvidence.stepId])
      .from(participationEvidence)
      .where(
        and(
          eq(participationEvidence.attemptId, attemptId),
          eq(participationEvidence.kind, 'interactive_response'),
        ),
      )
      .orderBy(asc(participationEvidence.stepId), desc(participationEvidence.sequence))
    return rows.map(toEvidence)
  }

  // ── Dupla ────────────────────────────────────────────────────────────────────────────────

  async insertSharedSession(
    tx: Tx,
    session: Omit<SharedSessionRecord, 'participants' | 'version' | 'state' | 'operatorProfileId'> &
      Readonly<{ operationId: string; requestHash: string }>,
    participants: readonly Readonly<{ profileId: string; authorizationVersion: number }>[],
  ) {
    await this.beforeSql(tx)
    await tx.insert(sharedLearningSessions).values({
      ...session,
      state: 'open',
      operatorProfileId: null,
      version: 1,
      updatedAt: session.createdAt,
    })
    await this.beforeSql(tx)
    await tx.insert(sharedLearningParticipants).values(
      participants.map((participant, position) => ({
        sessionId: session.id,
        profileId: participant.profileId,
        position,
        attemptId: null,
        status: 'invited',
        authorizationVersion: participant.authorizationVersion,
      })),
    )
  }

  async findSharedSession(
    id: string,
    tx: Tx | Database = this.db,
    beforeSql?: () => Promise<void>,
  ): Promise<SharedSessionRecord | null> {
    await beforeSql?.()
    await this.beforeSql(tx)
    const [session] = await tx
      .select()
      .from(sharedLearningSessions)
      .where(eq(sharedLearningSessions.id, id))
      .limit(1)
    if (!session) return null
    await beforeSql?.()
    await this.beforeSql(tx)
    const participants = await tx
      .select()
      .from(sharedLearningParticipants)
      .where(eq(sharedLearningParticipants.sessionId, id))
      .orderBy(asc(sharedLearningParticipants.position))
    return {
      id: session.id,
      familyId: session.familyId,
      createdByAccountId: session.createdByAccountId,
      libraryId: session.libraryId,
      activityId: session.activityId,
      revisionId: session.revisionId,
      variantId: session.variantId,
      state: session.state as SharedSessionRecord['state'],
      operatorProfileId: session.operatorProfileId,
      version: session.version,
      createdAt: session.createdAt,
      participants: participants.map((participant) => ({
        profileId: participant.profileId,
        position: participant.position,
        attemptId: participant.attemptId,
        status: participant.status as SharedParticipantRecord['status'],
        authorizationVersion: participant.authorizationVersion,
      })),
    }
  }

  /** Duplas abertas em que o perfil aparece (convidado ou ativo). */
  async sharedSessionsOf(
    profileId: string,
    query: SharedLearningSessionPageQuery,
    tx: Tx,
    beforeSql: () => Promise<void>,
  ) {
    return this.sharedPage(profileId, 'learner_sessions', query, tx, beforeSql)
  }

  async activateParticipant(
    tx: Tx,
    sessionId: string,
    profileId: string,
    attemptId: string,
    now: Date,
  ) {
    await this.beforeSql(tx)
    const [row] = await tx
      .update(sharedLearningParticipants)
      .set({ status: 'active', attemptId, joinedAt: now })
      .where(
        and(
          eq(sharedLearningParticipants.sessionId, sessionId),
          eq(sharedLearningParticipants.profileId, profileId),
          eq(sharedLearningParticipants.status, 'invited'),
        ),
      )
      .returning()
    if (!row) throw attemptErrors.sharedClosed()
  }

  async setOperator(tx: Tx, sessionId: string, profileId: string, now: Date) {
    await this.beforeSql(tx)
    await tx
      .update(sharedLearningSessions)
      .set({ operatorProfileId: profileId, updatedAt: now })
      .where(
        and(eq(sharedLearningSessions.id, sessionId), eq(sharedLearningSessions.state, 'open')),
      )
  }

  async withdrawParticipant(
    tx: Tx,
    sessionId: string,
    profileId: string,
    expectedVersion: number,
    now: Date,
  ) {
    await this.beforeSql(tx)
    const [session] = await tx
      .update(sharedLearningSessions)
      .set({ version: sql`${sharedLearningSessions.version} + 1`, updatedAt: now })
      .where(
        and(
          eq(sharedLearningSessions.id, sessionId),
          eq(sharedLearningSessions.version, expectedVersion),
          eq(sharedLearningSessions.state, 'open'),
        ),
      )
      .returning()
    if (!session) {
      const current = await this.findSharedSession(sessionId, tx)
      if (!current) throw attemptErrors.sharedNotFound()
      if (current.state !== 'open') throw attemptErrors.sharedClosed()
      throw attemptErrors.version()
    }
    await this.beforeSql(tx)
    const [participant] = await tx
      .update(sharedLearningParticipants)
      .set({ status: 'withdrawn', withdrawnAt: now })
      .where(
        and(
          eq(sharedLearningParticipants.sessionId, sessionId),
          eq(sharedLearningParticipants.profileId, profileId),
          inArray(sharedLearningParticipants.status, ['invited', 'active']),
        ),
      )
      .returning()
    if (!participant) throw attemptErrors.sharedClosed()
    return participant
  }

  /** Todas as duplas (abertas ou não) de um perfil que o responsável acompanha. */
  async sharedSessionsForProfile(
    profileId: string,
    query: SharedLearningSessionPageQuery,
    tx: Tx,
    beforeSql: () => Promise<void>,
  ) {
    return this.sharedPage(profileId, 'guardian_sessions', query, tx, beforeSql)
  }

  private async sharedPage(
    profileId: string,
    kind: SharedLearningSessionCursor['kind'],
    query: SharedLearningSessionPageQuery,
    tx: Tx,
    beforeSql: () => Promise<void>,
  ) {
    let cursor: SharedLearningSessionCursor | null = null
    if (query.after !== undefined) {
      try {
        cursor = SharedLearningSessionCursorSchema.parse(JSON.parse(query.after))
      } catch {
        throw new ValidationError('Página inválida. Abra a lista novamente.')
      }
      if (cursor.profileId !== profileId || cursor.kind !== kind)
        throw new ValidationError('Página de outro perfil ou lista.')
    }
    await beforeSql()
    const rows = await tx
      .select({
        sessionId: sharedLearningParticipants.sessionId,
        cursorCreatedAt: sql<string>`to_char(${sharedLearningSessions.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(sharedLearningParticipants)
      .innerJoin(
        sharedLearningSessions,
        eq(sharedLearningSessions.id, sharedLearningParticipants.sessionId),
      )
      .where(
        and(
          eq(sharedLearningParticipants.profileId, profileId),
          kind === 'learner_sessions'
            ? and(
                inArray(sharedLearningParticipants.status, ['invited', 'active']),
                eq(sharedLearningSessions.state, 'open'),
              )
            : undefined,
          cursor
            ? sql`(${sharedLearningSessions.createdAt}<${cursor.createdAt}::timestamptz or (${sharedLearningSessions.createdAt}=${cursor.createdAt}::timestamptz and ${sharedLearningSessions.id}>${cursor.id}::uuid))`
            : undefined,
        ),
      )
      .orderBy(desc(sharedLearningSessions.createdAt), asc(sharedLearningSessions.id))
      .limit(query.limit + 1)
    const visible = rows.slice(0, query.limit),
      last = visible.at(-1),
      hasMore = rows.length > query.limit
    const sessions = await Promise.all(
      visible.map((row) => this.findSharedSession(row.sessionId, tx, beforeSql)),
    )
    return {
      sessions: sessions.filter((session): session is SharedSessionRecord => session !== null),
      hasMore,
      nextCursor:
        hasMore && last
          ? { kind, profileId, createdAt: last.cursorCreatedAt, id: last.sessionId }
          : null,
    }
  }

  /** A primeira criança fixa a família; a segunda precisa ser da mesma. */
  async fixSessionFamily(tx: Tx, sessionId: string, familyId: string) {
    await this.beforeSql(tx)
    await tx
      .update(sharedLearningSessions)
      .set({ familyId })
      .where(
        and(
          eq(sharedLearningSessions.id, sessionId),
          sql`${sharedLearningSessions.familyId} is null`,
        ),
      )
    await this.beforeSql(tx)
    const [row] = await tx
      .select({ familyId: sharedLearningSessions.familyId })
      .from(sharedLearningSessions)
      .where(eq(sharedLearningSessions.id, sessionId))
      .limit(1)
    if (!row || row.familyId !== familyId) throw attemptErrors.sharedNotFound()
  }

  /** Serializa salvar e concluir da mesma tentativa (ou da mesma dupla) numa transação curta. */
  async lockAttempt(tx: Tx, id: string) {
    await this.beforeSql(tx)
    await tx.execute(sql`select 1 from members.activity_attempts where id = ${id} for update`)
  }
  async lockSession(tx: Tx, id: string) {
    await this.beforeSql(tx)
    await tx.execute(
      sql`select 1 from members.shared_learning_sessions where id = ${id} for update`,
    )
  }

  // ── Jornada ──────────────────────────────────────────────────────────────────────────────

  /** Idempotente: a execução própria é uma por perfil e curso; a primeira fixa o manifesto. */
  async resolveJourney(
    row: JourneyExecutionRecord & Readonly<{ originKind: string }>,
    authority: JourneyCourseLease,
  ) {
    authority.assertCurrent()
    if (row.profileId !== authority.context.scope.identity.profileId)
      throw attemptErrors.journeyNotFound()
    return withPrivateLearningStorage(() =>
      withLearningStorageWrite(
        this.db,
        authority.context,
        () => new Date(authority.assertCurrent()),
        async (tx, _identity, _at, budget) => {
          await budget()
          await tx
            .insert(journeyExecutions)
            .values({ ...row, manifest: [...row.manifest] })
            .onConflictDoNothing()
          await budget()
          const [stored] = await tx
            .select()
            .from(journeyExecutions)
            .where(
              and(
                eq(journeyExecutions.profileId, row.profileId),
                eq(journeyExecutions.courseId, row.courseId),
                eq(journeyExecutions.originKind, row.originKind),
              ),
            )
            .limit(1)
          if (!stored) throw attemptErrors.journeyNotFound()
          authority.assertCurrent()
          return this.toJourney(stored)
        },
      ),
    )
  }

  async findJourney(id: string): Promise<JourneyExecutionRecord | null> {
    const [row] = await this.db
      .select()
      .from(journeyExecutions)
      .where(eq(journeyExecutions.id, id))
      .limit(1)
    return row ? this.toJourney(row) : null
  }

  private toJourney(row: typeof journeyExecutions.$inferSelect): JourneyExecutionRecord {
    return {
      id: row.id,
      profileId: row.profileId,
      courseId: row.courseId,
      origin: row.origin,
      coursePublicationRevisionId: row.coursePublicationRevisionId,
      manifest: row.manifest,
      version: row.version,
      createdAt: row.createdAt,
    }
  }
}
