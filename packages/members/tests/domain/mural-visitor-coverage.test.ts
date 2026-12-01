import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import {
  type EntitlementAdminActionRecord,
  hashEntitlementAdminAction,
} from '../../src/domain/entitlement/entitlement-admin-action'
import { FinancialSourceConflictError } from '../../src/domain/entitlement/financial-source.errors'
import {
  createMuralVisitorSnapshot,
  MURAL_GIFT_ACCESS,
  type MuralAudience,
} from '../../src/domain/entitlement/mural-visitor'
import {
  normalizeMuralVisitorCaptures,
  scopeMuralVisitorCaptures,
} from '../../src/domain/entitlement/mural-visitor-coverage'

const day = (value: number) => new Date(Date.UTC(2026, 10, value)).toISOString()
function fixture(
  kind: 'payment' | 'subscription' = 'subscription',
  audience: MuralAudience = 'kids',
) {
  const origin = randomUUID(),
    parent = { kind, id: kind === 'payment' ? origin : randomUUID() }
  const snapshot: FinancialSourceSnapshot = {
    version: 1,
    sourceVersion: 7,
    capturedAt: day(30),
    facts: {
      source: parent,
      consumerId: 'visitor-financial-owner',
      status: kind === 'payment' ? 'PAID' : 'ACTIVE',
      billingIntervalMonths: kind === 'payment' ? null : 1,
      renewalStoppedAt: null,
      purchaseContract: null,
      captures: [
        {
          paymentId: origin,
          providerPaymentId: `native-${origin}`,
          state: 'PAID',
          amountInCents: '9700',
          currency: 'BRL',
          paidAt: day(1),
          refundedAt: null,
          ledgerConfirmed: true,
          billingPeriod: kind === 'payment' ? null : { startsAt: day(1), endsAt: day(10) },
        },
      ],
    },
  }
  const terms = {
    version: 1,
    audience,
    financialSource: parent,
    originPaymentId: origin,
    grantedAt: day(1),
    parentAccessPolicy:
      kind === 'payment'
        ? { mode: 'fixed', durationValue: 15, durationUnit: 'days' }
        : { mode: 'billing_cycle', durationValue: null, durationUnit: null },
  }
  const offerId = randomUUID(),
    access = MURAL_GIFT_ACCESS[audience]
  const item = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: randomUUID(),
    productId: access.visitorProductId,
    productKind: 'community',
    accessType: 'community',
    courseRef: access.visitorRef,
    offerId,
    snapshot: createMuralVisitorSnapshot(offerId, 'original-offer', new Date(day(1)), audience),
    sourceKind: 'payment',
    sourceId: origin,
    grantedAt: new Date(day(1)),
    expiresAt: null,
    idempotencyKey: `controlled-visitor:${parent.id}`,
  })
  let version = 0
  const actions: EntitlementAdminActionRecord[] = []
  function act(action: 'revoke' | 'extend', at: number, until = 20) {
    const before = item.toSnapshot(),
      now = new Date(day(at)),
      end = new Date(day(until))
    if (action === 'revoke') item.revoke(now)
    else if (item.status === 'active') item.extendTo(end, now)
    else item.reactivate(end, now)
    const after = item.toSnapshot()
    const record = {
      id: randomUUID(),
      recordVersion: 2 as const,
      entitlementId: item.id,
      ownerId: item.userId,
      actorId: randomUUID(),
      productId: before.productId,
      sourceKind: before.sourceKind,
      sourceId: before.sourceId,
      snapshotHash: createHash('sha256').update(canonicalJson(item.snapshot)).digest('hex'),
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
    actions.push({ ...record, payloadHash: hashEntitlementAdminAction(record) })
  }
  const normalize = () => normalizeMuralVisitorCaptures(snapshot, terms)
  const scope = () =>
    scopeMuralVisitorCaptures(normalize(), {
      entitlement: { ...item.toSnapshot(), version },
      actions,
      asOf: day(30),
    })
  return { origin, snapshot, terms, normalize, scope, act, actions }
}

test('fixed Kids/adult bonuses outlive the full access term and never contain a hosting benefit', () => {
  for (const audience of ['kids', 'adult'] as const) {
    const f = fixture('payment', audience),
      result = f.normalize()
    expect(result.basis).toBe('derived-mural-visitor')
    expect(result.periods).toEqual([
      { paymentId: f.origin, paidAt: day(1), startsAt: day(1), endsAt: null },
    ])
    expect(canonicalJson(result)).not.toContain('singlePlayer')
    expect(canonicalJson(result)).not.toContain('multiplayer')
    expect(Reflect.set(result.periods[0]!, 'endsAt', day(3))).toBe(false)
  }
})

test('a Kids subscription bonus keeps the recorded origin child when renewal stops or another child is refunded', () => {
  const f = fixture()
  f.snapshot.facts.status = 'CANCELED'
  f.snapshot.facts.renewalStoppedAt = day(5)
  const original = f.snapshot.facts.captures[0]!
  f.snapshot.facts.captures.unshift({
    ...original,
    paymentId: randomUUID(),
    providerPaymentId: `other-${randomUUID()}`,
    state: 'REFUNDED',
    refundedAt: day(8),
  })
  expect(f.normalize().periods).toEqual([
    { paymentId: f.origin, paidAt: day(1), startsAt: day(1), endsAt: null },
  ])
})

test('the origin refund clips visiting at its real instant, including after the billed period ended', () => {
  const f = fixture(),
    origin = f.snapshot.facts.captures[0]!
  origin.state = 'REFUNDED'
  origin.refundedAt = day(20)
  expect(f.normalize().periods[0]?.endsAt).toBe(day(20))
  origin.refundedAt = null
  expect(f.normalize()).toMatchObject({
    periods: [],
    review: [{ paymentId: f.origin, reason: 'REFUND_TIME_UNAVAILABLE' }],
  })
})

