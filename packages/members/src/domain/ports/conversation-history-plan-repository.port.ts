import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  CaptureConversationHistory,
  ConversationHistoryPlan,
} from '../conversations/conversation-history'

/** Durable source references only. Classification and import need separate reviewed evidence. */
export interface ConversationHistoryPlanRepository {
  capture(
    authorization: ResolvedStaffConversationAuthorization,
    command: CaptureConversationHistory,
  ): Promise<{
    plan: ConversationHistoryPlan
    state: 'recorded' | 'replayed'
  }>
  read(
    authorization: ResolvedStaffConversationAuthorization,
    id: string,
  ): Promise<ConversationHistoryPlan>
}
