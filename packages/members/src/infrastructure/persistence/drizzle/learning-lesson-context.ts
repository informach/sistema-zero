import { ForbiddenError } from '@sistemazero/core/http'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { isCourseAccessible } from '../../../domain/course/course'
import { CourseNotFoundError, LessonNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { courseInLearningSpace } from '../../../domain/learning/learning-space'
import type { LearningLessonPublication } from '../../../domain/learning/lesson-publication'
import type { Database } from './db'
import { assertLearningFactProvenance } from './learning-fact-provenance'
import { bindLearningLessonSubject, readLearningLessonSubject } from './learning-lesson-subject'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lockLessonStructureForLearning, readLessonStructure } from './lesson-structure'
import { activeLessonBlocks, courses, lessons } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Qualifies the physical lesson namespace, not a commercial permission to open that lesson. */
async function readLessonCourse(
  tx: Transaction,
  lessonId: string,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [course] = await tx
    .select({
      id: courses.id,
      audience: courses.audience,
      learner: courses.learner,
      origin: courses.origin,
      modality: courses.modality,
      status: courses.status,
      courseTools: courses.courseTools,
    })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(eq(lessons.id, lessonId))
    .limit(1)
  if (!course) throw new LessonNotFoundError()
  return course
}

export async function lockLessonCourse(
  tx: Transaction,
  lessonId: string,
  beforeSql: () => Promise<void> = async () => {},
) {
  const reference = await readLessonCourse(tx, lessonId, beforeSql)
  await beforeSql()
  const [course] = await tx
    .select({
      id: courses.id,
      audience: courses.audience,
      learner: courses.learner,
      origin: courses.origin,
      modality: courses.modality,
      status: courses.status,
      courseTools: courses.courseTools,
    })
    .from(courses)
    .where(eq(courses.id, reference.id))
    .for('share')
  if (!course) throw new LessonNotFoundError()
  // Match catalogue publication: course row -> structure advisory -> lesson row.
  await beforeSql()
  await lockLessonStructureForLearning(tx, lessonId)
  await beforeSql()
  const [lesson] = await tx
    .select({ courseId: lessons.courseId })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .for('share')
  if (!lesson) throw new LessonNotFoundError()
  if (lesson.courseId !== course.id) throw new LearningConflictError()
  return course
}

export function assertLessonSubject(
  identity: LearningStorageIdentity,
  course: Awaited<ReturnType<typeof readLessonCourse>>,
) {
  if (!courseInLearningSpace(course, identity.kind))
    throw new ForbiddenError('Esta aula não pertence a este espaço de aprendizagem.')
}

/** Caller already holds course, structure and lesson locks in publication order. */
export async function assertLearningLessonPublication(
  tx: Transaction,
  lessonId: string,
  course: Awaited<ReturnType<typeof readLessonCourse>>,
  expected: LearningLessonPublication,
  beforeSql: () => Promise<void> = async () => {},
) {
  if (!isCourseAccessible(course.status)) throw new CourseNotFoundError()
  if (course.id !== expected.courseId || course.modality !== expected.modality)
    throw new LearningConflictError()
  await beforeSql()
  const [lesson] = await tx
    .select({ published: lessons.isPublished, archivedAt: lessons.archivedAt })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
  if (!lesson?.published || lesson.archivedAt) throw new LessonNotFoundError()
  await beforeSql()
  const structure = await readLessonStructure(tx, lessonId)
  if ((structure?.revision ?? null) !== expected.structureRevision)
    throw new LearningConflictError()
  await beforeSql()
  const blocks = await tx
    .select({
      id: activeLessonBlocks.id,
      revision: activeLessonBlocks.contentRevision,
      kind: activeLessonBlocks.kind,
      sortOrder: activeLessonBlocks.sortOrder,
    })
    .from(activeLessonBlocks)
    .where(eq(activeLessonBlocks.lessonId, lessonId))
  const expectedBlocks = new Map(expected.blocks.map((block) => [block.id, block]))
  if (
    blocks.length !== expectedBlocks.size ||
    blocks.some((block) => {
      const previous = expectedBlocks.get(block.id)
      return (
        !previous ||
        previous.revision !== block.revision ||
        previous.kind !== block.kind ||
        previous.sortOrder !== block.sortOrder
      )
    })
  )
    throw new LearningConflictError()
  // Só para uso dentro desta transação, sob os mesmos locks de publicação.
  return { structure, blocks }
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
    await assertLearningFactProvenance(tx, identity, [lessonId])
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
    identity: LearningStorageIdentity,
  ) => Promise<T>,
  expiredAfterCommit?: () => LearningIdentityUnavailableError,
): Promise<T> {
  return withLearningStorageWrite(
    db,
    context,
    clock,
    async (tx, identity, at) => {
      await readLearningLessonSubject(tx, identity, lessonId)
      const course = await lockLessonCourse(tx, lessonId)
      assertLessonSubject(identity, course)
      await assertLearningFactProvenance(tx, identity, [lessonId])
      await bindLearningLessonSubject(tx, identity, lessonId, at)
      return work(tx, learningSubjectCoordinates(identity), at, course, identity)
    },
    expiredAfterCommit,
  )
}
