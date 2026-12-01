import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import {
  captureFinancialSourceSnapshot,
  FinancialSourceFactsSchema,
} from './financial-source-snapshot'
import { ProviderFinancialReviewSchema } from './provider-financial-review'

const paymentId = '22222222-2222-4222-8222-222222222222'
function review() {
  return {
    version: 1,
    origin: 'AUTHENTICATED_PROVIDER_DETAIL',
    paymentId,
    consumerId: 'funnel',
    provider: 'EFI',
    method: 'CREDIT_CARD',
    providerPaymentId: '391',
    txid: null,
    amountInCents: '2700',
    currency: 'BRL',
    occurrences: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        reason: 'CONTESTED',
        observedAt: '2026-11-30T12:00:00.000Z',
        resolution: null,
      },
    ],
  }
}
function facts() {
  return {
    source: { kind: 'payment', id: paymentId },
    consumerId: 'funnel',
    status: 'PAID',
    billingIntervalMonths: null,
    renewalStoppedAt: null,
    purchaseContract: null,
    captures: [
      {
        paymentId,
        providerPaymentId: '391',
        state: 'PAID',
        amountInCents: '2700',
        currency: 'BRL',
        paidAt: '2026-11-29T12:00:00.000Z',
        refundedAt: null,
        billingPeriod: null,
        ledgerConfirmed: true,
      },
    ],
  }
}
test('qualified provider review is a capture fact, not a refund or an invented payment instant', () => {
  const input = facts()
  const result = FinancialSourceFactsSchema.safeParse({
    ...input,
    captures: [{ ...input.captures[0], providerReview: review() }],
  })
  expect(result.success).toBe(true)
  if (!result.success) throw result.error
  expect(result.data.captures[0]).toMatchObject({
    state: 'PAID',
    paidAt: '2026-11-29T12:00:00.000Z',
    refundedAt: null,
    providerReview: review(),
  })
})
test('absent review preserves the exact historical canonical JSON and hashes', async () => {
  const input = facts()
  const before = canonicalJson(input)
  const result = await captureFinancialSourceSnapshot(input, {
    sourceVersion: 1,
    capturedAt: '2026-11-30T12:00:01.000Z',
  })
  expect(canonicalJson(result.snapshot.facts)).toBe(before)
  expect(result.contentHash).toBe(await sha256Hex(before))
  expect(Object.hasOwn(result.snapshot.facts.captures[0]!, 'providerReview')).toBe(false)
})
test('a provider review must bind the same capture, owner, native identity and principal', () => {
  for (const change of [
    { paymentId: '44444444-4444-4444-8444-444444444444' },
    { consumerId: 'other' },
    { providerPaymentId: '392' },
    { amountInCents: '2701' },
    { currency: 'USD' },
    { origin: 'CALLBACK' },
    { provider: 'UNKNOWN' },
  ]) {
    const input = facts()
    expect(
      FinancialSourceFactsSchema.safeParse({
        ...input,
        captures: [{ ...input.captures[0], providerReview: { ...review(), ...change } }],
      }).success,
    ).toBe(false)
  }
})

test('malformed, callback-shaped or unbounded review never becomes absent', () => {
  for (const providerReview of [
    null,
    {},
    'review',
    {
      ...review(),
      email: 'private@example.invalid',
    },
    { ...review(), occurrences: [] },
    {
      ...review(),
      occurrences: Array.from({ length: 65 }, () => review().occurrences[0]),
    },
    { ...review(), amountInCents: '27.00' },
    {
      ...review(),
      occurrences: [{ ...review().occurrences[0], reason: 'USER_REPORTED' }],
    },
    {
      ...review(),
      occurrences: [{ ...review().occurrences[0], observedAt: '2026-02-31T12:00:00.000Z' }],
    },
  ]) {
    const input = facts()
    expect(
      FinancialSourceFactsSchema.safeParse({
        ...input,
        captures: [{ ...input.captures[0], providerReview }],
      }).success,
    ).toBe(false)
  }
})

test('Pix and invoice native identities cannot be substituted for each other', () => {
  const txid = '4edf0c0921fd4483868e4cb3a81db922'
  expect(
    ProviderFinancialReviewSchema.safeParse({
      ...review(),
      method: 'PIX',
      txid,
      providerPaymentId: txid,
    }).success,
  ).toBe(true)
  for (const change of [
    { method: 'PIX', txid },
    { txid },
    { providerPaymentId: '../391' },
    { providerPaymentId: txid },
    { method: 'PIX', txid: 'bad-txid', providerPaymentId: 'bad-txid' },
  ])
    expect(ProviderFinancialReviewSchema.safeParse({ ...review(), ...change }).success).toBe(false)
})

