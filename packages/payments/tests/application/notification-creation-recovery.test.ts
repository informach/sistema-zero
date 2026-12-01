import { expect, test } from 'bun:test'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import { RecoverProviderCreationService } from '../../src/application/recover-provider-creation/recover-provider-creation.service'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

function fixture() {
  const payments = new InMemoryPaymentRepository(),
    subscriptions = new InMemorySubscriptionRepository(payments),
    gateway = new FakePixGateway(),
    inbox = new InMemoryWebhookInbox()
  const recovery = new RecoverProviderCreationService(payments, subscriptions, gateway)
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    inbox,
    silentLogger,
    undefined,
    recovery,
  )
  const handler = new HandleBoletoNotificationService(
    payments,
    gateway,
    inbox,
    silentLogger,
    cycles,
    recovery,
  )
  const paymentService = new ProcessPaymentService(
    payments,
    gateway,
    new InMemoryIdempotencyStore(),
    {
      pixKey: 'fixture@example.com',
      idempotencyTtlSeconds: 3600,
      idempotencyInFlightTtlSeconds: 120,
      asyncChargeCreation: false,
      boletoDefaultExpiresDays: 3,
    },
    silentLogger,
  )
  const subscriptionService = new CreateSubscriptionService(
    subscriptions,
    payments,
    new InMemorySubscriptionPlanRegistry(),
    gateway,
    new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
  )
  const customer = {
    name: 'Controlled buyer',
    email: 'buyer@example.invalid',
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
  }
  const command = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'original-payment',
    amountInCents: 2700,
    method: 'BOLETO' as const,
    customer,
  }
  const subCommand = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'original-subscription',
    amountInCents: 9700,
    intervalMonths: 1,
    customer,
    card: { token: 'transient', brand: 'visa', last4: '4242' },
    metadata: { purchaseContractId: crypto.randomUUID(), purchaseContractHash: 'a'.repeat(64) },
  }
  return {
    payments,
    subscriptions,
    gateway,
    inbox,
    recovery,
    cycles,
    handler,
    paymentService,
    subscriptionService,
    command,
    subCommand,
  }
}