test('billing-period gaps do not postpone a permanent paid bonus; the stored grant cannot precede actual settlement', () => {
  const f = fixture(),
    capture = f.snapshot.facts.captures[0]!
  capture.billingPeriod = {
    startsAt: '2027-01-01T00:00:00.000Z',
    endsAt: '2027-02-01T00:00:00.000Z',
  }
  expect(f.normalize().periods[0]?.startsAt).toBe(day(1))
  f.terms.grantedAt = day(3)
  expect(f.normalize().periods[0]?.startsAt).toBe(day(3))
  f.terms.grantedAt = day(1)
  capture.paidAt = day(4)
  expect(f.normalize().periods[0]?.startsAt).toBe(day(4))
})

test('unknown sets, missing origin and an unconfirmed ledger never become a zero or permanent grant', () => {
  const unavailable = fixture()
  unavailable.snapshot.facts.unavailable = 'CAPTURE_LIMIT'
  unavailable.snapshot.facts.captures = []
  expect(unavailable.normalize()).toMatchObject({
    periods: [],
    review: [{ paymentId: null, reason: 'SOURCE_UNAVAILABLE', unavailable: 'CAPTURE_LIMIT' }],
  })
  const missing = fixture()
  missing.snapshot.facts.captures = []
  expect(missing.normalize()).toMatchObject({
    periods: [],
    review: [{ paymentId: missing.origin, reason: 'ORIGIN_CAPTURE_UNAVAILABLE' }],
  })
  const ledger = fixture()
  ledger.snapshot.facts.captures[0]!.ledgerConfirmed = false
  expect(ledger.normalize()).toMatchObject({
    periods: [],
    review: [{ reason: 'LEDGER_UNCONFIRMED' }],
  })
})

test('a settled refund before a delayed grant is known zero, while a future refund is uncertainty', () => {
  const f = fixture(),
    capture = f.snapshot.facts.captures[0]!
  capture.state = 'REFUNDED'
  capture.refundedAt = day(5)
  f.terms.grantedAt = day(10)
  expect(f.normalize()).toMatchObject({ periods: [], review: [] })
  capture.refundedAt = '2027-01-01T00:00:00.000Z'
  expect(f.normalize()).toMatchObject({
    periods: [],
    review: [{ reason: 'CAPTURE_TIME_DIVERGENCE' }],
  })
})

test('foreign parent, lifetime parent, unknown fields and recurring adult bonuses are refused', () => {
  const f = fixture()
  for (const terms of [
    { ...f.terms, financialSource: { ...f.terms.financialSource, id: randomUUID() } },
    {
      ...f.terms,
      parentAccessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
    },
    { ...f.terms, bypass: true },
    { ...f.terms, audience: 'adult' },
  ])
    expect(() => normalizeMuralVisitorCaptures(f.snapshot, terms)).toThrow(
      FinancialSourceConflictError,
    )
})

test('a visitor audit suspends its earned period; restoration supplies only its own finite window', () => {
  const f = fixture()
  f.act('revoke', 5)
  f.act('extend', 10, 20)
  const result = f.scope()
  expect(result).toMatchObject({
    status: 'resolved',
    licensed: { status: 'resolved', windows: [{ startsAt: day(1), endsAt: day(5) }] },
    administrative: {
      status: 'resolved',
      revision: 2,
      windows: [{ startsAt: day(10), endsAt: day(20) }],
    },
  })
  f.snapshot.facts.unavailable = 'SOURCE_BYTES_LIMIT'
  f.snapshot.facts.captures = []
  expect(f.scope()).toMatchObject({
    status: 'resolved',
    licensed: { status: 'review' },
    administrative: { status: 'resolved', windows: [{ startsAt: day(10), endsAt: day(20) }] },
  })
})

test.each([
  'MANUAL_SETTLEMENT',
  'CONTESTED',
  'REFUND_OBSERVED',
] as const)('a native %s warning stops the bonus until its allowed actual resolution', (reason) => {
  const f = fixture(),
    capture = f.snapshot.facts.captures[0]!
  capture.providerPaymentId = '391'
  capture.providerReview = {
    version: 1,
    origin: 'AUTHENTICATED_PROVIDER_DETAIL',
    paymentId: f.origin,
    consumerId: f.snapshot.facts.consumerId,
    provider: 'EFI',
    method: 'CREDIT_CARD',
    providerPaymentId: capture.providerPaymentId!,
    txid: null,
    amountInCents: '9700',
    currency: 'BRL',
    occurrences: [{ id: randomUUID(), reason, observedAt: day(10), resolution: null }],
  }
  expect(f.normalize()).toMatchObject({
    periods: [],
    review: [{ paymentId: f.origin, reason: `PROVIDER_${reason}` }],
  })
  if (reason === 'MANUAL_SETTLEMENT') {
    capture.providerReview.occurrences[0]!.resolution = {
      kind: 'ACTUAL_PAYMENT',
      paidAt: day(1),
      observedAt: day(20),
    }
  } else {
    capture.state = 'REFUNDED'
    capture.refundedAt = day(20)
    capture.providerReview.occurrences[0]!.resolution = {
      kind: 'FULL_REFUND',
      refundedAt: day(20),
      observedAt: day(20),
      providerRefundId: '492',
    }
  }
  f.snapshot.sourceVersion++
  expect(f.normalize().review).toHaveLength(0)
  expect(f.normalize().periods[0]?.endsAt).toBe(reason === 'MANUAL_SETTLEMENT' ? null : day(20))
})
