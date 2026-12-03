import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const ConversationBroadcastAudienceSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('student'), profileId: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('course'), courseId: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('kids') }),
])
export const ConversationBroadcastPrepareSchema = z.strictObject({
  id: IdentityUuidSchema,
  audience: ConversationBroadcastAudienceSchema,
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(8000),
})
export const ConversationBroadcastConfirmSchema = z.strictObject({
  expectedManifestHash: Sha256Schema,
  expectedRecipients: z.number().int().positive().max(2147483647),
})
export const CONVERSATION_BROADCAST_CANCELLATIONS = [
  'profile_missing',
  'profile_archived',
  'admission_pending',
  'custody_changed',
  'identity_changed',
  'profile_erased',
  'author_removed',
  'cancelled_by_author',
  'license_ended',
  'course_unavailable',
  'learning_locked',
] as const
export const ConversationBroadcastCursorSchema = z.strictObject({
  createdAt: z.iso.datetime({ precision: 6 }),
  id: IdentityUuidSchema,
})
export type ConversationBroadcastCursor = z.infer<typeof ConversationBroadcastCursorSchema>
export const ConversationBroadcastSummarySchema = z.strictObject({
  id: IdentityUuidSchema,
  authorId: IdentityUuidSchema,
  authorName: z.string().nullable(),
  title: z.string(),
  audience: ConversationBroadcastAudienceSchema,
  state: z.enum(['draft', 'confirmed', 'cancelled']),
  createdAt: InstantSchema,
  confirmedAt: InstantSchema.nullable(),
  cancelledAt: InstantSchema.nullable(),
  isAuthor: z.boolean(),
  recipients: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  delivered: z.number().int().nonnegative(),
  cancelled: z.number().int().nonnegative(),
  read: z.number().int().nonnegative(),
  preparation: z.strictObject({
    expectedRecipients: z.number().int().positive().nullable(),
    complete: z.boolean(),
  }),
})
export const ConversationBroadcastPageSchema = z.strictObject({
  items: z.array(ConversationBroadcastSummarySchema),
  nextCursor: ConversationBroadcastCursorSchema.nullable(),
})
export const ConversationBroadcastRecipientSchema = z
  .strictObject({
    subject: z.strictObject({ kind: z.literal('learner_profile'), profileId: IdentityUuidSchema }),
    displayName: z.string(),
    conversationId: IdentityUuidSchema,
    status: z.enum(['pending', 'delivered', 'cancelled']),
    cancellationReason: z.enum(CONVERSATION_BROADCAST_CANCELLATIONS).nullable(),
    read: z.boolean(),
  })
  .superRefine((row, ctx) => {
    if ((row.status === 'cancelled') !== (row.cancellationReason !== null))
      ctx.addIssue({ code: 'custom', message: 'Motivo não corresponde à situação da entrega.' })
  })
export const ConversationBroadcastDetailSchema = ConversationBroadcastSummarySchema.extend({
  body: z.string(),
  manifestHash: Sha256Schema,
  matchingRecipients: z.number().int().nonnegative(),
  nextCursor: IdentityUuidSchema.nullable(),
  items: z.array(ConversationBroadcastRecipientSchema),
})
export type ConversationBroadcastSummary = z.infer<typeof ConversationBroadcastSummarySchema>
export type ConversationBroadcastPage = z.infer<typeof ConversationBroadcastPageSchema>
export type ConversationBroadcastDetail = z.infer<typeof ConversationBroadcastDetailSchema>
