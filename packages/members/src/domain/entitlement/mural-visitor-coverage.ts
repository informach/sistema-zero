import {
  FinancialSourceReferenceSchema,
  FinancialSourceSnapshotSchema,
  PurchasedAccessPolicySchema,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { prepareEntitlementAdminContext } from './entitlement-admin-context'
import { inspectFinancialCaptureSettlement } from './financial-capture-settlement'
import type { FinancialCoverageReview } from './financial-coverage'
import { FinancialSourceConflictError } from './financial-source.errors'
import { scopeOwnedCapturePeriods } from './owned-capture-admin-periods'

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

/** A declared original bonus receipt, not a new purchased product or an authenticated request. */
export const MuralVisitorReceiptTermsSchema = z
  .strictObject({
    version: z.literal(1),
    audience: z.enum(['kids', 'adult']),
    financialSource: FinancialSourceReferenceSchema.shape.source,
    originPaymentId: IdentityUuidSchema,
    grantedAt: instant,
    parentAccessPolicy: PurchasedAccessPolicySchema,
  })
  .refine((value) =>
    value.financialSource.kind === 'payment'
      ? value.parentAccessPolicy.mode === 'fixed' &&
        value.originPaymentId === value.financialSource.id
      : value.parentAccessPolicy.mode === 'billing_cycle' && value.audience === 'kids',
  )

type VisitorReview =
  | FinancialCoverageReview
  | { paymentId: string; reason: 'ORIGIN_CAPTURE_UNAVAILABLE' }
export interface MuralVisitorCaptureCoverage {
  readonly basis: 'derived-mural-visitor'
  /** The actual physical payment receipt, including a subscription's recorded origin child. */
  readonly source: Readonly<{ kind: 'purchase'; id: string }>
  readonly financialSource: Readonly<{ kind: 'payment' | 'subscription'; id: string }>
  readonly sourceVersion: number
  readonly periods: readonly Readonly<{
    paymentId: string
    paidAt: string
    startsAt: string
    endsAt: string | null
  }>[]
  readonly review: readonly Readonly<VisitorReview>[]
}

/** Original fixed Kids/adult or Kids subscription bonus. Renewal stopping never erases earned visiting. */
export function normalizeMuralVisitorCaptures(
  rawSnapshot: unknown,
  rawTerms: unknown,
): MuralVisitorCaptureCoverage {
  const parsed = FinancialSourceSnapshotSchema.safeParse(rawSnapshot),
    receipt = MuralVisitorReceiptTermsSchema.safeParse(rawTerms)
  if (!parsed.success || !receipt.success) throw new FinancialSourceConflictError()
  const snapshot = parsed.data,
    facts = snapshot.facts,
    terms = receipt.data
  if (
    facts.source.kind !== terms.financialSource.kind ||
    facts.source.id !== terms.financialSource.id
  )
    throw new FinancialSourceConflictError()
  const periods: MuralVisitorCaptureCoverage['periods'][number][] = [],
    review: VisitorReview[] = []
  const origin = facts.captures.find((capture) => capture.paymentId === terms.originPaymentId)
  if (facts.unavailable)
    review.push({ paymentId: null, reason: 'SOURCE_UNAVAILABLE', unavailable: facts.unavailable })
  else if (!origin)
    review.push({ paymentId: terms.originPaymentId, reason: 'ORIGIN_CAPTURE_UNAVAILABLE' })
  else {
    const settlement = inspectFinancialCaptureSettlement(origin, Date.parse(snapshot.capturedAt))
    if (settlement.status === 'review')
      review.push({ paymentId: origin.paymentId, reason: settlement.reason })
    else if (settlement.openReviews.length) {
      for (const reason of settlement.openReviews)
        review.push({ paymentId: origin.paymentId, reason })
    } else {
      // The stored grant may follow settlement. It cannot create access before actual payment.
      const startsAt = new Date(
        Math.max(Date.parse(terms.grantedAt), Date.parse(settlement.paidAt)),
      ).toISOString()
      if (
        settlement.refundedAt === null ||
        Date.parse(settlement.refundedAt) > Date.parse(startsAt)
      )
        periods.push({
          paymentId: origin.paymentId,
          paidAt: settlement.paidAt,
          startsAt,
          endsAt: settlement.refundedAt,
        })
    }
  }
  return Object.freeze({
    basis: 'derived-mural-visitor',
    source: Object.freeze({ kind: 'purchase', id: terms.originPaymentId }),
    financialSource: Object.freeze({ ...terms.financialSource }),
    sourceVersion: snapshot.sourceVersion,
    periods: Object.freeze(periods.map((period) => Object.freeze({ ...period }))),
    review: Object.freeze(review.map((item) => Object.freeze({ ...item }))),
  })
}

/** Only the visitor's own private audit cuts its visiting licence or creates a manual window. */
export function scopeMuralVisitorCaptures(
  captures: MuralVisitorCaptureCoverage,
  input: {
    entitlement: unknown
    actions: readonly unknown[]
    asOf: string
  },
) {
  const context = prepareEntitlementAdminContext(input.entitlement, input.actions, input.asOf)
  if (context.status !== 'resolved') return { status: 'review' as const, reason: context.reason }
  if (context.scope.sourceKind !== 'payment' || context.scope.sourceId !== captures.source.id)
    return { status: 'review' as const, reason: 'source-binding-conflict' as const }
  const { timeline } = context
  return {
    status: 'resolved' as const,
    context,
    licensed: captures.review.length
      ? { status: 'review' as const, reason: 'visitor-capture-unresolved' as const }
      : scopeOwnedCapturePeriods(captures.periods, timeline),
    administrative:
      timeline.status === 'none'
        ? { status: 'none' as const }
        : {
            status: 'resolved' as const,
            revision: timeline.revision,
            windows: timeline.extensions,
            actions: timeline.actions.map(({ id, payloadHash }) => ({ id, payloadHash })),
          },
  }
}
