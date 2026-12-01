import { describe, expect, test } from 'bun:test'
import { RecoverProviderCreationService } from '../../src/application/recover-provider-creation/recover-provider-creation.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import {
  type CreatedChargeObservation,
  type CreatedSubscriptionObservation,
  ProviderCreationEvidenceError,
} from '../../src/domain/ports/provider-creation-observation'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import {
  FakePixGateway,
  InMemoryPaymentRepository,
  InMemorySubscriptionRepository,
} from '../fakes/in-memory'

const methods = ['PIX', 'BOLETO', 'CREDIT_CARD'] as const
async function fixture(method: (typeof methods)[number] = 'CREDIT_CARD', start = true) {
  const payments = new InMemoryPaymentRepository()
  const subscriptions = new InMemorySubscriptionRepository()
  const gateway = new FakePixGateway()
  let now = new Date('2026-11-30T20:00:00.000Z')
  const service = new RecoverProviderCreationService(
    payments,
    subscriptions,
    gateway,
    () => new Date(now),
  )
  let payment = PaymentAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(2700),
    method:
      method === 'PIX'
        ? PaymentMethod.pix()
        : method === 'BOLETO'
          ? PaymentMethod.boleto()
          : PaymentMethod.creditCard({
              token: 'transient-token',
              brand: 'visa',
              last4: '4242',
              installments: 1,
            }),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  payment.prepareProviderCreation('SYNC', 'original-request')
  await payments.save(payment)
  payment = (await payments.findById(payment.id))!
  if (method === 'PIX') {
    // The binding receipt is independent from QR availability; the actual producer reserves this reference before dispatch.
    payment = PaymentAggregate.restore({
      ...payment.toSnapshot(),
      txid: gateway.pixCreationReference(payment.id),
    })
    await payments.save(payment)
    payment = (await payments.findById(payment.id))!
  }
  if (start) {
    payment.startProviderCreation(crypto.randomUUID(), now)
    await payments.save(payment)
    payment = (await payments.findById(payment.id))!
    payment.markProviderCreationUnknown()
    await payments.save(payment)
    payment = (await payments.findById(payment.id))!
  }
  const externalId = method === 'PIX' ? payment.txid! : '391'
  const proof: CreatedChargeObservation = {
    providerPaymentId: externalId,
    localReference: method === 'PIX' ? payment.txid : payment.id,
    method,
    currency: 'BRL',
    amountInCents: 2700n,
    status: 'PAID',
    paidAt: new Date(now),
  }
  gateway.creationChargeObservations.set(externalId, proof)
  const input =
    method === 'PIX'
      ? { kind: 'PIX' as const, txid: externalId }
      : { kind: 'COBRANCAS' as const, chargeId: externalId, localReference: payment.id }
  return {
    payments,
    subscriptions,
    gateway,
    service,
    payment,
    proof,
    input,
    advance: (ms: number) => {
      now = new Date(now.getTime() + ms)
    },
  }
}