test.each([
  'BOLETO',
  'CREDIT_CARD',
] as const)('notification recovers lost %s creation from provider details and settles the same purchase once', async (method) => {
  const f = fixture()
  let chargeId = ''
  if (method === 'BOLETO') {
    const create = f.gateway.createBoletoCharge.bind(f.gateway)
    f.gateway.createBoletoCharge = async (input) => {
      const actual = await create(input)
      chargeId = actual.providerPaymentId
      throw new Error('Controlled lost reply')
    }
  } else {
    const create = f.gateway.createCardCharge.bind(f.gateway)
    f.gateway.createCardCharge = async (input) => {
      const actual = await create(input)
      chargeId = actual.providerPaymentId
      throw new Error('Controlled lost reply')
    }
  }
  const view = await f.paymentService.execute({
    ...f.command,
    method,
    ...(method === 'CREDIT_CARD'
      ? { card: { token: 'transient', brand: 'visa', last4: '4242', installments: 1 } }
      : {}),
  })
  expect((await f.payments.findById(view.id))?.providerCreation?.state).toBe('UNKNOWN')
  f.gateway.notificationChargeIds = [chargeId]
  const paidAt = f.gateway.creationChargeObservations.get(chargeId)!.paidAt
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  const actual = await f.payments.findById(view.id)
  expect(actual?.status).toBe('PAID')
  expect(actual?.paidAt).toEqual(paidAt)
  if (method === 'BOLETO') expect(actual?.boleto?.pdfUrl).toContain(chargeId)
  expect(f.gateway.boletoCreatedCount + f.gateway.cardCreatedCount).toBe(1)
  expect(f.payments.byId.size).toBe(1)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('subscription-only and cycle notifications recover the lost parent without guessing a first invoice or bypassing its ledger', async () => {
  const f = fixture()
  const create = f.gateway.createCardSubscription.bind(f.gateway)
  let providerId = '',
    chargeId = ''
  f.gateway.createCardSubscription = async (input) => {
    const actual = await create(input)
    providerId = actual.providerSubscriptionId
    chargeId = actual.firstChargeId!
    f.gateway.creationSubscriptionObservations.set(providerId, {
      providerSubscriptionId: providerId,
      localReference: input.subscriptionId,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: input.amount.amountInCents,
      status: actual.status,
      planId: input.planId,
      intervalMonths: 1,
      repeats: null,
    })
    f.gateway.setSubscriptionCharges(providerId, [
      {
        chargeId,
        status: 'PAID',
        createdAt: f.gateway.creationChargeObservations.get(chargeId)!.paidAt!,
      },
    ])
    throw new Error('Controlled lost subscription reply')
  }
  const view = await f.subscriptionService.execute(f.subCommand)
  expect((await f.subscriptions.findById(view.id))?.providerCreation?.state).toBe('UNKNOWN')
  f.gateway.getNotification = async () => ({
    chargeIds: [],
    entries: [],
    subscriptions: [{ subscriptionId: providerId }],
  })
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect((await f.subscriptions.findById(view.id))?.status).toBe('PENDING')
  expect((await f.subscriptions.findById(view.id))?.cyclesCompleted).toBe(0)
  f.gateway.getNotification = async () => ({
    chargeIds: [chargeId],
    entries: [{ chargeId, subscriptionId: providerId }],
  })
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect((await f.subscriptions.findById(view.id))?.cyclesCompleted).toBe(1)
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing).toBeNull()
  expect(f.gateway.subscriptionCreatedCount).toBe(1)
  expect(f.payments.byId.size).toBe(1)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('a known cycle with no parent in the token still uses its actual parent and canonical ledger', async () => {
  const f = fixture()
  f.gateway.firstChargeStatus = 'PENDING'
  const view = await f.subscriptionService.execute(f.subCommand)
  const chargeId = (await f.payments.findById(view.firstPayment!.id))!.providerPaymentId!
  const proof = f.gateway.creationChargeObservations.get(chargeId)!
  proof.status = 'PAID'
  proof.paidAt = new Date()
  f.gateway.notificationChargeIds = [chargeId]
  const missingHandler = new HandleBoletoNotificationService(
    f.payments,
    f.gateway,
    f.inbox,
    silentLogger,
    undefined,
    f.recovery,
  )
  expect(await missingHandler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'REVIEW',
    reason: 'SUBSCRIPTION_HANDLER_UNAVAILABLE',
  })
  expect((await f.payments.findById(view.firstPayment!.id))?.status).toBe('PENDING')
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect((await f.subscriptions.findById(view.id))?.cyclesCompleted).toBe(1)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('an active inbox reservation is retryable and cannot be acknowledged as a completed payment', async () => {
  const f = fixture()
  const view = await f.paymentService.execute(f.command)
  f.gateway.notificationChargeIds = [(await f.payments.findById(view.id))!.providerPaymentId!]
  const register = f.inbox.registerIfNew.bind(f.inbox)
  f.inbox.registerIfNew = async () => false
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'RETRY',
    reason: 'EVENT_BUSY',
  })
  expect((await f.payments.findById(view.id))?.status).toBe('PENDING')
  f.inbox.registerIfNew = register
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect((await f.payments.findById(view.id))?.status).toBe('PAID')
})

test('an unresolved item keeps the receipt retryable while another valid charge settles once', async () => {
  const f = fixture()
  const a = await f.paymentService.execute(f.command)
  const b = await f.paymentService.execute({ ...f.command, idempotencyKey: crypto.randomUUID() })
  const aId = (await f.payments.findById(a.id))!.providerPaymentId!,
    bId = (await f.payments.findById(b.id))!.providerPaymentId!
  f.gateway.notificationChargeIds = [aId, bId]
  f.gateway.failGetBoletoChargeIds.add(aId)
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'RETRY',
    reason: 'LOCAL_FAILURE',
  })
  expect((await f.payments.findById(a.id))?.status).toBe('PENDING')
  expect((await f.payments.findById(b.id))?.status).toBe('PAID')
  f.gateway.failGetBoletoChargeIds.delete(aId)
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect(f.gateway.boletoCreatedCount).toBe(2)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(2)
})

