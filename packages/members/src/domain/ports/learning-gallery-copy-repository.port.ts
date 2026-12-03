import type { LessonCopySnapshot } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'

export interface ReserveLearningGalleryCopy {
  lessonId: string
  blockId: string
  revision: string
  generation: string
  snapshot: LessonCopySnapshot
}

/** Intent is persisted before object copies; cleanup uses its durable identity, not a Study SID. */
export interface LearningGalleryCopyRepository {
  reserve(
    context: LearningStorageContext,
    input: ReserveLearningGalleryCopy,
    publication: LearningLessonPublication,
  ): Promise<'reserved' | 'existing' | 'retained'>
  assertActive(
    context: LearningStorageContext,
    input: ReserveLearningGalleryCopy,
    publication: LearningLessonPublication,
  ): Promise<void>
}
