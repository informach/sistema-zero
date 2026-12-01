import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'
import {
  financialCoverageAt,
  normalizeFinancialCoverage,
} from '../../src/domain/entitlement/financial-coverage'

const at = (day: number) => `2026-11-${String(day).padStart(2, '0')}T00:00:00.000Z`
function subscription(): FinancialSourceSnapshot {
  return {
    version: 1,
    sourceVersion: 7,
    capturedAt: at(30),
    facts: {
      source: { kind: 'subscription', id: randomUUID() },
      consumerId: 'actual-owner',
      status: 'ACTIVE',
      billingIntervalMonths: 1,
      renewalStoppedAt: null,
      purchaseContract: null,
      captures: [
        {
          paymentId: randomUUID(),
          providerPaymentId: 'actual-provider-id',
          state: 'PAID',
          amountInCents: '9700',
          currency: 'BRL',
          paidAt: at(1),
          refundedAt: null,
          billingPeriod: { startsAt: at(1), endsAt: at(10) },
          ledgerConfirmed: true,
        },
      ],
    },
  }
}
const recurringTerms = {
  accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
  oneTimeStartsAt: null,
}
const fixedTerms = {
  accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
  oneTimeStartsAt: at(1),
}

test.each([
  'PROVIDER_REVIEW_HISTORY_LIMIT',
  'CAPTURE_LIMIT',
  'SOURCE_BYTES_LIMIT',
] as const)('source unavailability %s is review without a fabricated capture or monetary window', (reason) => {
  for (const [raw, terms] of [
    [subscription(), recurringTerms],
    [purchase(), fixedTerms],
  ] as const) {
    const snapshot = { ...raw, facts: { ...raw.facts, captures: [], unavailable: reason } }
    const result = normalizeFinancialCoverage(snapshot, terms)
    expect(result.windows).toEqual([])
    expect(result.review).toEqual([
      { paymentId: null, reason: 'SOURCE_UNAVAILABLE', unavailable: reason },
    ])
    expect(financialCoverageAt(result, at(30)).current).toBeNull()
  }
})
function purchase(): FinancialSourceSnapshot {
  const value = subscription(),
    capture = value.facts.captures[0]!
  value.facts = {
    ...value.facts,
    source: { kind: 'payment', id: capture.paymentId },
    status: 'PAID',
    billingIntervalMonths: null,
    captures: [{ ...capture, billingPeriod: null }],
  }
  return value
}

test('confirmed periods retain their exact boundaries and source provenance', () => {
  const raw = subscription(),
    result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.source).toEqual({ kind: 'subscription', id: raw.facts.source.id })
  expect(result.sourceVersion).toBe(7)
  expect(result.windows).toEqual([
    { startsAt: at(1), endsAt: at(10), paymentIds: [raw.facts.captures[0]!.paymentId] },
  ])
  expect(result.review).toEqual([])
  expect(financialCoverageAt(result, at(1)).current?.endsAt).toBe(at(10))
  expect(financialCoverageAt(result, at(10)).current).toBeNull()
})

test('a future confirmed period never bridges a gap in access', () => {
  const raw = subscription(),
    first = raw.facts.captures[0]!
  raw.facts.captures.push({
    ...first,
    paymentId: randomUUID(),
    providerPaymentId: 'second-real-charge',
    billingPeriod: { startsAt: at(20), endsAt: at(28) },
  })
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.windows).toHaveLength(2)
  expect(financialCoverageAt(result, at(15))).toEqual({
    current: null,
    previous: result.windows[0] ?? null,
    next: result.windows[1] ?? null,
  })
  expect(financialCoverageAt(result, at(21)).current?.startsAt).toBe(at(20))
})

test('adjacent and overlapping captures merge deterministically with complete payment provenance', () => {
  const raw = subscription(),
    first = raw.facts.captures[0]!
  raw.facts.captures.push({
    ...first,
    paymentId: randomUUID(),
    providerPaymentId: 'second-real-charge',
    billingPeriod: { startsAt: at(10), endsAt: at(20) },
  })
  raw.facts.captures.push({
    ...first,
    paymentId: randomUUID(),
    providerPaymentId: 'third-real-charge',
    billingPeriod: { startsAt: at(8), endsAt: at(12) },
  })
  const original = structuredClone(raw),
    result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.windows).toEqual([
    {
      startsAt: at(1),
      endsAt: at(20),
      paymentIds: raw.facts.captures.map((capture) => capture.paymentId).sort(),
    },
  ])
  raw.facts.captures.reverse()
  expect(normalizeFinancialCoverage(raw, recurringTerms)).toEqual(result)
  raw.facts.captures.reverse()
  expect(raw).toEqual(original)
})

for (const status of ['CANCELED', 'EXPIRED'] as const)
  test(`${status} retains confirmed paid time instead of revoking at the cancellation notice`, () => {
    const raw = subscription()
    raw.facts.status = status
    raw.facts.renewalStoppedAt = at(3)
    expect(normalizeFinancialCoverage(raw, recurringTerms).windows[0]?.endsAt).toBe(at(10))
  })

