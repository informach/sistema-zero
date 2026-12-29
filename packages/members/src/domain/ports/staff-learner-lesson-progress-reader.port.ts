import type {
  LessonEvidence,
  LessonLearningProgress,
  LessonLearningReport,
  PintaLessonDelivery,
} from '@sistemazero/core/learning'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type { StaffConversationTarget } from '../conversations/learning-conversation'

/** Leitura privada da aula referida pela conversa já autorizada; nunca uma prévia de conteúdo. */
export interface StaffLearnerLessonProgressReader {
  observations(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ): Promise<import('@sistemazero/core/pedagogical-observations').PedagogicalObservationHistory>
  saveObservation(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    command: import('@sistemazero/core/pedagogical-observations').PedagogicalObservationSave,
    authorName?: string | null,
  ): Promise<import('@sistemazero/core/pedagogical-observations').PedagogicalObservationHistory>

  read(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ): Promise<{ lessonId: string; progress: LessonLearningProgress }>
  report(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    beforeEvidenceId?: string,
  ): Promise<LessonLearningReport>
  evidence(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    evidenceId: string,
  ): Promise<LessonEvidence>
  /** Recibo privado para o assinador BFF: origem persistida, nunca campos de dono do navegador. */
  pintaEvidence(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    evidenceId: string,
  ): Promise<{
    owner: { userId: string; blockId: string }
    snapshot: PintaLessonDelivery
    checkedAt: string
    validUntil: string
  }>
}
