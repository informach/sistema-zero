import type {
  CreationCutManifestCommand,
  CreationCutSkips,
  CreationCutView,
  PreparedCreationCutStatus,
} from '@sistemazero/core/creations/creation-source-cut'
import type {
  CreationCutOperationRecord,
  CreationCutSkipEntry,
} from '../creations/creation-source-cut'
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
  /** Virada, lote V7a: a prévia do selo (só lê): os pulados e as pendências de sujeito ativo. */
  previewSeal(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
  ): Promise<{
    manifest: CreationCutView
    skips: CreationCutSkipEntry[]
    summary: CreationCutSkips
    activeUnresolved: number
    items: number
  }>
}
