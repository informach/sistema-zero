import { z } from 'zod'

const cents = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
export const BonusReconciliationViewSchema = z.strictObject({
  originalBonusCents: cents,
  effectiveBonusCents: cents.nullable(),
  paidBonusCents: cents.nullable(),
  contractualOutstandingCents: cents.nullable(),
  settledCents: cents,
  reviewState: z.enum(['unverified', 'ready', 'pending', 'needs_review']),
  paidAmountKind: z.enum(['none', 'recorded', 'legacy_marker']),
  ledgerVersion: z.string().regex(/^\d+$/),
  asOf: z.iso.datetime().nullable(),
})
export type BonusReconciliationView = z.infer<typeof BonusReconciliationViewSchema>

export const BonusPaymentCommandSchema = z.strictObject({
  operationId: z.uuid().transform((id) => id.toLowerCase()),
  expectedLedgerVersion: z.string().regex(/^\d+$/),
  expectedBonusCents: cents.positive(),
  reference: z.string().trim().min(3).max(300),
})
export const BonusSettlementCommandSchema = z.strictObject({
  operationId: z.uuid().transform((id) => id.toLowerCase()),
  expectedLedgerVersion: z.string().regex(/^\d+$/),
  amountCents: cents.positive(),
  reference: z.string().trim().min(3).max(300),
})
/** Documentary contractual agreement; it does not classify a payment or move money. */
export const BonusLegacyReviewCommandSchema = z.strictObject({
  operationId: z.uuid().transform((id) => id.toLowerCase()),
  expectedLedgerVersion: z.string().regex(/^\d+$/),
  refundIds: z
    .array(z.uuid())
    .min(1)
    .max(20)
    .refine((ids) => new Set(ids).size === ids.length),
  agreedNetBonusCents: cents,
  reference: z.string().trim().min(10).max(300),
})
export type BonusPaymentCommand = z.infer<typeof BonusPaymentCommandSchema>
export type BonusSettlementCommand = z.infer<typeof BonusSettlementCommandSchema>
export type BonusLegacyReviewCommand = z.infer<typeof BonusLegacyReviewCommandSchema>
