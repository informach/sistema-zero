import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  FinancialSourceSnapshot,
  ProviderFinancialReviewReason,
} from '@sistemazero/core/commerce'
import { normalizeEntitlementFinancialCoverage } from '../../src/domain/entitlement/financial-admin-coverage'
import { normalizeFinancialCoverage } from '../../src/domain/entitlement/financial-coverage'
import { FinancialSourceConflictError } from '../../src/domain/entitlement/financial-source.errors'

const at = (day: number) => new Date(Date.UTC(2026, 10, day)).toISOString()
function fixture(kind: 'payment' | 'subscription' = 'subscription') {
  const paymentId = randomUUID(),
    sourceId = kind === 'payment' ? paymentId : randomUUID()
  const snapshot: FinancialSourceSnapshot = {
    version: 1,
    sourceVersion: 2,
    capturedAt: at(30),
    facts: {
      source: { kind, id: sourceId },
      consumerId: 'financial-owner',
      status: kind === 'payment' ? 'PAID' : 'ACTIVE',
      billingIntervalMonths: kind === 'subscription' ? 1 : null,
      renewalStoppedAt: null,
      purchaseContract: null,
      captures: [
        {
          paymentId,
          providerPaymentId: '391',
          state: 'PAID',
          amountInCents: '9700',
          currency: 'BRL',
          paidAt: at(1),
          refundedAt: null,
          ledgerConfirmed: true,
          billingPeriod: kind === 'subscription' ? { startsAt: at(1), endsAt: at(20) } : null,
        },
      ],
    },
  }
  const capture = snapshot.facts.captures[0]
  if (!capture) throw new Error('Expected owned capture')
  const terms =
    kind === 'subscription'
      ? {
          accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
          oneTimeStartsAt: null,
        }
      : {
          accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
          oneTimeStartsAt: at(1),
        }
  const scope = {
    entitlementId: randomUUID(),
    ownerId: randomUUID(),
    productId: randomUUID(),
    sourceKind: kind,
    sourceId,
    snapshotHash: 'a'.repeat(64),
  }
  const warn = (reason: ProviderFinancialReviewReason = 'CONTESTED') => {
    capture.providerReview = {
      version: 1,
      origin: 'AUTHENTICATED_PROVIDER_DETAIL',
      paymentId,
      consumerId: 'financial-owner',
      provider: 'EFI',
      method: kind === 'subscription' ? 'CREDIT_CARD' : 'BOLETO',
      providerPaymentId: '391',
      txid: null,
      amountInCents: '9700',
      currency: 'BRL',
      occurrences: [{ id: randomUUID(), reason, observedAt: at(5), resolution: null }],
    }
    return capture.providerReview.occurrences[0]
  }
  return {
    snapshot,
    capture,
    terms,
    scope,
    warn,
    resolve: () =>
      normalizeEntitlementFinancialCoverage({ snapshot, terms, scope, actions: [], asOf: at(30) }),
  }
}

for (const kind of ['payment', 'subscription'] as const)
  for (const reason of ['MANUAL_SETTLEMENT', 'CONTESTED', 'REFUND_OBSERVED'] as const)
    test(`${kind}: ${reason} creates no paid window or grace for the reviewed capture`, () => {
      const f = fixture(kind)
      f.warn(reason)
      const raw = structuredClone(f.snapshot),
        coverage = normalizeFinancialCoverage(f.snapshot, f.terms)
      expect(coverage.windows).toEqual([])
      expect(coverage.review).toEqual([
        { paymentId: f.capture.paymentId, reason: `PROVIDER_${reason}` },
      ])
      expect(f.resolve()).toEqual({ status: 'review', reason: 'financial-captures-unresolved' })
      expect(f.snapshot).toEqual(raw)
    })

