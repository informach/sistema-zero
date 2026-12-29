import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  MarkSystemTeamConversationsRead,
  SystemTeamConversationsReadReceipt,
} from '../conversations/system-team-conversation-read'

/** Current own global platform-team purpose; monotonic read state, no message nonce. */
export interface SystemTeamConversationReadRepository {
  mark(
    authority: ResolvedStaffConversationAuthorization,
    command: MarkSystemTeamConversationsRead,
  ): Promise<SystemTeamConversationsReadReceipt>
}
