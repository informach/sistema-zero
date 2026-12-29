import { expect, test } from 'bun:test'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { ConfirmSubscriptionPeriodService } from '../../src/application/subscription-recovery/confirm-subscription-period.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { CreateCardSubscriptionInput } from '../../src/domain/ports/payment-gateway.port'
import { ReconciliationWorker } from '../../src/infrastructure/workers/reconciliation-worker'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

class CalendarGateway extends FakePixGateway {
  available = true
  originsSeenBeforeRead: boolean[] = []
  constructor(private readonly subscriptions: InMemorySubscriptionRepository) {
    super()
  }
  override async createCardSubscription(input: CreateCardSubscriptionInput) {
    const created = await super.createCardSubscription(input)
    if (created.firstChargeId)
      this.subscriptionBillingSources.set(created.providerSubscriptionId, {
        providerSubscriptionId: created.providerSubscriptionId,
        providerPlanId: input.planId,
        intervalMonths: 1,
        charges: [{ chargeId: created.firstChargeId, createdAt: '2026-11-30T12:00:00.000Z' }],
      })
    return created
  }
  override async getSubscription(id: string) {
    const saved = await this.subscriptions.findByProviderSubscriptionId('EFI', id)
    this.originsSeenBeforeRead.push(
      saved?.billingOrigin?.identity.chargeId ===
        this.subscriptionBillingSources.get(id)?.charges[0]?.chargeId,
    )
    if (!this.available) throw new Error('Source unavailable')
    return super.getSubscription(id)
  }
}
function fixture() {
  const payments = new InMemoryPaymentRepository(),
    subscriptions = new InMemorySubscriptionRepository()
  const gateway = new CalendarGateway(subscriptions)
  const service = new CreateSubscriptionService(
    subscriptions,
    payments,
    new InMemorySubscriptionPlanRegistry(),
    gateway,
    new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
  )
  const inbox = new InMemoryWebhookInbox()
  const cycles = (clock?: () => Date) =>
    new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      inbox,
      silentLogger,
      clock,
    )
  const command = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'original-request',
    amountInCents: 9700,
    intervalMonths: 1,
    card: { token: 'test-only', brand: 'visa', last4: '4242' },
    customer: {
      name: 'Teste',
      email: 'period@example.test',
      document: '52998224725',
      phone: '11999998888',
      birth: '1990-05-10',
      address: {
        street: 'Rua A',
        number: '100',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
    },
  }
  async function paid() {
    const view = await service.execute(command)
    if (!view.firstPayment || !view.providerSubscriptionId)
      throw new Error('Missing creation fixture')
    const payment = await payments.findById(view.firstPayment.id)
    if (!payment?.providerPaymentId) throw new Error('Missing first payment')
    return {
      view,
      payment,
      providerId: view.providerSubscriptionId,
      chargeId: payment.providerPaymentId,
    }
  }
  return { payments, subscriptions, gateway, cycles, paid }
}

test('criação normal sem desconto persiste origem antes do GET e confirma período original, não o paidAt', async () => {
  const f = fixture(),
    result = await f.paid()
  const parent = await f.subscriptions.findById(result.view.id)
  const saved = await f.payments.findById(result.payment.id)
  expect(parent?.firstChargePricing).toBeNull()
  expect(parent?.billingOrigin?.identity.source).toBe('CREATE_RESPONSE')
  expect(f.gateway.originsSeenBeforeRead).toEqual([true])
  expect(saved?.cycleAccess).toEqual({
    version: 1,
    kind: 'VERIFIED_PERIOD',
    period: { startsAt: '2026-11-30T03:00:00.000Z', endsAt: '2026-12-31T03:00:00.000Z' },
  })
  expect(f.payments.outbox.filter((x) => x.eventName === 'payment.paid')).toHaveLength(1)
  expect(
    f.payments.outbox.filter((x) => x.eventName === 'payment.subscription_period_confirmed'),
  ).toHaveLength(1)
  expect(parent?.cyclesCompleted).toBe(1)
  expect(f.gateway.subscriptionCreatedCount).toBe(1)
})

