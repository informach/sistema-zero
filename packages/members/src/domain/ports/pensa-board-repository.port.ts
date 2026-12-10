import type {
  PensaBoardHistory,
  PensaBoardSave,
  PensaBoardSaveResult,
  PensaBoardView,
} from '@sistemazero/core/pensa'
import type { LearningCreationContext } from '../creations/learning-creation-context'

export interface PensaBoardRepository {
  list(
    context: LearningCreationContext,
  ): Promise<Array<{ id: string; title: string; revision: number; updatedAt: string }>>
  get(context: LearningCreationContext, id: string): Promise<PensaBoardView>
  history(context: LearningCreationContext, id: string): Promise<PensaBoardHistory>
  version(context: LearningCreationContext, id: string, revision: number): Promise<PensaBoardView>
  save(
    context: LearningCreationContext,
    id: string,
    input: PensaBoardSave,
  ): Promise<PensaBoardSaveResult>
  delete(context: LearningCreationContext, id: string): Promise<void>
}
