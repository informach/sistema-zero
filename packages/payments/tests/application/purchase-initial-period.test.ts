import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { ValidationError } from '../../src/domain/shared/errors'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaidPeriodRecoveryWorker } from '../../src/infrastructure/workers/paid-period-recovery-worker'
import {
  FakePixGateway,
  InMemoryPaymentRepository,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

async function fixture() {
  const subscriptions = new InMemorySubscriptionRepository(),
    payments = new InMemoryPaymentRepository(),
    inbox = new InMemoryWebhookInbox(),
    gateway = new FakePixGateway(),
    now = new Date('2026-11-30T12:00:00Z'),
    original = new Date('2026-09-16T12:00:00Z'),
    paidAt = new Date('2026-10-24T12:00:00Z'),
    providerSubscriptionId = `provider-${randomUUID()}`,
    chargeId = `charge-${randomUUID()}`
  const subscription = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(1000),
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'local-plan',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create(randomUUID()),
    metadata: { purchaseContractId: randomUUID(), purchaseContractHash: 'a'.repeat(64) },
  })
  subscription.registerProviderSubscription(providerSubscriptionId)
  subscription.registerBillingOrigin({
    chargeId,
    source: 'CREATION_RECEIPT',
    reference: subscription.id,
    recordedAt: now.toISOString(),
  })
  subscription.activate()
  subscription.recordCharge(chargeId, paidAt)
  await subscriptions.save(subscription)
  const payment = buildCyclePayment({
    subscription,
    chargeId,
    status: 'PAID',
    paidAt,
    cycleAccess: { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' },
  })
  await payments.save(payment)
  const eventId = `sub:${providerSubscriptionId}:charge:${chargeId}:PAID`
  await inbox.registerIfNew({
    provider: 'EFI',
    eventId,
    eventType: 'subscription.notification',
    payload: {},
  })
  await inbox.markProcessed('EFI', eventId)
  gateway.setCycleChargeAmount(chargeId, 1000n)
  gateway.observeCreatedCharge = async (input) => {
    if (input.method !== 'CREDIT_CARD' || input.id !== chargeId)
      throw new Error('No provider proof for an unrelated fixture charge')
    const actual = await gateway.getCardCharge(chargeId)
    return {
      providerPaymentId: actual.providerPaymentId,
      localReference: subscription.id,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: actual.amountInCents,
      status: actual.status,
      paidAt: actual.status === 'PAID' ? paidAt : null,
    }
  }
  gateway.subscriptionBillingSources.set(providerSubscriptionId, {
    providerSubscriptionId,
    providerPlanId: 'local-plan',
    intervalMonths: 1,
    charges: [{ chargeId, createdAt: original.toISOString() }],
  })
  gateway.chargesBySubscriptionId.set(providerSubscriptionId, [
    { chargeId, status: 'PAID', createdAt: original },
  ])
  const handler = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    inbox,
    silentLogger,
    () => now,
  )
  return {
    subscriptions,
    payments,
    inbox,
    gateway,
    handler,
    subscription,
    payment,
    providerSubscriptionId,
    chargeId,
    now,
    original,
    paidAt,
  }
}

test('primeira captura nova sem prova de período conserva dinheiro pago e fica em revisão explícita', async () => {
  const f = await fixture()
  const payment = buildCyclePayment({
    subscription: f.subscription,
    chargeId: 'another-local-charge',
    status: 'PAID',
    paidAt: f.paidAt,
  })
  expect(payment.status).toBe('PAID')
  expect(payment.cycleAccess).toEqual({
    version: 1,
    kind: 'REVIEW_REQUIRED',
    reason: 'PERIOD_UNAVAILABLE',
  })
})

test('observação nova completa primeiro período depois do dedupe financeiro sem outro recibo', async () => {
  const f = await fixture()
  await f.handler.handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
  await f.handler.handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
  const stored = await f.payments.findById(f.payment.id)
  expect(stored?.cycleAccess).toEqual({
    version: 1,
    kind: 'VERIFIED_PERIOD',
    period: {
      startsAt: '2026-09-16T03:00:00.000Z',
      endsAt: '2026-10-16T03:00:00.000Z',
    },
  })
  expect(stored?.paidAt).toEqual(f.paidAt)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  expect(
    f.payments.outbox.filter(
      (event) => event.eventName === 'payment.subscription_period_confirmed',
    ),
  ).toHaveLength(1)
  expect((await f.subscriptions.findById(f.subscription.id))?.cyclesCompleted).toBe(1)
  expect(stored?.toSnapshot().periodConfirmation).toMatchObject({
    actorId: 'system:provider-calendar:EFI_CIVIL_SP_V1',
    providerSubscriptionId: f.providerSubscriptionId,
    sourceObservedAt: f.now.toISOString(),
  })
})

