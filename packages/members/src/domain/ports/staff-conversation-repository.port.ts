import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import type {
  LearningConversationCursor,
  LearningConversationReceipt,
  StaffConversationReply,
  StaffConversationStart,
  StaffConversationSubmissionStart,
  StaffConversationTarget,
  StaffConversationWorkflow,
} from '../conversations/learning-conversation'
import type { LearningConversationView } from './learning-conversation-repository.port'
import type { TeacherMessageRecord } from './teacher-thread-repository.port'

/** Storage only: caller must separately authorize the actual conversation attendance scope. */
export interface StaffConversationRepository {
  startForSubmission(
    authorization: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    directory: StaffRecipientDirectory | null,
    command: StaffConversationSubmissionStart,
  ): Promise<LearningConversationReceipt>
  start(
    authorization: ResolvedStaffConversationAuthorization,
    directory: StaffRecipientDirectory,
    command: StaffConversationStart,
  ): Promise<LearningConversationReceipt>
  /** CAS on observed status/last message, without changing either side's watermark. */
  setWorkflow(
    authorization: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    command: StaffConversationWorkflow,
  ): Promise<LearningConversationView>
  read(
    authorization: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    before?: LearningConversationCursor,
  ): Promise<{
    conversation: LearningConversationView
    messages: TeacherMessageRecord[]
    nextCursor: LearningConversationCursor | null
  }>
  reply(
    authorization: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    command: StaffConversationReply,
  ): Promise<LearningConversationReceipt>
  markRead(
    authorization: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ): Promise<void>
}
