import type { HistoryIdentityInspection } from '@sistemazero/core/learning-identity'
import type {
  ClassifyConversationHistory,
  ConversationHistoryClassificationView,
} from '../conversations/conversation-history-classification'

export interface ConversationHistoryClassificationRepository {
  classify(
    inspection: HistoryIdentityInspection,
    command: ClassifyConversationHistory,
  ): Promise<{
    classification: ConversationHistoryClassificationView
    state: 'recorded' | 'replayed'
  }>
}
