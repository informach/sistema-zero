import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { Database } from './db'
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

async function readBinding(tx: Transaction, identity: LearningStorageIdentity, lessonId: string) {
  const owner = learningSubjectCoordinates(identity)
  const [binding] = await tx
    .select()
    .from(learningLessonSubjects)
    .where(
      and(
        eq(learningLessonSubjects.subjectId, owner.userId),
        eq(learningLessonSubjects.lessonId, lessonId),
      ),
    )
    .limit(1)
  if (binding) {
    if (
      binding.subjectKind !== identity.kind ||
      binding.creatorAccountSnapshotId !== owner.accountId
    )
      throw new LearningConflictError()
    return binding
  }
  // Missing binding is not proof that old facts belong to this namespace, even with equal UUIDs.
  const [facts] = await tx.execute<{ present: boolean }>(sql`select exists (
    select 1 from ${lessonSectionProgress} where ${lessonSectionProgress.userId}=${owner.userId}::uuid and ${lessonSectionProgress.lessonId}=${lessonId}::uuid
    union all select 1 from ${lessonEvidence} where ${lessonEvidence.userId}=${owner.userId}::uuid and ${lessonEvidence.lessonId}=${lessonId}::uuid
    union all select 1 from ${lessonNavigation} where ${lessonNavigation.userId}=${owner.userId}::uuid and ${lessonNavigation.lessonId}=${lessonId}::uuid
    union all select 1 from ${lessonBlockProgress} where ${lessonBlockProgress.userId}=${owner.userId}::uuid and ${lessonBlockProgress.lessonId}=${lessonId}::uuid
    union all select 1 from ${learningAttempts} where ${learningAttempts.userId}=${owner.userId}::uuid and ${learningAttempts.lessonId}=${lessonId}::uuid
    union all select 1 from ${lessonCompletions} where ${lessonCompletions.userId}=${owner.userId}::uuid and ${lessonCompletions.lessonId}=${lessonId}::uuid
    union all select 1 from ${lessonProgress} where ${lessonProgress.userId}=${owner.userId}::uuid and ${lessonProgress.lessonId}=${lessonId}::uuid
    union all select 1 from ${quizAttempts} where ${quizAttempts.userId}=${owner.userId}::uuid and ${quizAttempts.lessonId}=${lessonId}::uuid
    union all select 1 from ${studioSubmissions} where ${studioSubmissions.userId}=${owner.userId}::uuid and ${studioSubmissions.lessonId}=${lessonId}::uuid
    union all select 1 from ${galleryCopyAttempts} inner join ${lessonBlocks} on ${lessonBlocks.id}=${galleryCopyAttempts.blockId} where ${galleryCopyAttempts.userId}=${owner.userId}::uuid and ${lessonBlocks.lessonId}=${lessonId}::uuid
    union all select 1 from ${studioLessonBindings} inner join ${studioLessonBaselines} on ${studioLessonBaselines.id}=${studioLessonBindings.baselineId} where ${studioLessonBindings.userId}=${owner.userId}::uuid and ${studioLessonBaselines.lessonId}=${lessonId}::uuid
  ) as present`)
  if (facts?.present) throw new LearningSubjectClassificationRequiredError()
  return null
}

/** Read-only, under the caller's current subject snapshot. Never classifies on GET. */
export async function readLearningLessonSubject(
  tx: Transaction,
  identity: LearningStorageIdentity,
  lessonId: string,
) {
  return readBinding(tx, identity, lessonId)
}

/** Caller holds withLearningStorageWrite's subject/quota locks. Immutable and atomic with facts. */
export async function bindLearningLessonSubject(
  tx: Transaction,
  identity: LearningStorageIdentity,
  lessonId: string,
  at: Date,
) {
  const existing = await readBinding(tx, identity, lessonId)
  if (existing) return
  const owner = learningSubjectCoordinates(identity)
  await tx.insert(learningLessonSubjects).values({
    subjectId: owner.userId,
    lessonId,
    subjectKind: identity.kind,
    creatorAccountSnapshotId: owner.accountId,
    createdAt: at,
  })
}