test('a paid child without the parent ledger cannot authorize a period, while an independent confirmed cycle survives', () => {
  const raw = subscription(),
    first = raw.facts.captures[0]!
  first.ledgerConfirmed = false
  raw.facts.captures.push({
    ...first,
    paymentId: randomUUID(),
    providerPaymentId: 'confirmed-charge',
    ledgerConfirmed: true,
    billingPeriod: { startsAt: at(20), endsAt: at(28) },
  })
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.review).toEqual([{ paymentId: first.paymentId, reason: 'LEDGER_UNCONFIRMED' }])
  expect(result.windows).toHaveLength(1)
  expect(result.windows[0]?.startsAt).toBe(at(20))
})

test('missing paid time and verified billing period require review without inventing dates', () => {
  for (const field of ['paidAt', 'billingPeriod'] as const) {
    const raw = subscription(),
      capture = raw.facts.captures[0]!
    capture[field] = null
    const result = normalizeFinancialCoverage(raw, recurringTerms)
    expect(result.windows).toEqual([])
    expect(result.review).toEqual([
      {
        paymentId: capture.paymentId,
        reason: field === 'paidAt' ? 'PAYMENT_TIME_UNAVAILABLE' : 'PERIOD_UNAVAILABLE',
      },
    ])
  }
})

test('a confirmed refund clips only its capture; other paid captures keep their own coverage', () => {
  const raw = subscription(),
    first = raw.facts.captures[0]!
  first.state = 'REFUNDED'
  first.refundedAt = at(5)
  raw.facts.captures.push({
    ...first,
    paymentId: randomUUID(),
    providerPaymentId: 'another-charge',
    state: 'PAID',
    refundedAt: null,
    billingPeriod: { startsAt: at(7), endsAt: at(20) },
  })
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.windows.map(({ startsAt, endsAt }) => [startsAt, endsAt])).toEqual([
    [at(1), at(5)],
    [at(7), at(20)],
  ])
  expect(financialCoverageAt(result, at(6)).current).toBeNull()
})

test('unknown refund time never borrows updatedAt or observation time to create historical coverage', () => {
  const raw = subscription(),
    capture = raw.facts.captures[0]!
  capture.state = 'REFUNDED'
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.windows).toEqual([])
  expect(result.review).toEqual([
    { paymentId: capture.paymentId, reason: 'REFUND_TIME_UNAVAILABLE' },
  ])
})

test('refund before a prepaid period starts removes that capture without creating an inverted interval', () => {
  const raw = subscription(),
    capture = raw.facts.captures[0]!
  capture.state = 'REFUNDED'
  capture.refundedAt = at(2)
  capture.billingPeriod = { startsAt: at(5), endsAt: at(10) }
  expect(normalizeFinancialCoverage(raw, recurringTerms).windows).toEqual([])
})

test('fixed purchase uses the actual future stacked anchor, not paidAt or the current clock', () => {
  const raw = purchase(),
    terms = { ...fixedTerms, oneTimeStartsAt: '2027-01-31T12:34:56.789Z' }
  const result = normalizeFinancialCoverage(raw, terms)
  expect(result.source.kind).toBe('purchase')
  expect(result.windows[0]).toEqual({
    startsAt: terms.oneTimeStartsAt,
    endsAt: '2027-07-31T12:34:56.789Z',
    paymentIds: [raw.facts.source.id],
  })
  expect(financialCoverageAt(result, at(30)).current).toBeNull()
})

test('purchased calendar months clamp end of month and fixed days keep exact UTC duration', () => {
  const raw = purchase(),
    oneTimeStartsAt = '2027-01-31T12:34:56.789Z'
  expect(
    normalizeFinancialCoverage(raw, {
      oneTimeStartsAt,
      accessPolicy: { mode: 'fixed', durationValue: 1, durationUnit: 'months' },
    }).windows[0]?.endsAt,
  ).toBe('2027-02-28T12:34:56.789Z')
  expect(
    normalizeFinancialCoverage(raw, {
      oneTimeStartsAt,
      accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
    }).windows[0]?.endsAt,
  ).toBe('2027-02-15T12:34:56.789Z')
})

test('lifetime is explicit in the frozen commercial policy and can be clipped by an actual refund', () => {
  const raw = purchase(),
    terms = {
      oneTimeStartsAt: at(1),
      accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
    }
  expect(normalizeFinancialCoverage(raw, terms).windows[0]?.endsAt).toBeNull()
  raw.facts.status = 'REFUNDED'
  raw.facts.captures[0]!.state = 'REFUNDED'
  raw.facts.captures[0]!.refundedAt = at(5)
  expect(normalizeFinancialCoverage(raw, terms).windows[0]?.endsAt).toBe(at(5))
})

