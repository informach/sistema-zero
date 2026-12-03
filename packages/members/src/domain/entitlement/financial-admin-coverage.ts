import { EntitlementAdminActionScopeSchema } from './entitlement-admin-action'
import { prepareEntitlementAdminContext } from './entitlement-admin-context'
import {
  type AdminAuthorityWindow,
  type EntitlementAdminTimeline,
  normalizeEntitlementAdminTimeline,
} from './entitlement-admin-timeline'
import {
  type FinancialCaptureCoverage,
  type FinancialCoverage,
  type FinancialCoverageWindow,
  isProviderFinancialCoverageReview,
  normalizeFinancialCaptures,
} from './financial-coverage'
import {
  type LicensedCourseCaptureCoverage,
  type LicensedCourseCoverageReview,
  normalizeLicensedCourseCaptures,
} from './licensed-course-coverage'
import { scopeOwnedCapturePeriods } from './owned-capture-admin-periods'

export type EntitlementFinancialCoverage =
  | {
      status: 'review'
      reason:
        | 'scope-invalid'
        | 'source-binding-conflict'
        | 'administrative-history-unresolved'
        | 'prior-revocation-unavailable'
        | 'capture-admin-order-unavailable'
        | 'financial-captures-unresolved'
    }
  | {
      status: 'resolved'
      /** Raw financial version only. The normalized hosting head allocates its own revision. */
      coverage: FinancialCoverage
      administrativeAuthority:
        | { kind: 'none' }
        | { kind: 'audit'; revision: number; actions: { id: string; payloadHash: string }[] }
    }

type ScopedCoverageInput = { scope: unknown; actions: readonly unknown[]; asOf: string }
type CoverageInput = ScopedCoverageInput & { snapshot: unknown; terms: unknown }

export type EntitlementAdministrativeCoverage =
  | { status: 'none' }
  | {
      status: 'review'
      reason: 'scope-invalid' | 'source-binding-conflict' | 'administrative-history-unresolved'
    }
  | {
      status: 'resolved'
      revision: number
      windows: readonly AdminAuthorityWindow<string>[]
      actions: readonly { id: string; payloadHash: string }[]
    }

export interface EntitlementAccessCoverage {
  /** Monetary review does not invalidate a separately proven manual extension. */
  financial: EntitlementFinancialCoverage
  administrative: EntitlementAdministrativeCoverage
}

export interface EntitlementLicensedCourseAccessCoverage {
  licensed:
    | Extract<EntitlementFinancialCoverage, { status: 'review' }>
    | {
        status: 'review'
        reason: 'course-captures-unresolved' | 'course-access-policy-unavailable'
      }
    | {
        status: 'resolved'
        coverage: {
          source: Readonly<FinancialCaptureCoverage['source']>
          sourceVersion: number
          windows: FinancialCoverageWindow[]
          review: readonly Readonly<LicensedCourseCoverageReview>[]
        }
      }
  administrative: EntitlementAdministrativeCoverage
}

/** Licensed course time and manual authority are independent from the raw cash used by hosting. */
export function normalizeEntitlementLicensedCourseCoverage(
  input: CoverageInput & { originalPolicy: unknown },
): EntitlementLicensedCourseAccessCoverage {
  return scopeLicensedCourseCaptures(
    normalizeLicensedCourseCaptures(input.snapshot, input.terms, input.originalPolicy),
    input,
  )
}

export function scopeLicensedCourseCaptures(
  course: LicensedCourseCaptureCoverage,
  input: ScopedCoverageInput,
): EntitlementLicensedCourseAccessCoverage {
  const context = readCoverageContext(course, input)
  if (context.status === 'review') return { licensed: context, administrative: context }
  const administrative = administrativeCoverage(context.timeline)
  return { licensed: applyLicensedCourseTimeline(course, context.timeline), administrative }
}

function applyLicensedCourseTimeline(
  course: LicensedCourseCaptureCoverage,
  timeline: Exclude<EntitlementAdminTimeline, { status: 'unresolved' }>,
): EntitlementLicensedCourseAccessCoverage['licensed'] {
  if (
    course.review.length &&
    (course.periods.length === 0 ||
      course.review.some(
        ({ reason }) =>
          !isProviderFinancialCoverageReview(reason) && reason !== 'FINANCING_UNQUALIFIED',
      ))
  )
    return {
      status: 'review',
      reason: course.review.some(({ reason }) => reason === 'COURSE_POLICY_UNAVAILABLE')
        ? 'course-access-policy-unavailable'
        : 'course-captures-unresolved',
    }
  const periods = scopeOwnedCapturePeriods(course.periods, timeline)
  return periods.status === 'review'
    ? periods
    : {
        status: 'resolved',
        coverage: {
          source: course.source,
          sourceVersion: course.sourceVersion,
          windows: periods.windows,
          review: course.review,
        },
      }
}

