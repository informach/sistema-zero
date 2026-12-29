import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, inArray, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  learningAttempts,
  lessonBlockProgress,
  lessonEvidence,
  lessonNavigation,
  lessonSectionProgress,
  studioLessonBaselines,
  studioLessonBindings,
  studioSubmissions,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Legacy facts carry provenance. A valid subject binding cannot repair a divergent row. */
export async function assertLearningFactProvenance(
  tx: Transaction,
  identity: LearningStorageIdentity,
  lessonIds: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
) {
  if (!lessonIds.length) return
  const owner = learningSubjectCoordinates(identity)
  const candidates = [
    lessonSectionProgress,
    lessonEvidence,
    lessonNavigation,
    lessonBlockProgress,
    learningAttempts,
    studioSubmissions,
  ] as const
  const checks = candidates.map(
    (table) =>
      sql`select 1 from ${table} where ${eq(table.userId, owner.userId)} and ${eq(table.subjectKind, owner.subjectKind)} and ${inArray(table.lessonId, [...lessonIds])} and ${table.accountId} is distinct from ${owner.accountId}::uuid`,
  )
  checks.push(
    sql`select 1 from ${studioLessonBindings} inner join ${studioLessonBaselines} on ${studioLessonBaselines.id}=${studioLessonBindings.baselineId} where ${eq(studioLessonBindings.userId, owner.userId)} and ${eq(studioLessonBindings.subjectKind, owner.subjectKind)} and ${inArray(studioLessonBaselines.lessonId, [...lessonIds])} and ${studioLessonBindings.accountId} is distinct from ${owner.accountId}::uuid`,
  )
  await beforeSql()
  const [row] = await tx.execute<{ invalid: boolean }>(
    sql`select exists (${sql.join(checks, sql` union all `)}) as invalid`,
  )
  if (row?.invalid) throw new LearningConflictError()
}
