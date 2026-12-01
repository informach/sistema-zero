import { expect, test } from 'bun:test'
import { notificationFailure } from '../../src/application/provider-notification-outcome'
import { readPaymentSettlement } from '../../src/application/settlement/read-payment-settlement'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { NativeFullRefundEvidence } from '../../src/domain/payment/provider-full-refund-evidence'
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

async function pixRefundFixture(paid = true) {
  const repository = new InMemoryPaymentRepository(),
    gateway = new FakePixGateway()
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  const txid = payment.id.replaceAll('-', '')
  payment.registerProviderCharge({ providerPaymentId: txid, txid })
  if (paid) payment.markPaid(new Date('2026-11-29T12:00:00.000Z'))
  await repository.save(payment)
  const current = await repository.findById(payment.id)
  if (!current) throw new Error('Expected owned source')
  const evidence: NativeFullRefundEvidence = {
    version: 1,
    origin: 'AUTHENTICATED_PROVIDER_DETAIL',
    provider: 'EFI',
    method: 'PIX',
    providerPaymentId: txid,
    currency: 'BRL',
    amountInCents: '2700',
    providerRefundId: 'D12345678202009091000abcde123456',
    refundedAt: '2026-11-30T12:00:00.000Z',
    receipts: [
      {
        endToEndId: 'E12345678202009091221abcdef12345',
        amountInCents: '2700',
        paidAt: '2026-11-29T12:00:00.000Z',
        refunds: [
          {
            id: 'externalRefund',
            rtrId: 'D12345678202009091000abcde123456',
            amountInCents: '2700',
            settledAt: '2026-11-30T12:00:00.000Z',
          },
        ],
      },
    ],
  }
  const observation: CreatedChargeObservation = {
    providerPaymentId: txid,
    localReference: txid,
    method: 'PIX',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'PAID',
    paidAt: null,
    reviewReason: 'REFUND_OBSERVED',
    fullRefundEvidence: evidence,
  }
  return { repository, gateway, payment: current, observation, evidence }
}

test('a complete native refund first persists its warning, then requires a second actual owned read', async () => {
  const f = await pixRefundFixture()
  let reads = 0
  f.gateway.observeCreatedCharge = async () => {
    if (++reads === 2) {
      const source = await f.repository.findById(f.payment.id)
      expect(source?.status).toBe('PAID')
      expect(source?.providerFinancialReview?.occurrences[0]?.resolution).toBeNull()
    }
    return f.observation
  }
  const result = await readPaymentSettlement(f.repository, f.gateway, f.payment)
  expect(result.kind).toBe('REFUNDED')
  expect(reads).toBe(2)
  expect(result.payment.metadata.refundedAt).toBe(f.evidence.refundedAt)
  expect(result.payment.providerFinancialReview?.occurrences[0]?.resolution?.kind).toBe(
    'FULL_REFUND',
  )
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.refunded')).toHaveLength(1)
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(1)
  await readPaymentSettlement(f.repository, f.gateway, result.payment)
  expect(reads).toBe(2)
})

test('a failed second GET leaves the negative committed and never reuses the first receipt', async () => {
  const f = await pixRefundFixture()
  let reads = 0
  f.gateway.observeCreatedCharge = async () => {
    if (++reads === 2) throw new Error('Controlled read outage')
    return f.observation
  }
  await expect(readPaymentSettlement(f.repository, f.gateway, f.payment)).rejects.toThrow(
    'Controlled read outage',
  )
  const current = await f.repository.findById(f.payment.id)
  expect(reads).toBe(2)
  expect(current?.status).toBe('PAID')
  expect(current?.providerFinancialReview?.occurrences[0]?.resolution).toBeNull()
  expect(current?.providerFullRefundEvidence).toBeNull()
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.refunded')).toHaveLength(0)
})

test('native full refund of a pending local capture is held without manufacturing a paid event', async () => {
  const f = await pixRefundFixture(false)
  let reads = 0
  f.gateway.observeCreatedCharge = async () => {
    reads++
    return f.observation
  }
  await expect(readPaymentSettlement(f.repository, f.gateway, f.payment)).rejects.toMatchObject({
    code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
  })
  expect(reads).toBe(1)
  expect((await f.repository.findById(f.payment.id))?.status).toBe('PENDING')
  expect(
    f.repository.outbox.filter((e) => ['payment.paid', 'payment.refunded'].includes(e.eventName)),
  ).toHaveLength(0)
})

test('a full refund read cannot rebase its native evidence over a competing source revision', async () => {
  const f = await pixRefundFixture()
  f.payment.recordProviderFinancialReview({
    observation: f.observation,
    observedAt: new Date(Date.now() - 1000),
  })
  await f.repository.save(f.payment)
  const original = await f.repository.findById(f.payment.id)
  if (!original) throw new Error('Expected persisted warning')
  f.gateway.observeCreatedCharge = async () => {
    const competing = await f.repository.findById(original.id)
    if (!competing) throw new Error('Expected source')
    competing.recordProviderFinancialReview({
      observation: { ...f.observation, reviewReason: 'CONTESTED' },
      observedAt: new Date(),
    })
    await f.repository.save(competing)
    return f.observation
  }
  await expect(readPaymentSettlement(f.repository, f.gateway, original)).rejects.toMatchObject({
    code: 'CONCURRENCY_CONFLICT',
  })
  expect((await f.repository.findById(original.id))?.status).toBe('PAID')
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.refunded')).toHaveLength(0)
})