test('missing settlement date stays in review and a later actual date can qualify the same receipt', async () => {
  const f = fixture()
  const view = await f.paymentService.execute(f.command)
  const chargeId = (await f.payments.findById(view.id))!.providerPaymentId!
  const proof = f.gateway.creationChargeObservations.get(chargeId)!
  proof.paidAt = null
  f.gateway.notificationChargeIds = [chargeId]
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_EVIDENCE_INVALID',
  })
  expect((await f.payments.findById(view.id))?.status).toBe('PENDING')
  proof.paidAt = new Date('2026-11-30T20:00:00.000Z')
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect((await f.payments.findById(view.id))?.paidAt).toEqual(proof.paidAt)
  expect(f.gateway.boletoCreatedCount).toBe(1)
})

test('an amount mismatch remains unconsumed for a fresh qualified administrative read', async () => {
  const f = fixture()
  const view = await f.paymentService.execute(f.command)
  const chargeId = (await f.payments.findById(view.id))!.providerPaymentId!
  const proof = f.gateway.creationChargeObservations.get(chargeId)!
  proof.amountInCents = 1n
  f.gateway.notificationChargeIds = [chargeId]
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'REVIEW',
    reason: 'AMOUNT_MISMATCH',
  })
  expect(await f.inbox.isProcessed('EFI', `cobrancas:${chargeId}:PAID`)).toBe(false)
  expect((await f.payments.findById(view.id))?.status).toBe('PENDING')
  proof.amountInCents = 2700n
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({ kind: 'COMPLETE' })
  expect(f.gateway.boletoCreatedCount).toBe(1)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('an expired source read is retryable rather than a permanent evidence failure', async () => {
  const f = fixture()
  const view = await f.paymentService.execute(f.command)
  f.gateway.notificationChargeIds = [(await f.payments.findById(view.id))!.providerPaymentId!]
  const originalNow = Date.now,
    observe = f.gateway.observeCreatedCharge.bind(f.gateway)
  let now = originalNow()
  f.gateway.observeCreatedCharge = async (input) => {
    const proof = await observe(input)
    now += 15_000
    return proof
  }
  Date.now = () => now
  try {
    expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
      kind: 'RETRY',
      reason: 'SOURCE_READ_EXPIRED',
    })
    expect((await f.payments.findById(view.id))?.status).toBe('PENDING')
  } finally {
    Date.now = originalNow
  }
})

test('review of one item does not discard a transient failure or duplicate another item payment', async () => {
  const f = fixture()
  const view = await f.paymentService.execute(f.command)
  const chargeId = (await f.payments.findById(view.id))!.providerPaymentId!
  f.gateway.notificationEntries = [{ chargeId }, { chargeId: 'unrelated', referenceConflict: true }]
  f.gateway.failGetBoletoChargeIds.add(chargeId)
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'RETRY',
    reason: 'LOCAL_FAILURE',
  })
  f.gateway.failGetBoletoChargeIds.delete(chargeId)
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'REVIEW',
    reason: 'REFERENCE_CONFLICT',
  })
  expect((await f.payments.findById(view.id))?.status).toBe('PAID')
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('a conflicting parent blocks its children instead of retrying association through a second route', async () => {
  const f = fixture()
  let reads = 0
  f.gateway.observeCreatedSubscription = async () => {
    reads++
    throw new Error('Must not bypass parent conflict')
  }
  f.gateway.getNotification = async () => ({
    chargeIds: ['391'],
    entries: [{ chargeId: '391', subscriptionId: '81' }],
    subscriptions: [{ subscriptionId: '81', referenceConflict: true }],
  })
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'REVIEW',
    reason: 'REFERENCE_CONFLICT',
  })
  expect(reads).toBe(0)
})

test('a provider refund requires its dedicated financial reconciliation instead of silently completing the token', async () => {
  const f = fixture()
  const view = await f.paymentService.execute(f.command)
  const chargeId = (await f.payments.findById(view.id))!.providerPaymentId!
  f.gateway.creationChargeObservations.get(chargeId)!.status = 'REFUNDED'
  f.gateway.notificationChargeIds = [chargeId]
  expect(await f.handler.execute({ token: 'controlled-token' })).toEqual({
    kind: 'REVIEW',
    reason: 'REFUND_REQUIRES_REVIEW',
  })
  expect((await f.payments.findById(view.id))?.status).toBe('PENDING')
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
})
