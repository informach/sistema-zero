import { ValidationError } from '@sistemazero/core/errors'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type {
  LearningLessonState,
  LearningLessonStateRepository,
} from '../../../domain/ports/learning-lesson-state-repository.port'
import type { Database } from './db'
import { withLearningLessonRead, withLearningLessonWrite } from './learning-lesson-context'
import {
  readLessonCompletion,
  readLessonVideoPosition,
  recordLessonCompletion,
  saveLessonVideoPosition,
} from './lesson-state-store'

export class DrizzleLearningLessonStateRepository implements LearningLessonStateRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(context: LearningStorageContext, lessonId: string): Promise<LearningLessonState> {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, async (tx, owner) => ({
      completedAt: await readLessonCompletion(tx, owner.userId, lessonId),
      positionSeconds: await readLessonVideoPosition(tx, owner.userId, lessonId),
    }))
  }

  async complete(context: LearningStorageContext, lessonId: string): Promise<boolean> {
    return withLearningLessonWrite(
      this.db,
      context,
      lessonId,
      this.clock,
      (tx, owner, at, course) => recordLessonCompletion(tx, owner.userId, lessonId, course.id, at),
    )
  }

  async savePosition(
    context: LearningStorageContext,
    lessonId: string,
    positionSeconds: number,
  ): Promise<void> {
    if (
      !Number.isInteger(positionSeconds) ||
      positionSeconds < 0 ||
      positionSeconds > 2_147_483_647
    )
      throw new ValidationError('A posição do vídeo precisa ser um número inteiro não negativo.')
    return withLearningLessonWrite(
      this.db,
      context,
      lessonId,
      this.clock,
      (tx, owner, at, course) =>
        saveLessonVideoPosition(tx, owner.userId, lessonId, course.id, positionSeconds, at),
    )
  }
}
