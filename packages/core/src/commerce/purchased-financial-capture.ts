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
type PurchasedFinancialSourceAuthority = {
  source: FinancialSourceReference['source']
  expectedConsumerId: string
  purchaseContractId: string
  initialPaymentId: string
  commercial: PurchasedOfferSnapshotV2
  clock: () => Date
}

async function verifyOriginalSource(value: unknown, input: PurchasedFinancialSourceAuthority) {
  // Clone/validate every caller-owned authority input before the first hash yields.
  const source = FinancialSourceLookupRequestSchema.parse({ source: input.source }).source,
    purchaseContractId = IdentityUuidSchema.parse(input.purchaseContractId),
    initialPaymentId = IdentityUuidSchema.parse(input.initialPaymentId),
    expectedConsumerId = input.expectedConsumerId,
    clock = input.clock,
    captured = FinancialSourceObservationSchema.parse(value),
    commercial = parsePurchasedOfferSnapshot(input.commercial)
  if (
    commercial?.version !== 2 ||
    (source.kind === 'subscription') !== (commercial.pricingMode === 'subscription') ||
    (source.kind === 'payment' && source.id !== initialPaymentId)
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
  return { observation, commercial, initialPaymentId }
}

export async function verifyPurchasedFinancialCapture(
  value: unknown,
  input: PurchasedFinancialSourceAuthority & { paymentId: string },
) {
  const paymentId = IdentityUuidSchema.parse(input.paymentId)
  const { observation, commercial, initialPaymentId } = await verifyOriginalSource(value, input)
  const facts = observation.snapshot.facts
  if (facts.source.kind === 'payment' && facts.source.id !== paymentId)
    throw new PurchasedFinancialCaptureConflictError()
  const assessment = assessCapture(
    facts,
    facts.captures.find((capture) => capture.paymentId === paymentId),
    initialPaymentId,
    commercial,
    observation.snapshot.capturedAt,
  )
  return { observation, assessment }
}

/** Initial role is already proven by the immutable source. A later capture can
 * independently fund first delivery, without being relabelled as the initial one.
 * Verify/hash the bounded snapshot once; assess each capture in linear time. */
export async function verifyRecoverablePurchasedCapture(
  value: unknown,
  input: PurchasedFinancialSourceAuthority,
) {
  const { observation, commercial, initialPaymentId } = await verifyOriginalSource(value, input)
  const facts = observation.snapshot.facts
  let selected: Extract<PurchasedFinancialCaptureAssessment, { kind: 'PAID' }> | undefined
  let initialAssessment: PurchasedFinancialCaptureAssessment | undefined
  for (const capture of facts.captures) {
    const assessment = assessCapture(
      facts,
      capture,
      initialPaymentId,
      commercial,
      observation.snapshot.capturedAt,
    )
    if (capture.paymentId === initialPaymentId) initialAssessment = assessment
    if (assessment.kind !== 'PAID') continue
    if (
      !selected ||
      assessment.paymentId === initialPaymentId ||
      (selected.paymentId !== initialPaymentId &&
        (Date.parse(assessment.paidAt) < Date.parse(selected.paidAt) ||
          (Date.parse(assessment.paidAt) === Date.parse(selected.paidAt) &&
            assessment.paymentId < selected.paymentId)))
    )
      selected = assessment
  }
  return {
    observation,
    assessment:
      selected ??
      initialAssessment ??
      assessCapture(
        facts,
        undefined,
        initialPaymentId,
        commercial,
        observation.snapshot.capturedAt,
      ),
  }
}

function assessCapture(
  facts: FinancialSourceFacts,
  capture: FinancialSourceFacts['captures'][number] | undefined,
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
  if (!capture) return review('CAPTURE_MISSING')
  const paymentId = capture.paymentId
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
  if (capture.financing?.status === 'unqualified') return review('FINANCING_UNQUALIFIED')
  if (paymentId === initialPaymentId && commercial.planChangeCreditCents !== undefined) {
    const funding = capture.financing
    if (
      funding?.status !== 'allocated' ||
      funding.amountInCents !== BigInt(commercial.planChangeCreditCents).toString() ||
      funding.sourcePaymentId === paymentId ||
      Date.parse(funding.allocatedAt) > Date.parse(capturedAt)
    )
      return review('FINANCING_UNQUALIFIED')
  }
  return { kind: 'PAID', paymentId, paidAt: capture.paidAt, billingPeriod: capture.billingPeriod }
}