describe.each(methods)('creation identity recovery: %s', (method) => {
  test('provider proof binds one identity without declaring payment or repeating creation', async () => {
    const f = await fixture(method)
    expect(await f.service.recoverCharge(f.input)).toEqual({
      kind: 'BOUND',
      sourceId: f.payment.id,
    })
    expect(await f.service.recoverCharge(f.input)).toEqual({
      kind: 'ALREADY_BOUND',
      sourceId: f.payment.id,
    })
    const stored = await f.payments.findById(f.payment.id)
    expect(stored?.providerCreation?.state).toBe('CONFIRMED')
    expect(stored?.status).toBe('PENDING')
    expect(stored?.paidAt).toBeNull()
    expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
    expect(f.gateway.createdCount + f.gateway.boletoCreatedCount + f.gateway.cardCreatedCount).toBe(
      0,
    )
  })

  test('a prepared draft is not evidence that a provider effect was sent', async () => {
    const f = await fixture(method, false)
    let reads = 0
    f.gateway.observeCreatedCharge = async () => {
      reads++
      throw new Error('Must not query an unstarted source')
    }
    expect(await f.service.recoverCharge(f.input)).toEqual({
      kind: 'REVIEW',
      reason: 'CREATION_NOT_STARTED',
    })
    expect(reads).toBe(0)
  })

  test('different IDs, amounts, references and methods never bind the source', async () => {
    const f = await fixture(method)
    const changes: Partial<CreatedChargeObservation>[] = [
      { providerPaymentId: 'another' },
      { localReference: crypto.randomUUID() },
      { localReference: null },
      { amountInCents: 1n },
      { method: null },
      { method: method === 'PIX' ? 'CREDIT_CARD' : 'PIX' },
    ]
    for (const change of changes) {
      f.gateway.creationChargeObservations.set(f.proof.providerPaymentId, { ...f.proof, ...change })
      expect(await f.service.recoverCharge(f.input)).toEqual({
        kind: 'REVIEW',
        reason: 'PROVIDER_MISMATCH',
      })
      expect((await f.payments.findById(f.payment.id))?.providerPaymentId).toBeNull()
    }
  })

  test('expired provider reads do not bind; transient failures remain retryable', async () => {
    const f = await fixture(method)
    f.gateway.observeCreatedCharge = async () => {
      f.advance(15_000)
      return f.proof
    }
    expect(await f.service.recoverCharge(f.input)).toEqual({
      kind: 'REVIEW',
      reason: 'SOURCE_READ_EXPIRED',
    })
    f.gateway.observeCreatedCharge = async () => {
      throw new Error('Controlled unavailable provider')
    }
    await expect(f.service.recoverCharge(f.input)).rejects.toThrow(
      'Controlled unavailable provider',
    )
    f.gateway.observeCreatedCharge = async () => {
      throw new ProviderCreationEvidenceError()
    }
    expect(await f.service.recoverCharge(f.input)).toEqual({
      kind: 'REVIEW',
      reason: 'PROVIDER_EVIDENCE_INVALID',
    })
    expect((await f.payments.findById(f.payment.id))?.providerPaymentId).toBeNull()
  })

  test('a competing completed bind is preserved and repeated reads cannot overwrite it', async () => {
    const f = await fixture(method)
    f.gateway.observeCreatedCharge = async () => {
      const current = await f.payments.findById(f.payment.id)
      if (!current) throw new Error('Missing competing source')
      current.registerProviderCharge({ providerPaymentId: f.proof.providerPaymentId })
      current.markPaid(new Date('2026-11-30T20:00:00.000Z'))
      current.refund({
        providerRefundId: 'controlled-refund',
        refundedAt: new Date('2026-11-30T20:01:00.000Z'),
      })
      await f.payments.save(current)
      return f.proof
    }
    expect(await f.service.recoverCharge(f.input)).toEqual({
      kind: 'ALREADY_BOUND',
      sourceId: f.payment.id,
    })
    expect((await f.payments.findById(f.payment.id))?.status).toBe('REFUNDED')
  })
})

async function subscriptionFixture() {
  const f = await fixture()
  let subscription = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(9700),
    providerPlanId: '3',
    intervalMonths: 1,
    card: { brand: 'visa', last4: '4242' },
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  subscription.prepareProviderCreation('SYNC', 'original-subscription')
  await f.subscriptions.save(subscription)
  subscription = (await f.subscriptions.findById(subscription.id))!
  subscription.startProviderCreation(crypto.randomUUID(), new Date('2026-11-30T20:00:00.000Z'))
  await f.subscriptions.save(subscription)
  const proof: CreatedSubscriptionObservation = {
    providerSubscriptionId: '81',
    localReference: subscription.id,
    currency: 'BRL',
    amountInCents: 9700n,
    method: 'CREDIT_CARD',
    status: 'ACTIVE',
    planId: '3',
    intervalMonths: 1,
    repeats: null,
  }
  f.gateway.creationSubscriptionObservations.set('81', proof)
  return {
    ...f,
    subscription,
    subscriptionProof: proof,
    subscriptionInput: { providerSubscriptionId: '81', localReference: subscription.id },
  }
}

