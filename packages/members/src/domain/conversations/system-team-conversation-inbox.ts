import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { LearningConversationInboxCursorSchema } from './learning-conversation'

export const SystemTeamConversationInboxQuerySchema = z.strictObject({
  audience: z.enum(['kids', 'adult']).optional(),
  subject: LearningSubjectSchema.optional(),
  subjectId: IdentityUuidSchema.optional(),
  subjects: z.array(LearningSubjectSchema).min(1).max(100).optional(),
  workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']).optional(),
  contextType: z
    .enum([
      'studio_submission',
      'mural_publication',
      'general',
      'lesson_section',
      'pinta_recovery',
      'workshop_occurrence',
    ])
    .optional(),
  courseId: IdentityUuidSchema.optional(),
  unreadOnly: z.boolean().default(false),
  limit: z.number().int().min(1).max(100).default(50),
  before: LearningConversationInboxCursorSchema.optional(),
})
export type SystemTeamConversationInboxQuery = z.input<
  typeof SystemTeamConversationInboxQuerySchema
>
export interface SystemTeamConversationSummary {
  id: string
  subject: z.infer<typeof LearningSubjectSchema>
  audience: 'kids' | 'adult'
  contextType:
    | 'studio_submission'
    | 'mural_publication'
    | 'general'
    | 'lesson_section'
    | 'pinta_recovery'
    | 'workshop_occurrence'
  contextRef: string | null
  workflowStatus: 'waiting_teacher' | 'waiting_student' | 'resolved'
  courseId: string | null
  courseTitle: string | null
  lessonId: string | null
  title: string | null
  lastMessageAt: string
  createdAt: string
  lastMessageSequence: number
  lastMessagePreview: string | null
  lastMessageRole: 'student' | 'teacher' | null
  messageCount: number
  unread: boolean
}
export interface SystemTeamConversationInbox {
  conversations: SystemTeamConversationSummary[]
  total: number
  unreadCount: number
  nextCursor: z.infer<typeof LearningConversationInboxCursorSchema> | null
}
