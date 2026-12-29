import type { HistoryIdentityInspection } from '@sistemazero/core/learning-identity'
import type {
  ConversationHistoryCase,
  ConversationHistoryCaseQuery,
} from '../conversations/conversation-history-case'

export interface ConversationHistoryCaseReader {
  read(
    inspection: HistoryIdentityInspection,
    query: ConversationHistoryCaseQuery,
  ): Promise<ConversationHistoryCase>
}
