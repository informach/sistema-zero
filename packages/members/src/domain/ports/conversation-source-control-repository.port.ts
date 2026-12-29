import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  ActivateConversationSource,
  ConversationSourceActivationReceipt,
  ConversationSourceFreezeReceipt,
  FreezeConversationSource,
} from '../conversations/conversation-source-control'

export interface ConversationSourceControlRepository {
  freeze(
    authority: ResolvedStaffConversationAuthorization,
    command: FreezeConversationSource,
  ): Promise<ConversationSourceFreezeReceipt>
}

export interface ConversationSourceActivationRepository {
  activate(
    authority: ResolvedStaffConversationAuthorization,
    command: ActivateConversationSource,
  ): Promise<ConversationSourceActivationReceipt>
}
