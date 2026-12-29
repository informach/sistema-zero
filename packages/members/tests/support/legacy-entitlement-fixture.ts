import { randomUUID } from 'node:crypto'
import type { LegacyFamilyBridgeRecord } from '@sistemazero/core/family-identity'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'

export function legacyMigrationFixture() {
  const profileId = randomUUID(),
    accountId = randomUUID(),
    familyId = randomUUID(),
    id = randomUUID(),
    productId = randomUUID()
  const now = new Date('2026-12-02T12:00:00.000Z')
  const row = EntitlementAggregate.grant({
    id,
    userId: accountId,
    productId,
    productKind: 'course',
    accessType: 'all_kids_courses',
    courseRef: null,
    offerId: null,
    sourceKind: 'payment',
    sourceId: randomUUID(),
    grantedAt: new Date('2026-11-01T12:00:00.000Z'),
    expiresAt: new Date('2027-01-01T12:00:00.000Z'),
    idempotencyKey: id,
    snapshot: {
      offerId: id,
      offerSlug: 'legacy',
      productId,
      sku: 'legacy',
      name: 'Jornada antiga',
      kind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      fulfillment: { accessType: 'all_kids_courses', maxProfiles: 2 },
      resolvedAt: now.toISOString(),
    },
  }).toSnapshot()
  const bridge: LegacyFamilyBridgeRecord = {
    profileId,
    found: true,
    status: 'active',
    custody: 'family_account',
    familyId,
    familyPrincipalUserId: randomUUID(),
    legacyAccountUserId: accountId,
    backfill: 'preserved',
  }
  return { row, bridge, now, id, accountId, profileId, familyId }
}
