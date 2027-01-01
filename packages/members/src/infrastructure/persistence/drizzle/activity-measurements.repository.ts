import {
  type ActivityMeasurementRow,
  ActivityMeasurementRowSchema,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import { and, asc, eq, gte, sql } from 'drizzle-orm'
import { CurrentActivityLearner } from '../../../domain/activity-attempts/activity-operation-context'
import { attemptErrors } from '../../../domain/activity-attempts/attempt'
import {
  ActivityAccessDeniedError,
  ActivityRevisionWithdrawnError,
} from '../../../domain/activity-library/errors'
import {
  MeasurementConfirmationExpiredError,
  MeasurementPreparationExpiredError,
} from '../../../domain/activity-measurements/confirmation'
import type {
  ActivityMeasurementCounter,
  ActivityMeasurementView,
} from '../../../domain/activity-measurements/measurements'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { ActivityMeasurementRepository } from '../../../domain/ports/activity-measurement-repository.port'
import type { DrizzleActivityLibraryRepository } from './activity-library.repository'
import { lockRevisionParents } from './activity-revision-execution-lock'
import type { Database } from './db'
import { withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  activityAttempts,
  activityMeasurements,
  activityRevisions,
  sharedLearningSessions,
} from './schema'

const count = (value: string) => {
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 0)
    throw new Error('Contador agregado indisponível.')
  return parsed
}

/** Contadores agregados do Jogo de Treino (`activity_measurements`), sem perfil. */
export class DrizzleActivityMeasurementRepository implements ActivityMeasurementRepository {
  constructor(
    private readonly db: Database,
    private readonly library: Pick<DrizzleActivityLibraryRepository, 'revisionExecution'>,
    private readonly clock: () => Date,
  ) {}

  async add(
    current: Readonly<{ learner: CurrentActivityLearner; view: ActivityMeasurementView }>,
    counters: readonly ActivityMeasurementCounter[],
  ) {
    const { learner, view } = current
    if (!(learner instanceof CurrentActivityLearner)) throw new LearningIdentityUnavailableError()
    learner.assertCurrent()
    if (counters.length === 0) return
    let insertStarted = false
    const deadline = Date.parse(learner.validUntil)
    await withPrivateLearningStorage(() =>
      withLearningStorageWrite(
        this.db,
        learner.storage,
        this.clock,
        async (tx, _identity, _at, budget) => {
          const beforeSql = async () => {
            learner.assertCurrent()
            await budget(learner.validUntil)
            learner.assertCurrent()
          }
          const revisionId = view.attempt.revisionId
          await lockRevisionParents(tx, revisionId, beforeSql)
          const execution = await this.library.revisionExecution(revisionId, tx, beforeSql)
          if (!execution) throw new ActivityAccessDeniedError()
          if (execution.blocksExecution) throw new ActivityRevisionWithdrawnError()
          if (view.attempt.sharedSessionId) {
            await beforeSql()
            await tx
              .select({ id: sharedLearningSessions.id })
              .from(sharedLearningSessions)
              .where(eq(sharedLearningSessions.id, view.attempt.sharedSessionId))
              .for('update')
          }
          await beforeSql()
          const [attempt] = await tx
            .select({
              profileId: activityAttempts.profileId,
              creatorAccountId: activityAttempts.creatorAccountId,
              revisionId: activityAttempts.revisionId,
              variantId: activityAttempts.variantId,
              activityId: activityAttempts.activityId,
              libraryId: activityAttempts.libraryId,
              state: activityAttempts.state,
            })
            .from(activityAttempts)
            .where(eq(activityAttempts.id, view.attempt.id))
            .for('update')
          if (
            !attempt ||
            attempt.profileId !== learner.profileId ||
            attempt.creatorAccountId !== learner.accountId ||
            attempt.revisionId !== view.attempt.revisionId ||
            attempt.variantId !== view.attempt.variantId ||
            attempt.activityId !== view.attempt.activityId ||
            attempt.libraryId !== view.attempt.libraryId
          )
            throw attemptErrors.notFound()
          for (const counter of counters) {
            if (
              counter.activityId !== attempt.activityId ||
              counter.revisionId !== attempt.revisionId ||
              counter.variantId !== attempt.variantId
            )
              throw attemptErrors.notFound()
            if (counter.afterCompletion && attempt.state !== 'completed')
              throw new ValidationError('Esta atividade ainda não foi concluída.')
          }
          const m = activityMeasurements
          await beforeSql()
          const ordered = [...counters].sort(
            (a, b) =>
              a.stepId.localeCompare(b.stepId) ||
              Number(a.afterCompletion) - Number(b.afterCompletion),
          )
          insertStarted = true
          await tx
            .insert(m)
            .values(ordered.map((counter) => ({ ...counter })))
            .onConflictDoUpdate({
              target: [m.revisionId, m.variantId, m.stepId, m.day, m.afterCompletion],
              set: {
                rounds: sql`${m.rounds} + excluded.rounds`,
                correctRounds: sql`${m.correctRounds} + excluded.correct_rounds`,
                firstTryRounds: sql`${m.firstTryRounds} + excluded.first_try_rounds`,
                seconds: sql`${m.seconds} + excluded.seconds`,
                timeReports: sql`${m.timeReports} + excluded.time_reports`,
              },
            })
          await beforeSql()
          await tx.execute(sql`set constraints all immediate`)
          await beforeSql()
          const [window] = await tx.execute<{ current: boolean }>(
            sql`select clock_timestamp()<${learner.validUntil}::timestamptz as current`,
          )
          if (!window?.current) throw new LearningIdentityUnavailableError()
          learner.assertCurrent()
        },
        () => new MeasurementConfirmationExpiredError(),
      ),
    ).catch((error: unknown) => {
      // Depois de enviar a soma nem um timeout prova que ela não foi gravada.
      if (
        !insertStarted &&
        error instanceof LearningIdentityUnavailableError &&
        this.clock().getTime() >= deadline
      )
        throw new MeasurementPreparationExpiredError(error)
      throw error
    })
  }

  async report(activityId: string, since: string): Promise<readonly ActivityMeasurementRow[]> {
    const m = activityMeasurements
    const rows = await this.db
      .select({
        revisionId: m.revisionId,
        revisionNumber: activityRevisions.number,
        variantId: m.variantId,
        stepId: m.stepId,
        stage: sql<string>`min(${m.stage})`,
        afterCompletion: m.afterCompletion,
        rounds: sql<string>`sum(${m.rounds})::text`.mapWith(count),
        correctRounds: sql<string>`sum(${m.correctRounds})::text`.mapWith(count),
        firstTryRounds: sql<string>`sum(${m.firstTryRounds})::text`.mapWith(count),
        seconds: sql<string>`sum(${m.seconds})::text`.mapWith(count),
        timeReports: sql<string>`sum(${m.timeReports})::text`.mapWith(count),
        days: sql<string>`count(distinct ${m.day})::text`.mapWith(count),
      })
      .from(m)
      .innerJoin(activityRevisions, eq(activityRevisions.id, m.revisionId))
      .where(and(eq(m.activityId, activityId), gte(m.day, since)))
      .groupBy(m.revisionId, activityRevisions.number, m.variantId, m.stepId, m.afterCompletion)
      .orderBy(
        asc(activityRevisions.number),
        asc(m.variantId),
        asc(m.stepId),
        asc(m.afterCompletion),
      )
    return rows.map((row) => ActivityMeasurementRowSchema.parse(row))
  }
}
