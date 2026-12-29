/**
 * Decisão 5 (24/12/2026): o aviso do estorno total leva o que o consumidor precisa para revogar só
 * o que AQUELE pagamento concedeu: a assinatura do ciclo e o período conferido dele, além do
 * instante do estorno. Sem isso, o funil não sabe qual ciclo cortar.
 */
import { describe, expect, test } from 'bun:test'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { PaymentAggregate, type PaymentSnapshot } from '../../src/domain/payment/payment.aggregate'
import { FakePixGateway, InMemoryPaymentRepository, silentLogger } from '../fakes/in-memory'

const paidAt = new Date('2026-11-29T15:00:00.000Z')

function snapshot(over: Partial<PaymentSnapshot>): PaymentSnapshot {
  return {
    id: crypto.randomUUID(),
    version: 1,
    cycleAccess: null,
    periodConfirmation: null,
    priorFailureReason: null,
    priorFailedAt: null,
    consumerId: 'funnel',
    amountInCents: 1000n,
    currency: 'BRL',
    methodType: 'CREDIT_CARD',
    card: { token: 'tok', brand: 'visa', last4: '4242', installments: 1 },
    status: 'PAID',
    provider: 'EFI',
    idempotencyKey: crypto.randomUUID(),
    providerPaymentId: `charge-${crypto.randomUUID()}`,
    txid: null,
    pixQrCode: null,
    boleto: null,
    boletoRequest: null,
    customer: null,
    description: null,
    metadata: {},
    failureReason: null,
    subscriptionId: null,
    createdAt: paidAt,
    updatedAt: paidAt,
    paidAt,
    expiresAt: null,
    ...over,
  }
}

async function refundAndRead(paid: PaymentSnapshot) {
  const repo = new InMemoryPaymentRepository()
  await repo.save(PaymentAggregate.restore(paid))
  let now = new Date('2026-11-30T10:00:00.000Z')
  const service = new RefundPaymentService(repo, new FakePixGateway(), silentLogger, () => now)
  await service.execute(paid.id)
  now = new Date('2026-11-30T10:05:00.000Z')
  if ((await repo.findById(paid.id))?.status !== 'REFUNDED') await service.reconcile(paid.id)
  const events = repo.outbox.filter((event) => event.eventName === 'payment.refunded')
  expect(events).toHaveLength(1)
  return events[0]?.payload
}

describe('payment.refunded: o que o consumidor precisa para revogar só aquele pagamento', () => {
  test('ciclo de assinatura: leva a assinatura, o período conferido e o instante', async () => {
    const period = { startsAt: '2026-11-29T15:00:00.000Z', endsAt: '2026-12-29T15:00:00.000Z' }
    const payload = await refundAndRead(
      snapshot({
        subscriptionId: crypto.randomUUID(),
        cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
      }),
    )
    expect(payload).toMatchObject({
      consumerId: 'funnel',
      cause: 'refund',
      cycleAccess: { kind: 'VERIFIED_PERIOD', period },
    })
    expect(typeof payload?.subscriptionId).toBe('string')
    expect(Number.isFinite(Date.parse(String(payload?.refundedAt)))).toBe(true)
  })

  test('compra única: sem assinatura nem período', async () => {
    const payload = await refundAndRead(snapshot({}))
    expect(payload?.subscriptionId).toBeNull()
    expect(payload).not.toHaveProperty('cycleAccess')
    expect(Number.isFinite(Date.parse(String(payload?.refundedAt)))).toBe(true)
  })
})
