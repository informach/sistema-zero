/**
 * MP-13: a contestação no cartão (chargeback) tem produtor no Payments. A Efí põe a cobrança paga
 * em `contested` (status FINAL: o dinheiro saiu). Antes, o mapeador tratava isso como recusa
 * (`FAILED`), que num pagamento já pago não mudava nada (`cobrancas.notification.no_op`): o acesso
 * concedido por ele continuava. Agora a notificação relê a prova estrita da cobrança e o pagamento
 * vai a REFUNDED com o MESMO `payment.refunded` do estorno (`cause: 'chargeback'`), que o funil já
 * consome para revogar só o que aquele pagamento concedeu.
 */
import { describe, expect, test } from 'bun:test'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { toAdminPaymentView } from '../../src/application/mappers/admin-payment-view'
import { toPaymentView } from '../../src/application/mappers/payment-view'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { PaymentAggregate, type PaymentSnapshot } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import {
  mapCardStatus,
  mapCobrancasStatus,
} from '../../src/infrastructure/gateways/efi/efi-cobrancas.mapper'
import {
  FakePixGateway,
  InMemoryPaymentRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

const paidAt = new Date('2026-12-01T15:00:00.000Z')

function card(over: Partial<PaymentSnapshot> = {}): PaymentSnapshot {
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
    providerPaymentId: `charge-${crypto.randomUUID().slice(0, 8)}`,
    txid: null,
    pixQrCode: null,
    boleto: null,
    boletoRequest: null,
    customer: null,
    description: null,
    metadata: { offerId: 'oferta-1' },
    failureReason: null,
    subscriptionId: null,
    createdAt: paidAt,
    updatedAt: paidAt,
    paidAt,
    expiresAt: null,
    ...over,
  }
}

async function setup(over: Partial<PaymentSnapshot> = {}) {
  const repo = new InMemoryPaymentRepository()
  const gateway = new FakePixGateway()
  const inbox = new InMemoryWebhookInbox()
  const snap = card(over)
  await repo.save(PaymentAggregate.restore(snap))
  gateway.notificationChargeIds = [snap.providerPaymentId as string]
  const handler = new HandleBoletoNotificationService(repo, gateway, inbox, silentLogger)
  const refunded = () => repo.outbox.filter((event) => event.eventName === 'payment.refunded')
  return { repo, gateway, handler, snap, refunded }
}

describe('MP-13: a Efí diz contestação, não recusa', () => {
  test('`contested` é CONTESTED no cartão e no boleto, nunca FAILED', () => {
    expect(mapCardStatus('contested')).toBe('CONTESTED')
    expect(mapCobrancasStatus('contested')).toBe('CONTESTED')
    expect(mapCardStatus('unpaid')).toBe('FAILED')
    expect(mapCardStatus('refunded')).toBe('REFUNDED')
  })
})