test('an edited provider reference cannot transfer a charge already attached to another local source', async () => {
  const f = await fixture('CREDIT_CARD')
  const other = PaymentAggregate.create({
    consumerId: 'another-consumer',
    amount: Money.fromCents(2700),
    method: PaymentMethod.boleto(),
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  other.registerProviderCharge({ providerPaymentId: f.proof.providerPaymentId })
  await f.payments.save(other)
  expect(await f.service.recoverCharge(f.input)).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_MISMATCH',
  })
  expect((await f.payments.findById(f.payment.id))?.providerPaymentId).toBeNull()
})

test('an edited provider reference cannot transfer a subscription already attached to another source', async () => {
  const f = await subscriptionFixture()
  const other = SubscriptionAggregate.create({
    consumerId: 'another-consumer',
    amount: Money.fromCents(9700),
    providerPlanId: '3',
    intervalMonths: 1,
    card: { brand: 'visa', last4: '4242' },
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  other.registerProviderSubscription('81')
  await f.subscriptions.save(other)
  expect(await f.service.recoverSubscription(f.subscriptionInput)).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_MISMATCH',
  })
  expect((await f.subscriptions.findById(f.subscription.id))?.providerSubscriptionId).toBeNull()
})

test.each([
  'BOLETO',
  'CREDIT_CARD',
] as const)('a notification with no local reference discovers the %s source from actual details, then verifies it freshly', async (method) => {
  const f = await fixture(method)
  let discoveryReads = 0,
    verificationReads = 0
  const discover = f.gateway.observeInvoiceCharge.bind(f.gateway)
  const verify = f.gateway.observeCreatedCharge.bind(f.gateway)
  f.gateway.observeInvoiceCharge = async (id) => {
    discoveryReads++
    return discover(id)
  }
  f.gateway.observeCreatedCharge = async (input) => {
    verificationReads++
    return verify(input)
  }
  expect(await f.service.recoverNotifiedCharge(f.proof.providerPaymentId)).toEqual({
    kind: 'BOUND',
    sourceId: f.payment.id,
  })
  expect(discoveryReads).toBe(1)
  expect(verificationReads).toBe(1)
  expect((await f.payments.findById(f.payment.id))?.status).toBe('PENDING')
  expect(f.gateway.boletoCreatedCount + f.gateway.cardCreatedCount).toBe(0)
})

test('a reference already present in the authenticated token must match the current discovered source', async () => {
  const f = await fixture('BOLETO')
  expect(
    await f.service.recoverNotifiedCharge(f.proof.providerPaymentId, crypto.randomUUID()),
  ).toEqual({ kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' })
  expect((await f.payments.findById(f.payment.id))?.providerPaymentId).toBeNull()
  const s = await subscriptionFixture()
  expect(await s.service.recoverNotifiedSubscription('81', crypto.randomUUID())).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_MISMATCH',
  })
  expect((await s.subscriptions.findById(s.subscription.id))?.providerSubscriptionId).toBeNull()
})

test('charge candidate discovery does not replace its fresh association proof', async () => {
  const f = await fixture('BOLETO')
  const discover = f.gateway.observeInvoiceCharge.bind(f.gateway)
  f.gateway.observeInvoiceCharge = async (id) => {
    const proof = await discover(id)
    f.gateway.creationChargeObservations.set(id, { ...proof, localReference: crypto.randomUUID() })
    return proof
  }
  expect(await f.service.recoverNotifiedCharge(f.proof.providerPaymentId)).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_MISMATCH',
  })
  expect((await f.payments.findById(f.payment.id))?.providerPaymentId).toBeNull()
})

test('missing or non-UUID provider references cannot be guessed from price, plan or payer', async () => {
  for (const reference of [null, 'human-label']) {
    const f = await fixture('BOLETO')
    f.gateway.creationChargeObservations.set(f.proof.providerPaymentId, {
      ...f.proof,
      localReference: reference,
    })
    expect(await f.service.recoverNotifiedCharge(f.proof.providerPaymentId)).toEqual({
      kind: 'REVIEW',
      reason: 'SOURCE_MISSING',
    })
    expect((await f.payments.findById(f.payment.id))?.providerPaymentId).toBeNull()
  }
})

