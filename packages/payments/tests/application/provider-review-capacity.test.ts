import { expect, test } from 'bun:test'
import { PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT } from '@sistemazero/core/commerce'
import { toPaymentView } from '../../src/application/mappers/payment-view'
import { readPaymentSettlement } from '../../src/application/settlement/read-payment-settlement'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { FakePixGateway, InMemoryPaymentRepository } from '../fakes/in-memory'

async function fixture(count: number, openLast = false) {
  const repository = new InMemoryPaymentRepository(),
    gateway = new FakePixGateway()
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(1000),
    method: PaymentMethod.boleto(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  const paidAt = new Date('2026-11-29T12:00:00.000Z'),
    start = Date.parse('2026-11-30T12:00:00.000Z')
  payment.registerProviderCharge({ providerPaymentId: '391' })
  payment.markPaid(paidAt)
  const snapshot = payment.toSnapshot()
  snapshot.version = 128
  const occurrences = Array.from({ length: count }, (_, index) => ({
    id: crypto.randomUUID(),
    reason: 'MANUAL_SETTLEMENT' as const,
    observedAt: new Date(start + index * 2000).toISOString(),
    resolution:
      openLast && index === count - 1
        ? null
        : {
            kind: 'ACTUAL_PAYMENT' as const,
            observedAt: new Date(start + index * 2000 + 1000).toISOString(),
            paidAt: paidAt.toISOString(),
          },
  }))
  snapshot.metadata.providerFinancialReview = {
    version: 1,
    origin: 'AUTHENTICATED_PROVIDER_DETAIL',
    paymentId: payment.id,
    consumerId: 'funnel',
    provider: 'EFI',
    method: 'BOLETO',
    providerPaymentId: '391',
    txid: null,
    amountInCents: '1000',
    currency: 'BRL',
    occurrences,
  }
  await repository.save(PaymentAggregate.restore(snapshot))
  const source = await repository.findById(payment.id)
  if (!source) throw new Error('Expected historical owned source')
  gateway.observeCreatedCharge = async () => ({
    providerPaymentId: '391',
    localReference: payment.id,
    method: 'BOLETO',
    currency: 'BRL',
    amountInCents: 1000n,
    status: 'REFUNDED',
    paidAt: null,
    reviewReason: 'REFUND_OBSERVED',
  })
  return { repository, gateway, source, occurrences, payment }
}

test.each([
  PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT - 1,
  PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT,
])('a new owned negative cannot leave an old positive source after %s resolved manual occurrences', async (count) => {
  const { repository, gateway, source, occurrences, payment } = await fixture(count)
  let failure: unknown
  try {
    await readPaymentSettlement(repository, gateway, source)
  } catch (error) {
    failure = error
  }
  const stored = await repository.findById(payment.id)
  expect(stored?.providerFinancialReviewPending).toBe(true)
  expect(stored?.status).toBe('PAID')
  expect(stored?.providerFinancialReview?.occurrences.slice(0, count)).toEqual(occurrences)
  expect(failure).toMatchObject({ code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED' })
})

async function limitedSource(openLast = false) {
  const f = await fixture(PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT, openLast)
  await expect(readPaymentSettlement(f.repository, f.gateway, f.source)).rejects.toMatchObject({
    code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
  })
  const limited = await f.repository.findById(f.source.id),
    marker = limited?.providerFinancialReviewLimit
  if (!limited || !marker) throw new Error('Expected owned capacity evidence')
  return { ...f, limited, marker }
}

test('capacity evidence retains the first negative and its original owner/revision without another monetary operation', async () => {
  const f = await limitedSource()
  expect(f.marker).toMatchObject({
    paymentId: f.source.id,
    paymentVersion: f.source.version,
    consumerId: 'funnel',
    reason: 'REFUND_OBSERVED',
    occurrenceLimit: PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT,
  })
  expect(f.limited.providerFinancialReview?.occurrences).toEqual(f.occurrences)
  await expect(readPaymentSettlement(f.repository, f.gateway, f.limited)).rejects.toMatchObject({
    code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
  })
  const current = await f.repository.findById(f.source.id)
  expect(current?.version).toBe(f.limited.version)
  expect(current?.providerFinancialReviewLimit).toEqual(f.marker)
  expect(current?.refundOperation).toBeNull()
  expect(f.repository.outbox).toHaveLength(0)
})

test('reserved capacity evidence cannot be injected through a public payment or exposed by its DTO', async () => {
  const f = await limitedSource()
  for (const value of [null, {}, f.marker])
    expect(() =>
      PaymentAggregate.create({
        consumerId: 'funnel',
        amount: Money.fromCents(1000),
        method: PaymentMethod.boleto(),
        idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
        metadata: { providerFinancialReviewLimit: value },
      }),
    ).toThrow()
  expect(toPaymentView(f.limited).metadata).not.toHaveProperty('providerFinancialReviewLimit')
})

test('getters and snapshots cannot mutate the retained capacity marker', async () => {
  const f = await limitedSource(),
    copy = f.limited.providerFinancialReviewLimit
  if (!copy) throw new Error('Expected defensive marker')
  copy.reason = 'MANUAL_SETTLEMENT'
  for (const metadata of [f.limited.metadata, f.limited.toSnapshot().metadata]) {
    const marker = metadata.providerFinancialReviewLimit
    if (!marker || typeof marker !== 'object' || !('reason' in marker))
      throw new Error('Expected copied marker')
    marker.reason = 'MANUAL_SETTLEMENT'
  }
  expect(f.limited.providerFinancialReviewLimit).toEqual(f.marker)
})

test('invalid, foreign or history-detached capacity evidence fails closed on restore', async () => {
  const f = await limitedSource()
  for (const value of [
    null,
    {},
    { ...f.marker, paymentId: crypto.randomUUID() },
    { ...f.marker, paymentVersion: f.limited.version + 1 },
    { ...f.marker, amountInCents: '999' },
    { ...f.marker, method: 'CREDIT_CARD' },
    { ...f.marker, actorId: 'invented' },
    { ...f.marker, id: f.occurrences[0]?.id },
    { ...f.marker, observedAt: '2020-01-01T00:00:00.000Z' },
  ]) {
    const snapshot = f.limited.toSnapshot()
    snapshot.metadata.providerFinancialReviewLimit = value
    expect(() => PaymentAggregate.restore(snapshot)).toThrow()
  }
  const snapshot = f.limited.toSnapshot(),
    history = f.limited.providerFinancialReview
  if (!history) throw new Error('Expected retained history')
  history.occurrences.pop()
  snapshot.metadata.providerFinancialReview = history
  expect(() => PaymentAggregate.restore(snapshot)).toThrow()
})

test('a later actual payment can close a retained manual occurrence while the capacity hold remains intact', async () => {
  const f = await limitedSource(true)
  await Bun.sleep(20)
  f.gateway.observeCreatedCharge = async () => ({
    providerPaymentId: '391',
    localReference: f.source.id,
    method: 'BOLETO',
    currency: 'BRL',
    amountInCents: 1000n,
    status: 'PAID',
    paidAt: f.source.paidAt,
  })
  const result = await readPaymentSettlement(f.repository, f.gateway, f.limited)
  expect(result.kind).toBe('OBSERVED')
  const current = await f.repository.findById(f.source.id)
  expect(current?.providerFinancialReview?.occurrences.at(-1)?.resolution?.kind).toBe(
    'ACTUAL_PAYMENT',
  )
  expect(current?.providerFinancialReviewLimit).toEqual(f.marker)
  expect(current?.providerFinancialReviewPending).toBe(true)
  expect(current?.paidAt).toEqual(f.source.paidAt)
})
