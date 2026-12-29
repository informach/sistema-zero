import type { HistoryIdentityInspection } from '@sistemazero/core/learning-identity'
import type {
  BackupConversationHistory,
  ConversationHistoryBackupReceipt,
} from '../conversations/conversation-history-backup'

export interface ConversationHistoryBackupRepository {
  create(
    authority: HistoryIdentityInspection,
    command: BackupConversationHistory,
  ): Promise<ConversationHistoryBackupReceipt>
}
