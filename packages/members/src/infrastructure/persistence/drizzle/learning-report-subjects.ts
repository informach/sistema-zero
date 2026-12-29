import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { Database } from './db'
import { assertLearningFactProvenance } from './learning-fact-provenance'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  galleryCopyAttempts,
  learningAttempts,
  learningLessonSubjects,
  lessonBlockProgress,
  lessonBlocks,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  quizAttempts,
  studioLessonBaselines,
  studioLessonBindings,
  studioSubmissions,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Partition historical facts by their persisted namespace, never today's course audience. */
export async function readLearningReportSubjects(
  tx: Transaction,
  identity: LearningStorageIdentity,
  beforeSql: () => Promise<void> = async () => {},
) {
  const owner = learningSubjectCoordinates(identity)
  const tables = [
    lessonSectionProgress,
    lessonEvidence,
    lessonNavigation,
    lessonBlockProgress,
    learningAttempts,
    lessonCompletions,
    lessonProgress,
    quizAttempts,
    studioSubmissions,
  ] as const
  const candidates = tables.map(
    (table) =>
      sql`select ${table.lessonId} as lesson_id from ${table} where ${eq(table.userId, owner.userId)} and ${eq(table.subjectKind, owner.subjectKind)}`,
  )
  candidates.push(
    sql`select ${lessonBlocks.lessonId} as lesson_id from ${galleryCopyAttempts} inner join ${lessonBlocks} on ${lessonBlocks.id}=${galleryCopyAttempts.blockId} where ${eq(galleryCopyAttempts.userId, owner.userId)} and ${eq(galleryCopyAttempts.subjectKind, owner.subjectKind)}`,
  )
  candidates.push(
    sql`select ${studioLessonBaselines.lessonId} as lesson_id from ${studioLessonBindings} inner join ${studioLessonBaselines} on ${studioLessonBaselines.id}=${studioLessonBindings.baselineId} where ${eq(studioLessonBindings.userId, owner.userId)} and ${eq(studioLessonBindings.subjectKind, owner.subjectKind)}`,
  )
  await beforeSql()
  const rows = await tx.execute<{
    lessonId: string
    kind: LearningStorageIdentity['kind'] | null
    creator: string | null
  }>(sql`select distinct candidate.lesson_id as "lessonId", ${learningLessonSubjects.subjectKind} as kind, ${learningLessonSubjects.creatorAccountSnapshotId} as creator
    from (${sql.join(candidates, sql` union all `)}) candidate
    left join ${learningLessonSubjects} on ${learningLessonSubjects.subjectId}=${owner.userId}::uuid and ${learningLessonSubjects.lessonId}=candidate.lesson_id
    order by candidate.lesson_id`)
  const lessonIds: string[] = []
  for (const row of rows) {
    if (row.kind === null) throw new LearningSubjectClassificationRequiredError()
    if (row.kind === 'adult_account' && row.creator !== owner.userId)
      throw new LearningConflictError()
    if (row.kind !== identity.kind) continue
    if (row.creator !== owner.accountId) throw new LearningConflictError()
    lessonIds.push(row.lessonId)
  }
  await assertLearningFactProvenance(tx, identity, lessonIds, beforeSql)
  return lessonIds
}
