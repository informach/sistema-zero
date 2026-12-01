import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  ConversationSourceFreezeReceipt,
  FreezeConversationSource,
} from '../conversations/conversation-source-control'

export interface ConversationSourceControlRepository {
  freeze(
    authority: ResolvedStaffConversationAuthorization,
    command: FreezeConversationSource,
  ): Promise<ConversationSourceFreezeReceipt>
}
