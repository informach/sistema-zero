import { EntitlementAdminActionScopeSchema } from './entitlement-admin-action'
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
  mergeFinancialCoverageWindows,
  normalizeFinancialCaptures,
} from './financial-coverage'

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

type Era = { startsAt: number; endsAt: number }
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
    administrative:
      timeline.status === 'none'
        ? { status: 'none' }
        : {
            status: 'resolved',
            revision: timeline.revision,
            windows: timeline.extensions,
            actions: timeline.actions.map(({ id, payloadHash }) => ({ id, payloadHash })),
          },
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

function readCoverageContext(financial: FinancialCaptureCoverage, input: ScopedCoverageInput) {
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
      financial.review.some(({ reason }) => !isProviderFinancialCoverageReview(reason)))
  )
    return { status: 'review', reason: 'financial-captures-unresolved' }

  // Preserve every stop, including a revoke followed by a release in the same millisecond.
  // The positive manual timeline can omit that empty gap; money from before it must stay cut.
  const eras: Era[] = [{ startsAt: -Infinity, endsAt: Infinity }],
    releases = new Set<number>()
  let open: Era | null = eras[0] ?? null
  if (timeline.status === 'resolved') {
    if (timeline.actions[0]?.previousStatus === 'revoked')
      return { status: 'review', reason: 'prior-revocation-unavailable' }
    for (const action of timeline.actions) {
      const at = Date.parse(action.effectiveAt)
      // CAS gaps may contain financial writes. They cannot prove a missing revoke's instant.
      if (open && action.previousStatus === 'revoked')
        return { status: 'review', reason: 'prior-revocation-unavailable' }
      if (action.action === 'extend') {
        if (!open) {
          open = { startsAt: at, endsAt: Infinity }
          eras.push(open)
          releases.add(at)
        }
      } else {
        if (open) open.endsAt = at
        open = null
      }
    }
  }
  const windows: FinancialCoverageWindow[] = []
  for (const capture of financial.captures) {
    const paidAt = Date.parse(capture.paidAt)
    // Payments and Admin have no common sequence at this boundary. Never invent their order.
    if (releases.has(paidAt)) return { status: 'review', reason: 'capture-admin-order-unavailable' }
    const era = eraAt(eras, paidAt)
    if (!era) continue
    const startsAt = Math.max(Date.parse(capture.startsAt), era.startsAt),
      endsAt = Math.min(capture.endsAt === null ? Infinity : Date.parse(capture.endsAt), era.endsAt)
    if (endsAt <= startsAt) continue
    windows.push({
      startsAt: new Date(startsAt).toISOString(),
      endsAt: Number.isFinite(endsAt) ? new Date(endsAt).toISOString() : null,
      paymentIds: [capture.paymentId],
    })
  }
  return {
    status: 'resolved',
    coverage: {
      source: financial.source,
      sourceVersion: financial.sourceVersion,
      windows: mergeFinancialCoverageWindows(windows),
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

/** Latest era start not later than paidAt; a blocked gap belongs to no era. */
function eraAt(eras: readonly Era[], paidAt: number): Era | null {
  let low = 0,
    high = eras.length
  while (low < high) {
    const middle = Math.floor((low + high) / 2),
      candidate = eras[middle]
    if (!candidate) return null
    if (candidate.startsAt <= paidAt) low = middle + 1
    else high = middle
  }
  const era = eras[low - 1]
  return era && paidAt < era.endsAt ? era : null
}