describe('MP-13: chargeback de um pagamento pago vira o aviso do estorno', () => {
  test('a notificação `contested` leva o pagamento a REFUNDED e emite payment.refunded (chargeback)', async () => {
    const { repo, gateway, handler, snap, refunded } = await setup()
    gateway.cardStatus = 'CONTESTED'

    await handler.execute({ token: 'tok-chargeback' })

    const payment = await repo.findById(snap.id)
    expect(payment?.status).toBe('REFUNDED')
    expect(refunded()).toHaveLength(1)
    expect(refunded()[0]?.payload).toMatchObject({
      paymentId: snap.id,
      consumerId: 'funnel',
      subscriptionId: null,
      cause: 'chargeback',
    })
    // O instante do aviso é o da observação, e o painel o mostra como estorno da contestação.
    const view = toAdminPaymentView(payment as PaymentAggregate)
    expect(view.chargeback).toMatchObject({
      providerPaymentId: snap.providerPaymentId,
      amountInCents: '1000',
      providerStatus: 'CONTESTED',
    })
    expect(view.refundedAt).toBe(view.chargeback?.observedAt ?? 'ausente')
    expect(view.refundOperation).toBeNull()
    // A marca é do sistema: não sai na leitura pública.
    const publicMetadata = toPaymentView(payment as PaymentAggregate).metadata
    expect(publicMetadata).not.toHaveProperty('chargeback')
    expect(publicMetadata).not.toHaveProperty('chargebackReview')
    expect(publicMetadata.offerId).toBe('oferta-1')
  })

  test('a reentrega da mesma notificação (e uma nova) não emite outro aviso', async () => {
    const { gateway, handler, refunded } = await setup()
    gateway.cardStatus = 'CONTESTED'
    await handler.execute({ token: 'tok-1' })
    await handler.execute({ token: 'tok-1' })
    await handler.execute({ token: 'tok-2' })
    expect(refunded()).toHaveLength(1)
  })

  test('a contestação depois do estorno do Admin não muda nada', async () => {
    const { repo, gateway, handler, snap, refunded } = await setup()
    await new RefundPaymentService(repo, gateway, silentLogger).execute(snap.id)
    expect((await repo.findById(snap.id))?.status).toBe('REFUNDED')
    gateway.cardStatus = 'CONTESTED'
    await handler.execute({ token: 'tok-depois' })
    expect(refunded()).toHaveLength(1)
    expect(refunded()[0]?.payload).toMatchObject({ cause: 'refund' })
    expect((await repo.findById(snap.id))?.chargeback).toBeNull()
  })

  test('o estorno do Admin depois da contestação não chama o provedor', async () => {
    const { repo, gateway, handler, snap, refunded } = await setup()
    gateway.cardStatus = 'CONTESTED'
    await handler.execute({ token: 'tok' })
    const view = await new RefundPaymentService(repo, gateway, silentLogger).execute(snap.id)
    expect(view.status).toBe('REFUNDED')
    expect(gateway.refundedCard).toHaveLength(0)
    expect(refunded()).toHaveLength(1)
  })

  test('a prova estrita diverge (outro valor): nada muda', async () => {
    const { repo, gateway, handler, snap, refunded } = await setup()
    gateway.cardStatus = 'CONTESTED'
    gateway.overrideAmountInCents = 999n
    await handler.execute({ token: 'tok' })
    expect((await repo.findById(snap.id))?.status).toBe('PAID')
    expect(refunded()).toHaveLength(0)
  })

  test('pagamento ainda pendente e contestado: falha, sem aviso de estorno', async () => {
    const { repo, gateway, handler, snap, refunded } = await setup({
      status: 'PENDING',
      paidAt: null,
    })
    gateway.cardStatus = 'CONTESTED'
    await handler.execute({ token: 'tok' })
    expect((await repo.findById(snap.id))?.status).toBe('FAILED')
    expect(refunded()).toHaveLength(0)
  })

  test('estorno nosso sem desfecho no mesmo pagamento: vai para a conferência, sem mudar o status', async () => {
    const { repo, gateway, handler, snap, refunded } = await setup()
    const payment = (await repo.findById(snap.id)) as PaymentAggregate
    payment.requestRefund(new Date())
    await repo.save(payment)
    gateway.cardStatus = 'CONTESTED'
    await handler.execute({ token: 'tok' })
    const after = (await repo.findById(snap.id)) as PaymentAggregate
    expect(after.status).toBe('PAID')
    expect(after.chargebackReview).toMatchObject({ reason: 'REFUND_IN_FLIGHT' })
    expect(toAdminPaymentView(after).chargebackReview?.reason).toBe('REFUND_IN_FLIGHT')
    expect(refunded()).toHaveLength(0)
  })
})

describe('MP-13: o estado guardado da contestação', () => {
  test('o pagamento contestado volta igual do banco', () => {
    const payment = PaymentAggregate.restore(card())
    payment.recordChargeback(
      {
        providerRefundId: payment.providerPaymentId as string,
        amountInCents: 1000n,
        status: 'CONTESTED',
      },
      new Date('2026-12-10T10:00:00.000Z'),
    )
    const again = PaymentAggregate.restore(payment.toSnapshot())
    expect(again.status).toBe('REFUNDED')
    expect(again.chargeback?.observedAt).toBe('2026-12-10T10:00:00.000Z')
  })

  test('contestação gravada num pagamento que não está REFUNDED é recusada na leitura', () => {
    const snap = card()
    expect(() =>
      PaymentAggregate.restore({
        ...snap,
        metadata: {
          chargeback: {
            providerPaymentId: snap.providerPaymentId,
            amountInCents: '1000',
            providerStatus: 'CONTESTED',
            observedAt: '2026-12-10T10:00:00.000Z',
          },
        },
      }),
    ).toThrow('Contestação e estado do pagamento são incoerentes')
  })

  test('o cliente não grava a contestação na criação', () => {
    for (const key of ['chargeback', 'chargebackReview'])
      expect(() =>
        PaymentAggregate.create({
          consumerId: 'funnel',
          amount: Money.fromCents(1000n, 'BRL'),
          method: PaymentMethod.pix(),
          idempotencyKey: IdempotencyKey.create(`idem-${key}`),
          metadata: { [key]: { providerStatus: 'CONTESTED' } },
        }),
      ).toThrow('Campos de operação de estorno são reservados ao sistema')
  })

  test('valor gravado inválido nunca vira "sem contestação"', () => {
    expect(() =>
      PaymentAggregate.restore({ ...card(), metadata: { chargeback: 'forjada' } }),
    ).toThrow('Contestação persistida inválida')
  })

  test('outra cobrança ou outro valor não contestam este pagamento', () => {
    const payment = PaymentAggregate.restore(card())
    const now = new Date()
    expect(() =>
      payment.recordChargeback(
        { providerRefundId: 'outra', amountInCents: 1000n, status: 'CONTESTED' },
        now,
      ),
    ).toThrow('A contestação não corresponde a este pagamento')
    expect(() =>
      payment.recordChargeback(
        {
          providerRefundId: payment.providerPaymentId as string,
          amountInCents: 1000n,
          status: 'PAID',
        },
        now,
      ),
    ).toThrow('A contestação não corresponde a este pagamento')
    expect(payment.status).toBe('PAID')
  })
})
