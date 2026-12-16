import type { LearningStorageContext, LearningSubject } from '@sistemazero/core/learning-identity'
import type {
  LearningConversationCursor,
  LearningConversationInboxCursor,
  LearningConversationInboxQuery,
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
  subject: LearningSubject
  audience: 'kids' | 'adult'
  lastMessageSequence: number
  courseTitle?: string | null
  /** "aula 2" e o título da aula (Mesa da família, lote 6); só quando a conversa tem `lessonId`. */
  lessonLabel?: string | null
  lessonTitle?: string | null
  contextType: TeacherThreadContext
  contextRef: string | null
  workflowStatus: TeacherWorkflowStatus
  lastMessageAt: Date
  studentLastReadAt: Date | null
  unread: boolean
  createdAt: Date
}

export interface LearningConversationRepository {
  unreadCount(context: LearningStorageContext, scope: LearningConversationScope): Promise<number>
  list(
    context: LearningStorageContext,
    scope: LearningConversationScope,
    input?: LearningConversationInboxQuery,
  ): Promise<{
    conversations: Array<
      LearningConversationView & {
        lastMessagePreview: string | null
        lastMessageRole: 'teacher' | 'student' | null
        messageCount: number
      }
    >
    nextCursor: LearningConversationInboxCursor | null
  }>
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