test('known charge identity is recognized without creating or observing another resource', async () => {
  const f = await fixture('BOLETO')
  await f.service.recoverCharge(f.input)
  f.gateway.observeInvoiceCharge = async () => {
    throw new Error('Must not read a known identity for discovery')
  }
  expect(await f.service.recoverNotifiedCharge(f.proof.providerPaymentId)).toEqual({
    kind: 'ALREADY_BOUND',
    sourceId: f.payment.id,
  })
  expect((await f.payments.findById(f.payment.id))?.status).toBe('PENDING')
})

test('candidate discovery distinguishes invalid provider evidence from an unavailable source', async () => {
  const f = await fixture('BOLETO')
  f.gateway.observeInvoiceCharge = async () => {
    throw new ProviderCreationEvidenceError()
  }
  expect(await f.service.recoverNotifiedCharge(f.proof.providerPaymentId)).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_EVIDENCE_INVALID',
  })
  const unavailable = new Error('Controlled unavailable source')
  f.gateway.observeInvoiceCharge = async () => {
    throw unavailable
  }
  await expect(f.service.recoverNotifiedCharge(f.proof.providerPaymentId)).rejects.toBe(unavailable)
})

test('subscription-only notification discovers its source but cannot activate it or count money', async () => {
  const f = await subscriptionFixture()
  let reads = 0
  const observe = f.gateway.observeCreatedSubscription.bind(f.gateway)
  f.gateway.observeCreatedSubscription = async (id) => {
    reads++
    return observe(id)
  }
  expect(await f.service.recoverNotifiedSubscription('81')).toEqual({
    kind: 'BOUND',
    sourceId: f.subscription.id,
  })
  expect(reads).toBe(2)
  expect((await f.subscriptions.findById(f.subscription.id))?.status).toBe('PENDING')
  expect((await f.subscriptions.findById(f.subscription.id))?.cyclesCompleted).toBe(0)
  expect(f.gateway.subscriptionCreatedCount).toBe(0)
})

test('subscription candidate discovery does not authorize a later divergent plan', async () => {
  const f = await subscriptionFixture()
  let reads = 0
  const observe = f.gateway.observeCreatedSubscription.bind(f.gateway)
  f.gateway.observeCreatedSubscription = async (id) => {
    const proof = await observe(id)
    return ++reads === 1 ? proof : { ...proof, planId: 'another-plan' }
  }
  expect(await f.service.recoverNotifiedSubscription('81')).toEqual({
    kind: 'REVIEW',
    reason: 'PROVIDER_MISMATCH',
  })
  expect((await f.subscriptions.findById(f.subscription.id))?.providerSubscriptionId).toBeNull()
})

test('subscription recovery binds its original plan without activating or counting paid cycles', async () => {
  const f = await subscriptionFixture()
  expect(await f.service.recoverSubscription(f.subscriptionInput)).toEqual({
    kind: 'BOUND',
    sourceId: f.subscription.id,
  })
  const actual = await f.subscriptions.findById(f.subscription.id)
  expect(actual?.providerSubscriptionId).toBe('81')
  expect(actual?.status).toBe('PENDING')
  expect(actual?.cyclesCompleted).toBe(0)
  expect(
    f.subscriptions.outbox.filter(
      (event) =>
        event.eventName === 'subscription.activated' ||
        event.eventName === 'subscription.charge_paid',
    ),
  ).toHaveLength(0)
  expect(f.gateway.subscriptionCreatedCount).toBe(0)
})

test('subscription recovery rejects a foreign plan, price, reference or cadence', async () => {
  const f = await subscriptionFixture()
  const changes: Partial<CreatedSubscriptionObservation>[] = [
    { providerSubscriptionId: '82' },
    { localReference: crypto.randomUUID() },
    { localReference: null },
    { amountInCents: 1n },
    { planId: '4' },
    { intervalMonths: 12 },
    { repeats: 3 },
    { method: null },
  ]
  for (const change of changes) {
    f.gateway.creationSubscriptionObservations.set('81', { ...f.subscriptionProof, ...change })
    expect(await f.service.recoverSubscription(f.subscriptionInput)).toEqual({
      kind: 'REVIEW',
      reason: 'PROVIDER_MISMATCH',
    })
    expect((await f.subscriptions.findById(f.subscription.id))?.providerSubscriptionId).toBeNull()
  }
})
