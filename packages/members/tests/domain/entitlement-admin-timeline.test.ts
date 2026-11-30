import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import {
  type EntitlementAdminActionRecord,
  hashEntitlementAdminAction,
} from '../../src/domain/entitlement/entitlement-admin-action'
import {
  MAX_ENTITLEMENT_ADMIN_ACTIONS,
  normalizeEntitlementAdminTimeline,
} from '../../src/domain/entitlement/entitlement-admin-timeline'

const day = (value: number) => `2026-11-${String(value).padStart(2, '0')}T12:00:00.000Z`
function fixture(expiry: string | null = day(20)) {
  const scope = {
    entitlementId: randomUUID(),
    ownerId: randomUUID(),
    productId: randomUUID(),
    sourceKind: 'payment' as const,
    sourceId: randomUUID(),
    snapshotHash: 'a'.repeat(64),
  }
  const offerId = randomUUID()
  const item = EntitlementAggregate.grant({
    id: scope.entitlementId,
    userId: scope.ownerId,
    productId: scope.productId,
    productKind: 'tool',
    accessType: 'course',
    courseRef: 'studio',
    offerId,
    sourceKind: scope.sourceKind,
    sourceId: scope.sourceId,
    grantedAt: new Date('2026-10-01T00:00:00.000Z'),
    expiresAt: expiry === null ? null : new Date(expiry),
    idempotencyKey: `payment:${scope.sourceId}:${scope.productId}`,
    snapshot: {
      offerId,
      offerSlug: 'fixture',
      productId: scope.productId,
      sku: 'fixture',
      name: 'Fixture',
      kind: 'tool',
      accessType: 'course',
      courseRef: 'studio',
      fulfillment: null,
      resolvedAt: '2026-10-01T00:00:00.000Z',
    },
  })
  let version = 0
  const records: EntitlementAdminActionRecord[] = []
  function append(
    action: 'extend' | 'revoke' | 'expire',
    at: string,
    request: string | null = null,
  ) {
    const before = item.toSnapshot()
    const now = new Date(at)
    if (action === 'extend') {
      if (!request) throw new Error('Missing fixture request')
      if (item.status !== 'active') item.reactivate(new Date(request), now)
      else if (item.expiresAt !== null) item.extendTo(new Date(request), now)
    } else if (action === 'revoke') item.revoke(now)
    else item.expire(now)
    const after = item.toSnapshot()
    const definition = {
      ...scope,
      id: randomUUID(),
      recordVersion: 2 as const,
      actorId: randomUUID(),
      previousVersion: version,
      resultingVersion: ++version,
      action,
      effectiveAt: at,
      createdAt: at,
      requestedExpiresAt: request,
      previousStatus: before.status,
      previousExpiresAt: before.expiresAt?.toISOString() ?? null,
      previousRevokedAt: before.revokedAt?.toISOString() ?? null,
      resultingStatus: after.status,
      resultingExpiresAt: after.expiresAt?.toISOString() ?? null,
      resultingRevokedAt: after.revokedAt?.toISOString() ?? null,
    }
    const record = { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
    records.push(record)
    return record
  }
  return {
    scope,
    records,
    append,
    financialUpdate(expiry: string) {
      item.extendTo(new Date(expiry), new Date(day(5)))
      ++version
    },
    resolve: (rows: readonly unknown[] = records, asOf = day(30)) =>
      normalizeEntitlementAdminTimeline(rows, scope, asOf),
  }
}
function resolved(f: ReturnType<typeof fixture>, rows: readonly unknown[] = f.records) {
  const result = f.resolve(rows)
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Controlled history did not resolve')
  return result
}
function rehash(record: EntitlementAdminActionRecord, changes: object) {
  const { payloadHash: _oldHash, ...definition } = { ...record, ...changes }
  return { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
}

test('no human history creates no artificial source or inferred authority', () => {
  expect(fixture().resolve()).toEqual({ status: 'none' })
})

test('the actual request bounds manual permission independently of a larger or unlimited result', () => {
  for (const prior of [day(20), null]) {
    const f = fixture(prior),
      action = f.append('extend', day(2), day(10)),
      timeline = resolved(f)
    expect(action.resultingExpiresAt).toBe(prior)
    expect(timeline.extensions).toEqual([
      { startsAt: day(2), endsAt: day(10), actionIds: [action.id] },
    ])
    expect(timeline.suspensions).toEqual([])
    expect(timeline.revision).toBe(1)
    expect(timeline.entitlementId).toBe(f.scope.entitlementId)
  }
})

test('overlapping and adjacent requests merge while expired manual windows retain their gap', () => {
  const f = fixture()
  const first = f.append('extend', day(2), day(7))
  const second = f.append('extend', day(3), day(5))
  const third = f.append('extend', day(7), day(10))
  const fourth = f.append('extend', day(12), day(15))
  expect(resolved(f).extensions).toEqual([
    { startsAt: day(2), endsAt: day(10), actionIds: [first.id, second.id, third.id] },
    { startsAt: day(12), endsAt: day(15), actionIds: [fourth.id] },
  ])
})

test('revocation clips only this entitlement and explicit reactivation never fills its historical gap', () => {
  const f = fixture()
  const first = f.append('extend', day(2), day(25))
  const stop = f.append('revoke', day(4))
  const repeated = f.append('expire', day(5))
  const restore = f.append('extend', day(8), day(12))
  const timeline = resolved(f)
  expect(timeline.extensions).toEqual([
    { startsAt: day(2), endsAt: day(4), actionIds: [first.id] },
    { startsAt: day(8), endsAt: day(12), actionIds: [restore.id] },
  ])
  expect(timeline.suspensions).toEqual([
    { startsAt: day(4), endsAt: day(8), actionIds: [stop.id, repeated.id] },
  ])
  expect(timeline.actions).toHaveLength(4)
})

test('explicit expiry is a suspension even when the underlying paid deadline remains future', () => {
  const f = fixture()
  const stop = f.append('expire', day(4))
  expect(resolved(f).suspensions).toEqual([
    { startsAt: day(4), endsAt: null, actionIds: [stop.id] },
  ])
})

test('same-instant actions use actual CAS order, keep evidence and emit no zero-length intervals', () => {
  const f = fixture()
  f.append('extend', day(2), day(25))
  f.append('revoke', day(2))
  expect(resolved(f).extensions).toEqual([])
  const restore = f.append('extend', day(2), day(15))
  const result = resolved(f, [...f.records].reverse())
  expect(result.suspensions).toEqual([])
  expect(result.extensions).toEqual([
    { startsAt: day(2), endsAt: day(15), actionIds: [restore.id] },
  ])
  expect(result.actions.map((row) => row.resultingVersion)).toEqual([1, 2, 3])
})

test('financial version gaps never become fabricated human actions or larger manual grants', () => {
  const f = fixture()
  const first = f.append('extend', day(2), day(7))
  f.financialUpdate(day(25))
  const second = f.append('extend', day(6), day(10))
  const result = resolved(f)
  expect(result.revision).toBe(3)
  expect(result.actions).toHaveLength(2)
  expect(result.extensions).toEqual([
    { startsAt: day(2), endsAt: day(10), actionIds: [first.id, second.id] },
  ])
})

test('unknown V1 extension intent is unresolved even if a later revocation exists', () => {
  const f = fixture()
  const first = f.append('extend', day(2), day(10))
  const stop = f.append('revoke', day(4))
  expect(f.resolve([rehash(first, { recordVersion: 1, requestedExpiresAt: null }), stop])).toEqual({
    status: 'unresolved',
    reason: 'unknown-intent',
  })
  expect(
    resolved(f, [rehash(stop, { recordVersion: 1, requestedExpiresAt: null })]).suspensions,
  ).toEqual([{ startsAt: day(4), endsAt: null, actionIds: [stop.id] }])
})

test('missing owner binding or changed evidence is not treated as an empty authority', () => {
  const f = fixture(),
    record = f.append('extend', day(2), day(10))
  expect(f.resolve([rehash(record, { ownerId: randomUUID() })])).toEqual({
    status: 'unresolved',
    reason: 'binding-conflict',
  })
  expect(f.resolve([{ ...record, actorId: randomUUID() }])).toEqual({
    status: 'unresolved',
    reason: 'hash-mismatch',
  })
})

test('duplicate identities, conflicting versions and backwards time reject the complete timeline', () => {
  const f = fixture(),
    first = f.append('extend', day(2), day(10)),
    second = f.append('revoke', day(4))
  expect(f.resolve([first, first])).toEqual({ status: 'unresolved', reason: 'duplicate-action' })
  expect(f.resolve([first, rehash(second, { previousVersion: 0, resultingVersion: 1 })])).toEqual({
    status: 'unresolved',
    reason: 'history-order',
  })
  expect(
    f.resolve([first, rehash(second, { effectiveAt: day(1), resultingRevokedAt: day(1) })]),
  ).toEqual({
    status: 'unresolved',
    reason: 'history-order',
  })
})

test('adjacent CAS states must join, and a coherent hash cannot turn the actual command into another grant', () => {
  const f = fixture(),
    first = f.append('extend', day(2), day(10)),
    second = f.append('revoke', day(4))
  expect(f.resolve([first, rehash(second, { previousExpiresAt: day(28) })])).toEqual({
    status: 'unresolved',
    reason: 'state-discontinuity',
  })
  expect(f.resolve([rehash(first, { resultingExpiresAt: day(28) })])).toEqual({
    status: 'unresolved',
    reason: 'invalid-transition',
  })
  expect(f.resolve([rehash(second, { resultingRevokedAt: day(3) })])).toEqual({
    status: 'unresolved',
    reason: 'invalid-transition',
  })
})

test('as-of must be trusted and no action can come from its future', () => {
  const f = fixture()
  f.append('extend', day(2), day(10))
  expect(f.resolve(f.records, day(1))).toEqual({ status: 'unresolved', reason: 'future-action' })
  for (const now of ['not-a-date', '2026-02-30T00:00:00Z', '+010000-01-01T00:00:00Z'])
    expect(f.resolve(f.records, now)).toEqual({ status: 'unresolved', reason: 'invalid-as-of' })
})

test('complete histories are bounded without truncation and returned values cannot be mutated', () => {
  const f = fixture()
  for (let i = 0; i < MAX_ENTITLEMENT_ADMIN_ACTIONS; i++) f.append('revoke', day(2))
  const result = resolved(f)
  expect(result.revision).toBe(MAX_ENTITLEMENT_ADMIN_ACTIONS)
  expect(result.suspensions[0]?.actionIds).toHaveLength(MAX_ENTITLEMENT_ADMIN_ACTIONS)
  expect(Object.isFrozen(result)).toBe(true)
  expect(Object.isFrozen(result.actions)).toBe(true)
  expect(Object.isFrozen(result.suspensions[0])).toBe(true)
  expect(Object.isFrozen(result.suspensions[0]?.actionIds)).toBe(true)
  expect(f.resolve([...f.records, f.records[0]])).toEqual({
    status: 'unresolved',
    reason: 'history-limit',
  })
})

test('64 mixed histories agree with an independent half-open event simulation at every boundary', () => {
  for (let bits = 0; bits < 64; bits++) {
    const f = fixture()
    for (let i = 0; i < 6; i++) {
      const at = day(2 + i * 3)
      if (bits & (1 << i)) f.append('extend', at, day(4 + i * 3))
      else f.append(i % 2 ? 'revoke' : 'expire', at)
    }
    const timeline = resolved(f)
    for (let sample = 0; sample <= 58; sample++) {
      const time = Date.parse(day(1)) + sample * 12 * 60 * 60 * 1000
      let deadline = -Infinity
      for (const action of f.records) {
        if (Date.parse(action.effectiveAt) > time) break
        if (action.action === 'extend')
          deadline = Math.max(deadline, Date.parse(action.requestedExpiresAt ?? ''))
        else deadline = -Infinity
      }
      expect(
        timeline.extensions.some(
          (window) => Date.parse(window.startsAt) <= time && time < Date.parse(window.endsAt ?? ''),
        ),
      ).toBe(time < deadline)
    }
  }
})
