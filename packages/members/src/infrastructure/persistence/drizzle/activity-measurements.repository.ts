import type { ActivityMeasurementRow } from '@sistemazero/core/activity-attempts'
import { and, asc, eq, gte, sql } from 'drizzle-orm'
import type { ActivityMeasurementCounter } from '../../../domain/activity-measurements/measurements'
import type { ActivityMeasurementRepository } from '../../../domain/ports/activity-measurement-repository.port'
import type { Database } from './db'
import { activityMeasurements, activityRevisions } from './schema'

const STAGES = new Set<ActivityMeasurementRow['stage']>([
  'explore',
  'create',
  'test',
  'play',
  'close',
])

/** Contadores agregados do Jogo de Treino (`activity_measurements`), sem perfil. */
export class DrizzleActivityMeasurementRepository implements ActivityMeasurementRepository {
  constructor(private readonly db: Database) {}

  async add(counters: readonly ActivityMeasurementCounter[]) {
    if (counters.length === 0) return
    const m = activityMeasurements
    await this.db
      .insert(m)
      .values(counters.map((counter) => ({ ...counter })))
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
        rounds: sql<number>`sum(${m.rounds})::int`,
        correctRounds: sql<number>`sum(${m.correctRounds})::int`,
        firstTryRounds: sql<number>`sum(${m.firstTryRounds})::int`,
        seconds: sql<number>`sum(${m.seconds})::int`,
        timeReports: sql<number>`sum(${m.timeReports})::int`,
        days: sql<number>`count(distinct ${m.day})::int`,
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
    return rows.flatMap((row) =>
      STAGES.has(row.stage as ActivityMeasurementRow['stage'])
        ? [{ ...row, stage: row.stage as ActivityMeasurementRow['stage'] }]
        : [],
    )
  }
}
