import { FinancialSourceSnapshotSchema } from '@sistemazero/core/commerce'
import { PurchasedCourseAccessPolicySchema } from './course-access-policy'
import {
  type FinancialCaptureCoverage,
  type FinancialCoverageReview,
  normalizeFinancialCaptures,
} from './financial-coverage'

export type LicensedCourseCoverageReview =
  | FinancialCoverageReview
  | {
      paymentId: string | null
      reason: 'COURSE_POLICY_UNAVAILABLE' | 'COURSE_END_OUT_OF_RANGE' | 'COURSE_PERIOD_UNAVAILABLE'
    }
type LicensedPeriod = FinancialCaptureCoverage['captures'][number]

/** Deliberately has periods, not captures: a licensed grace period cannot be passed as money. */
export interface LicensedCourseCaptureCoverage {
  readonly basis: 'course-policy'
  readonly source: Readonly<FinancialCaptureCoverage['source']>
  readonly sourceVersion: number
  readonly periods: readonly Readonly<LicensedPeriod>[]
  readonly review: readonly Readonly<LicensedCourseCoverageReview>[]
}

/** Pure license calculation, not access authority. Apply the actual private Admin history next. */
export function normalizeLicensedCourseCaptures(
  rawSnapshot: unknown,
  rawTerms: unknown,
  originalPolicy: unknown,
): LicensedCourseCaptureCoverage {
  const snapshot = FinancialSourceSnapshotSchema.parse(rawSnapshot),
    cash = normalizeFinancialCaptures(snapshot, rawTerms),
    periods: LicensedPeriod[] = [],
    review: LicensedCourseCoverageReview[] = cash.review.map((item) => ({ ...item }))
  const finish = (): LicensedCourseCaptureCoverage =>
    Object.freeze({
      basis: 'course-policy',
      source: Object.freeze({ ...cash.source }),
      sourceVersion: cash.sourceVersion,
      periods: Object.freeze(periods.map((item) => Object.freeze(item))),
      review: Object.freeze(review.map((item) => Object.freeze(item))),
    })
  if (snapshot.facts.source.kind === 'payment') {
    periods.push(...cash.captures.map((item) => ({ ...item })))
    return finish()
  }
  // Known zero cannot turn positive through grace, even if an old license is unavailable.
  if (cash.captures.length === 0 && review.length === 0) return finish()
  const policy = PurchasedCourseAccessPolicySchema.safeParse(originalPolicy)
  if (!policy.success) {
    review.push({ paymentId: null, reason: 'COURSE_POLICY_UNAVAILABLE' })
    return finish()
  }
  const original = new Map(snapshot.facts.captures.map((item) => [item.paymentId, item]))
  for (const capture of cash.captures) {
    const receipt = original.get(capture.paymentId)
    if (!receipt?.billingPeriod) {
      review.push({ paymentId: capture.paymentId, reason: 'COURSE_PERIOD_UNAVAILABLE' })
      continue
    }
    const end = new Date(
      Date.parse(receipt.billingPeriod.endsAt) + policy.data.subscriptionGraceDays * 86_400_000,
    )
    if (
      !Number.isFinite(end.getTime()) ||
      end.getUTCFullYear() < 100 ||
      end.getUTCFullYear() > 9999
    ) {
      review.push({ paymentId: capture.paymentId, reason: 'COURSE_END_OUT_OF_RANGE' })
      continue
    }
    // Refund cuts the licensed grace too. Never add grace to an already clipped cash endpoint.
    const endMs =
      receipt.refundedAt === null
        ? end.getTime()
        : Math.min(end.getTime(), Date.parse(receipt.refundedAt))
    if (endMs <= Date.parse(capture.startsAt)) continue
    periods.push({ ...capture, endsAt: new Date(endMs).toISOString() })
  }
  return finish()
}
