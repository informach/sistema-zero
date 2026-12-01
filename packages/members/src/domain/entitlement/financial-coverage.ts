import {
  FinancialSourceSnapshotSchema,
  type FinancialSourceUnavailableReason,
  PurchasedAccessPolicySchema,
} from '@sistemazero/core/commerce'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { z } from 'zod'
import { FinancialSourceConflictError } from './financial-source.errors'

const instant = z.iso
  .datetime({ offset: true })
  .refine((value) => {
    const date = new Date(value)
    return (
      Number.isFinite(date.getTime()) &&
      date.getUTCFullYear() >= 100 &&
      date.getUTCFullYear() <= 9999
    )
  })
  .transform((value) => new Date(value).toISOString())
const termsSchema = z.strictObject({
  accessPolicy: PurchasedAccessPolicySchema,
  /** The actual stored Members anchor. A missing anchor never falls back to paidAt/now. */
  oneTimeStartsAt: instant.nullable(),
})
export interface FinancialCoverageWindow {
  startsAt: string
  endsAt: string | null
  paymentIds: string[]
}
export type FinancialCaptureReviewReason =
  | 'LEDGER_UNCONFIRMED'
  | 'PAYMENT_TIME_UNAVAILABLE'
  | 'PERIOD_UNAVAILABLE'
  | 'REFUND_TIME_UNAVAILABLE'
  | 'CAPTURE_TIME_DIVERGENCE'
  | 'PURCHASE_ANCHOR_UNAVAILABLE'
  | 'ACCESS_END_OUT_OF_RANGE'
  | 'PROVIDER_MANUAL_SETTLEMENT'
  | 'PROVIDER_CONTESTED'
  | 'PROVIDER_REFUND_OBSERVED'

export type FinancialCoverageReviewReason = FinancialCaptureReviewReason | 'SOURCE_UNAVAILABLE'
export type FinancialCoverageReview =
  | { paymentId: string; reason: FinancialCaptureReviewReason }
  | { paymentId: null; reason: 'SOURCE_UNAVAILABLE'; unavailable: FinancialSourceUnavailableReason }

const providerReviewReasons = {
  MANUAL_SETTLEMENT: 'PROVIDER_MANUAL_SETTLEMENT',
  CONTESTED: 'PROVIDER_CONTESTED',
  REFUND_OBSERVED: 'PROVIDER_REFUND_OBSERVED',
} as const

/** Only an explicitly identified capture warning can coexist with other verified captures. */
export function isProviderFinancialCoverageReview(reason: FinancialCoverageReviewReason): boolean {
  return (
    reason === 'PROVIDER_MANUAL_SETTLEMENT' ||
    reason === 'PROVIDER_CONTESTED' ||
    reason === 'PROVIDER_REFUND_OBSERVED'
  )
}
export interface FinancialCoverage {
  source: { kind: 'purchase' | 'subscription'; id: string }
  sourceVersion: number
  windows: FinancialCoverageWindow[]
  review: FinancialCoverageReview[]
}
export interface FinancialCaptureCoverage extends Omit<FinancialCoverage, 'windows'> {
  captures: {
    paymentId: string
    paidAt: string
    startsAt: string
    endsAt: string | null
  }[]
}

/**
 * Pure financial normalization, not authorization. The caller must verify fresh Payments evidence,
 * immutable buyer/terms and the stored anchor before applying this inside the fenced transaction.
 * Benefits, administrative overrides, manual grants and institutional licenses remain independent.
 */
export function normalizeFinancialCoverage(
  rawSnapshot: unknown,
  rawTerms: unknown,
): FinancialCoverage {
  const { captures, ...result } = normalizeFinancialCaptures(rawSnapshot, rawTerms)
  return {
    ...result,
    windows: mergeFinancialCoverageWindows(
      captures.map(({ paymentId, startsAt, endsAt }) => ({
        startsAt,
        endsAt,
        paymentIds: [paymentId],
      })),
    ),
  }
}

