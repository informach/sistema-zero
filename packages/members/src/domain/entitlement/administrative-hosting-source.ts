import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HostingBenefitsResolution,
  type HostingSource,
  LegacyHostingBenefitsMapSchema,
} from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import { ENTITLEMENT_SOURCE_KINDS, ENTITLEMENT_STATUSES } from './entitlement.status'
import {
  type EntitlementAdminTimeline,
  normalizeEntitlementAdminTimeline,
} from './entitlement-admin-timeline'
import { readPurchasedHostingBenefits } from './hosting-snapshot-benefits'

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
export type AdministrativeHostingSource =
  | { status: 'none' }
  | {
      status: 'unresolved'
      reason:
        | 'invalid-entitlement'
        | 'snapshot-binding-conflict'
        | 'authority-unresolved'
        | 'benefits-unresolved'
        | 'current-state-conflict'
    }
  | {
      status: 'resolved'
      source: HostingSource
      authority: { eventId: string; revision: number; effectiveAt: string }
      intervals: {
        startsAt: string
        endsAt: string
        benefits: { singlePlayer: boolean; multiplayer: boolean }
      }[]
      benefitDecision: Extract<HostingBenefitsResolution, { status: 'resolved' }>
      evidenceHash: string
      timeline: Extract<EntitlementAdminTimeline, { status: 'resolved' }>
    }

/**
 * Positive ADMIN authority only. Inputs must come from the complete private ledger and actual
 * stored entitlement under the owner lock, never an HTTP body. Shape/hash do not authenticate.
 * Initial manual grants, financial suppression and institutional licenses have separate authority.
 * This is a candidate for the transactional source-head writer, not an emitted change event:
 * a map decision can change without advancing the Admin audit CAS. Never relabel that CAS as the
 * normalized source version; the source head must allocate its own revision from these dependencies.
 */
export async function normalizeAdministrativeHostingSource(
  rawEntitlement: unknown,
  rawActions: readonly unknown[],
  asOf: string,
  approvedLegacyMap?: unknown,
): Promise<AdministrativeHostingSource> {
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
  const timeline = normalizeEntitlementAdminTimeline(
    rawActions,
    {
      entitlementId: row.id,
      ownerId: row.userId,
      productId: row.productId,
      sourceKind: row.sourceKind,
      sourceId: row.sourceId,
      snapshotHash,
    },
    asOf,
  )
  if (timeline.status === 'none') return timeline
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
  // Clone every input used after the first await, including an approved legacy decision.
  // Invalid maps remain invalid; explicit snapshot benefits still take precedence over them.
  const parsedMap = LegacyHostingBenefitsMapSchema.safeParse(approvedLegacyMap)
  const legacyMap =
    approvedLegacyMap === undefined ? undefined : parsedMap.success ? parsedMap.data : null
  const benefits = await readPurchasedHostingBenefits(snapshot, legacyMap)
  if (benefits.status !== 'resolved') return { status: 'unresolved', reason: 'benefits-unresolved' }
  const source = { kind: 'manual' as const, id: `entitlement-admin:${row.id}` }
  const granted = benefits.benefits
  const authority = {
    eventId: latest.id,
    revision: timeline.revision,
    effectiveAt: latest.effectiveAt,
  }
  const intervals =
    granted.singlePlayer || granted.multiplayer
      ? timeline.extensions.map((window) => ({
          startsAt: window.startsAt,
          endsAt: window.endsAt,
          benefits: { singlePlayer: granted.singlePlayer, multiplayer: granted.multiplayer },
        }))
      : []
  return {
    status: 'resolved',
    source,
    authority,
    intervals,
    benefitDecision: benefits,
    evidenceHash: hash(
      canonicalJson({
        version: 1,
        snapshotHash,
        actions: timeline.actions.map(({ id, payloadHash }) => ({ id, payloadHash })),
        benefits,
        source,
        authority,
        intervals,
      }),
    ),
    timeline,
  }
}
function hash(canonical: string) {
  return createHash('sha256').update(canonical).digest('hex')
}
