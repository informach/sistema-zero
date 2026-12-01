import { expect, test } from 'bun:test'
import { notificationFailure } from '../../src/application/provider-notification-outcome'
import { readPaymentSettlement } from '../../src/application/settlement/read-payment-settlement'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { CreatedChargeObservation } from '../../src/domain/ports/provider-creation-observation'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { FakePixGateway, InMemoryPaymentRepository } from '../fakes/in-memory'

async function fixture() {
  const repository = new InMemoryPaymentRepository(),
    gateway = new FakePixGateway()
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.boleto(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  payment.registerProviderCharge({ providerPaymentId: '391' })
  await repository.save(payment)
  const current = await repository.findById(payment.id)
  if (!current) throw new Error('Expected payment')
  const observation: CreatedChargeObservation = {
    providerPaymentId: '391',
    localReference: current.id,
    method: 'BOLETO',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'PAID',
    paidAt: null,
    reviewReason: 'MANUAL_SETTLEMENT',
  }
  gateway.observeCreatedCharge = async () => observation
  return { repository, gateway, payment: current, observation }
}
test('a qualified negative observation is committed to its owned source before returning review', async () => {
  const f = await fixture()
  await expect(readPaymentSettlement(f.repository, f.gateway, f.payment)).rejects.toMatchObject({
    code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
    reason: 'MANUAL_SETTLEMENT',
  })
  const current = await f.repository.findById(f.payment.id)
  expect(current?.providerFinancialReview?.occurrences[0]?.reason).toBe('MANUAL_SETTLEMENT')
  expect(current?.version).toBe(f.payment.version + 1)
  expect(current?.status).toBe('PENDING')
})
test('an expected creation reference is verified before persisting warning or cash', async () => {
  const f = await fixture()
  await expect(
    readPaymentSettlement(f.repository, f.gateway, f.payment, {
      expectedLocalReference: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ code: 'PROVIDER_CREATION_EVIDENCE_INVALID' })
  const current = await f.repository.findById(f.payment.id)
  expect(current?.providerFinancialReview).toBeNull()
  expect(current?.version).toBe(f.payment.version)
})
test('manual marking resolves through a new actual paid read and returns the reloaded payment revision', async () => {
  const f = await fixture()
  await expect(readPaymentSettlement(f.repository, f.gateway, f.payment)).rejects.toMatchObject({
    code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
  })
  const current = await f.repository.findById(f.payment.id)
  if (!current) throw new Error('Expected payment')
  const paidAt = new Date()
  f.gateway.observeCreatedCharge = async () => ({
    ...f.observation,
    reviewReason: undefined,
    paidAt,
  })
  const result = await readPaymentSettlement(f.repository, f.gateway, current)
  expect(result.kind).toBe('OBSERVED')
  if (result.kind !== 'OBSERVED') throw new Error('Expected current settlement')
  expect(result.payment.version).toBe(current.version + 1)
  result.payment.markPaid(result.charge.paidAt)
  await result.save()
  expect((await f.repository.findById(current.id))?.status).toBe('PAID')
})
test('a warning committed during the provider GET forces a new read instead of rebasing positive proof', async () => {
  const f = await fixture(),
    paidAt = new Date()
  f.gateway.observeCreatedCharge = async () => {
    const changed = await f.repository.findById(f.payment.id)
    if (!changed) throw new Error('Expected payment')
    changed.recordProviderFinancialReview({
      observation: { ...f.observation, reviewReason: 'CONTESTED' },
      observedAt: new Date(),
    })
    await f.repository.save(changed)
    return { ...f.observation, reviewReason: undefined, paidAt }
  }
  await expect(readPaymentSettlement(f.repository, f.gateway, f.payment)).rejects.toMatchObject({
    code: 'CONCURRENCY_CONFLICT',
  })
  expect(
    (await f.repository.findById(f.payment.id))?.providerFinancialReview?.occurrences[0]?.reason,
  ).toBe('CONTESTED')
  expect(f.repository.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
})
test('a refund committed during the provider GET wins over the returned old positive response', async () => {
  const f = await fixture()
  f.payment.markPaid(new Date('2026-11-29T12:00:00.000Z'))
  await f.repository.save(f.payment)
  const original = await f.repository.findById(f.payment.id)
  if (!original) throw new Error('Expected payment')
  f.gateway.observeCreatedCharge = async () => {
    const current = await f.repository.findById(original.id)
    if (!current) throw new Error('Expected payment')
    current.refund({ refundedAt: new Date(), providerRefundId: '391' })
    await f.repository.save(current)
    return { ...f.observation, reviewReason: undefined, paidAt: original.paidAt }
  }
  const result = await readPaymentSettlement(f.repository, f.gateway, original)
  expect(result.kind).toBe('REFUNDED')
  expect(result.payment.status).toBe('REFUNDED')
})
test('the original read lease also covers a later local source lookup', async () => {
  const f = await fixture()
  let now = Date.parse('2026-12-01T03:00:00.000Z'),
    reads = 0
  const find = f.repository.findById.bind(f.repository)
  f.repository.findById = async (id) => {
    const payment = await find(id)
    if (++reads === 2) now++
    return payment
  }
  f.gateway.observeCreatedCharge = async () => {
    now += 14_999
    return { ...f.observation, reviewReason: undefined, paidAt: new Date(now) }
  }
  await expect(
    readPaymentSettlement(f.repository, f.gateway, f.payment, { clock: () => new Date(now) }),
  ).rejects.toMatchObject({ code: 'PROVIDER_OBSERVATION_EXPIRED' })
  expect(f.repository.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
})
test('the bound save cannot start a new lease after returning its observed payment', async () => {
  const f = await fixture()
  let now = Date.parse('2026-12-01T03:00:00.000Z')
  f.gateway.observeCreatedCharge = async () => ({
    ...f.observation,
    reviewReason: undefined,
    paidAt: new Date(now),
  })
  const result = await readPaymentSettlement(f.repository, f.gateway, f.payment, {
    clock: () => new Date(now),
  })
  if (result.kind !== 'OBSERVED') throw new Error('Expected current settlement')
  result.payment.markPaid(result.charge.paidAt)
  now += 15_000
  await expect(result.save()).rejects.toMatchObject({ code: 'PROVIDER_OBSERVATION_EXPIRED' })
  expect((await f.repository.findById(f.payment.id))?.status).toBe('PENDING')
})
test('a foreign principal is never returned as qualified settlement and preserves the existing mismatch flag', async () => {
  const f = await fixture()
  f.gateway.observeCreatedCharge = async () => ({
    ...f.observation,
    reviewReason: undefined,
    paidAt: new Date(),
    amountInCents: 2699n,
  })
  let failure: unknown
  try {
    await readPaymentSettlement(f.repository, f.gateway, f.payment)
  } catch (error) {
    failure = error
  }
  expect(failure).toMatchObject({ code: 'PROVIDER_SETTLEMENT_AMOUNT_MISMATCH' })
  expect(notificationFailure(failure)).toEqual({ kind: 'REVIEW', reason: 'AMOUNT_MISMATCH' })
  const current = await f.repository.findById(f.payment.id)
  expect(current?.metadata.amountMismatch).toMatchObject({ expected: '2700', got: '2699' })
  expect(current?.status).toBe('PENDING')
})
