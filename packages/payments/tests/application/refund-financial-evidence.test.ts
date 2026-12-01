import { expect, test } from 'bun:test'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { CreatedChargeObservation } from '../../src/domain/ports/provider-creation-observation'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { parseCreatedCharge } from '../../src/infrastructure/gateways/efi/efi-creation-observation'
import { assessPixFullRefund } from '../../src/infrastructure/gateways/efi/pix-full-refund-evidence'
import { FakePixGateway, InMemoryPaymentRepository, silentLogger } from '../fakes/in-memory'

async function fixture(card = false) {
  const repository = new InMemoryPaymentRepository(),
    gateway = new FakePixGateway()
  const payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method: card
      ? PaymentMethod.creditCard({
          token: 'controlled',
          brand: 'visa',
          last4: '4242',
          installments: 1,
        })
      : PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  const id = card ? '391' : payment.id.replaceAll('-', '')
  payment.registerProviderCharge({ providerPaymentId: id, ...(card ? {} : { txid: id }) })
  payment.markPaid(new Date(Date.now() - 10_000))
  await repository.save(payment)
  const source = await repository.findById(payment.id)
  if (!source?.paidAt) throw new Error('Expected owned paid source')
  const observation: CreatedChargeObservation = {
    providerPaymentId: id,
    localReference: null,
    method: card ? 'CREDIT_CARD' : 'PIX',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'PAID',
    paidAt: source.paidAt,
  }
  gateway.observeCreatedCharge = async () => observation
  const service = new RefundPaymentService(repository, gateway, silentLogger)
  return { repository, gateway, payment: source, observation, service, id }
}

test('local card refund cannot confirm original total plus REFUNDED as complete cash', async () => {
  const f = await fixture(true)
  f.gateway.setCycleChargeAmount(f.id, 2700n)
  f.gateway.observeCreatedCharge = async () =>
    parseCreatedCharge(
      {
        data: {
          charge_id: 391,
          total: 2700,
          items: [{ value: 2700, amount: 1 }],
          status: f.gateway.refundedCard.length ? 'refunded' : 'paid',
          paid_at: f.payment.paidAt?.toISOString(),
          payment: { method: 'credit_card' },
        },
      },
      f.id,
    )
  const view = await f.service.execute(f.payment.id)
  expect(view.status).toBe('PAID')
  expect(view.refundOperation?.state).toBe('UNKNOWN')
  expect(view.financialReviewPending).toBe(true)
  expect(
    (await f.repository.findById(f.payment.id))?.providerFinancialReview?.occurrences[0]?.reason,
  ).toBe('REFUND_OBSERVED')
  await f.service.execute(f.payment.id)
  expect(f.gateway.refundedCard).toHaveLength(1)
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.refunded')).toHaveLength(0)
})

test('local Pix DEVOLVIDO without actual monetary date remains reserved and reviewed', async () => {
  const f = await fixture()
  f.gateway.observeCreatedCharge = async () => ({
    ...f.observation,
    paidAt: null,
    reviewReason: 'REFUND_OBSERVED',
  })
  expect((await f.service.execute(f.payment.id)).status).toBe('PAID')
  expect((await f.repository.findById(f.payment.id))?.refundOperation?.state).toBe('UNKNOWN')
  await f.service.execute(f.payment.id)
  expect(f.gateway.refundedPix).toHaveLength(1)
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.refunded')).toHaveLength(0)
})

