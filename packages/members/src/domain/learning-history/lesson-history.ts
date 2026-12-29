import { DomainError } from '@sistemazero/core/errors'
import type {
  CaptureLessonHistory,
  ClassifyLessonHistory,
  HistoryIdentityInspection,
  LessonHistoryCoverage,
  LessonHistoryDecisionView,
  LessonHistoryPlan,
  LessonHistoryPreview,
} from '@sistemazero/core/learning-identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'

/** A child namespace materializes canonical_learner_profiles: the command must confirm it explicitly. */
export class LessonHistoryLearnerGateRequiredError extends DomainError {
  readonly code = 'HISTORY_LEARNER_GATE_REQUIRED'
  constructor() {
    super(
      'Classificar aulas no espaço de uma criança cria o perfil canônico e bloqueia a exclusão antiga da família. Confirme esse passo antes de continuar.',
    )
  }
}

/** Durable cohort of legacy lesson facts without a binding. Not a classification or a license. */
export interface LessonHistoryPlanRepository {
  capture(
    authorization: ResolvedStaffConversationAuthorization,
    command: CaptureLessonHistory,
  ): Promise<{ plan: LessonHistoryPlan; state: 'recorded' | 'replayed' }>
  read(
    authorization: ResolvedStaffConversationAuthorization,
    id: string,
  ): Promise<LessonHistoryPlan>
  coverage(authorization: ResolvedStaffConversationAuthorization): Promise<LessonHistoryCoverage>
}

/** Read-only proposal from the captured cohort and current Auth facts; never applied by itself. */
export interface LessonHistoryPreviewReader {
  preview(inspection: HistoryIdentityInspection, planId: string): Promise<LessonHistoryPreview>
}

/** One subject per transaction: decision, bindings, NULL provenance fill and head commit together. */
export interface LessonHistoryClassificationRepository {
  classify(
    inspection: HistoryIdentityInspection,
    command: ClassifyLessonHistory,
    /** The batch's captured Auth window; checked before each effect and before commit. */
    assertSourceCurrent?: () => number,
  ): Promise<{ decision: LessonHistoryDecisionView; state: 'recorded' | 'replayed' }>
}
