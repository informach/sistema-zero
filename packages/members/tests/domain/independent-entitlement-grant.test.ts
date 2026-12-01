import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { EntitlementAccessUnavailableError } from '../../src/domain/entitlement/entitlement-access-definition'
import {
  assertIndependentEntitlementGrant,
  captureIndependentEntitlementGrant,
} from '../../src/domain/entitlement/independent-entitlement-grant'

const at = '2026-12-01T12:00:00.000Z',
  later = '2027-06-01T12:00:00.000Z'
function fixture() {
  const productId = randomUUID(),
    userId = randomUUID(),
    state = EntitlementAggregate.grant({
      id: randomUUID(),
      userId,
      productId,
      offerId: null,
      productKind: 'course',
      accessType: 'course',
      courseRef: 'manual-course',
      sourceKind: 'manual',
      sourceId: 'manual',
      grantedAt: new Date(at),
      expiresAt: new Date(later),
      idempotencyKey: `manual:${userId}:${productId}`,
      snapshot: {
        offerId: 'manual',
        offerSlug: 'manual',
        productId,
        sku: 'manual-course',
        name: 'Curso de família 🧡',
        kind: 'course',
        accessType: 'course',
        courseRef: 'manual-course',
        fulfillment: null,
        resolvedAt: at,
      },
    }).toSnapshot()
  return {
    state,
    origin: { kind: 'admin' as const, actorId: String(randomUUID()) },
    now: new Date(at),
  }
}

test('an original native grant keeps its exact independent provenance, dates and snapshot digest without granting hosting', () => {
  const f = fixture(),
    result = captureIndependentEntitlementGrant(f.state, f.origin, f.now)
  expect(result.record).toMatchObject({
    version: 1,
    recordedAt: at,
    origin: f.origin,
    original: {
      id: f.state.id,
      userId: f.state.userId,
      productId: f.state.productId,
      version: 0,
      sourceKind: 'manual',
      sourceId: 'manual',
      grantedAt: at,
      expiresAt: later,
      status: 'active',
      revokedAt: null,
    },
  })
  expect(result.record.original.snapshotHash).toMatch(/^[a-f0-9]{64}$/)
  expect(result.recordHash).toMatch(/^[a-f0-9]{64}$/)
  expect(result.record).not.toHaveProperty('hosting')
  expect(result.record.original).not.toHaveProperty('snapshot')
  expect(assertIndependentEntitlementGrant(result)).toEqual(result)
  f.state.snapshot.name = 'Alterado depois'
  f.origin.actorId = randomUUID()
  f.now.setTime(0)
  f.state.expiresAt!.setTime(0)
  expect(result.record.original.expiresAt).toBe(later)
  expect(result.record.recordedAt).toBe(at)
  expect(Object.isFrozen(result)).toBe(true)
  expect(Object.isFrozen(result.record)).toBe(true)
  expect(Object.isFrozen(result.record.original)).toBe(true)
  expect(Object.isFrozen(result.record.origin)).toBe(true)
})

test.each([
  'scholarship-delivery:recorded-original',
  'institution-delivery:recorded-original',
])('authenticated internal provenance preserves the actual required delivery id: %s', (deliveryId) => {
  const f = fixture()
  f.state.sourceId = `scholarship:${randomUUID()}`
  f.state.idempotencyKey += `:${f.state.sourceId}`
  const result = captureIndependentEntitlementGrant(
    f.state,
    { kind: 'internal-command', deliveryId },
    f.now,
  )
  expect(result.record.origin).toEqual({ kind: 'internal-command', deliveryId })
  expect(result.record.original.sourceId).toBe(f.state.sourceId)
})

test('lifetime and already elapsed original terms remain their actual terms, without a fabricated new deadline', () => {
  const f = fixture()
  for (const expiresAt of [null, new Date('2026-11-30T12:00:00.000Z')]) {
    f.state.expiresAt = expiresAt
    expect(
      captureIndependentEntitlementGrant(f.state, f.origin, f.now).record.original.expiresAt,
    ).toBe(expiresAt?.toISOString() ?? null)
  }
})

test('a paid, recurring, already changed or revoked receipt cannot be relabelled as a new native independent grant', () => {
  const mutations = [
    (f: ReturnType<typeof fixture>) => {
      f.state.sourceKind = 'payment'
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.sourceKind = 'subscription'
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.subscriptionId = randomUUID()
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.version = 1
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.status = 'revoked'
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.revokedAt = new Date(at)
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.updatedAt = new Date(Date.parse(at) + 1)
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.snapshot.schemaVersion = 2
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.snapshot.purchaseContract = {
        version: 2,
        termsVersion: 'paid-original',
        contractHash: 'a'.repeat(64),
      }
    },
  ]
  for (const mutate of mutations) {
    const f = fixture()
    mutate(f)
    expect(() => captureIndependentEntitlementGrant(f.state, f.origin, f.now)).toThrow(
      EntitlementAccessUnavailableError,
    )
  }
})

test('owner, product, course, clock and command context must be valid before capturing any provenance', () => {
  const mutations = [
    (f: ReturnType<typeof fixture>) => {
      f.state.userId = 'missing-owner'
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.snapshot.productId = randomUUID()
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.snapshot.courseRef = 'another-course'
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.snapshot.accessType = 'all_kids_courses'
    },
    (f: ReturnType<typeof fixture>) => {
      f.origin.actorId = 'missing-actor'
    },
    (f: ReturnType<typeof fixture>) => {
      f.now = new Date(NaN)
    },
    (f: ReturnType<typeof fixture>) => {
      f.now = new Date(Date.parse(at) - 1)
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.grantedAt = new Date(Date.UTC(10000, 0, 1))
    },
    (f: ReturnType<typeof fixture>) => {
      f.state.snapshot.name = 'x'.repeat(128 * 1024)
    },
  ]
  for (const mutate of mutations) {
    const f = fixture()
    mutate(f)
    expect(() => captureIndependentEntitlementGrant(f.state, f.origin, f.now)).toThrow(
      EntitlementAccessUnavailableError,
    )
  }
  const f = fixture()
  expect(() =>
    captureIndependentEntitlementGrant(
      f.state,
      { kind: 'internal-command', deliveryId: '' },
      f.now,
    ),
  ).toThrow(EntitlementAccessUnavailableError)
})

test('altered original identities, authority, dates or hash are never accepted as the same persisted record', () => {
  const f = fixture(),
    receipt = captureIndependentEntitlementGrant(f.state, f.origin, f.now)
  for (const original of [
    { ...receipt.record.original, userId: randomUUID() },
    { ...receipt.record.original, productId: randomUUID() },
    { ...receipt.record.original, expiresAt: null },
    { ...receipt.record.original, sourceId: 'a-different-source' },
  ])
    expect(() =>
      assertIndependentEntitlementGrant({ ...receipt, record: { ...receipt.record, original } }),
    ).toThrow(EntitlementAccessUnavailableError)
  expect(() =>
    assertIndependentEntitlementGrant({
      ...receipt,
      record: { ...receipt.record, origin: { kind: 'internal-command', deliveryId: null } },
    }),
  ).toThrow(EntitlementAccessUnavailableError)
  expect(() =>
    assertIndependentEntitlementGrant({ ...receipt, recordHash: '0'.repeat(64) }),
  ).toThrow(EntitlementAccessUnavailableError)
})
