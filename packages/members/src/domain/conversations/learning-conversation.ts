import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

/** PostgreSQL char_length counts code points; the UTF-16 bound limits parser work first. */
export const ConversationMessageBodySchema = z
  .string()
  .max(16000)
  .trim()
  .refine((value) => {
    const length = [...value].length
    return length >= 1 && length <= 8000
  }, 'Escreva de 1 a 8000 caracteres.')

/** Presentation/operational scope, never an authorization or a substitute subject ID. */
export const LearningConversationScopeSchema = z.strictObject({
  audience: z.enum(['kids', 'adult']),
  scopeKey: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9][a-z0-9:._/-]*$/),
})
export type LearningConversationScope = z.infer<typeof LearningConversationScopeSchema>

/** Server-selected storage target, not an attendance/access decision. */
export const StaffConversationTargetSchema = z.strictObject({
  subject: LearningSubjectSchema,
  scope: LearningConversationScopeSchema,
})
export type StaffConversationTarget = z.infer<typeof StaffConversationTargetSchema>

export const StaffConversationReplySchema = z.strictObject({
  id: IdentityUuidSchema,
  conversationId: IdentityUuidSchema,
  body: ConversationMessageBodySchema,
  authorName: z.string().max(200).nullable(),
})
export type StaffConversationReply = z.infer<typeof StaffConversationReplySchema>

/** Compare the observed operational state; never resolves over a newer message. */
export const StaffConversationWorkflowSchema = z.strictObject({
  conversationId: IdentityUuidSchema,
  expected: z.strictObject({
    lastMessageSequence: z.number().int().min(0).max(2_147_483_647),
    workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']),
  }),
  workflowStatus: z.enum(['waiting_teacher', 'waiting_student', 'resolved']),
})
export type StaffConversationWorkflow = z.infer<typeof StaffConversationWorkflowSchema>

const contextTarget = z
  .strictObject({
    kind: z.literal('context'),
    contextType: z.enum([
      'studio_submission',
      'mural_publication',
      'general',
      'lesson_section',
      'pinta_recovery',
      'workshop_occurrence',
    ]),
    contextRef: z.string().min(1).max(500).nullable(),
  })
  .superRefine((target, ctx) => {
    if ((target.contextType === 'general') !== (target.contextRef === null))
      ctx.addIssue({
        code: 'custom',
        path: ['contextRef'],
        message: 'Referência incompatível com o contexto.',
      })
  })

export const LearningConversationPostSchema = z.strictObject({
  id: IdentityUuidSchema,
  target: z.discriminatedUnion('kind', [
    contextTarget,
    z.strictObject({ kind: z.literal('conversation'), conversationId: IdentityUuidSchema }),
  ]),
  body: ConversationMessageBodySchema,
  spoken: z.boolean(),
  /** Server-supplied display snapshot. Author ID is always derived from the subject. */
  authorName: z.string().max(200).nullable(),
  helpContext: z
    .strictObject({
      courseSlug: z.string(),
      lessonId: IdentityUuidSchema,
      sectionId: IdentityUuidSchema,
      sectionTitle: z.string(),
      revision: z.string().nullable(),
      pending: z.array(z.string()),
    })
    .nullable(),
  /**
   * O segundo do vídeo da parte quando a pessoa perguntou (Lote 10 da melhoria do admin). Fica
   * numa coluna própria da mensagem, fora do `helpContext` que os apps leem.
   */
  videoSecond: z.number().int().min(0).max(86_400).nullable().optional(),
})
export type LearningConversationPost = z.infer<typeof LearningConversationPostSchema>

export const LearningConversationMetadataSchema = z.strictObject({
  courseId: IdentityUuidSchema.nullable(),
  lessonId: IdentityUuidSchema.nullable(),
  title: z.string().nullable(),
})
export type LearningConversationMetadata = z.infer<typeof LearningConversationMetadataSchema>

/** New child attendance uses current Auth directory facts, not a caller-supplied identity. */
export const StaffConversationStartSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    contextType: z.enum(['studio_submission', 'general']),
    contextRef: z.string().min(1).max(500).nullable(),
    metadata: LearningConversationMetadataSchema,
    body: ConversationMessageBodySchema,
    authorName: z.string().max(200).nullable(),
  })
  .superRefine((value, ctx) => {
    if ((value.contextType === 'general') !== (value.contextRef === null))
      ctx.addIssue({
        code: 'custom',
        path: ['contextRef'],
        message: 'Referência incompatível com o contexto.',
      })
  })
export type StaffConversationStart = z.infer<typeof StaffConversationStartSchema>
export const StaffConversationSubmissionStartSchema = z.strictObject({
  id: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  blockId: IdentityUuidSchema,
  body: ConversationMessageBodySchema,
  authorName: z.string().max(200).nullable(),
})
export type StaffConversationSubmissionStart = z.infer<
  typeof StaffConversationSubmissionStartSchema
>

/** Per-conversation sequence is stable even when two messages have the same timestamp. */
export const LearningConversationCursorSchema = z.strictObject({
  sequence: z.number().int().positive().max(2_147_483_647),
})
export type LearningConversationCursor = z.infer<typeof LearningConversationCursorSchema>

export const LearningConversationInboxCursorSchema = z.strictObject({
  lastMessageAt: z.iso.datetime({ precision: 6 }),
  id: IdentityUuidSchema,
})
export const LearningConversationInboxQuerySchema = z.strictObject({
  limit: z.number().int().min(1).max(100).default(50),
  before: LearningConversationInboxCursorSchema.optional(),
})
export type LearningConversationInboxQuery = z.input<typeof LearningConversationInboxQuerySchema>
export type LearningConversationInboxCursor = z.infer<typeof LearningConversationInboxCursorSchema>

export interface LearningConversationReceipt {
  conversationId: string
  messageId: string
  createdAt: string
  state: 'recorded' | 'replayed'
}