test('an ordinary positive observation cannot resolve a dispute or refund warning', () => {
  for (const reason of ['CONTESTED', 'REFUND_OBSERVED']) {
    expect(
      ProviderFinancialReviewSchema.safeParse({
        ...review(),
        occurrences: [
          {
            ...review().occurrences[0],
            reason,
            resolution: {
              kind: 'ACTUAL_PAYMENT',
              observedAt: '2026-11-30T12:00:01.000Z',
              paidAt: '2026-11-29T12:00:00.000Z',
            },
          },
        ],
      }).success,
    ).toBe(false)
  }
  const input = facts()
  const resolved = {
    ...review(),
    occurrences: [
      {
        ...review().occurrences[0],
        reason: 'MANUAL_SETTLEMENT',
        resolution: {
          kind: 'ACTUAL_PAYMENT',
          observedAt: '2026-11-30T12:00:01.000Z',
          paidAt: input.captures[0]!.paidAt,
        },
      },
    ],
  }
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...input,
      captures: [{ ...input.captures[0], providerReview: resolved }],
    }).success,
  ).toBe(true)
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...input,
      captures: [
        { ...input.captures[0], paidAt: '2026-11-29T12:00:01.000Z', providerReview: resolved },
      ],
    }).success,
  ).toBe(false)
})

test('review chronology, duplicate occurrence IDs and unresolved duplicate reasons are rejected', () => {
  const first = review().occurrences[0]!
  const second = {
    ...first,
    id: '44444444-4444-4444-8444-444444444444',
    reason: 'REFUND_OBSERVED',
    observedAt: '2026-11-30T12:00:01.000Z',
  }
  expect(
    ProviderFinancialReviewSchema.safeParse({ ...review(), occurrences: [first, second] }).success,
  ).toBe(true)
  for (const occurrences of [
    [first, first],
    [first, { ...second, reason: first.reason }],
    [second, first],
    [
      {
        ...first,
        resolution: {
          kind: 'FULL_REFUND',
          providerRefundId: '391',
          observedAt: '2026-11-30T11:59:59.000Z',
          refundedAt: '2026-11-30T11:00:00.000Z',
        },
      },
    ],
  ])
    expect(ProviderFinancialReviewSchema.safeParse({ ...review(), occurrences }).success).toBe(
      false,
    )
})

test('64 individually valid audit occurrences fit; the 65th cannot be silently truncated', () => {
  const occurrences = Array.from({ length: 65 }, (_, index) => ({
    id: `33333333-3333-4333-8333-${index.toString().padStart(12, '0')}`,
    reason: 'MANUAL_SETTLEMENT',
    observedAt: new Date(Date.parse('2026-11-30T12:00:00.000Z') + index * 1000).toISOString(),
    resolution: {
      kind: 'ACTUAL_PAYMENT',
      paidAt: '2026-11-29T12:00:00.000Z',
      observedAt: new Date(
        Date.parse('2026-11-30T12:00:00.000Z') + (index + 1) * 1000,
      ).toISOString(),
    },
  }))
  expect(
    ProviderFinancialReviewSchema.safeParse({ ...review(), occurrences: occurrences.slice(0, 64) })
      .success,
  ).toBe(true)
  expect(ProviderFinancialReviewSchema.safeParse({ ...review(), occurrences }).success).toBe(false)
})

test('full refund resolution requires the same recorded monetary state and effective instant', () => {
  const input = facts()
  const providerReview = {
    ...review(),
    occurrences: [
      {
        ...review().occurrences[0],
        reason: 'REFUND_OBSERVED',
        resolution: {
          kind: 'FULL_REFUND',
          providerRefundId: '391',
          observedAt: '2026-11-30T12:00:01.000Z',
          refundedAt: '2026-11-30T11:00:00.000Z',
        },
      },
    ],
  }
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...input,
      captures: [{ ...input.captures[0], providerReview }],
    }).success,
  ).toBe(false)
  const refunded = {
    ...input.captures[0],
    providerReview,
    state: 'REFUNDED',
    refundedAt: '2026-11-30T11:00:00.000Z',
  }
  expect(
    FinancialSourceFactsSchema.safeParse({ ...input, status: 'REFUNDED', captures: [refunded] })
      .success,
  ).toBe(true)
  expect(
    FinancialSourceFactsSchema.safeParse({
      ...input,
      status: 'REFUNDED',
      captures: [{ ...refunded, refundedAt: '2026-11-30T11:00:01.000Z' }],
    }).success,
  ).toBe(false)
})

test('a warning changes the current fact hash while the previous capture stays immutable', async () => {
  const input = facts(),
    options = { sourceVersion: 1, capturedAt: '2026-11-30T12:00:01.000Z' }
  const before = await captureFinancialSourceSnapshot(input, options)
  const providerReview = review()
  const after = await captureFinancialSourceSnapshot(
    { ...input, captures: [{ ...input.captures[0], providerReview }] },
    { ...options, sourceVersion: 2 },
  )
  expect(after.contentHash).not.toBe(before.contentHash)
  expect(before.snapshot.facts.captures[0]).not.toHaveProperty('providerReview')
  providerReview.occurrences[0]!.reason = 'MANUAL_SETTLEMENT'
  expect(after.snapshot.facts.captures[0]?.providerReview?.occurrences[0]?.reason).toBe('CONTESTED')
  expect(after.snapshot.facts.captures[0]?.paidAt).toBe(before.snapshot.facts.captures[0]?.paidAt)
})
