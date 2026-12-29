import type {
  CreationSourceActivate,
  CreationSourceDeactivate,
} from '@sistemazero/core/creations/creation-source-cut'
import type { CreationSourceDeactivationProof } from '../creations/creation-history-import'
import type {
  CreationSourceActivationPreview,
  CreationSourceActivationRecord,
} from '../creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from './creation-history-repository.port'

/**
 * Virada, lote V7a: a ativação da fonte canônica (CAS de frozen com o corte selado para canonical)
 * e a desativação (de volta à pausa, só com a prova SQL de nenhuma escrita nativa).
 */
export interface CreationSourceActivationRepository {
  preview(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
  ): Promise<CreationSourceActivationPreview>
  activate(
    authority: CreationHistoryAuthorityInput,
    command: CreationSourceActivate,
  ): Promise<{ state: 'recorded' | 'replayed'; record: CreationSourceActivationRecord }>
  deactivationPreview(authority: CreationHistoryAuthorityInput): Promise<{
    activation: CreationSourceActivationRecord
    cut: { id: string; revision: number; chainHash: string; state: string }
    proof: CreationSourceDeactivationProof
  }>
  deactivate(
    authority: CreationHistoryAuthorityInput,
    command: CreationSourceDeactivate,
  ): Promise<{ state: 'recorded' | 'replayed'; proof: CreationSourceDeactivationProof }>
}
