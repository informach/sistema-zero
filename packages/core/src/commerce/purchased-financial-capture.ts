import type { BillingPeriod } from '../billing'
import { IdentityUuidSchema } from '../identity'
import {
  type FinancialSourceFacts,
  FinancialSourceLookupRequestSchema,
  FinancialSourceObservationSchema,
  type FinancialSourceReference,
  verifyCurrentFinancialSourceObservation,
} from './financial-source-snapshot'
import {
  type PurchasedOfferSnapshotV2,
  parsePurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from './purchased-offer-snapshot'

export type PurchasedFinancialReviewReason =
  | 'SOURCE_UNAVAILABLE'
  | 'INITIAL_CAPTURE_UNAVAILABLE'
  | 'CAPTURE_MISSING'
  | 'CAPTURE_IDENTITY_UNAVAILABLE'
  | 'CAPTURE_NOT_PAID'
  | 'CAPTURE_AMOUNT_MISMATCH'
  | 'CAPTURE_UNCONFIRMED'
  | 'CAPTURE_REVIEW'
  | 'CAPTURE_TIME_UNAVAILABLE'
  | 'CAPTURE_PERIOD_UNAVAILABLE'
  | 'FINANCING_UNQUALIFIED'
  | 'COMMERCIAL_AMOUNT_UNSAFE'

export type PurchasedFinancialCaptureAssessment =
  | { kind: 'PAID'; paymentId: string; paidAt: string; billingPeriod: BillingPeriod | null }
  | { kind: 'REVIEW'; reason: PurchasedFinancialReviewReason }

export class PurchasedFinancialCaptureConflictError extends Error {
  readonly code = 'PURCHASED_FINANCIAL_CAPTURE_CONFLICT'
  constructor() {
    super('A prova financeira não corresponde ao contrato original da compra.')
  }
}

/**
 * Qualified cash, not an account/grant authorization. The caller supplies the original accepted
 * source, consumer and initial capture from trusted stored/attested authority, never the response.
 * Call before Auth, observe again after Auth, and retain the original lease through Members commit.
 */
export async function verifyPurchasedFinancialCapture(
  value: unknown,
  input: {
    source: FinancialSourceReference['source']
    expectedConsumerId: string
    purchaseContractId: string
    initialPaymentId: string
    paymentId: string
    commercial: PurchasedOfferSnapshotV2
    clock: () => Date
  },
) {
  // Clone/validate every caller-owned authority input before the first hash yields.
  const source = FinancialSourceLookupRequestSchema.parse({ source: input.source }).source,
    purchaseContractId = IdentityUuidSchema.parse(input.purchaseContractId),
    initialPaymentId = IdentityUuidSchema.parse(input.initialPaymentId),
    paymentId = IdentityUuidSchema.parse(input.paymentId),
    expectedConsumerId = input.expectedConsumerId,
    clock = input.clock,
    captured = FinancialSourceObservationSchema.parse(value),
    commercial = parsePurchasedOfferSnapshot(input.commercial)
  if (
    commercial?.version !== 2 ||
    (source.kind === 'subscription') !== (commercial.pricingMode === 'subscription') ||
    (source.kind === 'payment' && (source.id !== paymentId || initialPaymentId !== paymentId))
  )
    throw new PurchasedFinancialCaptureConflictError()
  const hash = await purchasedOfferFingerprint(commercial)
  const observation = await verifyCurrentFinancialSourceObservation(captured, {
    source,
    expectedConsumerId,
    clock,
  })
  const facts = observation.snapshot.facts
  if (
    facts.purchaseContract?.id !== purchaseContractId ||
    facts.purchaseContract.hash !== hash ||
    facts.billingIntervalMonths !== commercial.billingIntervalMonths ||
    (facts.initialPaymentId !== undefined && facts.initialPaymentId !== initialPaymentId)
  )
    throw new PurchasedFinancialCaptureConflictError()
  const assessment = assessCapture(
    facts,
    paymentId,
    initialPaymentId,
    commercial,
    observation.snapshot.capturedAt,
  )
  return { observation, assessment }
}

function assessCapture(
  facts: FinancialSourceFacts,
  paymentId: string,
  initialPaymentId: string,
  commercial: PurchasedOfferSnapshotV2,
  capturedAt: string,
): PurchasedFinancialCaptureAssessment {
  const review = (reason: PurchasedFinancialReviewReason): PurchasedFinancialCaptureAssessment => ({
    kind: 'REVIEW',
    reason,
  })
  if (facts.unavailable) return review('SOURCE_UNAVAILABLE')
  if (facts.source.kind === 'subscription' && facts.initialPaymentId === undefined)
    return review('INITIAL_CAPTURE_UNAVAILABLE')
  if (
    ![
      commercial.listPriceCents,
      commercial.chargedPriceCents,
      commercial.discountCents,
      commercial.planChangeCreditCents ?? 0,
    ].every(Number.isSafeInteger)
  )
    return review('COMMERCIAL_AMOUNT_UNSAFE')
  const capture = facts.captures.find((item) => item.paymentId === paymentId)
  if (!capture) return review('CAPTURE_MISSING')
  if (capture.state !== 'PAID') return review('CAPTURE_NOT_PAID')
  if (capture.providerPaymentId === null) return review('CAPTURE_IDENTITY_UNAVAILABLE')
  const amount =
    paymentId === initialPaymentId ? commercial.chargedPriceCents : commercial.listPriceCents
  if (capture.amountInCents !== BigInt(amount).toString()) return review('CAPTURE_AMOUNT_MISMATCH')
  if (!capture.ledgerConfirmed) return review('CAPTURE_UNCONFIRMED')
  if (capture.paidAt === null || Date.parse(capture.paidAt) > Date.parse(capturedAt))
    return review('CAPTURE_TIME_UNAVAILABLE')
  if (
    capture.providerReview?.occurrences.some(
      (item) =>
        item.resolution === null ||
        Date.parse(item.observedAt) > Date.parse(capturedAt) ||
        Date.parse(item.resolution.observedAt) > Date.parse(capturedAt),
    )
  )
    return review('CAPTURE_REVIEW')
  if (facts.source.kind === 'subscription' && capture.billingPeriod === null)
    return review('CAPTURE_PERIOD_UNAVAILABLE')
  // A smaller first payment does not itself prove the original credit is still financing it.
  // A later independently paid full-price cycle has its own monetary basis.
  if (paymentId === initialPaymentId && commercial.planChangeCreditCents !== undefined)
    return review('FINANCING_UNQUALIFIED')
  return { kind: 'PAID', paymentId, paidAt: capture.paidAt, billingPeriod: capture.billingPeriod }
}
