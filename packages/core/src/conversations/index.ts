import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { LearningSubjectSchema } from '../learning-identity'

const context = z.enum([
  'studio_submission',
  'mural_publication',
  'general',
  'lesson_section',
  'pinta_recovery',
  /** Ajuda pedida numa oficina ao vivo: vai à equipe do encontro (proposta Família, Etapa 4). */
  'workshop_occurrence',
])
const workflow = z.enum(['waiting_teacher', 'waiting_student', 'resolved'])
const instant = z.iso.datetime()
const fields = {
  id: IdentityUuidSchema,
  subject: LearningSubjectSchema,
  audience: z.enum(['kids', 'adult']),
  contextType: context,
  contextRef: z.string().nullable(),
  courseId: IdentityUuidSchema.nullable(),
  courseTitle: z.string().nullable().optional(),
  lessonId: IdentityUuidSchema.nullable(),
  /**
   * Mesa da família, lote 6 (OPCIONAIS: o members antigo não manda): "aula 2", a posição da aula
   * no curso entre as publicadas, e o título dela. Só quando a conversa tem `lessonId`.
   */
  lessonLabel: z.string().max(40).nullable().optional(),
  lessonTitle: z.string().nullable().optional(),
  title: z.string().nullable(),
  workflowStatus: workflow,
  lastMessageSequence: z.number().int().nonnegative(),
  lastMessageAt: instant,
  createdAt: instant,
  unread: z.boolean(),
}
export const ConversationMessageSchema = z.strictObject({
  id: IdentityUuidSchema,
  threadId: IdentityUuidSchema,
  authorRole: z.enum(['student', 'teacher']),
  authorId: IdentityUuidSchema.nullable(),
  authorName: z.string().nullable(),
  body: z.string(),
  spoken: z.boolean(),
  createdAt: instant,
  helpContext: z
    .strictObject({
      courseSlug: z.string(),
      lessonId: IdentityUuidSchema,
      sectionId: IdentityUuidSchema,
      sectionTitle: z.string(),
      revision: z.string().nullable(),
      pending: z.array(z.string()),
    })
    .nullable()
    .optional(),
})
export const ConversationViewSchema = z.strictObject({
  ...fields,
  studentLastReadAt: instant.nullable(),
  messages: z.array(ConversationMessageSchema),
  nextCursor: z.string().nullable(),
})
export const ConversationSummarySchema = z.strictObject({
  ...fields,
  lastMessagePreview: z.string().nullable(),
  lastMessageRole: z.enum(['student', 'teacher']).nullable(),
  messageCount: z.number().int().nonnegative(),
  displayName: z.string().nullable().optional(),
})
export const ConversationPageSchema = z.strictObject({
  threads: z.array(ConversationSummarySchema),
  nextCursor: z.string().nullable(),
})
export const TeamConversationPageSchema = ConversationPageSchema.extend({
  total: z.number().int().nonnegative(),
  unreadCount: z.number().int().nonnegative(),
})
export const ConversationReceiptSchema = z.strictObject({
  conversationId: IdentityUuidSchema,
  messageId: IdentityUuidSchema,
  createdAt: instant,
  state: z.enum(['recorded', 'replayed']),
})
export type ConversationView = z.infer<typeof ConversationViewSchema>
export type ConversationSummary = z.infer<typeof ConversationSummarySchema>
export type ConversationPage = z.infer<typeof ConversationPageSchema>
export type TeamConversationPage = z.infer<typeof TeamConversationPageSchema>
export type ConversationReceipt = z.infer<typeof ConversationReceiptSchema>
export const ConversationSubmissionTargetSchema = z.strictObject({
  subject: LearningSubjectSchema,
  audience: z.enum(['kids', 'adult']),
  courseId: IdentityUuidSchema,
  lessonId: IdentityUuidSchema,
  title: z.string(),
})
export type ConversationSubmissionTarget = z.infer<typeof ConversationSubmissionTargetSchema>
const project = z.unknown().refine((value) => value !== undefined, 'Entrega ausente.')
export const ConversationSubmissionViewSchema = z.strictObject({
  project,
  submittedAt: instant,
  message: z.string().nullable(),
  messageSpoken: z.boolean(),
  reviewedAt: instant.nullable(),
  reviewed: z.boolean(),
  previousSubmittedAt: instant.nullable(),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
})
export const ConversationPreviousSubmissionSchema = z.strictObject({
  project,
  submittedAt: instant,
  revision: z.string().regex(/^[a-f0-9]{64}$/),
})
export type ConversationSubmissionView = z.infer<typeof ConversationSubmissionViewSchema>
export const ConversationReadReceiptSchema = z.strictObject({
  conversations: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        readSequence: z.number().int().nonnegative(),
        changed: z.boolean(),
      }),
    )
    .superRefine((rows, ctx) => {
      if (new Set(rows.map((row) => row.id)).size !== rows.length)
        ctx.addIssue({ code: 'custom', message: 'Conversas repetidas no recibo.' })
    }),
})

export const ConversationRecipientPageSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      subject: z.strictObject({
        kind: z.literal('learner_profile'),
        profileId: IdentityUuidSchema,
      }),
      displayName: z.string(),
    }),
  ),
  nextCursor: IdentityUuidSchema.nullable(),
  total: z.number().int().nonnegative(),
})

/** A display/navigation key. Authorization always resolves this subject on the server. */
export function conversationSubjectId(subject: z.infer<typeof LearningSubjectSchema>) {
  return subject.kind === 'learner_profile' ? subject.profileId : subject.accountId
}

export * from './broadcasts'
