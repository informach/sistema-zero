import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type {
  LearningConversationCursor,
  LearningConversationMetadata,
  LearningConversationPost,
  LearningConversationReceipt,
  LearningConversationScope,
} from '../conversations/learning-conversation'
import type {
  TeacherMessageRecord,
  TeacherThreadContext,
  TeacherWorkflowStatus,
} from './teacher-thread-repository.port'

export interface LearningConversationView extends LearningConversationMetadata {
  id: string
  contextType: TeacherThreadContext
  contextRef: string | null
  workflowStatus: TeacherWorkflowStatus
  lastMessageAt: Date
  studentLastReadAt: Date | null
  unread: boolean
  createdAt: Date
}

export interface LearningConversationRepository {
  /** One transaction for the message, context, receipt and student watermark. No legacy fallback. */
  post(
    context: LearningStorageContext,
    scope: LearningConversationScope,
    command: LearningConversationPost,
    metadata: LearningConversationMetadata,
  ): Promise<LearningConversationReceipt>
  read(
    context: LearningStorageContext,
    scope: LearningConversationScope,
    conversationId: string,
    before?: LearningConversationCursor,
  ): Promise<{
    conversation: LearningConversationView
    messages: TeacherMessageRecord[]
    nextCursor: LearningConversationCursor | null
  }>
  /** Read up to the last persisted message under the same subject/conversation lock. */
  markRead(
    context: LearningStorageContext,
    scope: LearningConversationScope,
    conversationId: string,
  ): Promise<void>
}
