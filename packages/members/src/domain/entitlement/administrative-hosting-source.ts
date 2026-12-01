import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  type HostingBenefitsResolution,
  type HostingSource,
  LegacyHostingBenefitsMapSchema,
} from '@sistemazero/core/multiplayer'
import { prepareEntitlementAdminContext } from './entitlement-admin-context'
import type { EntitlementAdminTimeline } from './entitlement-admin-timeline'
import { readPurchasedHostingBenefits } from './hosting-snapshot-benefits'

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
  const prepared = prepareEntitlementAdminContext(rawEntitlement, rawActions, asOf)
  if (prepared.status !== 'resolved') return prepared
  const { row, scope, timeline } = prepared
  if (timeline.status === 'none') return timeline
  const snapshot = row.snapshot,
    snapshotHash = scope.snapshotHash
  const latest = timeline.actions.at(-1)
  if (!latest) return { status: 'unresolved', reason: 'authority-unresolved' }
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
