import { expect, test } from 'bun:test'
import {
  type ProviderFinancialReview,
  ProviderFinancialReviewSchema,
} from '@sistemazero/core/commerce'
import { toPaymentView } from '../../src/application/mappers/payment-view'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { CreatedChargeObservation } from '../../src/domain/ports/provider-creation-observation'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'

function fixture() {
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.boleto(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    metadata: { order: 'kept' },
  })
  payment.registerProviderCharge({ providerPaymentId: '391' })
  const observation: CreatedChargeObservation = {
    providerPaymentId: '391',
    localReference: payment.id,
    method: 'BOLETO',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'PAID',
    paidAt: null,
    reviewReason: 'MANUAL_SETTLEMENT',
  }
  return { payment, observation }
}
test('provider warning survives restore, remains private and repeated reads do not change its audit', () => {
  const { payment, observation } = fixture()
  expect(
    payment.recordProviderFinancialReview({
      observation,
      observedAt: new Date('2026-11-30T12:00:00.000Z'),
    }),
  ).toBe(true)
  const first = payment.providerFinancialReview
  expect(
    payment.recordProviderFinancialReview({
      observation,
      observedAt: new Date('2026-11-30T12:00:01.000Z'),
    }),
  ).toBe(false)
  expect(payment.providerFinancialReview).toEqual(first)
  expect(PaymentAggregate.restore(payment.toSnapshot()).providerFinancialReview).toEqual(first)
  expect(toPaymentView(payment).metadata).toEqual({ order: 'kept' })
  expect(() => payment.markPaid()).toThrow()
  expect(payment.status).toBe('PENDING')
})
test('a new actual paid read resolves only manual marking and preserves the original warning', () => {
  const { payment, observation } = fixture()
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  const paidAt = new Date('2026-11-30T12:00:01.000Z')
  expect(
    payment.resolveManualProviderFinancialReview({
      observation: { ...observation, reviewReason: undefined, paidAt },
      expectedVersion: payment.version,
      readStartedAt: new Date('2026-11-30T12:00:01.000Z'),
      observedAt: new Date('2026-11-30T12:00:02.000Z'),
    }),
  ).toBe(true)
  payment.markPaid(paidAt)
  expect(payment.status).toBe('PAID')
  expect(payment.providerFinancialReview?.occurrences[0]).toMatchObject({
    reason: 'MANUAL_SETTLEMENT',
    observedAt: '2026-11-30T12:00:00.000Z',
    resolution: { kind: 'ACTUAL_PAYMENT' },
  })
})
test('a customer cannot inject reserved financial review through ordinary metadata', () => {
  expect(() =>
    PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method: PaymentMethod.boleto(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: { providerFinancialReview: {} },
    }),
  ).toThrow('reservados')
})

