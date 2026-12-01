import type {
  ConversationDeliveryLifecycle,
  ConversationDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import type {
  AppendSystemTeamBroadcastRecipients,
  ConfirmSystemTeamBroadcast,
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastDeliveryResult,
  SystemTeamBroadcastPreview,
} from '../conversations/system-team-broadcast'

/** Storage/purpose ledger only. Does not form or authorize the commercial/attendance audience. */
export interface SystemTeamBroadcastRepository {
  prepare(
    authority: ResolvedStaffConversationAuthorization,
    command: PrepareSystemTeamBroadcast,
  ): Promise<void>
  append(
    directory: StaffRecipientDirectory,
    command: AppendSystemTeamBroadcastRecipients,
  ): Promise<void>
  preview(
    authority: ResolvedStaffConversationAuthorization,
    id: string,
  ): Promise<SystemTeamBroadcastPreview>
  confirm(
    authority: ResolvedStaffConversationAuthorization,
    command: ConfirmSystemTeamBroadcast,
  ): Promise<void>
  cancel(authority: ResolvedStaffConversationAuthorization, id: string): Promise<void>
  pending(): Promise<ConversationDeliveryLifecycleRequest | null>
  deliver(
    facts: ConversationDeliveryLifecycle,
    request: ConversationDeliveryLifecycleRequest,
  ): Promise<SystemTeamBroadcastDeliveryResult[]>
}
