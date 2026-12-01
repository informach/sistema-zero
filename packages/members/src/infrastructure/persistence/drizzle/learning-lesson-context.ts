import { ForbiddenError } from '@sistemazero/core/http'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { Database } from './db'
import { bindLearningLessonSubject, readLearningLessonSubject } from './learning-lesson-subject'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lockLessonStructureForLearning } from './lesson-structure'
import {
  courses,
  learningAttempts,
  lessonBlockProgress,
  lessonEvidence,
  lessonNavigation,
  lessonSectionProgress,
  lessons,
  studioSubmissions,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

async function assertFactProvenance(
  tx: Transaction,
  owner: ReturnType<typeof learningSubjectCoordinates>,
  lessonId: string,
) {
  const [row] = await tx.execute<{ invalid: boolean }>(sql`select exists (
    select 1 from ${lessonSectionProgress} where ${lessonSectionProgress.userId}=${owner.userId}::uuid and ${lessonSectionProgress.lessonId}=${lessonId}::uuid and ${lessonSectionProgress.accountId} is distinct from ${owner.accountId}::uuid
    union all select 1 from ${lessonEvidence} where ${lessonEvidence.userId}=${owner.userId}::uuid and ${lessonEvidence.lessonId}=${lessonId}::uuid and ${lessonEvidence.accountId} is distinct from ${owner.accountId}::uuid
    union all select 1 from ${lessonNavigation} where ${lessonNavigation.userId}=${owner.userId}::uuid and ${lessonNavigation.lessonId}=${lessonId}::uuid and ${lessonNavigation.accountId} is distinct from ${owner.accountId}::uuid
    union all select 1 from ${lessonBlockProgress} where ${lessonBlockProgress.userId}=${owner.userId}::uuid and ${lessonBlockProgress.lessonId}=${lessonId}::uuid and ${lessonBlockProgress.accountId} is distinct from ${owner.accountId}::uuid
    union all select 1 from ${learningAttempts} where ${learningAttempts.userId}=${owner.userId}::uuid and ${learningAttempts.lessonId}=${lessonId}::uuid and ${learningAttempts.accountId} is distinct from ${owner.accountId}::uuid
    union all select 1 from ${studioSubmissions} where ${studioSubmissions.userId}=${owner.userId}::uuid and ${studioSubmissions.lessonId}=${lessonId}::uuid and ${studioSubmissions.accountId} is distinct from ${owner.accountId}::uuid
  ) as invalid`)
  if (row?.invalid) throw new LearningConflictError()
}

/** Qualifies the physical lesson namespace, not a commercial permission to open that lesson. */
async function readLessonCourse(tx: Transaction, lessonId: string) {
  const [course] = await tx
    .select({
      id: courses.id,
      audience: courses.audience,
      learner: courses.learner,
      modality: courses.modality,
    })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(eq(lessons.id, lessonId))
    .limit(1)
  if (!course) throw new LessonNotFoundError()
  return course
}

async function lockLessonCourse(tx: Transaction, lessonId: string) {
  const reference = await readLessonCourse(tx, lessonId)
  const [course] = await tx
    .select({
      id: courses.id,
      audience: courses.audience,
      learner: courses.learner,
      modality: courses.modality,
    })
    .from(courses)
    .where(eq(courses.id, reference.id))
    .for('share')
  if (!course) throw new LessonNotFoundError()
  // Match catalogue publication: course row -> structure advisory -> lesson row.
  await lockLessonStructureForLearning(tx, lessonId)
  const [lesson] = await tx
    .select({ courseId: lessons.courseId })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .for('share')
  if (!lesson) throw new LessonNotFoundError()
  if (lesson.courseId !== course.id) throw new LearningConflictError()
  return course
}

function assertLessonSubject(
  identity: LearningStorageIdentity,
  course: Awaited<ReturnType<typeof readLessonCourse>>,
) {
  const childLesson = course.audience === 'kids' && course.learner === 'child'
  if ((identity.kind === 'learner_profile') !== childLesson)
    throw new ForbiddenError('Esta aula não pertence a este espaço de aprendizagem.')
}

export async function withLearningLessonRead<T>(
  db: Database,
  context: LearningStorageContext,
  lessonId: string,
  clock: () => Date,
  work: (
    tx: Transaction,
    coordinates: ReturnType<typeof learningSubjectCoordinates>,
    metadata: {
      identity: LearningStorageIdentity
      course: Awaited<ReturnType<typeof readLessonCourse>>
    },
  ) => Promise<T>,
): Promise<T> {
  return withLearningStorageRead(db, context, clock, async (tx, identity) => {
    await readLearningLessonSubject(tx, identity, lessonId)
    const course = await readLessonCourse(tx, lessonId)
    assertLessonSubject(identity, course)
    await assertFactProvenance(tx, learningSubjectCoordinates(identity), lessonId)
    return work(tx, learningSubjectCoordinates(identity), { identity, course })
  })
}

export async function withLearningLessonWrite<T>(
  db: Database,
  context: LearningStorageContext,
  lessonId: string,
  clock: () => Date,
  work: (
    tx: Transaction,
    coordinates: ReturnType<typeof learningSubjectCoordinates>,
    at: Date,
    course: Awaited<ReturnType<typeof readLessonCourse>>,
  ) => Promise<T>,
): Promise<T> {
  return withLearningStorageWrite(db, context, clock, async (tx, identity, at) => {
    await readLearningLessonSubject(tx, identity, lessonId)
    const course = await lockLessonCourse(tx, lessonId)
    assertLessonSubject(identity, course)
    await assertFactProvenance(tx, learningSubjectCoordinates(identity), lessonId)
    await bindLearningLessonSubject(tx, identity, lessonId, at)
    return work(tx, learningSubjectCoordinates(identity), at, course)
  })
}
