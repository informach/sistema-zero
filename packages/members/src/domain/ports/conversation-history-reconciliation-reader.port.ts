import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  ConversationHistoryReconciliation,
  ReconcileConversationHistory,
} from '../conversations/conversation-history-reconciliation'

export interface ConversationHistoryReconciliationReader {
  read(
    authority: ResolvedStaffConversationAuthorization,
    query: ReconcileConversationHistory,
  ): Promise<ConversationHistoryReconciliation>
}
