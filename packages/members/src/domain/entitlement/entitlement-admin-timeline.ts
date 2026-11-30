import { z } from 'zod'
import {
  type EntitlementAdminActionRead,
  type EntitlementAdminActionRecord,
  type EntitlementAdminActionScope,
  readEntitlementAdminAction,
} from './entitlement-admin-action'

export const MAX_ENTITLEMENT_ADMIN_ACTIONS = 4096
type ReadFailure = Extract<EntitlementAdminActionRead, { status: 'unresolved' }>['reason']
export interface AdminAuthorityWindow<End extends string | null = string | null> {
  readonly startsAt: string
  readonly endsAt: End
  readonly actionIds: readonly string[]
}
export type EntitlementAdminTimeline =
  | { status: 'none' }
  | {
      status: 'unresolved'
      reason:
        | ReadFailure
        | 'invalid-as-of'
        | 'history-limit'
        | 'unknown-intent'
        | 'duplicate-action'
        | 'history-order'
        | 'future-action'
        | 'state-discontinuity'
        | 'invalid-transition'
    }
  | {
      status: 'resolved'
      entitlementId: string
      revision: number
      asOf: string
      actions: readonly EntitlementAdminActionRecord[]
      extensions: readonly AdminAuthorityWindow<string>[]
      suspensions: readonly AdminAuthorityWindow[]
    }

const asOfSchema = z.iso
  .datetime({ offset: true })
  .refine((value) => {
    const year = new Date(value).getUTCFullYear()
    return year >= 100 && year <= 9999
  })
  .transform((value) => new Date(value).toISOString())
type MutableWindow<End extends string | null = string | null> = {
  startsAt: string
  endsAt: End
  actionIds: string[]
}

/**
 * Interprets the complete private audit history for ONE actual entitlement, read under its owner
 * lock. The caller must fetch up to limit+1, never truncate. A version gap can be a real financial
 * update or natural expiry; it is not evidence of a human action. This is not authorization or the
 * financial normalizer: benefits, fresh payment evidence and independent sources remain separate.
 */
export function normalizeEntitlementAdminTimeline(
  rawRecords: readonly unknown[],
  expected: EntitlementAdminActionScope,
  rawAsOf: string,
): EntitlementAdminTimeline {
  const parsedAsOf = asOfSchema.safeParse(rawAsOf)
  if (!parsedAsOf.success) return { status: 'unresolved', reason: 'invalid-as-of' }
  if (!Array.isArray(rawRecords) || rawRecords.length > MAX_ENTITLEMENT_ADMIN_ACTIONS)
    return { status: 'unresolved', reason: 'history-limit' }
  if (rawRecords.length === 0) return { status: 'none' }
  const actions: EntitlementAdminActionRecord[] = []
  const seen = new Set<string>()
  for (const raw of rawRecords) {
    const read = readEntitlementAdminAction(raw, expected)
    if (read.status === 'unresolved') return read
    if (!read.intentKnown) return { status: 'unresolved', reason: 'unknown-intent' }
    if (seen.has(read.record.id)) return { status: 'unresolved', reason: 'duplicate-action' }
    seen.add(read.record.id)
    actions.push(read.record)
  }
  actions.sort((a, b) => a.resultingVersion - b.resultingVersion)
  const extensions: MutableWindow<string>[] = [],
    suspensions: MutableWindow[] = []
  let previous: EntitlementAdminActionRecord | undefined,
    suspended: MutableWindow | null = null
  for (const action of actions) {
    if (Date.parse(action.effectiveAt) > Date.parse(parsedAsOf.data))
      return { status: 'unresolved', reason: 'future-action' }
    if (
      previous &&
      (action.previousVersion < previous.resultingVersion ||
        Date.parse(action.effectiveAt) < Date.parse(previous.effectiveAt))
    )
      return { status: 'unresolved', reason: 'history-order' }
    if (
      previous &&
      action.previousVersion === previous.resultingVersion &&
      (action.previousStatus !== previous.resultingStatus ||
        action.previousExpiresAt !== previous.resultingExpiresAt ||
        action.previousRevokedAt !== previous.resultingRevokedAt)
    )
      return { status: 'unresolved', reason: 'state-discontinuity' }
    if (!matchesIntent(action)) return { status: 'unresolved', reason: 'invalid-transition' }

    if (action.action === 'extend') {
      const requestedExpiresAt = action.requestedExpiresAt
      if (requestedExpiresAt === null) return { status: 'unresolved', reason: 'unknown-intent' }
      if (suspended) {
        if (suspended.startsAt === action.effectiveAt) suspensions.pop()
        else suspended.endsAt = action.effectiveAt
        suspended = null
      }
      // The actual request is the positive manual authority, even if an existing financial
      // deadline was larger or unlimited. Never promote the resulting expiry into a new grant.
      const last = extensions.at(-1)
      if (last?.endsAt && Date.parse(last.endsAt) >= Date.parse(action.effectiveAt)) {
        if (Date.parse(requestedExpiresAt) > Date.parse(last.endsAt))
          last.endsAt = requestedExpiresAt
        last.actionIds.push(action.id)
      } else
        extensions.push({
          startsAt: action.effectiveAt,
          endsAt: requestedExpiresAt,
          actionIds: [action.id],
        })
    } else {
      const last = extensions.at(-1)
      if (last?.endsAt && Date.parse(last.endsAt) > Date.parse(action.effectiveAt)) {
        if (last.startsAt === action.effectiveAt) extensions.pop()
        else last.endsAt = action.effectiveAt
      }
      if (suspended) suspended.actionIds.push(action.id)
      else {
        suspended = { startsAt: action.effectiveAt, endsAt: null, actionIds: [action.id] }
        suspensions.push(suspended)
      }
    }
    previous = action
  }
  const latest = actions.at(-1)
  if (!latest) return { status: 'none' }
  return Object.freeze({
    status: 'resolved',
    entitlementId: latest.entitlementId,
    revision: latest.resultingVersion,
    asOf: parsedAsOf.data,
    actions: Object.freeze(actions),
    extensions: freezeWindows(extensions),
    suspensions: freezeWindows(suspensions),
  })
}

function matchesIntent(action: EntitlementAdminActionRecord): boolean {
  if (action.action === 'extend') {
    const requestedExpiresAt = action.requestedExpiresAt
    if (requestedExpiresAt === null) return false
    const expectedExpiry =
      action.previousStatus !== 'active'
        ? requestedExpiresAt
        : action.previousExpiresAt === null
          ? null
          : Date.parse(action.previousExpiresAt) > Date.parse(requestedExpiresAt)
            ? action.previousExpiresAt
            : requestedExpiresAt
    return (
      action.resultingExpiresAt === expectedExpiry &&
      action.resultingRevokedAt ===
        (action.previousStatus === 'active' ? action.previousRevokedAt : null)
    )
  }
  return (
    action.resultingExpiresAt === action.previousExpiresAt &&
    action.resultingRevokedAt ===
      (action.action === 'revoke' && action.previousStatus !== 'revoked'
        ? action.effectiveAt
        : action.previousRevokedAt) &&
    action.resultingStatus ===
      (action.action === 'revoke' || action.previousStatus === 'revoked' ? 'revoked' : 'expired')
  )
}
function freezeWindows<End extends string | null>(
  windows: MutableWindow<End>[],
): readonly AdminAuthorityWindow<End>[] {
  return Object.freeze(
    windows.map((window) =>
      Object.freeze({ ...window, actionIds: Object.freeze(window.actionIds) }),
    ),
  )
}