test('local full Pix uses native settlement time and matching API receipt without another effect', async () => {
  const f = await fixture()
  const cash: { effectiveAt: string | null } = { effectiveAt: null }
  f.gateway.observeCreatedCharge = async () => {
    const source = await f.repository.findById(f.payment.id),
      operation = source?.refundOperation
    if (!operation || !source?.paidAt)
      throw new Error('Expected durable operation before native read')
    cash.effectiveAt ??= new Date().toISOString()
    const full = assessPixFullRefund(
      {
        txid: f.id,
        status: 'CONCLUIDA',
        valor: { original: '27.00' },
        pix: [
          {
            endToEndId: 'E12345678202009091221abcdef12345',
            valor: '27.00',
            horario: source.paidAt.toISOString(),
            devolucoes: [
              {
                id: operation.providerRefundId,
                rtrId: 'D12345678202009091000abcde123456',
                valor: '27.00',
                status: 'DEVOLVIDO',
                horario: { liquidacao: cash.effectiveAt },
              },
            ],
          },
        ],
      },
      f.id,
      new Date(),
    )
    if (full.kind !== 'CONFIRMED') throw new Error('Expected controlled native proof')
    return {
      ...f.observation,
      paidAt: null,
      reviewReason: 'REFUND_OBSERVED',
      fullRefundEvidence: full.evidence,
    }
  }
  const view = await f.service.execute(f.payment.id)
  if (!cash.effectiveAt) throw new Error('Expected controlled native settlement date')
  expect(view.status).toBe('REFUNDED')
  expect(view.refundedAt).toBe(cash.effectiveAt)
  expect(view.providerRefundId).toBe('D12345678202009091000abcde123456')
  expect(view.refundOperation?.state).toBe('SUCCEEDED')
  expect(view.financialReviewPending).toBe(false)
  expect(
    (await f.repository.findById(f.payment.id))?.providerFullRefundEvidence?.evidence.refundedAt,
  ).toBe(cash.effectiveAt)
  await f.service.reconcile(f.payment.id)
  expect(f.gateway.refundedPix).toHaveLength(1)
  expect(f.repository.outbox.filter((e) => e.eventName === 'payment.refunded')).toHaveLength(1)
})

test('a warning committed after claiming the operation stops its still unstarted POST', async () => {
  const f = await fixture()
  const save = f.repository.save.bind(f.repository)
  let injected = false
  f.repository.save = async (payment) => {
    await save(payment)
    if (!injected && payment.refundOperation?.state === 'EXECUTING') {
      injected = true
      const current = await f.repository.findById(payment.id)
      if (!current) throw new Error('Expected claimed source')
      current.recordProviderFinancialReview({
        observation: { ...f.observation, reviewReason: 'REFUND_OBSERVED', paidAt: null },
        observedAt: new Date(),
      })
      await save(current)
    }
  }
  const result = await f.service.execute(f.payment.id)
  expect(result.financialReviewPending).toBe(true)
  expect(result.refundOperation?.state).toBe('EXECUTING')
  expect(f.gateway.refundedPix).toHaveLength(0)
})

test('local rejection cannot rebase its old GET over a concurrently changed financial source', async () => {
  const f = await fixture()
  f.gateway.getPixRefund = async (_txid, refundId) => {
    const competing = await f.repository.findById(f.payment.id)
    if (!competing) throw new Error('Expected source')
    competing.recordProviderFinancialReview({
      observation: { ...f.observation, reviewReason: 'CONTESTED', paidAt: null },
      observedAt: new Date(),
    })
    await f.repository.save(competing)
    return { providerRefundId: refundId, status: 'NAO_REALIZADO', amountInCents: 2700n }
  }
  const view = await f.service.execute(f.payment.id)
  expect(view.refundOperation?.state).toBe('PENDING')
  expect(
    (await f.repository.findById(f.payment.id))?.providerFinancialReview?.occurrences[0]?.reason,
  ).toBe('CONTESTED')
  await f.service.execute(f.payment.id)
  expect(f.gateway.refundedPix).toHaveLength(1)
})

test.each([
  false,
  true,
])('an unresolved source review prevents a new financial effect even after a rejected local request (%s)', async (rejected) => {
  const f = await fixture()
  if (rejected) {
    const operation = f.payment.requestRefund(new Date())
    if (!operation) throw new Error('Expected original operation')
    f.payment.observeRefund(operation.executionId, 'REJECTED', 'NAO_REALIZADO', new Date())
  }
  f.payment.recordProviderFinancialReview({
    observation: { ...f.observation, paidAt: null, reviewReason: 'REFUND_OBSERVED' },
    observedAt: new Date(),
  })
  await f.repository.save(f.payment)
  await expect(f.service.execute(f.payment.id)).rejects.toThrow('conferência')
  expect(f.gateway.refundedPix).toHaveLength(0)
  expect((await f.repository.findById(f.payment.id))?.refundOperation?.state ?? null).toBe(
    rejected ? 'REJECTED' : null,
  )
})
