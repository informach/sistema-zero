import { expect, test } from 'bun:test'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { ReconciliationWorker } from '../../src/infrastructure/workers/reconciliation-worker'
import {
  FakePixGateway,
  InMemoryPaymentRepository,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

for (const consumer of ['PIX', 'BOLETO', 'CREDIT_CARD', 'RECONCILIATION'] as const) {
  test(`${consumer}: the actual settlement consumer persists a native warning before disposition, including legacy sources`, async () => {
    const payments = new InMemoryPaymentRepository(),
      gateway = new FakePixGateway(),
      inbox = new InMemoryWebhookInbox()
    const method = consumer === 'PIX' ? PaymentMethod.pix() : PaymentMethod.boleto()
    const payment = PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(2700),
      method:
        consumer === 'CREDIT_CARD'
          ? PaymentMethod.recurringCard({ brand: 'visa', last4: '4242' })
          : method,
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    })
    const nativeId = consumer === 'PIX' ? payment.id.replaceAll('-', '') : '391'
    payment.registerProviderCharge({
      providerPaymentId: nativeId,
      ...(consumer === 'PIX' ? { txid: nativeId } : {}),
    })
    payment.markPaid(new Date(Date.now() - 1000))
    await payments.save(payment)
    // The sweep normally selects PENDING; exercise its canonical consumer with this owned capture.
    payments.findStalePendingCharges = async () =>
      [await payments.findById(payment.id)].filter(
        (item): item is PaymentAggregate => item !== null,
      )
    gateway.observeCreatedCharge = async () => ({
      providerPaymentId: nativeId,
      localReference: payment.id,
      method: payment.method.type,
      amountInCents: 2700n,
      currency: 'BRL',
      status: 'PAID',
      paidAt: null,
      reviewReason: 'CONTESTED',
    })
    if (consumer === 'PIX') {
      const handler = new HandleProviderWebhookService(payments, gateway, inbox, silentLogger)
      expect(await handler.execute({ items: [{ txid: nativeId }] })).toEqual({
        kind: 'REVIEW',
        reason: 'REFUND_REQUIRES_REVIEW',
      })
    } else if (consumer === 'RECONCILIATION') {
      await new ReconciliationWorker(payments, gateway, silentLogger, {
        intervalMs: 1000,
        batchSize: 10,
      }).tick()
    } else {
      gateway.notificationChargeIds = [nativeId]
      const handler = new HandleBoletoNotificationService(payments, gateway, inbox, silentLogger)
      expect(await handler.execute({ token: 'opaque-token' })).toEqual({
        kind: 'REVIEW',
        reason: 'REFUND_REQUIRES_REVIEW',
      })
    }
    const current = await payments.findById(payment.id)
    expect(current?.providerFinancialReview?.occurrences[0]?.reason).toBe('CONTESTED')
    expect(current?.status).toBe('PAID')
    expect(payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  })
}

test('a consumed recurring invoice cannot hide a later contestation on its owned capture', async () => {
  const payments = new InMemoryPaymentRepository(),
    subscriptions = new InMemorySubscriptionRepository(),
    gateway = new FakePixGateway(),
    inbox = new InMemoryWebhookInbox()
  const parent = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: '91',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  parent.registerProviderSubscription('81')
  await subscriptions.save(parent)
  const payment = buildCyclePayment({
    subscription: parent,
    chargeId: '391',
    status: 'PAID',
    paidAt: new Date(Date.now() - 1000),
  })
  await payments.save(payment)
  const eventId = 'sub:81:charge:391:PAID'
  await inbox.registerIfNew({
    provider: 'EFI',
    eventId,
    eventType: 'subscription.notification',
    payload: {},
  })
  await inbox.markProcessed('EFI', eventId)
  gateway.observeCreatedCharge = async () => ({
    providerPaymentId: '391',
    localReference: parent.id,
    method: 'CREDIT_CARD',
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'FAILED',
    paidAt: null,
    reviewReason: 'CONTESTED',
  })
  const service = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    inbox,
    silentLogger,
  )
  await expect(
    service.handleNotificationCycle({ chargeId: '391', subscriptionId: '81' }),
  ).rejects.toMatchObject({ code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED', reason: 'CONTESTED' })
  expect(
    (await payments.findById(payment.id))?.providerFinancialReview?.occurrences[0]?.reason,
  ).toBe('CONTESTED')
  expect(payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  expect((await subscriptions.findById(parent.id))?.cyclesCompleted).toBe(0)
})
