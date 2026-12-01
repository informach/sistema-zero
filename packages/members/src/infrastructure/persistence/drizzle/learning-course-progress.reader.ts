import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq, inArray } from 'drizzle-orm'
import { isCourseAccessible } from '../../../domain/course/course'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import type {
  LearningCourseProgress,
  LearningCourseProgressReader,
} from '../../../domain/ports/learning-course-progress-reader.port'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { assertLearningFactProvenance } from './learning-fact-provenance'
import { readLearningLessonSubjects } from './learning-lesson-subject'
import { withLearningStorageRead } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lessonBlockProgress, lessonCompletions, lessonNavigation, lessonProgress } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Caller owns the concrete learner/guardian read authority and readonly snapshot. No license is inferred. */
export async function readQualifiedLearningCourseProgress(
  tx: Transaction,
  identity: LearningStorageIdentity,
  courseId: string,
): Promise<LearningCourseProgress> {
  const catalogue = new DrizzleCourseRepository(tx),
    course = await catalogue.findCourseById(courseId)
  if (!course || !isCourseAccessible(course.status)) throw new CourseNotFoundError()
  const childCourse = course.audience === 'kids' && course.learner === 'child'
  if ((identity.kind === 'learner_profile') !== childCourse)
    throw new ForbiddenError('Este curso não pertence a este espaço de aprendizagem.')
  const modules = await catalogue.findOutline(courseId, { publishedOnly: true })
  const lessonIds = modules.flatMap((module) => module.lessons.map((lesson) => lesson.id))
  const owner = learningSubjectCoordinates(identity)
  await readLearningLessonSubjects(tx, identity, lessonIds)
  await assertLearningFactProvenance(tx, identity, lessonIds)
  const result: LearningCourseProgress = {
    course,
    modules,
    completedLessonIds: [],
    totalLessons: lessonIds.length,
    completedLessons: 0,
    lastCompletedAt: null,
    lastAccess: null,
  }
  if (!lessonIds.length) return result
  const [completions, positions, blocks, navigation] = await Promise.all([
    tx
      .select({ lessonId: lessonCompletions.lessonId, at: lessonCompletions.completedAt })
      .from(lessonCompletions)
      .where(
        and(
          eq(lessonCompletions.userId, owner.userId),
          inArray(lessonCompletions.lessonId, lessonIds),
        ),
      ),
    tx
      .select({ lessonId: lessonProgress.lessonId, at: lessonProgress.updatedAt })
      .from(lessonProgress)
      .where(
        and(eq(lessonProgress.userId, owner.userId), inArray(lessonProgress.lessonId, lessonIds)),
      ),
    tx
      .select({ lessonId: lessonBlockProgress.lessonId, at: lessonBlockProgress.updatedAt })
      .from(lessonBlockProgress)
      .where(
        and(
          eq(lessonBlockProgress.userId, owner.userId),
          eq(lessonBlockProgress.accountId, owner.accountId),
          inArray(lessonBlockProgress.lessonId, lessonIds),
        ),
      ),
    tx
      .select({ lessonId: lessonNavigation.lessonId, at: lessonNavigation.updatedAt })
      .from(lessonNavigation)
      .where(
        and(
          eq(lessonNavigation.userId, owner.userId),
          eq(lessonNavigation.accountId, owner.accountId),
          inArray(lessonNavigation.lessonId, lessonIds),
        ),
      ),
  ])
  const completed = new Set(completions.map((completion) => completion.lessonId))
  result.completedLessonIds = lessonIds.filter((id) => completed.has(id))
  result.completedLessons = result.completedLessonIds.length
  for (const completion of completions)
    if (!result.lastCompletedAt || completion.at > result.lastCompletedAt)
      result.lastCompletedAt = completion.at
  for (const activity of [...positions, ...blocks, ...navigation])
    if (
      !result.lastAccess ||
      activity.at > result.lastAccess.at ||
      (activity.at.getTime() === result.lastAccess.at.getTime() &&
        activity.lessonId > result.lastAccess.lessonId)
    )
      result.lastAccess = activity
  return result
}

/** One read-only snapshot for catalogue, qualified completions and the latest learning activity. */
export class DrizzleLearningCourseProgressReader implements LearningCourseProgressReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(
    context: LearningStorageContext,
    courseInput: string,
  ): Promise<LearningCourseProgress> {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageRead(this.db, context, this.clock, (tx, identity) =>
      readQualifiedLearningCourseProgress(tx, identity, courseId),
    )
  }
}
