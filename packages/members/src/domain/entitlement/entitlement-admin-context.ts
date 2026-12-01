import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ENTITLEMENT_SOURCE_KINDS, ENTITLEMENT_STATUSES } from './entitlement.status'
import type { EntitlementAdminActionScope } from './entitlement-admin-action'
import {
  type EntitlementAdminTimeline,
  normalizeEntitlementAdminTimeline,
} from './entitlement-admin-timeline'

const storedDate = z
  .date()
  .refine((date) => date.getUTCFullYear() >= 100 && date.getUTCFullYear() <= 9999)
  .transform((date) => date.toISOString())
const contextSchema = z.object({
  id: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  productId: IdentityUuidSchema,
  version: z.number().int().min(0).max(2147483647),
  sourceKind: z.enum(ENTITLEMENT_SOURCE_KINDS),
  sourceId: z.string().min(1).max(4096),
  snapshot: z.record(z.string(), z.json()),
  status: z.enum(ENTITLEMENT_STATUSES),
  expiresAt: storedDate.nullable(),
  revokedAt: storedDate.nullable(),
})
export type PreparedEntitlementAdminContext =
  | {
      status: 'unresolved'
      reason:
        | 'invalid-entitlement'
        | 'snapshot-binding-conflict'
        | 'authority-unresolved'
        | 'current-state-conflict'
    }
  | {
      status: 'resolved'
      row: z.infer<typeof contextSchema>
      scope: EntitlementAdminActionScope
      timeline: Exclude<EntitlementAdminTimeline, { status: 'unresolved' }>
    }

/** A single interpretation of the actual private ledger, shared by all rights of the receipt. */
export function prepareEntitlementAdminContext(
  rawEntitlement: unknown,
  rawActions: readonly unknown[],
  asOf: string,
): PreparedEntitlementAdminContext {
  const context = contextSchema.safeParse(rawEntitlement)
  if (!context.success) return { status: 'unresolved', reason: 'invalid-entitlement' }
  const row = context.data,
    snapshot = row.snapshot,
    snapshotProduct = IdentityUuidSchema.safeParse(snapshot.productId)
  if (!snapshotProduct.success || snapshotProduct.data !== row.productId)
    return { status: 'unresolved', reason: 'snapshot-binding-conflict' }
  const canonicalSnapshot = canonicalJson(snapshot)
  if (new TextEncoder().encode(canonicalSnapshot).byteLength > 128 * 1024)
    return { status: 'unresolved', reason: 'invalid-entitlement' }
  const snapshotHash = hash(canonicalSnapshot)
  const scope = {
    entitlementId: row.id,
    ownerId: row.userId,
    productId: row.productId,
    sourceKind: row.sourceKind,
    sourceId: row.sourceId,
    snapshotHash,
  }
  const timeline = normalizeEntitlementAdminTimeline(rawActions, scope, asOf)
  if (timeline.status === 'none') return { status: 'resolved', row, scope, timeline }
  if (timeline.status !== 'resolved')
    return { status: 'unresolved', reason: 'authority-unresolved' }
  const latest = timeline.actions.at(-1)
  if (
    !latest ||
    latest.resultingVersion > row.version ||
    (latest.resultingVersion === row.version &&
      (latest.resultingStatus !== row.status ||
        latest.resultingExpiresAt !== row.expiresAt ||
        latest.resultingRevokedAt !== row.revokedAt))
  )
    return { status: 'unresolved', reason: 'current-state-conflict' }
  return { status: 'resolved', row, scope, timeline }
}
function hash(canonical: string) {
  return createHash('sha256').update(canonical).digest('hex')
}
