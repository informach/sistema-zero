import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'

type Capture = FinancialSourceSnapshot['facts']['captures'][number]
export type FinancialSettlementFailureReason =
  | 'FINANCING_UNQUALIFIED'
  | 'LEDGER_UNCONFIRMED'
  | 'PAYMENT_TIME_UNAVAILABLE'
  | 'CAPTURE_TIME_DIVERGENCE'
  | 'REFUND_TIME_UNAVAILABLE'

const providerReviewReasons = Object.freeze({
  MANUAL_SETTLEMENT: 'PROVIDER_MANUAL_SETTLEMENT',
  CONTESTED: 'PROVIDER_CONTESTED',
  REFUND_OBSERVED: 'PROVIDER_REFUND_OBSERVED',
} as const)
type ProviderReviewReason = (typeof providerReviewReasons)[keyof typeof providerReviewReasons]
const openProviderReasons = new Set<string>(Object.values(providerReviewReasons))

export function isProviderFinancialCoverageReview(reason: string): boolean {
  return openProviderReasons.has(reason)
}

/** Settlement facts only, after strict source parsing. Neither shape nor this result authenticates an input. */
export function inspectFinancialCaptureSettlement(
  capture: Capture,
  capturedAt: number,
):
  | { status: 'review'; reason: FinancialSettlementFailureReason }
  | {
      status: 'confirmed'
      paidAt: string
      refundedAt: string | null
      openReviews: ProviderReviewReason[]
    } {
  if (!capture.ledgerConfirmed) return { status: 'review', reason: 'LEDGER_UNCONFIRMED' }
  if (capture.financing?.status === 'unqualified')
    return { status: 'review', reason: 'FINANCING_UNQUALIFIED' }
  if (capture.paidAt === null) return { status: 'review', reason: 'PAYMENT_TIME_UNAVAILABLE' }
  const paidAt = Date.parse(capture.paidAt),
    refundedAt = capture.refundedAt === null ? null : Date.parse(capture.refundedAt)
  if (
    !Number.isFinite(capturedAt) ||
    !Number.isFinite(paidAt) ||
    paidAt > capturedAt ||
    (refundedAt !== null &&
      (!Number.isFinite(refundedAt) || refundedAt > capturedAt || refundedAt < paidAt))
  )
    return { status: 'review', reason: 'CAPTURE_TIME_DIVERGENCE' }
  if (capture.state === 'REFUNDED' && capture.refundedAt === null)
    return { status: 'review', reason: 'REFUND_TIME_UNAVAILABLE' }
  if (
    capture.providerReview?.occurrences.some(
      (item) =>
        Date.parse(item.observedAt) > capturedAt ||
        (item.resolution !== null && Date.parse(item.resolution.observedAt) > capturedAt),
    )
  )
    return { status: 'review', reason: 'CAPTURE_TIME_DIVERGENCE' }
  return {
    status: 'confirmed',
    paidAt: capture.paidAt,
    refundedAt: capture.refundedAt,
    openReviews: (
      capture.providerReview?.occurrences.filter((item) => item.resolution === null) ?? []
    ).map((item) => providerReviewReasons[item.reason]),
  }
}
