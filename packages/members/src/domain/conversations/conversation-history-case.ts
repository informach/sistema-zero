import { Sha256Schema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { HistoryIdentityRecord } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import type { ConversationHistoryClassificationView } from './conversation-history-classification'

export const ConversationHistoryCaseQuerySchema = z.strictObject({
  planId: IdentityUuidSchema,
  conversationId: IdentityUuidSchema,
  subjectId: IdentityUuidSchema,
  expectedPlanHash: Sha256Schema,
  expectedSourceHash: Sha256Schema,
  limit: z.number().int().min(1).max(100),
  after: z
    .strictObject({ createdAt: z.iso.datetime({ precision: 6 }), id: IdentityUuidSchema })
    .optional(),
})
export type ConversationHistoryCaseQuery = z.infer<typeof ConversationHistoryCaseQuerySchema>

export interface ConversationHistoryCaseThread {
  id: string
  subjectId: string
  historicalAccountId: string | null
  audience: 'kids' | 'adult'
  contextType: string
  contextRef: string | null
  broadcastId: string | null
  workflowStatus: string
  courseId: string | null
  lessonId: string | null
  title: string | null
  createdAt: string
  lastMessageAt: string
  studentLastReadAt: string | null
  teacherLastReadAt: string | null
}
export interface ConversationHistoryCaseMessage {
  id: string
  authorRole: 'student' | 'teacher'
  authorId: string | null
  authorName: string | null
  body: string
  spoken: boolean
  /** Original JSON evidence, not HTML or a trusted current lesson/activity. */
  helpContext: unknown
  createdAt: string
}
interface CaseReference {
  planId: string
  conversationId: string
  capturedSourceHash: string
}
export type ConversationHistoryCase = CaseReference &
  (
    | { state: 'missing'; currentSourceHash: null }
    | {
        state: 'erased'
        currentSourceHash: null
        erasure: { operationId: string; purgedAt: string }
      }
    | { state: 'changed'; currentSourceHash: string }
    | {
        state: 'current'
        currentSourceHash: string
        thread: ConversationHistoryCaseThread
        messages: ConversationHistoryCaseMessage[]
        messageCount: number
        staffReadCount: number
        after: NonNullable<ConversationHistoryCaseQuery['after']> | null
        done: boolean
        identity: { record: HistoryIdentityRecord; hash: string }
        currentReview: {
          classification: ConversationHistoryClassificationView
          reason: string
        } | null
      }
  )
