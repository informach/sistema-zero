import type {
  ConversationDeliveryLifecycle,
  ConversationDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import type { BroadcastEligibility } from '../conversations/broadcast-eligibility'
import type {
  AppendSystemTeamBroadcastRecipients,
  ConfirmSystemTeamBroadcast,
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastDeliveryResult,
  SystemTeamBroadcastPreview,
} from '../conversations/system-team-broadcast'
import type {
  SystemTeamBroadcastDetail,
  SystemTeamBroadcastListPage,
  SystemTeamBroadcastListQuery,
  SystemTeamBroadcastRecipientsQuery,
} from '../conversations/system-team-broadcast-query'

/** Storage/purpose ledger only. Does not form or authorize the commercial/attendance audience. */
export interface SystemTeamBroadcastRepository {
  prepared(
    authority: ResolvedStaffConversationAuthorization,
    id: string,
  ): Promise<PrepareSystemTeamBroadcast | null>
  list(
    authority: ResolvedStaffConversationAuthorization,
    query: SystemTeamBroadcastListQuery,
  ): Promise<SystemTeamBroadcastListPage>
  detail(
    authority: ResolvedStaffConversationAuthorization,
    id: string,
    query: SystemTeamBroadcastRecipientsQuery,
  ): Promise<SystemTeamBroadcastDetail>
  prepare(
    authority: ResolvedStaffConversationAuthorization,
    command: PrepareSystemTeamBroadcast,
  ): Promise<void>
  append(
    directory: StaffRecipientDirectory,
    command: AppendSystemTeamBroadcastRecipients,
    eligibility?: BroadcastEligibility,
    management?: ResolvedStaffConversationAuthorization,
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
  deliveryAudience(
    request: ConversationDeliveryLifecycleRequest,
  ): Promise<PrepareSystemTeamBroadcast['audience']>
  pending(id?: string): Promise<ConversationDeliveryLifecycleRequest | null>
  deliver(
    facts: ConversationDeliveryLifecycle,
    request: ConversationDeliveryLifecycleRequest,
    eligibility: BroadcastEligibility,
  ): Promise<SystemTeamBroadcastDeliveryResult[]>
}
