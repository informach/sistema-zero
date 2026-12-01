import type { EntitlementAdminTimeline } from './entitlement-admin-timeline'
import { type FinancialCoverageWindow, mergeFinancialCoverageWindows } from './financial-coverage'

type Era = { startsAt: number; endsAt: number }
type OwnedPeriod = { paymentId: string; paidAt: string; startsAt: string; endsAt: string | null }

/** Interval algebra only. Caller has already verified the source, receipt and private audit scope. */
export function scopeOwnedCapturePeriods(
  periods: readonly Readonly<OwnedPeriod>[],
  timeline: Exclude<EntitlementAdminTimeline, { status: 'unresolved' }>,
):
  | { status: 'review'; reason: 'prior-revocation-unavailable' | 'capture-admin-order-unavailable' }
  | { status: 'resolved'; windows: FinancialCoverageWindow[] } {
  const eras: Era[] = [{ startsAt: -Infinity, endsAt: Infinity }],
    releases = new Set<number>()
  let open: Era | null = eras[0] ?? null
  if (timeline.status === 'resolved') {
    if (timeline.actions[0]?.previousStatus === 'revoked')
      return { status: 'review', reason: 'prior-revocation-unavailable' }
    for (const action of timeline.actions) {
      const at = Date.parse(action.effectiveAt)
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
  for (const capture of periods) {
    const paidAt = Date.parse(capture.paidAt)
    // There is no shared Payments/Admin sequence, even when both timestamps match.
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
  return { status: 'resolved', windows: mergeFinancialCoverageWindows(windows) }
}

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