function assertReview(value: unknown): asserts value is ProviderFinancialReview {
  if (!ProviderFinancialReviewSchema.safeParse(value).success) throw new Error('Expected review')
}
test('reserved nested state has defensive copies for metadata, getter, snapshot and restore', () => {
  const { payment, observation } = fixture()
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  const metadata = payment.metadata.providerFinancialReview
  assertReview(metadata)
  metadata.occurrences[0]!.reason = 'CONTESTED'
  const snapshot = payment.toSnapshot()
  const inSnapshot = snapshot.metadata.providerFinancialReview
  assertReview(inSnapshot)
  const restored = PaymentAggregate.restore(snapshot)
  inSnapshot.occurrences[0]!.reason = 'CONTESTED'
  const copy = payment.providerFinancialReview
  if (!copy) throw new Error('Expected review')
  copy.occurrences[0]!.reason = 'CONTESTED'
  expect(payment.providerFinancialReview?.occurrences[0]?.reason).toBe('MANUAL_SETTLEMENT')
  expect(restored.providerFinancialReview?.occurrences[0]?.reason).toBe('MANUAL_SETTLEMENT')
})
test('restore refuses present malformed review and foreign ownership instead of discarding it', () => {
  const { payment, observation } = fixture()
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  const malformed = payment.toSnapshot()
  malformed.metadata.providerFinancialReview = null
  expect(() => PaymentAggregate.restore(malformed)).toThrow('inválida')
  for (const key of ['consumerId', 'providerPaymentId'] as const) {
    const foreign = payment.toSnapshot()
    foreign[key] = 'foreign'
    expect(() => PaymentAggregate.restore(foreign)).toThrow('fonte original')
  }
})
test('warnings for other money, native identity or method are refused before mutation', () => {
  const changes: Partial<CreatedChargeObservation>[] = [
    { amountInCents: 2701n },
    { providerPaymentId: '392' },
    { method: 'PIX' },
    { reviewReason: undefined },
  ]
  for (const change of changes) {
    const { payment, observation } = fixture()
    expect(() =>
      payment.recordProviderFinancialReview({
        observation: { ...observation, ...change },
        observedAt: new Date('2026-11-30T12:00:00.000Z'),
      }),
    ).toThrow()
    expect(payment.providerFinancialReview).toBeNull()
  }
})
test.each([
  'CONTESTED',
  'REFUND_OBSERVED',
] as const)('plain PAID never clears existing %s review', (reason) => {
  const { payment, observation } = fixture()
  const paidAt = new Date('2026-11-29T12:00:00.000Z')
  payment.markPaid(paidAt)
  payment.pullEvents()
  payment.recordProviderFinancialReview({
    observation: { ...observation, reviewReason: reason },
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  expect(
    payment.resolveManualProviderFinancialReview({
      observation: { ...observation, reviewReason: undefined, paidAt },
      expectedVersion: payment.version,
      readStartedAt: new Date('2026-11-30T12:00:01.000Z'),
      observedAt: new Date('2026-11-30T12:00:02.000Z'),
    }),
  ).toBe(false)
  expect(() => payment.markPaid(paidAt)).toThrow()
  expect(payment.providerFinancialReview?.occurrences[0]?.resolution).toBeNull()
  expect(payment.events).toHaveLength(0)
})
test('positive proof started before the warning, expired or read from an old version cannot close review', () => {
  const { payment, observation } = fixture()
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  const input = {
    observation: {
      ...observation,
      reviewReason: undefined,
      paidAt: new Date('2026-11-29T12:00:00.000Z'),
    },
    expectedVersion: payment.version,
    readStartedAt: new Date('2026-11-30T12:00:01.000Z'),
    observedAt: new Date('2026-11-30T12:00:02.000Z'),
  }
  for (const change of [
    { expectedVersion: payment.version + 1 },
    { readStartedAt: new Date('2026-11-30T11:59:59.000Z') },
    { observedAt: new Date('2026-11-30T12:00:16.000Z') },
  ]) {
    expect(() => payment.resolveManualProviderFinancialReview({ ...input, ...change })).toThrow()
    expect(payment.providerFinancialReview?.occurrences[0]?.resolution).toBeNull()
  }
})
test('a resolved manual warning cannot accept a different or fabricated paid date', () => {
  const { payment, observation } = fixture()
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  payment.resolveManualProviderFinancialReview({
    observation: {
      ...observation,
      reviewReason: undefined,
      paidAt: new Date('2026-11-29T12:00:00.000Z'),
    },
    expectedVersion: payment.version,
    readStartedAt: new Date('2026-11-30T12:00:01.000Z'),
    observedAt: new Date('2026-11-30T12:00:02.000Z'),
  })
  expect(() => payment.markPaid()).toThrow()
  expect(() => payment.markPaid(new Date('2026-11-29T12:00:01.000Z'))).toThrow()
  expect(payment.status).toBe('PENDING')
})
test('a failed recurring capture cannot bypass review through its dedicated paid-confirmation branch', () => {
  const subscriptionId = crypto.randomUUID()
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.creditCard({
      token: 'controlled-token',
      brand: 'visa',
      last4: '4242',
      installments: 1,
    }),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    subscriptionId,
  })
  payment.registerProviderCharge({ providerPaymentId: '391' })
  payment.markFailed('declined')
  const observation: CreatedChargeObservation = {
    providerPaymentId: '391',
    localReference: subscriptionId,
    method: 'CREDIT_CARD',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'FAILED',
    paidAt: null,
    reviewReason: 'CONTESTED',
  }
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  expect(() =>
    payment.confirmSubscriptionChargePaid({
      subscriptionId,
      provider: 'EFI',
      providerPaymentId: '391',
      amount: Money.fromCents(2700),
      paidAt: new Date('2026-11-30T12:00:01.000Z'),
    }),
  ).toThrow()
  expect(payment.status).toBe('FAILED')
  expect(payment.toSnapshot().priorFailedAt).toBeNull()
})
test('refunded state wins over an old positive manual-resolution response', () => {
  const { payment, observation } = fixture()
  const paidAt = new Date('2026-11-29T12:00:00.000Z')
  payment.markPaid(paidAt)
  payment.recordProviderFinancialReview({
    observation,
    observedAt: new Date('2026-11-30T12:00:00.000Z'),
  })
  payment.refund({ providerRefundId: '391', refundedAt: new Date('2026-11-30T12:00:01.000Z') })
  const before = payment.providerFinancialReview
  expect(
    payment.resolveManualProviderFinancialReview({
      observation: { ...observation, paidAt, reviewReason: undefined },
      expectedVersion: payment.version,
      readStartedAt: new Date('2026-11-30T12:00:01.000Z'),
      observedAt: new Date('2026-11-30T12:00:02.000Z'),
    }),
  ).toBe(false)
  expect(payment.status).toBe('REFUNDED')
  expect(payment.providerFinancialReview).toEqual(before)
})