test('resposta da fonte perdida preserva dinheiro; inbox já consumido e reinício não impedem confirmar só o período', async () => {
  const f = fixture()
  f.gateway.available = false
  const result = await f.paid()
  expect(result.payment.status).toBe('PAID')
  expect(result.payment.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
  await f.cycles().handleCycle({ subscriptionId: result.providerId, chargeId: result.chargeId })
  const before = (await f.payments.findById(result.payment.id))?.paidAt?.toISOString()
  f.gateway.available = true
  await f.cycles().handleCycle({ subscriptionId: result.providerId, chargeId: result.chargeId })
  await f.cycles().handleCycle({ subscriptionId: result.providerId, chargeId: result.chargeId })
  const saved = await f.payments.findById(result.payment.id)
  expect(saved?.cycleAccess?.kind).toBe('VERIFIED_PERIOD')
  expect(saved?.paidAt?.toISOString()).toBe(before)
  expect(f.payments.outbox.filter((x) => x.eventName === 'payment.paid')).toHaveLength(1)
  expect(
    f.payments.outbox.filter((x) => x.eventName === 'payment.subscription_period_confirmed'),
  ).toHaveLength(1)
  expect((await f.subscriptions.findById(result.view.id))?.cyclesCompleted).toBe(1)
  expect(f.gateway.subscriptionCreatedCount).toBe(1)
})

test('PAID/NULL histórico é conferível sem nova liquidação; período já VERIFIED nunca é reescrito', async () => {
  const f = fixture()
  f.gateway.available = false
  const result = await f.paid()
  f.payments.byId.set(
    result.payment.id,
    PaymentAggregate.restore({ ...result.payment.toSnapshot(), cycleAccess: null }),
  )
  f.gateway.available = true
  const confirmation = new ConfirmSubscriptionPeriodService(f.payments, f.subscriptions, f.gateway)
  expect(await confirmation.executeObserved(result.payment.id)).toBe(true)
  const saved = (await f.payments.findById(result.payment.id))?.toSnapshot()
  expect(saved?.periodConfirmation?.previousReason).toBe('INITIAL_PERIOD_UNAVAILABLE')
  expect(await confirmation.executeObserved(result.payment.id)).toBe(false)
  expect((await f.payments.findById(result.payment.id))?.toSnapshot()).toEqual(saved)
  expect(f.payments.outbox.filter((x) => x.eventName === 'payment.paid')).toHaveLength(1)
  expect(
    f.payments.outbox.filter((x) => x.eventName === 'payment.subscription_period_confirmed'),
  ).toHaveLength(1)
})

test('backstop genérico exige liquidação recorrente e não chama markPaid sem prova do período', async () => {
  const f = fixture()
  f.gateway.firstChargeStatus = 'PENDING'
  const result = await f.paid()
  f.payments.byId.set(
    result.payment.id,
    PaymentAggregate.restore({
      ...result.payment.toSnapshot(),
      updatedAt: new Date('2026-11-30T12:00:00Z'),
    }),
  )
  const options = { intervalMs: 30_000, batchSize: 5 }
  await new ReconciliationWorker(f.payments, f.gateway, silentLogger, options).tick()
  expect((await f.payments.findById(result.payment.id))?.status).toBe('PENDING')
  await new ReconciliationWorker(f.payments, f.gateway, silentLogger, options, f.cycles()).tick()
  const saved = await f.payments.findById(result.payment.id)
  expect(saved?.status).toBe('PAID')
  expect(saved?.cycleAccess?.kind).toBe('VERIFIED_PERIOD')
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  expect((await f.subscriptions.findById(result.view.id))?.cyclesCompleted).toBe(1)
})

async function earlyFixture() {
  const f = fixture()
  const result = await f.paid()
  const source = f.gateway.subscriptionBillingSources.get(result.providerId)
  if (!source) throw Error('Missing source')
  const renewal = { subscriptionId: result.providerId, chargeId: 'renewal' }
  source.charges.unshift({ chargeId: renewal.chargeId, createdAt: '2026-12-30T13:00:00.000Z' })
  f.gateway.overrideAmountInCents = 9700n
  const now = () => new Date('2026-12-30T13:05:00Z')
  const cycles = f.cycles(now)
  const current = () => f.payments.findByProviderPaymentId('EFI', renewal.chargeId)
  return {
    ...f,
    result,
    source,
    renewal,
    cycles,
    cyclesAt: (at: Date) => f.cycles(() => at),
    current,
    now,
  }
}

test('primeira renovação antecipada: reentrega é idempotente e outra cobrança não ocupa o mesmo mês', async () => {
  const f = await earlyFixture()
  f.gateway.subscriptionNextExecution = '2027-01-30'
  await f.cycles.handleCycle(f.renewal)
  await f.cycles.handleCycle(f.renewal)
  expect((await f.current())?.cycleAccess).toEqual({
    version: 1,
    kind: 'VERIFIED_PERIOD',
    period: {
      startsAt: '2026-12-31T03:00:00.000Z',
      endsAt: '2027-01-31T03:00:00.000Z',
    },
  })
  expect((await f.subscriptions.findById(f.result.view.id))?.cyclesCompleted).toBe(2)
  expect(f.payments.outbox.filter((x) => x.eventName === 'payment.paid')).toHaveLength(2)
  f.source.charges.push({ chargeId: 'duplicate', createdAt: '2026-12-31T10:00:00.000Z' })
  await f
    .cyclesAt(new Date('2026-12-31T11:00:00Z'))
    .handleCycle({ ...f.renewal, chargeId: 'duplicate' })
  const other = await f.payments.findByProviderPaymentId('EFI', 'duplicate')
  expect(other?.status).toBe('PAID')
  expect(other?.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
})

test('conciliação de renovação paga em revisão confirma só o período sem repetir o pagamento', async () => {
  const f = await earlyFixture()
  f.gateway.available = false
  await f.cycles.handleCycle(f.renewal)
  const before = await f.current()
  if (!before) throw Error('Missing renewal')
  expect(before.cycleAccess?.kind).toBe('REVIEW_REQUIRED')
  f.gateway.available = true
  const repair = new ConfirmSubscriptionPeriodService(f.payments, f.subscriptions, f.gateway, f.now)
  expect(await repair.executeObserved(before.id)).toBe(true)
  expect(await repair.executeObserved(before.id)).toBe(false)
  expect((await f.current())?.cycleAccess?.kind).toBe('VERIFIED_PERIOD')
  expect((await f.current())?.paidAt).toEqual(before.paidAt)
  expect(
    f.payments.outbox.filter((x) => x.aggregateId === before.id && x.eventName === 'payment.paid'),
  ).toHaveLength(1)
  expect(
    f.payments.outbox.filter(
      (x) => x.aggregateId === before.id && x.eventName === 'payment.subscription_period_confirmed',
    ),
  ).toHaveLength(1)
})

test('antecipação com valor divergente ou ainda em análise não libera o próximo mês', async () => {
  const f = await earlyFixture()
  f.gateway.overrideAmountInCents = 9701n
  await f.cycles.handleCycle(f.renewal)
  expect(await f.current()).toBeNull()
  f.gateway.overrideAmountInCents = 9700n
  f.gateway.cardStatus = 'PENDING'
  await f.cycles.handleCycle(f.renewal)
  expect((await f.current())?.status).toBe('PENDING')
  expect((await f.current())?.cycleAccess).toBeNull()
  expect((await f.subscriptions.findById(f.result.view.id))?.cyclesCompleted).toBe(1)
})
