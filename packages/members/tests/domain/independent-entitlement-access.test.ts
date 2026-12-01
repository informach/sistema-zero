import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { EntitlementAccessUnavailableError } from '../../src/domain/entitlement/entitlement-access-definition'
import {
  type EntitlementAdminActionRecord,
  hashEntitlementAdminAction,
} from '../../src/domain/entitlement/entitlement-admin-action'
import { normalizeIndependentEntitlementAccess } from '../../src/domain/entitlement/independent-entitlement-access'
import { captureIndependentEntitlementGrant } from '../../src/domain/entitlement/independent-entitlement-grant'

const day = (value: number) => new Date(Date.UTC(2026, 10, value)).toISOString()
function fixture(until: number | null = 60) {
  const productId = randomUUID(),
    userId = randomUUID(),
    actorId = randomUUID(),
    original = EntitlementAggregate.grant({
      id: randomUUID(),
      userId,
      productId,
      offerId: null,
      productKind: 'course',
      accessType: 'course',
      courseRef: 'manual-course',
      sourceKind: 'manual',
      sourceId: 'manual',
      grantedAt: new Date(day(1)),
      expiresAt: until === null ? null : new Date(day(until)),
      idempotencyKey: `manual:${userId}:${productId}`,
      snapshot: {
        offerId: 'manual',
        offerSlug: 'manual',
        productId,
        sku: 'manual-course',
        name: 'Curso manual',
        kind: 'course',
        accessType: 'course',
        courseRef: 'manual-course',
        fulfillment: null,
        resolvedAt: day(1),
      },
    }).toSnapshot(),
    grant = captureIndependentEntitlementGrant(
      original,
      { kind: 'admin', actorId },
      new Date(day(1)),
    )
  let current = structuredClone(original)
  const actions: EntitlementAdminActionRecord[] = []
  function act(action: 'revoke' | 'expire' | 'extend', at: number, end = 20) {
    const before = structuredClone(current),
      aggregate = EntitlementAggregate.restore(structuredClone(current)),
      now = new Date(day(at))
    if (action === 'revoke') aggregate.revoke(now)
    else if (action === 'expire') aggregate.expire(now)
    else if (aggregate.status !== 'active') aggregate.reactivate(new Date(day(end)), now)
    else if (aggregate.expiresAt !== null) aggregate.extendTo(new Date(day(end)), now)
    current = { ...aggregate.toSnapshot(), version: before.version + 1 }
    const definition: Omit<EntitlementAdminActionRecord, 'payloadHash'> = {
        id: randomUUID(),
        recordVersion: 2,
        entitlementId: original.id,
        ownerId: userId,
        actorId,
        productId,
        sourceKind: original.sourceKind,
        sourceId: original.sourceId,
        snapshotHash: grant.record.original.snapshotHash,
        previousVersion: before.version,
        resultingVersion: current.version,
        action,
        effectiveAt: day(at),
        requestedExpiresAt: action === 'extend' ? day(end) : null,
        previousStatus: before.status,
        previousExpiresAt: before.expiresAt?.toISOString() ?? null,
        previousRevokedAt: before.revokedAt?.toISOString() ?? null,
        resultingStatus: current.status,
        resultingExpiresAt: current.expiresAt?.toISOString() ?? null,
        resultingRevokedAt: current.revokedAt?.toISOString() ?? null,
        createdAt: day(at),
      },
      record = { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
    actions.push(record)
    return record
  }
  function naturalExpiry(at: number) {
    const aggregate = EntitlementAggregate.restore(structuredClone(current))
    aggregate.expire(new Date(day(at)))
    current = { ...aggregate.toSnapshot(), version: current.version + 1 }
  }
  return {
    original,
    grant,
    actions,
    act,
    naturalExpiry,
    state: () => current,
    resolve: (asOf = 30) =>
      normalizeIndependentEntitlementAccess({
        grant,
        entitlement: current,
        actions,
        asOf: day(asOf),
      }),
  }
}

test.each([
  60,
  null,
])('an original independent grant keeps its actual complete timeline, including a future boundary: %s', (end) => {
  const f = fixture(end),
    result = f.resolve()
  expect(result).toMatchObject({
    status: 'resolved',
    adminVersion: 0,
    grantHash: f.grant.recordHash,
    definition: {
      version: 1,
      status: 'resolved',
      intervals: [{ startsAt: day(1), endsAt: end === null ? null : day(end) }],
    },
  })
  expect(result).not.toHaveProperty('hosting')
})

test('revoking and restoring a lifetime grant preserves the real gap and only the newly requested finite deadline', () => {
  const f = fixture(null)
  f.act('revoke', 5)
  f.act('extend', 10, 15)
  expect(f.resolve()).toMatchObject({
    status: 'resolved',
    adminVersion: 2,
    definition: {
      intervals: [
        { startsAt: day(1), endsAt: day(5) },
        { startsAt: day(10), endsAt: day(15) },
      ],
    },
  })
})

test('extensions merge with the real original window and the next explicit interruption cuts them', () => {
  const f = fixture(20)
  f.act('extend', 3, 40)
  expect(f.resolve()).toMatchObject({
    status: 'resolved',
    definition: { intervals: [{ startsAt: day(1), endsAt: day(40) }] },
  })
  f.act('expire', 10)
  expect(f.resolve()).toMatchObject({
    status: 'resolved',
    definition: { intervals: [{ startsAt: day(1), endsAt: day(10) }] },
  })
})

test('an elapsed original has known zero time when it was already elapsed at the original grant', () => {
  const f = fixture(0)
  expect(f.resolve()).toMatchObject({
    status: 'resolved',
    definition: { status: 'resolved', intervals: [] },
  })
})

test('one proven natural CAS transition needs no invented Admin action or new grant', () => {
  const f = fixture(20)
  f.naturalExpiry(20)
  expect(f.resolve()).toMatchObject({
    status: 'resolved',
    adminVersion: 0,
    definition: { intervals: [{ startsAt: day(1), endsAt: day(20) }] },
  })
})

test('a natural expiration between real Admin actions permits a later finite restoration without filling the expired gap', () => {
  const f = fixture(10)
  f.act('extend', 2, 20)
  f.naturalExpiry(20)
  f.act('extend', 25, 30)
  expect(f.resolve()).toMatchObject({
    status: 'resolved',
    adminVersion: 3,
    definition: {
      intervals: [
        { startsAt: day(1), endsAt: day(20) },
        { startsAt: day(25), endsAt: day(30) },
      ],
    },
  })
})

test('an unexplained status, deadline, CAS or physical clock change is review rather than a new authority', () => {
  const mutations = [
    (f: ReturnType<typeof fixture>) => {
      f.state().version = 2
    },
    (f: ReturnType<typeof fixture>) => {
      f.state().status = 'revoked'
    },
    (f: ReturnType<typeof fixture>) => {
      f.state().expiresAt = null
    },
    (f: ReturnType<typeof fixture>) => {
      f.state().updatedAt = new Date(day(2))
    },
    (f: ReturnType<typeof fixture>) => {
      f.state().updatedAt = new Date(day(31))
    },
    (f: ReturnType<typeof fixture>) => {
      f.state().version = 1
      f.state().status = 'expired'
    },
  ]
  for (const mutate of mutations) {
    const f = fixture()
    mutate(f)
    expect(f.resolve().status).toBe('review')
  }
})

test('missing original audit history and a later unexplained CAS gap never revive the original grant', () => {
  const f = fixture()
  f.act('revoke', 5)
  f.act('extend', 10, 15)
  f.actions.splice(0, 1)
  expect(f.resolve().status).toBe('review')
  const g = fixture()
  g.act('extend', 3, 70)
  g.state().version += 2
  g.act('revoke', 5)
  expect(g.resolve().status).toBe('review')
})

test('a new receipt cannot be replayed before its actual recording or on another owner, resource or snapshot', () => {
  const f = fixture()
  expect(f.resolve(0).status).toBe('review')
  for (const state of [
    { ...f.state(), userId: randomUUID() },
    { ...f.state(), productId: randomUUID() },
    { ...f.state(), courseRef: 'another-course' },
    { ...f.state(), snapshot: { ...f.state().snapshot, name: 'Another original' } },
  ])
    expect(() =>
      normalizeIndependentEntitlementAccess({
        grant: f.grant,
        entitlement: state,
        actions: [],
        asOf: day(30),
      }),
    ).toThrow(EntitlementAccessUnavailableError)
})
