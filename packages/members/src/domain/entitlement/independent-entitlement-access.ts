import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import type { EntitlementState } from './entitlement.aggregate'
import { captureEntitlementAccessDefinition } from './entitlement-access-definition'
import { prepareEntitlementAdminContext } from './entitlement-admin-context'
import { assertIndependentEntitlementGrantBinding } from './independent-entitlement-grant'

export const INDEPENDENT_ENTITLEMENT_ACCESS_NORMALIZER = Object.freeze({
  version: 1,
  hash: createHash('sha256')
    .update(
      canonicalJson([
        'members.independent-entitlement-access',
        1,
        'authenticated-original-grant',
        'complete-owned-admin-timeline',
        'natural-expiry-only-cas-gaps',
        'no-hosting',
      ]),
    )
    .digest('hex'),
})

type PhysicalState = {
  version: number
  status: string
  expiresAt: string | null
  revokedAt: string | null
}
function follows(previous: PhysicalState, current: PhysicalState, at: string) {
  if (current.version === previous.version)
    return (
      current.status === previous.status &&
      current.expiresAt === previous.expiresAt &&
      current.revokedAt === previous.revokedAt
    )
  return (
    current.version === previous.version + 1 &&
    previous.status === 'active' &&
    current.status === 'expired' &&
    previous.expiresAt !== null &&
    Date.parse(previous.expiresAt) <= Date.parse(at) &&
    current.expiresAt === previous.expiresAt &&
    current.revokedAt === previous.revokedAt
  )
}
const review = (reason: string) => ({ status: 'review' as const, reason })

/** Derives course/tool time only from an authenticated native original and its actual complete
 * Admin ledger. It never promotes a physical expiry into original authority or grants hosting. */
export function normalizeIndependentEntitlementAccess(input: {
  grant: unknown
  entitlement: EntitlementState
  actions: readonly unknown[]
  asOf: string
}) {
  const receipt = assertIndependentEntitlementGrantBinding(input.grant, input.entitlement),
    prepared = prepareEntitlementAdminContext(input.entitlement, input.actions, input.asOf)
  if (prepared.status !== 'resolved') return review('independent-admin-proof-unavailable')
  if (
    !Number.isFinite(Date.parse(input.asOf)) ||
    Date.parse(receipt.record.recordedAt) > Date.parse(input.asOf)
  )
    return review('independent-observation-unavailable')
  const updatedAt = input.entitlement.updatedAt
  if (
    !(updatedAt instanceof Date) ||
    !Number.isFinite(updatedAt.getTime()) ||
    updatedAt.getTime() < Date.parse(receipt.record.original.createdAt) ||
    updatedAt.getTime() > Date.parse(input.asOf) ||
    (input.entitlement.version === 0 &&
      updatedAt.toISOString() !== receipt.record.original.updatedAt)
  )
    return review('independent-reconciliation-unavailable')
  const original = receipt.record.original,
    timeline = prepared.timeline,
    actions = timeline.status === 'resolved' ? timeline.actions : []
  let cursor: PhysicalState = {
    version: 0,
    status: 'active',
    expiresAt: original.expiresAt,
    revokedAt: null,
  }
  for (const action of actions) {
    if (
      Date.parse(action.effectiveAt) < Date.parse(original.grantedAt) ||
      !follows(
        cursor,
        {
          version: action.previousVersion,
          status: action.previousStatus,
          expiresAt: action.previousExpiresAt,
          revokedAt: action.previousRevokedAt,
        },
        action.effectiveAt,
      )
    )
      return review('independent-history-discontinuity')
    cursor = {
      version: action.resultingVersion,
      status: action.resultingStatus,
      expiresAt: action.resultingExpiresAt,
      revokedAt: action.resultingRevokedAt,
    }
  }
  const current: PhysicalState = {
    version: prepared.row.version,
    status: prepared.row.status,
    expiresAt: prepared.row.expiresAt,
    revokedAt: prepared.row.revokedAt,
  }
  if (!follows(cursor, current, input.asOf)) return review('independent-reconciliation-unavailable')
  const firstCut = actions.find((action) => action.action !== 'extend')?.effectiveAt ?? null,
    originalEnd = original.expiresAt === null ? Infinity : Date.parse(original.expiresAt),
    baselineEnd = Math.min(originalEnd, firstCut === null ? Infinity : Date.parse(firstCut)),
    intervals: Array<{ startsAt: string; endsAt: string | null }> =
      baselineEnd > Date.parse(original.grantedAt)
        ? [
            {
              startsAt: original.grantedAt,
              endsAt: baselineEnd === Infinity ? null : new Date(baselineEnd).toISOString(),
            },
          ]
        : []
  if (timeline.status === 'resolved')
    intervals.push(...timeline.extensions.map(({ startsAt, endsAt }) => ({ startsAt, endsAt })))
  intervals.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
  const merged: Array<{ startsAt: string; endsAt: string | null }> = []
  for (const interval of intervals) {
    const previous = merged.at(-1)
    if (
      previous &&
      (previous.endsAt === null || Date.parse(interval.startsAt) <= Date.parse(previous.endsAt))
    ) {
      if (previous.endsAt !== null)
        previous.endsAt =
          interval.endsAt === null
            ? null
            : new Date(
                Math.max(Date.parse(previous.endsAt), Date.parse(interval.endsAt)),
              ).toISOString()
    } else merged.push({ ...interval })
  }
  return {
    status: 'resolved' as const,
    grantHash: receipt.recordHash,
    adminVersion: timeline.status === 'resolved' ? timeline.revision : 0,
    normalizer: INDEPENDENT_ENTITLEMENT_ACCESS_NORMALIZER,
    ...captureEntitlementAccessDefinition({ version: 1, status: 'resolved', intervals: merged }),
  }
}
