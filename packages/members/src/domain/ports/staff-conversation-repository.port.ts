import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  LearningConversationCursor,
  LearningConversationReceipt,
  StaffConversationReply,
  StaffConversationTarget,
} from '../conversations/learning-conversation'
import type { LearningConversationView } from './learning-conversation-repository.port'
import type { TeacherMessageRecord } from './teacher-thread-repository.port'

/** Storage only: caller must separately authorize the actual conversation attendance scope. */
export interface StaffConversationRepository {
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