test('unknown stored purchase anchor and end outside the calendar require review', () => {
  const raw = purchase(),
    paymentId = raw.facts.source.id
  expect(normalizeFinancialCoverage(raw, { ...fixedTerms, oneTimeStartsAt: null }).review).toEqual([
    { paymentId, reason: 'PURCHASE_ANCHOR_UNAVAILABLE' },
  ])
  const result = normalizeFinancialCoverage(raw, {
    ...fixedTerms,
    accessPolicy: { mode: 'fixed', durationValue: 2_000_000_000, durationUnit: 'months' },
  })
  expect(result.windows).toEqual([])
  expect(result.review).toEqual([{ paymentId, reason: 'ACCESS_END_OUT_OF_RANGE' }])
})

test('non settled sources produce an explicit empty current version', () => {
  for (const status of ['PENDING', 'FAILED', 'CANCELED', 'EXPIRED'] as const) {
    const raw = purchase()
    raw.facts.status = status
    raw.facts.captures = []
    const result = normalizeFinancialCoverage(raw, fixedTerms)
    expect(result.sourceVersion).toBe(7)
    expect(result.windows).toEqual([])
    expect(result.review).toEqual([])
  }
})

test('future or inconsistent capture times do not authorize access', () => {
  for (const change of [
    { paidAt: '2026-12-01T00:00:00.000Z' },
    { state: 'REFUNDED' as const, refundedAt: '2026-12-01T00:00:00.000Z' },
    { state: 'REFUNDED' as const, paidAt: at(3), refundedAt: at(2) },
  ]) {
    const raw = subscription()
    Object.assign(raw.facts.captures[0]!, change)
    expect(normalizeFinancialCoverage(raw, recurringTerms).windows).toEqual([])
    expect(normalizeFinancialCoverage(raw, recurringTerms).review[0]?.reason).toBe(
      'CAPTURE_TIME_DIVERGENCE',
    )
  }
})

test('source/policy mismatch, future wire version and unknown definition fields fail closed', () => {
  expect(() => normalizeFinancialCoverage(purchase(), recurringTerms)).toThrow()
  expect(() => normalizeFinancialCoverage(subscription(), fixedTerms)).toThrow()
  expect(() =>
    normalizeFinancialCoverage(subscription(), { ...recurringTerms, oneTimeStartsAt: at(1) }),
  ).toThrow()
  expect(() =>
    normalizeFinancialCoverage({ ...subscription(), version: 2 }, recurringTerms),
  ).toThrow()
  expect(() => normalizeFinancialCoverage(purchase(), { ...fixedTerms, graceDays: 7 })).toThrow()
})

test('late settlement does not move the verified billing period to the day of payment', () => {
  const raw = subscription()
  raw.facts.captures[0]!.paidAt = at(25)
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.windows[0]?.startsAt).toBe(at(1))
  expect(result.windows[0]?.endsAt).toBe(at(10))
  expect(financialCoverageAt(result, at(25)).current).toBeNull()
})

test('all 4096 real capture identities survive normalization without truncation', () => {
  const raw = subscription(),
    original = raw.facts.captures[0]!
  raw.facts.captures = Array.from({ length: 4096 }, (_, index) => ({
    ...original,
    paymentId: `00000000-0000-4000-8000-${(index + 1).toString(16).padStart(12, '0')}`,
    providerPaymentId: `confirmed-charge-${index}`,
  }))
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  expect(result.windows).toHaveLength(1)
  expect(result.windows[0]?.paymentIds).toEqual(
    raw.facts.captures.map((capture) => capture.paymentId),
  )
  expect(result.review).toEqual([])
})

test('a deterministic interval matrix preserves union membership and all gaps at exact hourly boundaries', () => {
  const raw = subscription(),
    original = raw.facts.captures[0]!,
    epoch = Date.parse(at(1))
  let seed = 123456789
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed
  }
  raw.facts.captures = Array.from({ length: 128 }, (_, index) => {
    const start = next() % 640,
      length = 1 + (next() % 24)
    return {
      ...original,
      paymentId: `00000000-0000-4000-8000-${(index + 1).toString(16).padStart(12, '0')}`,
      providerPaymentId: `confirmed-charge-${index}`,
      billingPeriod: {
        startsAt: new Date(epoch + start * 3_600_000).toISOString(),
        endsAt: new Date(epoch + (start + length) * 3_600_000).toISOString(),
      },
    }
  })
  const result = normalizeFinancialCoverage(raw, recurringTerms)
  for (let hour = 0; hour <= 720; hour++) {
    const time = epoch + hour * 3_600_000
    const expected = raw.facts.captures.some(
      (capture) =>
        Date.parse(capture.billingPeriod!.startsAt) <= time &&
        time < Date.parse(capture.billingPeriod!.endsAt),
    )
    expect(financialCoverageAt(result, new Date(time).toISOString()).current !== null).toBe(
      expected,
    )
  }
  expect(result.windows.flatMap((window) => window.paymentIds).sort()).toEqual(
    raw.facts.captures.map((capture) => capture.paymentId).sort(),
  )
})
