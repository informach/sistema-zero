import type {
  HistoryIdentityInspection,
  HistoryIdentityInspectionRequest,
} from '@sistemazero/core/learning-identity'
import type {
  CaptureCreationHistory,
  ClassifyCreationHistory,
  CreationHistoryDecisionView,
  CreationHistoryPlan,
  CreationHistoryPreview,
  CreationSourceOperationView,
  CreationSourceState,
  FreezeCreationSource,
} from '../creations/creation-history'

/** Capturado no servidor antes da rede; nunca aceito como prova no corpo HTTP. */
export interface CreationHistoryAuthorityInput {
  inspection: HistoryIdentityInspection
  expectedRequest: HistoryIdentityInspectionRequest
  startedAt: number
}
export interface CreationHistoryPlanRepository {
  capture(
    authority: CreationHistoryAuthorityInput,
    command: CaptureCreationHistory,
  ): Promise<{ plan: CreationHistoryPlan; state: 'recorded' | 'replayed' }>
  read(authority: CreationHistoryAuthorityInput, id: string): Promise<CreationHistoryPlan>
}
/** Virada, lote V4: só o classificador automático aceita o perfil arquivado (decisão de 06/12). */
export interface CreationHistoryClassifyOptions {
  archivedProfiles?: 'allow'
}
export interface CreationHistoryClassificationRepository {
  classify(
    authority: CreationHistoryAuthorityInput,
    command: ClassifyCreationHistory,
    options?: CreationHistoryClassifyOptions,
  ): Promise<{ decision: CreationHistoryDecisionView; state: 'recorded' | 'replayed' }>
}
export interface CreationHistoryPreviewReader {
  read(authority: CreationHistoryAuthorityInput, planId: string): Promise<CreationHistoryPreview>
}
export interface CreationSourceRepository {
  read(authority: CreationHistoryAuthorityInput): Promise<CreationSourceState>
  freeze(
    authority: CreationHistoryAuthorityInput,
    command: FreezeCreationSource,
  ): Promise<{ operation: CreationSourceOperationView; state: 'recorded' | 'replayed' }>
}
