import type { HistoryIdentityInspection } from '@sistemazero/core/learning-identity'
import type {
  ConversationHistoryImportReceipt,
  ImportConversationHistory,
} from '../conversations/conversation-history-import'

export interface ConversationHistoryImportRepository {
  import(
    inspection: HistoryIdentityInspection,
    command: ImportConversationHistory,
  ): Promise<ConversationHistoryImportReceipt>
}