/** One private audit interpretation for money, licensed course time and independent manual time. */
export function scopePurchasedEntitlementCaptures(
  financial: FinancialCaptureCoverage,
  course: LicensedCourseCaptureCoverage,
  input: { entitlement: unknown; actions: readonly unknown[]; asOf: string },
) {
  const context = prepareEntitlementAdminContext(input.entitlement, input.actions, input.asOf)
  if (context.status !== 'resolved') return { status: 'review' as const, reason: context.reason }
  if (
    context.scope.sourceId !== financial.source.id ||
    context.scope.sourceKind !==
      (financial.source.kind === 'purchase' ? 'payment' : 'subscription') ||
    course.source.kind !== financial.source.kind ||
    course.source.id !== financial.source.id ||
    course.sourceVersion !== financial.sourceVersion
  )
    return { status: 'review' as const, reason: 'source-binding-conflict' as const }
  return {
    status: 'resolved' as const,
    context,
    financial: applyFinancialTimeline(financial, context.timeline),
    licensed: applyLicensedCourseTimeline(course, context.timeline),
    administrative: administrativeCoverage(context.timeline),
  }
}

/**
 * Applies a complete, private Admin history to ONE actual entitlement before financial union.
 * This is pure calculation, not permission: the owner must verify the current entitlement, frozen
 * contract/benefits, Auth buyer and fresh Payments head under the real transaction's locks.
 * Neither this scope nor audit hashes authenticate data supplied by a browser.
 */
export function normalizeEntitlementFinancialCoverage(
  input: CoverageInput,
): EntitlementFinancialCoverage {
  return scopeFinancialCaptures(normalizeFinancialCaptures(input.snapshot, input.terms), input)
}

/** Course/tool coverage does not require or manufacture a hosting benefit. */
export function normalizeEntitlementAccessCoverage(
  input: CoverageInput,
): EntitlementAccessCoverage {
  return scopeEntitlementAccessCaptures(
    normalizeFinancialCaptures(input.snapshot, input.terms),
    input,
  )
}

/** Parse the private audit history once for both independent authorities and all their gaps. */
export function scopeEntitlementAccessCaptures(
  financial: FinancialCaptureCoverage,
  input: ScopedCoverageInput,
): EntitlementAccessCoverage {
  const context = readCoverageContext(financial, input)
  if (context.status === 'review') return { financial: context, administrative: context }
  const timeline = context.timeline
  return {
    financial: applyFinancialTimeline(financial, timeline),
    administrative: administrativeCoverage(timeline),
  }
}

/** Reuses one parsed source/anchor across frozen products; accepts internal normalized facts only. */
export function scopeFinancialCaptures(
  financial: FinancialCaptureCoverage,
  input: ScopedCoverageInput,
): EntitlementFinancialCoverage {
  const context = readCoverageContext(financial, input)
  return context.status === 'review' ? context : applyFinancialTimeline(financial, context.timeline)
}

function administrativeCoverage(
  timeline: Exclude<EntitlementAdminTimeline, { status: 'unresolved' }>,
): Exclude<EntitlementAdministrativeCoverage, { status: 'review' }> {
  return timeline.status === 'none'
    ? { status: 'none' }
    : {
        status: 'resolved',
        revision: timeline.revision,
        windows: timeline.extensions,
        actions: timeline.actions.map(({ id, payloadHash }) => ({ id, payloadHash })),
      }
}

function readCoverageContext(
  financial: Pick<FinancialCaptureCoverage, 'source'>,
  input: ScopedCoverageInput,
) {
  const parsedScope = EntitlementAdminActionScopeSchema.safeParse(input.scope)
  if (!parsedScope.success) return { status: 'review', reason: 'scope-invalid' } as const
  const scope = parsedScope.data
  if (
    scope.sourceId !== financial.source.id ||
    scope.sourceKind !== (financial.source.kind === 'purchase' ? 'payment' : 'subscription')
  )
    return { status: 'review', reason: 'source-binding-conflict' } as const
  const timeline = normalizeEntitlementAdminTimeline(input.actions, scope, input.asOf)
  if (timeline.status === 'unresolved')
    return { status: 'review', reason: 'administrative-history-unresolved' } as const
  return { status: 'resolved' as const, timeline }
}

function applyFinancialTimeline(
  financial: FinancialCaptureCoverage,
  timeline: Exclude<EntitlementAdminTimeline, { status: 'unresolved' }>,
): EntitlementFinancialCoverage {
  if (
    financial.review.length &&
    (financial.captures.length === 0 ||
      financial.review.some(
        ({ reason }) =>
          !isProviderFinancialCoverageReview(reason) && reason !== 'FINANCING_UNQUALIFIED',
      ))
  )
    return { status: 'review', reason: 'financial-captures-unresolved' }

  const periods = scopeOwnedCapturePeriods(financial.captures, timeline)
  if (periods.status === 'review') return periods

  return {
    status: 'resolved',
    coverage: {
      source: financial.source,
      sourceVersion: financial.sourceVersion,
      windows: periods.windows,
      review: financial.review.map((item) => ({ ...item })),
    },
    administrativeAuthority:
      timeline.status === 'none'
        ? { kind: 'none' }
        : {
            kind: 'audit',
            revision: timeline.revision,
            actions: timeline.actions.map(({ id, payloadHash }) => ({ id, payloadHash })),
          },
  }
}
