import { expect, test } from 'bun:test'
import {
  normalizeEntitlementAccessCoverage,
  normalizeEntitlementFinancialCoverage,
} from '../../src/domain/entitlement/financial-admin-coverage'
import {
  financialCoverageDay as day,
  financialAdminCoverageFixture as fixture,
} from '../fixtures/financial-admin-coverage'

test('course coverage preserves real gaps without requiring a hosting benefit', () => {
  const f = fixture()
  const first = f.capture(1, 1, 5),
    later = f.capture(10, 10, 20),
    result = normalizeEntitlementAccessCoverage(f.input())
  expect(result.financial).toEqual(normalizeEntitlementFinancialCoverage(f.input()))
  expect(result.financial).toMatchObject({
    status: 'resolved',
    coverage: {
      windows: [
        { startsAt: day(1), endsAt: day(5), paymentIds: [first] },
        { startsAt: day(10), endsAt: day(20), paymentIds: [later] },
      ],
    },
  })
  expect(result.administrative).toEqual({ status: 'none' })
})

test.each([
  'PROVIDER_REVIEW_HISTORY_LIMIT',
  'CAPTURE_LIMIT',
  'SOURCE_BYTES_LIMIT',
] as const)('unavailable money %s does not erase the actual finite manual extension', (reason) => {
  const f = fixture()
  f.snapshot.facts.unavailable = reason
  const extension = f.act('extend', 10, 40),
    result = normalizeEntitlementAccessCoverage(f.input())
  expect(result.financial).toEqual({ status: 'review', reason: 'financial-captures-unresolved' })
  expect(result.administrative).toEqual({
    status: 'resolved',
    revision: extension.resultingVersion,
    windows: [{ startsAt: day(10), endsAt: day(40), actionIds: [extension.id] }],
    actions: [{ id: extension.id, payloadHash: extension.payloadHash }],
  })
  // The stored resultant expiry was day 60; it is not a newly granted manual deadline.
  expect(result.administrative).not.toMatchObject({ windows: [{ endsAt: day(60) }] })
})

test('revocation followed by restoration does not revive old money or fill a suspended gap', () => {
  const f = fixture()
  const original = f.capture(1, 1, 60)
  f.act('revoke', 5)
  const restored = f.act('extend', 10, 25),
    afterRestore = f.capture(11, 11, 20),
    result = normalizeEntitlementAccessCoverage(f.input())
  expect(result.financial).toMatchObject({
    status: 'resolved',
    coverage: {
      windows: [
        { startsAt: day(1), endsAt: day(5), paymentIds: [original] },
        { startsAt: day(11), endsAt: day(20), paymentIds: [afterRestore] },
      ],
    },
  })
  expect(result.administrative).toMatchObject({
    status: 'resolved',
    windows: [{ startsAt: day(10), endsAt: day(25), actionIds: [restored.id] }],
  })
})

test('a later revoke cuts the independent manual interval at its real instant', () => {
  const f = fixture()
  f.act('extend', 5, 40)
  f.act('revoke', 10)
  expect(normalizeEntitlementAccessCoverage(f.input()).administrative).toMatchObject({
    status: 'resolved',
    windows: [{ startsAt: day(5), endsAt: day(10) }],
  })
})

test('unknown earlier revocation blocks old money while an explicit restoration keeps its own deadline', () => {
  const f = fixture()
  f.capture(1, 1, 60)
  f.act('revoke', 3)
  const restoration = f.act('extend', 5, 20)
  f.actions.splice(0, 1)
  const result = normalizeEntitlementAccessCoverage(f.input())
  expect(result.financial).toEqual({ status: 'review', reason: 'prior-revocation-unavailable' })
  expect(result.administrative).toMatchObject({
    status: 'resolved',
    windows: [{ startsAt: day(5), endsAt: day(20), actionIds: [restoration.id] }],
  })
})

test('known zero or refunded money cannot erase a separately approved manual period', () => {
  for (const refunded of [false, true]) {
    const f = fixture()
    if (refunded) f.capture(1, 1, 20, 10)
    f.act('extend', 5, 25)
    const result = normalizeEntitlementAccessCoverage({ ...f.input(), asOf: day(16) })
    expect(result.financial.status).toBe('resolved')
    expect(result.administrative).toMatchObject({
      status: 'resolved',
      windows: [{ startsAt: day(5), endsAt: day(25) }],
    })
  }
})

test('invalid, future, swapped or tampered audit history provides neither kind of authority', () => {
  for (const failure of ['hash', 'owner', 'future', 'scope', 'source']) {
    const f = fixture()
    f.capture(1, 1, 20)
    const action = f.act('extend', 5, 25),
      input = f.input()
    if (failure === 'hash') action.payloadHash = 'b'.repeat(64)
    if (failure === 'owner') input.scope.ownerId = crypto.randomUUID()
    if (failure === 'future') input.asOf = day(4)
    if (failure === 'scope') input.scope.snapshotHash = 'invalid'
    if (failure === 'source') input.scope.sourceId = crypto.randomUUID()
    const result = normalizeEntitlementAccessCoverage(input)
    expect(result.financial.status).toBe('review')
    expect(result.administrative.status).toBe('review')
  }
})

test('future financial periods remain future, and returned manual windows cannot be changed through inputs', () => {
  const f = fixture()
  f.capture(1, 40, 50)
  f.act('extend', 5, 10)
  const result = normalizeEntitlementAccessCoverage(f.input())
  f.actions[0] = { ...f.actions[0]!, requestedExpiresAt: day(60) }
  expect(result.financial).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(40), endsAt: day(50) }] },
  })
  expect(result.administrative).toMatchObject({
    status: 'resolved',
    windows: [{ startsAt: day(5), endsAt: day(10) }],
  })
})
