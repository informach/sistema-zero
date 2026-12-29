import type { PintaCausalEntry } from '@sistemazero/core/creations/pinta-causal'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CreationRecord, CreationTool } from '../creations/creation'
export interface LearningCreationReader {
  get(
    context: LearningStorageContext,
    tool: CreationTool,
    itemId: string,
  ): Promise<CreationRecord | null>
  pintaHead(
    context: LearningStorageContext,
    item: { itemId: string; revision: number },
  ): Promise<{ entry: PintaCausalEntry; storageRef: string }>
}