test.each([
  'active',
  'canceled',
  'expired',
] as const)('fila retoma período pago com assinatura %s', async (state) => {
  const f = await fixture()
  // Reload avoids reusing the old aggregate version in the fake CAS.
  if (state !== 'active') {
    const current = (await f.subscriptions.findById(f.subscription.id))!
    if (state === 'canceled') current.cancel(f.now)
    else current.expire('EXTERNAL', f.now)
    await f.subscriptions.save(current)
  }
  const worker = new PaidPeriodRecoveryWorker(
    {
      claimDue: async () => [
        {
          paymentId: f.payment.id,
          subscriptionId: f.subscription.id,
          providerPaymentId: f.chargeId,
          consumerId: 'funnel',
          provider: 'EFI',
          attempts: 1,
        },
      ],
      completeResolved: async () =>
        (await f.payments.findById(f.payment.id))?.cycleAccess?.kind === 'VERIFIED_PERIOD',
    },
    f.subscriptions,
    f.handler,
    silentLogger,
    { intervalMs: 1000, batchSize: 10, retryAfterMs: 120_000 },
  )
  await worker.tick()
  expect((await f.payments.findById(f.payment.id))?.cycleAccess?.kind).toBe('VERIFIED_PERIOD')
  expect((await f.subscriptions.findById(f.subscription.id))?.status).toBe(
    state === 'active' ? 'ACTIVE' : state === 'canceled' ? 'CANCELED' : 'EXPIRED',
  )
})

test('cobrança com valor divergente não recebe período mesmo depois do dedupe do dinheiro', async () => {
  const f = await fixture()
  f.gateway.setCycleChargeAmount(f.chargeId, 999n)
  await f.handler
    .handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
    .catch(() => undefined)
  expect((await f.payments.findById(f.payment.id))?.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
  expect(
    f.payments.outbox.filter(
      (event) => event.eventName === 'payment.subscription_period_confirmed',
    ),
  ).toHaveLength(0)
})

test('indisponibilidade da origem conserva a pendência e nova observação recupera sem outra captura', async () => {
  const f = await fixture(),
    original = f.gateway.getSubscription.bind(f.gateway)
  f.gateway.getSubscription = async () => {
    throw new Error('Controlled source failure')
  }
  await f.handler.handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
  expect((await f.payments.findById(f.payment.id))?.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
  f.gateway.getSubscription = original
  await f.handler.handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
  expect((await f.payments.findById(f.payment.id))?.cycleAccess?.kind).toBe('VERIFIED_PERIOD')
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  expect(f.gateway.cardCreatedCount).toBe(0)
})

test('observação vencida e contrato diferente no filho não autorizam confirmar o período', async () => {
  const f = await fixture(),
    original = f.gateway.getSubscription.bind(f.gateway)
  f.gateway.getSubscription = async (id) => {
    const source = await original(id)
    f.now.setTime(f.now.getTime() + 60_001)
    return source
  }
  await f.handler.handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
  expect((await f.payments.findById(f.payment.id))?.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
  f.gateway.getSubscription = original
  const current = (await f.payments.findById(f.payment.id))!.toSnapshot()
  current.metadata = { ...current.metadata, purchaseContractId: randomUUID() }
  await f.payments.save(PaymentAggregate.restore(current))
  const failure = await f.handler
    .handleCycle({ subscriptionId: f.providerSubscriptionId, chargeId: f.chargeId })
    .catch((error) => error)
  expect(failure).toBeInstanceOf(ValidationError)
  expect(
    f.payments.outbox.filter(
      (event) => event.eventName === 'payment.subscription_period_confirmed',
    ),
  ).toHaveLength(0)
})

test('parar o worker drena a observação atual sem iniciar outro item do lote', async () => {
  const f = await fixture()
  let release = () => {},
    started = () => {}
  const waiting = new Promise<void>((resolve) => {
      release = resolve
    }),
    hasStarted = new Promise<void>((resolve) => {
      started = resolve
    })
  let calls = 0
  const worker = new PaidPeriodRecoveryWorker(
    {
      claimDue: async () =>
        [f.payment.id, randomUUID()].map((id) => ({
          paymentId: id,
          subscriptionId: f.subscription.id,
          providerPaymentId: f.chargeId,
          consumerId: 'funnel',
          provider: 'EFI',
          attempts: 1,
        })),
      completeResolved: async () => false,
    },
    f.subscriptions,
    {
      handleCycle: async () => {
        calls++
        started()
        await waiting
      },
    },
    silentLogger,
    { intervalMs: 1000, batchSize: 2, retryAfterMs: 120_000 },
  )
  worker.start()
  await hasStarted
  const stopped = worker.stop()
  release()
  await stopped
  await worker.tick()
  expect(calls).toBe(1)
})
