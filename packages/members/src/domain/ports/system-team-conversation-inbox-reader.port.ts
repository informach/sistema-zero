import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  SystemTeamConversationInbox,
  SystemTeamConversationInboxQuery,
} from '../conversations/system-team-conversation-inbox'

/** Global System Zero team only; never an institution attendance grant. */
export interface SystemTeamConversationInboxReader {
  read(
    authority: ResolvedStaffConversationAuthorization,
    query: SystemTeamConversationInboxQuery,
  ): Promise<SystemTeamConversationInbox>
}
