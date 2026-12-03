import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CreationDraftState, CreationTool } from '../creations/creation'

export type LessonDraftTool = Extract<
  CreationTool,
  'lesson-studio' | 'lesson-pinta' | 'lesson-molda'
>

export interface LearningLessonDraftReader {
  read(
    context: LearningStorageContext,
    lessonId: string,
    tool: LessonDraftTool,
    blockIds: readonly string[],
  ): Promise<(CreationDraftState & { formatVersion: number })[]>
}
