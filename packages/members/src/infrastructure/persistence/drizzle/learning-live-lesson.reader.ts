import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, gt, isNull, lte, sql } from 'drizzle-orm'
import type { LearningLiveLessonReader } from '../../../domain/ports/learning-live-lesson-reader.port'
import type { Database } from './db'
import { lessons, liveAccessGrants, liveCohorts, liveEnrollments, liveSessions } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
async function readSeats(
  db: Database,
  input: Parameters<LearningLiveLessonReader['open']>[0],
  beforeSql: () => Promise<void>,
  lock: boolean,
) {
  const profileId = IdentityUuidSchema.parse(input.profileId),
    courseId = IdentityUuidSchema.parse(input.courseId),
    at = new Date(input.now)
  if (!Number.isFinite(at.getTime())) throw new Error('Relógio da vaga inválido.')
  await beforeSql()
  const statement = db
    .select({ lessonId: lessons.id, endsAt: liveAccessGrants.endsAt })
    .from(liveAccessGrants)
    .innerJoin(liveEnrollments, eq(liveEnrollments.id, liveAccessGrants.enrollmentId))
    .innerJoin(liveSessions, eq(liveSessions.id, liveAccessGrants.sessionId))
    .innerJoin(liveCohorts, eq(liveCohorts.id, liveSessions.cohortId))
    .innerJoin(lessons, sql`${lessons.id}::text = ${liveSessions.document}->>'lessonId'`)
    .where(
      and(
        eq(liveEnrollments.learnerId, profileId),
        eq(liveEnrollments.cohortId, liveSessions.cohortId),
        eq(liveEnrollments.status, 'active'),
        isNull(liveAccessGrants.revokedAt),
        lte(liveAccessGrants.startsAt, at),
        gt(liveAccessGrants.endsAt, at),
        sql`${liveCohorts.document}->>'status' in ('open','closed')`,
        sql`${liveCohorts.document}->>'courseId' = ${courseId}`,
        eq(lessons.courseId, courseId),
      ),
    )
  const rows = lock ? await statement.for('share') : await statement
  const byLesson = new Map<string, Date>()
  for (const row of rows)
    if ((byLesson.get(row.lessonId)?.getTime() ?? -Infinity) < row.endsAt.getTime())
      byLesson.set(row.lessonId, row.endsAt)
  return [...byLesson].map(([lessonId, endsAt]) => ({ lessonId, endsAt }))
}
/** Vaga real consumida na mesma TX do prêmio; não recebe nem infere pagador. */
export function readOpenLearningLiveSeatsForReward(
  tx: Tx,
  input: Parameters<LearningLiveLessonReader['open']>[0],
  budget: () => Promise<void>,
) {
  return readSeats(tx, input, budget, true)
}
/** Seat learnerId é o perfil factual, sem inferência do criador ou responsável atual. */
export class DrizzleLearningLiveLessonReader implements LearningLiveLessonReader {
  constructor(private readonly db: Database) {}
  open(input: Parameters<LearningLiveLessonReader['open']>[0]) {
    return readSeats(this.db, input, async () => {}, false)
  }
}
