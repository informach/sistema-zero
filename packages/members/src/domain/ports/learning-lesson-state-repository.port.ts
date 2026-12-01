import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

export interface LearningLessonState {
  completedAt: Date | null
  positionSeconds: number | null
}

/** Live lesson state. Course access and completion criteria are application responsibilities. */
export interface LearningLessonStateRepository {
  read(context: LearningStorageContext, lessonId: string): Promise<LearningLessonState>
  /** Returns true only for the first completion; retries preserve its timestamp. */
  complete(context: LearningStorageContext, lessonId: string): Promise<boolean>
  savePosition(
    context: LearningStorageContext,
    lessonId: string,
    positionSeconds: number,
  ): Promise<void>
}