test('another verified cycle retains only its own coverage and the isolated warning provenance', () => {
  const f = fixture()
  f.warn()
  const independent = {
    ...f.capture,
    paymentId: randomUUID(),
    providerPaymentId: '392',
    providerReview: undefined,
    paidAt: at(12),
    billingPeriod: { startsAt: at(12), endsAt: at(25) },
  }
  f.snapshot.facts.captures.push(independent)
  const result = f.resolve()
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Expected independent paid coverage')
  expect(result.coverage.windows).toEqual([
    { startsAt: at(12), endsAt: at(25), paymentIds: [independent.paymentId] },
  ])
  expect(result.coverage.review).toEqual([
    { paymentId: f.capture.paymentId, reason: 'PROVIDER_CONTESTED' },
  ])
})

test('a specifically resolved manual mark restores the actual paid capture without deleting history', () => {
  const f = fixture(),
    occurrence = f.warn('MANUAL_SETTLEMENT')
  if (!occurrence) throw new Error('Expected original warning')
  f.capture.paidAt = at(12)
  occurrence.resolution = { kind: 'ACTUAL_PAYMENT', paidAt: at(12), observedAt: at(15) }
  const result = normalizeFinancialCoverage(f.snapshot, f.terms)
  expect(result.review).toEqual([])
  expect(result.windows).toHaveLength(1)
  expect(f.capture.providerReview?.occurrences).toHaveLength(1)
})

test('resolving a manual mark cannot hide another open warning or a later recurrence', () => {
  const f = fixture(),
    occurrence = f.warn('MANUAL_SETTLEMENT')
  if (!occurrence || !f.capture.providerReview) throw new Error('Expected original warning')
  occurrence.resolution = { kind: 'ACTUAL_PAYMENT', paidAt: at(1), observedAt: at(15) }
  f.capture.providerReview.occurrences.push({
    id: randomUUID(),
    reason: 'CONTESTED',
    observedAt: at(20),
    resolution: null,
  })
  expect(normalizeFinancialCoverage(f.snapshot, f.terms)).toMatchObject({
    windows: [],
    review: [{ reason: 'PROVIDER_CONTESTED' }],
  })
  f.capture.providerReview.occurrences.push({
    id: randomUUID(),
    reason: 'MANUAL_SETTLEMENT',
    observedAt: at(21),
    resolution: null,
  })
  expect(normalizeFinancialCoverage(f.snapshot, f.terms).review.map((item) => item.reason)).toEqual(
    ['PROVIDER_CONTESTED', 'PROVIDER_MANUAL_SETTLEMENT'],
  )
})

test('malformed or foreign persisted review never becomes an absent warning', () => {
  const f = fixture()
  f.warn()
  if (!f.capture.providerReview) throw new Error('Expected original warning')
  f.capture.providerReview.paymentId = randomUUID()
  expect(() => normalizeFinancialCoverage(f.snapshot, f.terms)).toThrow(
    FinancialSourceConflictError,
  )
})

test.each([
  'warning',
  'resolution',
] as const)('a future %s instant cannot become current paid authority', (future) => {
  const f = fixture(),
    occurrence = f.warn('MANUAL_SETTLEMENT')
  if (!occurrence) throw new Error('Expected original warning')
  if (future === 'warning') occurrence.observedAt = at(31)
  else occurrence.resolution = { kind: 'ACTUAL_PAYMENT', paidAt: at(1), observedAt: at(31) }
  expect(normalizeFinancialCoverage(f.snapshot, f.terms)).toMatchObject({
    windows: [],
    review: [{ paymentId: f.capture.paymentId, reason: 'CAPTURE_TIME_DIVERGENCE' }],
  })
})

test.each([
  'ledger',
  'paidAt',
  'period',
] as const)('an isolated provider warning does not relax missing %s evidence', (missing) => {
  const f = fixture()
  f.warn()
  if (missing === 'ledger') f.capture.ledgerConfirmed = false
  else if (missing === 'paidAt') f.capture.paidAt = null
  else f.capture.billingPeriod = null
  f.snapshot.facts.captures.push({
    ...f.capture,
    paymentId: randomUUID(),
    providerPaymentId: '392',
    providerReview: undefined,
    paidAt: at(12),
    ledgerConfirmed: true,
    billingPeriod: { startsAt: at(12), endsAt: at(25) },
  })
  expect(f.resolve()).toEqual({ status: 'review', reason: 'financial-captures-unresolved' })
})
