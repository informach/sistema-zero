import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * Motivos de retirada. Só `safety` bloqueia a leitura já fixada; os outros tiram a revisão da
 * lista nova e preservam quem já a abriu pelo `revisionId`.
 */
export const ActivityWithdrawalReasonSchema = z.enum([
  'correction',
  'pedagogical_error',
  'safety',
  'retired',
])
export const ActivityRevisionWithdrawalViewSchema = z
  .strictObject({
    reason: ActivityWithdrawalReasonSchema,
    impact: z.string(),
    replacementRevisionId: IdentityUuidSchema.nullable(),
    blocksExecution: z.boolean(),
    withdrawnBy: IdentityUuidSchema,
    withdrawnAt: InstantSchema,
  })
  .readonly()
/** Revisão publicada: imutável; nova publicação cria outra, nunca altera esta. */
export const ActivityRevisionViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    number: z.number().int().min(1),
    title: z.string(),
    contentSha256: Sha256Schema,
    previewId: IdentityUuidSchema,
    reviewId: IdentityUuidSchema,
    publishedBy: IdentityUuidSchema,
    approvedBy: IdentityUuidSchema,
    publishedAt: InstantSchema,
    current: z.boolean(),
    withdrawal: ActivityRevisionWithdrawalViewSchema.nullable(),
  })
  .readonly()
export const WithdrawActivityRevisionCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    revisionId: IdentityUuidSchema,
    /** Ponteiro vigente da atividade visto por quem retira (CAS contra publicação concorrente). */
    expectedCurrentRevisionId: IdentityUuidSchema.nullable(),
    reason: ActivityWithdrawalReasonSchema,
    impact: z.string().trim().min(20).max(2_000),
    /** Revisão posterior da mesma atividade que passa a valer; `null` deixa a atividade sem vigente. */
    replacementRevisionId: IdentityUuidSchema.nullable(),
  })
  .refine((command) => command.replacementRevisionId !== command.revisionId, {
    path: ['replacementRevisionId'],
    message: 'A revisão não substitui a si mesma.',
  })
  .readonly()
export type ActivityWithdrawalReason = z.infer<typeof ActivityWithdrawalReasonSchema>
export type ActivityRevisionView = z.infer<typeof ActivityRevisionViewSchema>
export type WithdrawActivityRevisionCommand = z.infer<typeof WithdrawActivityRevisionCommandSchema>
