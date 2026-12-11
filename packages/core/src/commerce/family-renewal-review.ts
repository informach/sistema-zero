import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { FamilyRenewalTargetSchema } from './family-renewal'

export const FAMILY_RENEWAL_REVIEW_PENDING_MS = 30 * 60000
export const FAMILY_RENEWAL_INSPECTION_TTL_MS = 15 * 60000
export const FamilyRenewalReviewCursorSchema = z.strictObject({
  requestedAt: InstantSchema,
  operationId: IdentityUuidSchema,
})
export const FamilyRenewalReviewQuerySchema = z.strictObject({
  cursor: FamilyRenewalReviewCursorSchema.nullable().default(null),
  limit: z.number().int().min(1).max(25).default(25),
})
export const FamilyRenewalReviewItemSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  familyId: IdentityUuidSchema,
  target: FamilyRenewalTargetSchema,
  state: z.enum(['requested', 'needs_review']),
  requestedAt: InstantSchema,
  attempts: z.number().int().nonnegative(),
  nextAttemptAt: InstantSchema.nullable(),
  workerActive: z.boolean(),
  issue: z
    .enum([
      'contract_refused',
      'cancellation_pending',
      'cancellation_unavailable',
      'contacts_unavailable',
      'recipient_missing',
      'delivery_failed',
      'unclassified',
    ])
    .nullable(),
})
export const FamilyRenewalReviewPageSchema = z.strictObject({
  items: z.array(FamilyRenewalReviewItemSchema).max(25),
  nextCursor: FamilyRenewalReviewCursorSchema.nullable(),
})
export const InspectFamilyRenewalSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  requestId: IdentityUuidSchema,
})
export const FamilyRenewalInspectionSchema = z
  .strictObject({
    inspectionId: IdentityUuidSchema,
    inspectionHash: z.string().regex(/^[a-f0-9]{64}$/),
    snapshot: FamilyRenewalReviewItemSchema,
    contract: z.enum(['matched', 'changed']),
    checkedAt: InstantSchema,
    expiresAt: InstantSchema,
    canRetry: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const checked = Date.parse(value.checkedAt),
      end = Date.parse(value.expiresAt)
    if (
      end <= checked ||
      end > checked + FAMILY_RENEWAL_INSPECTION_TTL_MS ||
      Date.parse(value.snapshot.requestedAt) > checked ||
      (value.canRetry && (value.contract !== 'matched' || value.snapshot.workerActive))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Conferência fora da janela ou do estado permitido.',
      })
  })
export const RetryFamilyRenewalSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  inspectionId: IdentityUuidSchema,
  inspectionHash: z.string().regex(/^[a-f0-9]{64}$/),
  requestId: IdentityUuidSchema,
  confirmed: z.literal(true),
})
/** Histórico da retomada aceita; o estado financeiro atual continua sendo lido do Payments. */
export const FamilyRenewalRetryReceiptSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  inspectionId: IdentityUuidSchema,
  requestId: IdentityUuidSchema,
  state: z.literal('accepted'),
  acceptedAt: InstantSchema,
})
export type FamilyRenewalReviewItem = z.infer<typeof FamilyRenewalReviewItemSchema>
export type FamilyRenewalInspection = z.infer<typeof FamilyRenewalInspectionSchema>
export type FamilyRenewalRetryReceipt = z.infer<typeof FamilyRenewalRetryReceiptSchema>
