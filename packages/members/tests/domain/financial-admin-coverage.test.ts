import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import {
  type EntitlementAdminActionRecord,
  hashEntitlementAdminAction,
} from '../../src/domain/entitlement/entitlement-admin-action'
import { normalizeEntitlementFinancialCoverage } from '../../src/domain/entitlement/financial-admin-coverage'
import {
  mergeFinancialCoverageWindows,
  normalizeFinancialCaptures,
  normalizeFinancialCoverage,
} from '../../src/domain/entitlement/financial-coverage'

const day = (value: number) => new Date(Date.UTC(2026, 10, value)).toISOString()
const terms = {
  accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
  oneTimeStartsAt: null,
}
function fixture() {
  const scope = {
    entitlementId: randomUUID(),
    ownerId: randomUUID(),
    productId: randomUUID(),
    sourceKind: 'subscription' as const,
    sourceId: randomUUID(),
    snapshotHash: 'a'.repeat(64),
  }
  const item = EntitlementAggregate.grant({
    id: scope.entitlementId,
    userId: scope.ownerId,
    productId: scope.productId,
    productKind: 'tool',
    accessType: 'course',
    courseRef: 'studio',
    offerId: randomUUID(),
    sourceKind: scope.sourceKind,
    sourceId: scope.sourceId,
    grantedAt: new Date(day(1)),
    expiresAt: new Date(day(60)),
    idempotencyKey: `subscription:${scope.sourceId}:${scope.productId}`,
    snapshot: {
      productId: scope.productId,
      offerId: randomUUID(),
      offerSlug: 'controlled',
      sku: 'controlled',
      name: 'Controlled',
      kind: 'tool',
      accessType: 'course',
      courseRef: 'studio',
      fulfillment: null,
      resolvedAt: day(1),
    },
  })
  const snapshot: FinancialSourceSnapshot = {
    version: 1,
    sourceVersion: 7,
    capturedAt: day(30),
    facts: {
      source: { kind: 'subscription', id: scope.sourceId },
      consumerId: 'controlled-financial-owner',
      status: 'ACTIVE',
      billingIntervalMonths: 1,
      renewalStoppedAt: null,
      purchaseContract: null,
      captures: [],
    },
  }
  const actions: EntitlementAdminActionRecord[] = []
  let version = 0
  function act(action: 'revoke' | 'expire' | 'extend', at: number, until = 20) {
    const before = item.toSnapshot(),
      now = new Date(day(at))
    if (action === 'revoke') item.revoke(now)
    else if (action === 'expire') item.expire(now)
    else if (item.status !== 'active') item.reactivate(new Date(day(until)), now)
    else item.extendTo(new Date(day(until)), now)
    const after = item.toSnapshot(),
      definition = {
        ...scope,
        id: randomUUID(),
        recordVersion: 2 as const,
        actorId: randomUUID(),
        previousVersion: version,
        resultingVersion: ++version,
        action,
        effectiveAt: day(at),
        createdAt: day(at),
        requestedExpiresAt: action === 'extend' ? day(until) : null,
        previousStatus: before.status,
        previousExpiresAt: before.expiresAt?.toISOString() ?? null,
        previousRevokedAt: before.revokedAt?.toISOString() ?? null,
        resultingStatus: after.status,
        resultingExpiresAt: after.expiresAt?.toISOString() ?? null,
        resultingRevokedAt: after.revokedAt?.toISOString() ?? null,
      }
    const record = { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
    actions.push(record)
    return record
  }
  function capture(paid = 1, starts = 1, ends = 60, refund: number | null = null) {
    const paymentId = randomUUID()
    snapshot.facts.captures.push({
      paymentId,
      providerPaymentId: `controlled:${paymentId}`,
      state: refund === null ? 'PAID' : 'REFUNDED',
      amountInCents: '9700',
      currency: 'BRL',
      paidAt: day(paid),
      refundedAt: refund === null ? null : day(refund),
      billingPeriod: { startsAt: day(starts), endsAt: day(ends) },
      ledgerConfirmed: true,
    })
    return paymentId
  }
  return {
    scope,
    snapshot,
    actions,
    act,
    capture,
    input: () => ({ snapshot, terms, scope, actions, asOf: day(30) }),
    resolve: () =>
      normalizeEntitlementFinancialCoverage({ snapshot, terms, scope, actions, asOf: day(30) }),
  }
}
function resolved(f: ReturnType<typeof fixture>) {
  const result = f.resolve()
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved')
    throw new Error(`Controlled authority unresolved: ${result.reason}`)
  return result
}

test.each([
  'PROVIDER_REVIEW_HISTORY_LIMIT',
  'CAPTURE_LIMIT',
  'SOURCE_BYTES_LIMIT',
] as const)('administrative financial scoping retains %s as review instead of confirmed zero money', (reason) => {
  const f = fixture()
  f.snapshot.facts.unavailable = reason
  expect(f.resolve()).toEqual({ status: 'review', reason: 'financial-captures-unresolved' })
})

test('confirmed capture identity and paidAt survive until administrative scoping, before union', () => {
  const f = fixture(),
    first = f.capture(1, 1, 20),
    second = f.capture(5, 10, 60),
    raw = structuredClone(f.snapshot),
    captures = normalizeFinancialCaptures(f.snapshot, terms)
  expect(captures.captures.map(({ paymentId, paidAt }) => [paymentId, paidAt]).sort()).toEqual(
    [
      [first, day(1)],
      [second, day(5)],
    ].sort(),
  )
  expect(normalizeFinancialCoverage(f.snapshot, terms).windows).toHaveLength(1)
  expect(resolved(f).coverage).toEqual(normalizeFinancialCoverage(f.snapshot, terms))
  expect(f.snapshot).toEqual(raw)
})

test('revocation permanently cuts old money even after a shorter explicit restoration', () => {
  const f = fixture(),
    paymentId = f.capture()
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  // Financial-only calculation is still intentionally independent of Admin and cannot be used alone.
  expect(normalizeFinancialCoverage(f.snapshot, terms).windows[0]?.endsAt).toBe(day(60))
  expect(resolved(f).coverage.windows).toEqual([
    { startsAt: day(1), endsAt: day(10), paymentIds: [paymentId] },
  ])
})

test('new money strictly after release supports its own period without resurrecting the old paid tail', () => {
  const f = fixture(),
    old = f.capture()
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  const next = f.capture(16, 18, 40)
  expect(resolved(f).coverage.windows).toEqual([
    { startsAt: day(1), endsAt: day(10), paymentIds: [old] },
    { startsAt: day(18), endsAt: day(40), paymentIds: [next] },
  ])
})

test('money paid during a suspension does not activate its prepaid future period after release', () => {
  const f = fixture()
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  f.capture(12, 18, 60)
  f.capture(10, 16, 50)
  expect(resolved(f).coverage.windows).toEqual([])
})

test('late settlement after release cannot cover the previously suspended part of a period', () => {
  const f = fixture(),
    paymentId = f.capture(16, 8, 40)
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  expect(resolved(f).coverage.windows).toEqual([
    { startsAt: day(15), endsAt: day(40), paymentIds: [paymentId] },
  ])
})

test('cross-authority payment and release at the same instant require review without an invented sequence', () => {
  const f = fixture()
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  f.capture(15)
  expect(f.resolve()).toEqual({ status: 'review', reason: 'capture-admin-order-unavailable' })
})

test('same-instant revoke and release still fence earlier money even though the manual gap has zero width', () => {
  const f = fixture(),
    paymentId = f.capture()
  f.act('revoke', 10)
  f.act('extend', 10, 20)
  expect(resolved(f).coverage.windows).toEqual([
    { startsAt: day(1), endsAt: day(10), paymentIds: [paymentId] },
  ])
})

test('repeated stops and subsequent revocations clip each capture in its own administrative era', () => {
  const f = fixture(),
    first = f.capture(1, 1, 60)
  f.act('revoke', 5)
  f.act('revoke', 6)
  f.act('extend', 10, 20)
  const second = f.capture(12, 12, 60)
  f.act('expire', 15)
  f.act('extend', 18, 20)
  const third = f.capture(19, 19, 60)
  f.act('revoke', 25)
  expect(resolved(f).coverage.windows).toEqual([
    { startsAt: day(1), endsAt: day(5), paymentIds: [first] },
    { startsAt: day(12), endsAt: day(15), paymentIds: [second] },
    { startsAt: day(19), endsAt: day(25), paymentIds: [third] },
  ])
})

test('positive manual extension of active access does not shorten genuine paid coverage', () => {
  const f = fixture()
  f.capture()
  f.act('extend', 5, 10)
  expect(resolved(f).coverage.windows[0]?.endsAt).toBe(day(60))
})

test('stopping renewal preserves paid time; a refund clips only its capture', () => {
  const f = fixture(),
    first = f.capture(1, 1, 60, 12),
    second = f.capture(16, 16, 40)
  f.snapshot.facts.status = 'CANCELED'
  f.snapshot.facts.renewalStoppedAt = day(3)
  f.act('extend', 5, 25)
  expect(resolved(f).coverage.windows).toEqual([
    { startsAt: day(1), endsAt: day(12), paymentIds: [first] },
    { startsAt: day(16), endsAt: day(40), paymentIds: [second] },
  ])
  expect(resolved(f).administrativeAuthority).toMatchObject({ kind: 'audit', revision: 1 })
})

test('different source or another entitlement history cannot revoke or authorize this source', () => {
  const f = fixture(),
    other = fixture()
  f.capture()
  other.act('revoke', 5)
  expect(normalizeEntitlementFinancialCoverage({ ...f.input(), actions: other.actions })).toEqual({
    status: 'review',
    reason: 'administrative-history-unresolved',
  })
  expect(normalizeEntitlementFinancialCoverage({ ...f.input(), scope: other.scope })).toEqual({
    status: 'review',
    reason: 'source-binding-conflict',
  })
  expect(resolved(f).coverage.windows[0]?.endsAt).toBe(day(60))
})

test('unknown intent and actual hash corruption stay explicit review rather than empty confirmed coverage', () => {
  const f = fixture(),
    action = f.act('extend', 5, 20)
  f.capture()
  const { payloadHash: _old, ...definition } = {
    ...action,
    recordVersion: 1,
    requestedExpiresAt: null,
  }
  expect(
    normalizeEntitlementFinancialCoverage({
      ...f.input(),
      actions: [{ ...definition, payloadHash: hashEntitlementAdminAction(definition) }],
    }),
  ).toEqual({ status: 'review', reason: 'administrative-history-unresolved' })
  expect(
    normalizeEntitlementFinancialCoverage({
      ...f.input(),
      actions: [{ ...action, payloadHash: 'f'.repeat(64) }],
    }),
  ).toEqual({ status: 'review', reason: 'administrative-history-unresolved' })
})

test('no known revocation instant is invented from a first action with previously revoked state', () => {
  const f = fixture()
  f.act('revoke', 5)
  f.act('extend', 10, 20)
  f.capture(12)
  expect(
    normalizeEntitlementFinancialCoverage({ ...f.input(), actions: f.actions.slice(1) }),
  ).toEqual({ status: 'review', reason: 'prior-revocation-unavailable' })
})

test('a missing ledger, invalid scope or invalid asOf never becomes positive permission', () => {
  const f = fixture()
  f.capture()
  const capture = f.snapshot.facts.captures[0]
  if (!capture) throw new Error('Missing controlled capture')
  capture.ledgerConfirmed = false
  expect(f.resolve()).toEqual({ status: 'review', reason: 'financial-captures-unresolved' })
  expect(normalizeEntitlementFinancialCoverage({ ...f.input(), scope: {} })).toEqual({
    status: 'review',
    reason: 'scope-invalid',
  })
  expect(normalizeEntitlementFinancialCoverage({ ...f.input(), asOf: 'invalid' })).toEqual({
    status: 'review',
    reason: 'administrative-history-unresolved',
  })
})

test('capture and action ordering do not change the result or pretend a new financial version', () => {
  const f = fixture()
  f.capture(1, 1, 60)
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  f.capture(16, 16, 25)
  f.act('revoke', 28)
  const before = structuredClone(f.input()),
    result = f.resolve()
  f.snapshot.facts.captures.reverse()
  f.actions.reverse()
  expect(f.resolve()).toEqual(result)
  f.snapshot.facts.captures.reverse()
  f.actions.reverse()
  expect(f.input()).toEqual(before)
  expect(resolved(f).coverage.sourceVersion).toBe(7)
})

test('shared union helper preserves caller arrays and cannot mutate capture evidence', () => {
  const input = [
      { startsAt: day(5), endsAt: day(20), paymentIds: ['b'] },
      { startsAt: day(1), endsAt: day(10), paymentIds: ['a'] },
    ],
    copy = structuredClone(input)
  expect(mergeFinancialCoverageWindows(input)).toEqual([
    { startsAt: day(1), endsAt: day(20), paymentIds: ['a', 'b'] },
  ])
  expect(input).toEqual(copy)
})

test('a future one-time anchor and an explicit lifetime contract are both cut by the real stop', () => {
  const f = fixture(),
    paymentId = f.capture()
  const recurring = f.snapshot.facts.captures[0]
  if (!recurring) throw new Error('Controlled payment missing')
  const snapshot: FinancialSourceSnapshot = {
    ...f.snapshot,
    facts: {
      ...f.snapshot.facts,
      source: { kind: 'payment', id: paymentId },
      status: 'PAID',
      billingIntervalMonths: null,
      captures: [{ ...recurring, billingPeriod: null }],
    },
  }
  const scope = { ...f.scope, sourceKind: 'payment', sourceId: paymentId }
  const records = () =>
    f.actions.map((action) => {
      const { payloadHash: _old, ...definition } = {
        ...action,
        sourceKind: 'payment',
        sourceId: paymentId,
      }
      return { ...definition, payloadHash: hashEntitlementAdminAction(definition) }
    })
  f.act('revoke', 10)
  f.act('extend', 15, 20)
  const run = (oneTimeStartsAt: string) =>
    normalizeEntitlementFinancialCoverage({
      ...f.input(),
      snapshot,
      scope,
      actions: records(),
      terms: {
        oneTimeStartsAt,
        accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
      },
    })
  const earlier = run(day(5)),
    future = run(day(18))
  expect(earlier.status).toBe('resolved')
  if (earlier.status !== 'resolved') throw new Error('Controlled lifetime unresolved')
  expect(earlier.coverage.windows).toEqual([
    { startsAt: day(5), endsAt: day(10), paymentIds: [paymentId] },
  ])
  expect(future.status).toBe('resolved')
  if (future.status !== 'resolved') throw new Error('Controlled stacked purchase unresolved')
  expect(future.coverage.windows).toEqual([])
})

test('a deterministic boundary matrix agrees with per-capture eras without bridging any stop', () => {
  const f = fixture()
  f.act('revoke', 6)
  f.act('extend', 10, 20)
  f.act('revoke', 18)
  f.act('extend', 22, 40)
  const eras = [
    [-Infinity, 6],
    [10, 18],
    [22, Infinity],
  ]
  for (let paid = 1; paid <= 28; paid++) {
    if (paid === 10 || paid === 22) continue
    for (let start = 1; start <= 28; start += 3) {
      f.snapshot.facts.captures = []
      f.capture(paid, start, start + 7)
      const result = resolved(f),
        era = eras.find(
          ([from, until]) =>
            from !== undefined && until !== undefined && from <= paid && paid < until,
        )
      const expectedStart = Math.max(start, era?.[0] ?? Infinity),
        expectedEnd = Math.min(start + 7, era?.[1] ?? -Infinity)
      const windows = result.coverage.windows
      if (expectedEnd <= expectedStart) expect(windows).toEqual([])
      else
        expect(windows.map(({ startsAt, endsAt }) => [startsAt, endsAt])).toEqual([
          [day(expectedStart), day(expectedEnd)],
        ])
    }
  }
})
