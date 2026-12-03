import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { StudioLessonBaseline } from '../studio/lesson-baseline'

export interface LearningStudioBlock {
  lessonId: string
  blockId: string
}

export interface LearningStudioConfirmation {
  baselineId: string
  environment: unknown
}

export type LearningStudioBaseline = StudioLessonBaseline & { bound: boolean }

/** Recorded lesson only. Preparation never admits a draft or classifies historical facts. */
export interface LearningStudioBindingRepository {
  prepare(
    context: LearningStorageContext,
    block: LearningStudioBlock,
    publication: LearningLessonPublication,
  ): Promise<LearningStudioBaseline>
  confirm(
    context: LearningStorageContext,
    block: LearningStudioBlock,
    confirmation: LearningStudioConfirmation,
    publication: LearningLessonPublication,
  ): Promise<LearningStudioBaseline>
}
