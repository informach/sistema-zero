import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  ConversationHistoryPage,
  ConversationHistoryQuery,
} from '../conversations/conversation-history'

/** Internal administrative migration conference. No source data is copied or classified. */
export interface ConversationHistoryReader {
  preview(
    authorization: ResolvedStaffConversationAuthorization,
    input: ConversationHistoryQuery,
  ): Promise<ConversationHistoryPage>
}