/** Keep capture attribution until every entitlement-specific authority has been applied. */
export function normalizeFinancialCaptures(
  rawSnapshot: unknown,
  rawTerms: unknown,
): FinancialCaptureCoverage {
  const parsed = FinancialSourceSnapshotSchema.safeParse(rawSnapshot),
    terms = termsSchema.safeParse(rawTerms)
  if (!parsed.success || !terms.success) throw new FinancialSourceConflictError()
  const snapshot = parsed.data,
    facts = snapshot.facts,
    { accessPolicy, oneTimeStartsAt } = terms.data
  const recurring = facts.source.kind === 'subscription'
  if (
    recurring !== (accessPolicy.mode === 'billing_cycle') ||
    (recurring && oneTimeStartsAt !== null)
  )
    throw new FinancialSourceConflictError()
  const result: FinancialCaptureCoverage = {
    source: { kind: recurring ? 'subscription' : 'purchase', id: facts.source.id },
    sourceVersion: snapshot.sourceVersion,
    captures: [],
    review: [],
  }
  const capturedAt = Date.parse(snapshot.capturedAt)
  if (facts.unavailable) {
    result.review.push({
      paymentId: null,
      reason: 'SOURCE_UNAVAILABLE',
      unavailable: facts.unavailable,
    })
    return result
  }
  for (const capture of facts.captures) {
    const review = (reason: FinancialCaptureReviewReason) =>
      result.review.push({ paymentId: capture.paymentId, reason })
    if (!capture.ledgerConfirmed) {
      review('LEDGER_UNCONFIRMED')
      continue
    }
    if (capture.paidAt === null) {
      review('PAYMENT_TIME_UNAVAILABLE')
      continue
    }
    const paidAt = Date.parse(capture.paidAt)
    if (
      paidAt > capturedAt ||
      (capture.refundedAt !== null &&
        (Date.parse(capture.refundedAt) > capturedAt || Date.parse(capture.refundedAt) < paidAt))
    ) {
      review('CAPTURE_TIME_DIVERGENCE')
      continue
    }
    if (capture.state === 'REFUNDED' && capture.refundedAt === null) {
      review('REFUND_TIME_UNAVAILABLE')
      continue
    }
    const providerReview = capture.providerReview
    if (
      providerReview?.occurrences.some(
        (item) =>
          Date.parse(item.observedAt) > capturedAt ||
          (item.resolution !== null && Date.parse(item.resolution.observedAt) > capturedAt),
      )
    ) {
      review('CAPTURE_TIME_DIVERGENCE')
      continue
    }
    let startsAt: string, endsAt: string | null
    if (recurring) {
      if (capture.billingPeriod === null) {
        review('PERIOD_UNAVAILABLE')
        continue
      }
      startsAt = capture.billingPeriod.startsAt
      endsAt = capture.billingPeriod.endsAt
    } else {
      if (oneTimeStartsAt === null) {
        review('PURCHASE_ANCHOR_UNAVAILABLE')
        continue
      }
      startsAt = oneTimeStartsAt
      if (accessPolicy.mode === 'billing_cycle') throw new FinancialSourceConflictError()
      if (accessPolicy.mode === 'lifetime') endsAt = null
      else {
        const anchor = new Date(startsAt)
        const end =
          accessPolicy.durationUnit === 'months'
            ? addUtcCalendarMonths(anchor, accessPolicy.durationValue)
            : new Date(anchor.getTime() + accessPolicy.durationValue * 86_400_000)
        if (
          !Number.isFinite(end.getTime()) ||
          end.getUTCFullYear() > 9999 ||
          end.getTime() <= anchor.getTime()
        ) {
          review('ACCESS_END_OUT_OF_RANGE')
          continue
        }
        endsAt = end.toISOString()
      }
    }
    const openReviews = providerReview?.occurrences.filter((item) => item.resolution === null) ?? []
    if (openReviews.length) {
      for (const item of openReviews) review(providerReviewReasons[item.reason])
      continue
    }
    // Stopping renewal never clips a confirmed period. A refund affects only its real capture.
    if (
      capture.refundedAt !== null &&
      (endsAt === null || Date.parse(capture.refundedAt) < Date.parse(endsAt))
    )
      endsAt = capture.refundedAt
    if (endsAt !== null && Date.parse(endsAt) <= Date.parse(startsAt)) continue
    result.captures.push({ paymentId: capture.paymentId, paidAt: capture.paidAt, startsAt, endsAt })
  }
  return result
}

/** Union within one real source. Sort once; retain every contributing capture without bridging gaps. */
export function mergeFinancialCoverageWindows(
  windows: readonly FinancialCoverageWindow[],
): FinancialCoverageWindow[] {
  const ordered = [...windows].sort(
    (a, b) =>
      Date.parse(a.startsAt) - Date.parse(b.startsAt) ||
      end(a.endsAt) - end(b.endsAt) ||
      compare(a.paymentIds[0]!, b.paymentIds[0]!),
  )
  const merged: FinancialCoverageWindow[] = []
  for (const next of ordered) {
    const previous = merged.at(-1)
    if (previous && Date.parse(next.startsAt) <= end(previous.endsAt)) {
      const maximum = Math.max(end(previous.endsAt), end(next.endsAt))
      previous.endsAt = Number.isFinite(maximum) ? new Date(maximum).toISOString() : null
      previous.paymentIds.push(...next.paymentIds)
    } else merged.push({ ...next, paymentIds: [...next.paymentIds] })
  }
  for (const window of merged) window.paymentIds.sort(compare)
  return merged
}
const end = (value: string | null) => (value === null ? Infinity : Date.parse(value))
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/** Half-open current coverage, including explicit gaps and future starts. Never use max expiry. */
export function financialCoverageAt(coverage: FinancialCoverage, rawNow: string) {
  const now = Date.parse(instant.parse(rawNow))
  let previous: FinancialCoverageWindow | null = null,
    next: FinancialCoverageWindow | null = null,
    current: FinancialCoverageWindow | null = null
  for (const window of coverage.windows) {
    if (Date.parse(window.startsAt) <= now && now < end(window.endsAt)) current = window
    else if (end(window.endsAt) <= now) previous = window
    else if (Date.parse(window.startsAt) > now && next === null) next = window
  }
  return { current, previous, next }
}
