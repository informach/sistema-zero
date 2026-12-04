import type {
  CreationCutManifestCommand,
  PreparedCreationCutStatus,
} from '@sistemazero/core/creations/creation-source-cut'
import type { CreationCutOperationRecord } from '../creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from './creation-history-repository.port'

/** This checkpoint cannot promote bytes, retire files or activate the canonical source. */
export interface CreationSourceCutRepository {
  execute(
    authority: CreationHistoryAuthorityInput,
    command: CreationCutManifestCommand,
  ): Promise<{
    state: 'recorded' | 'replayed'
    operation: CreationCutOperationRecord
  }>
  status(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
  ): Promise<PreparedCreationCutStatus>
  readOperation(
    authority: CreationHistoryAuthorityInput,
    operationId: string,
  ): Promise<CreationCutOperationRecord | null>
}
