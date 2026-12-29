import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { Database } from './db'
import { institutionalSubjectOriginOn } from './institutional-subject-origin'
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

/** Batch qualification uses the same snapshot; it never infers ownership from the catalogue. */
export async function readLearningLessonSubjects(
  tx: Transaction,
  identity: LearningStorageIdentity,
  lessonInputs: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
) {
  const lessonIds = [...new Set(lessonInputs.map((id) => IdentityUuidSchema.parse(id)))]
  const bindings = new Map<string, typeof learningLessonSubjects.$inferSelect>()
  if (!lessonIds.length) return bindings
  const owner = learningSubjectCoordinates(identity)
  await beforeSql()
  const rows = await tx
    .select()
    .from(learningLessonSubjects)
    .where(
      and(
        eq(learningLessonSubjects.subjectId, owner.userId),
        inArray(learningLessonSubjects.lessonId, lessonIds),
      ),
    )
  const explicitlyBound = new Set(
    rows.filter((row) => row.subjectKind === identity.kind).map((row) => row.lessonId),
  )
  for (const row of rows) {
    if (row.subjectKind !== identity.kind) {
      // Another namespace is never proof of an empty new learner, especially after catalogue edits.
      // Both namespaces may coexist only with their own explicit bindings.
      if (!explicitlyBound.has(row.lessonId)) throw new LearningConflictError()
      continue
    }
    if (row.creatorAccountSnapshotId !== owner.accountId) throw new LearningConflictError()
    bindings.set(row.lessonId, row)
  }
  const missing = lessonIds.filter((id) => !bindings.has(id))
  if (!missing.length) return bindings
  // Missing binding is not proof that legacy facts belong to this namespace, even with equal UUIDs.
  const direct = [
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
  const checks = direct.map(
    (table) =>
      sql`select 1 from ${table} where ${eq(table.userId, owner.userId)} and ${inArray(table.lessonId, missing)}`,
  )
  checks.push(
    sql`select 1 from ${galleryCopyAttempts} inner join ${lessonBlocks} on ${lessonBlocks.id}=${galleryCopyAttempts.blockId} where ${eq(galleryCopyAttempts.userId, owner.userId)} and ${inArray(lessonBlocks.lessonId, missing)}`,
  )
  checks.push(
    sql`select 1 from ${studioLessonBindings} inner join ${studioLessonBaselines} on ${studioLessonBaselines.id}=${studioLessonBindings.baselineId} where ${eq(studioLessonBindings.userId, owner.userId)} and ${inArray(studioLessonBaselines.lessonId, missing)}`,
  )
  await beforeSql()
  const [facts] = await tx.execute<{ present: boolean }>(
    sql`select exists (${sql.join(checks, sql` union all `)}) as present`,
  )
  if (facts?.present) throw new LearningSubjectClassificationRequiredError()
  return bindings
}

async function readBinding(tx: Transaction, identity: LearningStorageIdentity, lessonId: string) {
  const id = IdentityUuidSchema.parse(lessonId)
  return (await readLearningLessonSubjects(tx, identity, [id])).get(id) ?? null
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
    ...(await institutionalSubjectOriginOn(tx, identity)),
    createdAt: at,
  })
}
