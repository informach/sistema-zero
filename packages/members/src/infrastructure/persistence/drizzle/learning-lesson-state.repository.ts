import { lessonTools } from '@sistemazero/core/course-tools'
import { ValidationError } from '@sistemazero/core/errors'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { lessonCompletionEvents } from '../../../domain/gamification/learning-awards'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import type {
  LearningLessonCompletion,
  LearningLessonState,
  LearningLessonStateRepository,
} from '../../../domain/ports/learning-lesson-state-repository.port'
import type { Database } from './db'
import { awardLearningEvents } from './learning-award'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import {
  readLessonCompletion,
  readLessonVideoPosition,
  recordLessonCompletion,
  saveLessonVideoPosition,
} from './lesson-state-store'
import { withPrivateLearningStorage } from './private-learning-storage'
import { lessons } from './schema'

export class DrizzleLearningLessonStateRepository implements LearningLessonStateRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(context: LearningStorageContext, lessonId: string): Promise<LearningLessonState> {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, async (tx, owner) => ({
      completedAt: await readLessonCompletion(tx, owner, lessonId),
      positionSeconds: await readLessonVideoPosition(tx, owner, lessonId),
    }))
  }

  async complete(
    context: LearningStorageContext,
    lessonId: string,
    publication: LearningLessonPublication,
  ): Promise<LearningLessonCompletion> {
    const expected = LearningLessonPublicationSchema.parse(publication)
    return withPrivateLearningStorage(() =>
      withLearningLessonWrite(
        this.db,
        context,
        lessonId,
        this.clock,
        async (tx, owner, at, course, identity) => {
          await assertLearningLessonPublication(tx, lessonId, course, expected)
          const firstCompletion = await recordLessonCompletion(
              tx,
              owner,
              lessonId,
              course.id,
              at,
              course.courseTools,
            ),
            progress = await readQualifiedLearningCourseProgress(tx, identity, course.id),
            [lesson] = await tx
              .select({ moduleId: lessons.moduleId })
              .from(lessons)
              .where(eq(lessons.id, lessonId))
          if (!lesson) throw new ValidationError('A aula não está mais disponível.')
          const completed = new Set(progress.completedLessonIds),
            module = progress.modules.find((item) => item.id === lesson?.moduleId),
            unitCompleted = Boolean(
              module?.lessons.length && module.lessons.every((item) => completed.has(item.id)),
            ),
            award = await awardLearningEvents(
              tx,
              identity,
              lessonCompletionEvents({
                lessonId,
                moduleId: lesson.moduleId,
                courseId: course.id,
                audience: course.audience,
                modality: course.modality,
                learner: course.learner,
                unitCompleted,
                courseCompleted:
                  progress.totalLessons > 0 && progress.completedLessons === progress.totalLessons,
              }),
              at,
            )
          const releasedTools =
            owner.subjectKind === 'adult_account' ? lessonTools(course.courseTools, lessonId) : []
          return {
            firstCompletion,
            unitCompleted,
            award,
            ...(releasedTools.length ? { releasedTools } : {}),
          }
        },
      ),
    )
  }

  async savePosition(
    context: LearningStorageContext,
    lessonId: string,
    positionSeconds: number,
    publication: LearningLessonPublication,
  ): Promise<Date> {
    const expected = LearningLessonPublicationSchema.parse(publication)
    if (
      !Number.isInteger(positionSeconds) ||
      positionSeconds < 0 ||
      positionSeconds > 2_147_483_647
    )
      throw new ValidationError('A posição do vídeo precisa ser um número inteiro não negativo.')
    return withPrivateLearningStorage(() =>
      withLearningLessonWrite(
        this.db,
        context,
        lessonId,
        this.clock,
        async (tx, owner, at, course) => {
          await assertLearningLessonPublication(tx, lessonId, course, expected)
          await saveLessonVideoPosition(tx, owner, lessonId, course.id, positionSeconds, at)
          return at
        },
      ),
    )
  }
}
