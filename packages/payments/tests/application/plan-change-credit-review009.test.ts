import { describe, expect, test } from 'bun:test'
import { DomainError } from '@sistemazero/core/errors'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { PlanChangeCreditService } from '../../src/application/create-subscription/plan-change-credit.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { toPaymentView } from '../../src/application/mappers/payment-view'
import { paymentWasNotCreated } from '../../src/application/payment-creation-outcome'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { buildCyclePayment } from '../../src/application/subscription/cycle-payment'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { Customer } from '../../src/domain/value-objects/customer'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { EfiGatewayError } from '../../src/infrastructure/gateways/efi/efi.errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

function gate() {
  let release = () => {}
  const reached = new Promise<void>((resolve) => {
    release = resolve
  })
  return { reached, release: () => release() }
}

async function fixture() {
  const payments = new InMemoryPaymentRepository()
  const subscriptions = new InMemorySubscriptionRepository(payments)
  const gateway = new FakePixGateway()
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
  )
  const setup = new FirstChargeSetupService(subscriptions, payments, gateway, cycles, silentLogger)
  const service = new CreateSubscriptionService(
    subscriptions,
    payments,
    new InMemorySubscriptionPlanRegistry(),
    gateway,
    new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
    setup,
  )
  const credits = new PlanChangeCreditService(payments, subscriptions, gateway)
  const refund = new RefundPaymentService(payments, gateway, silentLogger, undefined, credits)
  const accountId = crypto.randomUUID()
  const sourceLeadId = crypto.randomUUID()
  const targetLeadId = crypto.randomUUID()
  const changeId = crypto.randomUUID()
  const customer = {
    name: 'Teste',
    email: 'teste@example.test',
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
  const sourceSub = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(6990),
    intervalMonths: 1,
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'old-plan',
    idempotencyKey: IdempotencyKey.create(`source-${crypto.randomUUID()}`),
    customer: Customer.create(customer),
    metadata: { accountUserId: accountId, leadId: sourceLeadId },
  })
  sourceSub.registerProviderSubscription('old-provider-subscription')
  sourceSub.activate()
  await subscriptions.save(sourceSub)
  const startsAt = new Date(`${saoPauloDayKey()}T03:00:00.000Z`)
  const endsAt = new Date(startsAt.getTime() + 30 * 86_400_000)
  const source = buildCyclePayment({
    subscription: sourceSub,
    chargeId: '391',
    status: 'PAID',
    cycleAccess: {
      version: 1,
      kind: 'VERIFIED_PERIOD',
      period: { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() },
    },
  })
  await payments.save(source)
  const command = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'frozen-upgrade',
    amountInCents: 9700,
    firstChargeAmountInCents: 2710,
    intervalMonths: 1,
    card: { token: 'token', brand: 'visa', last4: '4242' },
    customer,
    metadata: { accountUserId: accountId, leadId: targetLeadId, planChangeId: changeId },
    planChangeCredit: {
      sourcePaymentId: source.id,
      changeId,
      accountId,
      accountEmail: customer.email,
      targetLeadId,
      creditCents: 6990,
    },
  }
  return { payments, subscriptions, gateway, service, setup, refund, credits, source, command }
}

describe('review009-credit: a captura não financia estorno e troca simultaneamente', () => {
  test.each([
    'new',
    'reserved',
    'executing',
  ] as const)('a source under financial review cannot authorize fresh credit execution: %s', async (state) => {
    const f = await fixture()
    let claim = state === 'new' ? null : await f.credits.reserve(f.command)
    if (state === 'executing' && claim) claim = await f.credits.start(claim)
    const source = await f.payments.findById(f.source.id)
    if (!source) throw new Error('Expected source')
    source.recordProviderFinancialReview({
      observation: {
        providerPaymentId: '391',
        localReference: null,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: 6990n,
        status: 'PAID',
        paidAt: null,
        reviewReason: 'CONTESTED',
      },
      observedAt: new Date(),
    })
    await f.payments.save(source)
    if (state === 'new') {
      await expect(f.credits.reserve(f.command)).rejects.toMatchObject({
        code: 'CREDIT_SOURCE_BUSY',
      })
      expect((await f.payments.findById(source.id))?.planChangeCredit).toBeNull()
    } else {
      if (!claim) throw new Error('Expected owned claim')
      if (state === 'reserved') expect(await f.credits.start(claim)).toBeNull()
      else
        await expect(f.credits.assertExecuting(claim)).rejects.toMatchObject({
          code: 'CREDIT_SOURCE_BUSY',
        })
      expect((await f.payments.findById(source.id))?.planChangeCredit?.state).toBe(
        state === 'reserved' ? 'RESERVED' : 'EXECUTING',
      )
    }
    expect(f.gateway.preparationCount + f.gateway.activationCount).toBe(0)
  })

  test('a historical REFUNDED target plus current original card total cannot release applied source credit', async () => {
    const f = await fixture(),
      view = await f.service.execute(f.command)
    if (!view.firstPayment) throw new Error('Expected target cash')
    const cash = await f.payments.findById(view.firstPayment.id),
      target = await f.subscriptions.findById(view.id)
    if (!cash || !target?.providerSubscriptionId) throw new Error('Expected historical target')
    // Historical fixture only, with no claim that the legacy REFUNDED status proves full native cash.
    cash.refund({ refundedAt: new Date(), providerRefundId: cash.providerPaymentId ?? undefined })
    await f.payments.save(cash)
    await f.gateway.cancelSubscription(target.providerSubscriptionId)
    target.cancel()
    await f.subscriptions.save(target)
    f.gateway.cardStatus = 'REFUNDED'
    await expect(f.refund.execute(f.source.id)).rejects.toMatchObject({ code: 'CREDIT_IN_USE' })
    expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('APPLIED')
    expect(f.gateway.refundedCard).toHaveLength(0)
  })

  test('a source warning during an already authorized effect retains the actual target payment and applied credit', async () => {
    const f = await fixture(),
      activate = f.gateway.activateCardSubscription.bind(f.gateway)
    f.gateway.activateCardSubscription = async (...args) => {
      const result = await activate(...args),
        source = await f.payments.findById(f.source.id)
      if (!source) throw new Error('Expected source of the authorized effect')
      source.recordProviderFinancialReview({
        observation: {
          providerPaymentId: '391',
          localReference: null,
          method: 'CREDIT_CARD',
          currency: 'BRL',
          amountInCents: 6990n,
          status: 'PAID',
          paidAt: null,
          reviewReason: 'CONTESTED',
        },
        observedAt: new Date(),
      })
      await f.payments.save(source)
      return result
    }
    const view = await f.service.execute(f.command)
    if (!view.firstPayment) throw new Error('Expected actual target capture')
    expect((await f.payments.findById(view.firstPayment.id))?.status).toBe('PAID')
    expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('APPLIED')
    expect((await f.payments.findById(f.source.id))?.providerFinancialReviewPending).toBe(true)
    await f.service.execute(f.command)
    expect(f.gateway.activationCount).toBe(1)
    expect(f.gateway.refundedCard).toHaveLength(0)
  })

  test('a late target payment during the reversal GET prevents releasing its original credit', async () => {
    const f = await fixture()
    f.gateway.firstChargeStatus = 'PENDING'
    f.gateway.cardStatus = 'PENDING'
    f.gateway.firstChargeId = '492'
    const view = await f.service.execute(f.command)
    if (!view.firstPayment) throw new Error('Expected pending target cash')
    const cash = await f.payments.findById(view.firstPayment.id),
      target = await f.subscriptions.findById(view.id)
    if (!cash || !target?.providerSubscriptionId) throw new Error('Expected target')
    cash.markFailed('controlled initial failure')
    await f.payments.save(cash)
    await f.gateway.cancelSubscription(target.providerSubscriptionId)
    target.cancel()
    await f.subscriptions.save(target)
    f.gateway.observeCreatedSubscription = async (id) => ({
      providerSubscriptionId: id,
      localReference: target.id,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: target.amount.amountInCents,
      status: 'CANCELED',
      planId: target.providerPlanId ?? '',
      intervalMonths: target.intervalMonths,
      repeats: null,
    })
    f.gateway.observeCreatedCharge = async ({ id }) => {
      const changed = await f.payments.findById(cash.id)
      if (!changed) throw new Error('Expected late financial capture')
      if (!changed.subscriptionId || !changed.providerPaymentId)
        throw new Error('Expected owned cycle')
      changed.confirmSubscriptionChargePaid({
        subscriptionId: changed.subscriptionId,
        provider: changed.provider,
        providerPaymentId: changed.providerPaymentId,
        amount: changed.amount,
        paidAt: new Date(),
      })
      await f.payments.save(changed)
      return {
        providerPaymentId: id,
        localReference: target.id,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: 2710n,
        status: 'FAILED',
        paidAt: null,
      }
    }
    const source = await f.payments.findById(f.source.id)
    if (!source) throw new Error('Expected original source')
    const credits = new PlanChangeCreditService(
      f.payments,
      f.subscriptions,
      f.gateway,
      () => new Date(Date.now() + 180_000),
    )
    expect(await credits.releaseIfReverted(source)).toBe(false)
    expect(source.planChangeCredit?.state).toBe('UNKNOWN')
    expect((await f.payments.findById(cash.id))?.status).toBe('PAID')
  })
  test.each([
    true,
    false,
  ])('new credit contract preserves its activation reservation while qualifying the actual payment date (missing=%s)', async (missing) => {
    const f = await fixture()
    const actualDate = new Date('2026-11-20T12:00:00.000Z')
    const observe = f.gateway.observeCreatedCharge.bind(f.gateway)
    f.gateway.observeCreatedCharge = async (input) => ({
      ...(await observe(input)),
      paidAt: missing ? null : actualDate,
    })
    const before = f.payments.outbox.filter((event) => event.eventName === 'payment.paid').length
    const view = await f.service.execute({
      ...f.command,
      metadata: {
        ...f.command.metadata,
        purchaseContractId: crypto.randomUUID(),
        purchaseContractHash: 'a'.repeat(64),
      },
    })
    const child = await f.payments.findById(view.firstPayment!.id)
    expect(child?.status).toBe(missing ? 'PENDING' : 'PAID')
    expect(child?.paidAt).toEqual(missing ? null : actualDate)
    expect((await f.subscriptions.findById(view.id))?.cyclesCompleted).toBe(missing ? 0 : 1)
    expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe(
      missing ? 'UNKNOWN' : 'APPLIED',
    )
    await f.setup.resume(view.id)
    expect(f.gateway.activationCount).toBe(1)
    expect(f.gateway.preparationCount).toBe(1)
    expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(
      before + (missing ? 0 : 1),
    )
  })
  test('review009-credit: refund UNKNOWN venceu o CAS; assinatura com crédito não chega ao provedor', async () => {
    const f = await fixture()
    f.gateway.failRefund = true
    await f.refund.execute(f.source.id).catch(() => null)
    expect((await f.payments.findById(f.source.id))?.refundOperation?.state).toBe('UNKNOWN')
    f.gateway.failRefund = false
    await f.service.execute(f.command).catch(() => null)
    expect(f.gateway.preparationCount).toBe(0)
    expect(f.gateway.activationCount).toBe(0)
  })

  test('review009-credit: crédito aplicado venceu; refund integral da origem não chama o provedor', async () => {
    const f = await fixture()
    await f.service.execute(f.command)
    await f.refund.execute(f.source.id).catch(() => null)
    expect(f.gateway.refundedCard).toHaveLength(0)
    expect((await f.payments.findById(f.source.id))?.status).toBe('PAID')
  })

  test('review009-credit: segundo pedido lê depois da reserva enquanto target está em voo', async () => {
    const f = await fixture()
    const entered = gate()
    const finish = gate()
    const activate = f.gateway.activateCardSubscription.bind(f.gateway)
    f.gateway.activateCardSubscription = async (...args) => {
      entered.release()
      await finish.reached
      return activate(...args)
    }
    const target = f.service.execute(f.command).catch(() => null)
    await entered.reached
    try {
      await f.refund.execute(f.source.id).catch(() => null)
      expect(f.gateway.refundedCard).toHaveLength(0)
    } finally {
      finish.release()
      await target
    }
  })
})

describe('review011: conservação e recuperação da captura de origem', () => {
  test('reserva sem efeito é preemptível; executor antigo não prepara nem ativa após pedido de refund', async () => {
    const f = await fixture()
    const entered = gate(),
      finish = gate()
    const create = f.gateway.createPlan.bind(f.gateway)
    f.gateway.createPlan = async (...args) => {
      entered.release()
      await finish.reached
      return create(...args)
    }
    const target = f.service.execute(f.command).catch(() => null)
    await entered.reached
    try {
      await f.refund.execute(f.source.id)
      expect((await f.payments.findById(f.source.id))?.status).toBe('PAID')
      expect((await f.payments.findById(f.source.id))?.refundOperation?.state).toBe('UNKNOWN')
    } finally {
      finish.release()
      await target
    }
    expect(f.gateway.preparationCount).toBe(0)
    expect(f.gateway.activationCount).toBe(0)
    const claim = (await f.payments.findById(f.source.id))?.planChangeCredit
    if (!claim) throw new Error('Expected preempted claim')
    const draft = await f.subscriptions.findById(claim.targetSubscriptionId)
    expect(draft?.status).toBe('CANCELED')
    expect(draft?.providerSubscriptionId).toBeNull()
    expect(draft?.cancellationRecord?.origin).toBe('CONSUMER')
  })

  test('crash antes de preparar deixa destino estável e reserva; retry não reenvia POST desconhecido', async () => {
    const f = await fixture()
    f.gateway.prepareCardSubscription = async () => {
      throw new Error('crash before response')
    }
    await f.service.execute(f.command).catch(() => null)
    const before = (await f.payments.findById(f.source.id))?.planChangeCredit
    expect(before?.state).toBe('UNKNOWN')
    const retry = new CreateSubscriptionService(
      f.subscriptions,
      f.payments,
      new InMemorySubscriptionPlanRegistry(),
      f.gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
      new FirstChargeSetupService(
        f.subscriptions,
        f.payments,
        f.gateway,
        new HandleSubscriptionNotificationService(
          f.subscriptions,
          f.payments,
          f.gateway,
          new InMemoryWebhookInbox(),
          silentLogger,
        ),
        silentLogger,
      ),
    )
    await retry.execute(f.command).catch(() => null)
    await f.refund.execute(f.source.id).catch(() => null)
    expect((await f.payments.findById(f.source.id))?.planChangeCredit?.targetSubscriptionId).toBe(
      before?.targetSubscriptionId,
    )
    expect(f.gateway.activationCount).toBe(0)
    expect(f.gateway.refundedCard).toHaveLength(0)
  })

  test('reserva idêntica conserva valor congelado no dia seguinte; outra tentativa não toma sua fonte', async () => {
    const f = await fixture()
    const claim = await f.credits.reserve(f.command)
    const tomorrow = new PlanChangeCreditService(
      f.payments,
      f.subscriptions,
      f.gateway,
      () => new Date(Date.now() + 86_400_000),
    )
    expect((await tomorrow.reserve(f.command))?.targetSubscriptionId).toBe(
      claim?.targetSubscriptionId,
    )
    await expect(
      tomorrow.reserve({ ...f.command, idempotencyKey: crypto.randomUUID() }),
    ).rejects.toThrow()
    expect(f.gateway.activationCount).toBe(0)
  })

  for (const mismatch of ['account', 'consumer', 'amount', 'source'] as const) {
    test(`fonte vinculada: ${mismatch} divergente é rejeitado sem preparar cartão`, async () => {
      const f = await fixture()
      const input = {
        ...f.command,
        metadata: { ...f.command.metadata },
        planChangeCredit: { ...f.command.planChangeCredit },
      }
      if (mismatch === 'account') {
        const other = crypto.randomUUID()
        input.planChangeCredit.accountId = other
        input.metadata.accountUserId = other
      }
      if (mismatch === 'consumer') input.consumerId = 'other'
      if (mismatch === 'amount') {
        input.planChangeCredit.creditCents--
        input.firstChargeAmountInCents++
      }
      if (mismatch === 'source') input.planChangeCredit.sourcePaymentId = crypto.randomUUID()
      await expect(f.service.execute(input)).rejects.toThrow()
      expect(f.gateway.preparationCount).toBe(0)
      expect(f.gateway.activationCount).toBe(0)
    })
  }

  test('pedido de refund sem prova integral do destino não libera crédito da origem, mesmo após cancelamento', async () => {
    const f = await fixture()
    const view = await f.service.execute(f.command)
    if (!view.firstPayment) throw new Error('Expected cash capture')
    await f.refund.execute(view.firstPayment.id)
    await f.refund.execute(f.source.id).catch(() => null)
    expect(f.gateway.refundedCard).toHaveLength(1)
    const target = await f.subscriptions.findById(view.id)
    if (!target?.providerSubscriptionId) throw new Error('Expected subscription')
    await f.gateway.cancelSubscription(target.providerSubscriptionId)
    target.cancel()
    await f.subscriptions.save(target)
    await expect(f.refund.execute(f.source.id)).rejects.toMatchObject({ code: 'CREDIT_IN_USE' })
    expect(f.gateway.refundedCard).toHaveLength(1)
    expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('APPLIED')
    expect((await f.payments.findById(f.source.id))?.status).toBe('PAID')
  })

  test('metadata reservada não pode ser injetada pelo consumidor e não vaza na view pública', async () => {
    const f = await fixture()
    for (const key of ['planChangeCredit', 'planChangeCreditHistory', 'planChangeCreditSource']) {
      await expect(
        f.service.execute({ ...f.command, metadata: { ...f.command.metadata, [key]: {} } }),
      ).rejects.toThrow()
    }
    await f.credits.reserve(f.command)
    const source = await f.payments.findById(f.source.id)
    if (!source) throw new Error('Expected source')
    expect(toPaymentView(source).metadata.planChangeCredit).toBeUndefined()
    expect(toPaymentView(source).metadata.accountUserId).toBe(f.command.planChangeCredit.accountId)
    expect(f.gateway.activationCount).toBe(0)
  })
})

test('review011: e-mail do pagador editável não prova titularidade de captura legada sem accountUserId', async () => {
  const f = await fixture()
  const snapshot = (await f.payments.findById(f.source.id))?.toSnapshot()
  if (!snapshot) throw new Error('Expected source')
  delete snapshot.metadata.accountUserId
  await f.payments.save(PaymentAggregate.restore(snapshot))
  const otherAccount = crypto.randomUUID()
  await expect(
    f.service.execute({
      ...f.command,
      metadata: { ...f.command.metadata, accountUserId: otherAccount },
      planChangeCredit: {
        ...f.command.planChangeCredit,
        accountId: otherAccount,
        accountEmail: 'other@example.test',
      },
    }),
  ).rejects.toThrow()
  expect(f.gateway.preparationCount).toBe(0)
})

test('review011: reserva persistida malformada nunca equivale a fonte livre', async () => {
  const f = await fixture()
  await f.credits.reserve(f.command)
  const source = await f.payments.findById(f.source.id)
  if (!source?.planChangeCredit) throw new Error('Expected source claim')
  expect(() =>
    PaymentAggregate.restore({
      ...source.toSnapshot(),
      metadata: {
        ...source.metadata,
        planChangeCredit: { ...source.planChangeCredit, state: 'RELEASED', releaseReason: null },
      },
    }),
  ).toThrow()
})

for (const action of ['start', 'release', 'observe'] as const) {
  test(`review011-generation: executor C1 não pode ${action} a nova reserva C2 do mesmo comando`, async () => {
    const f = await fixture()
    const first = await f.credits.reserve(f.command)
    if (!first) throw new Error('Expected claim C1')
    await f.credits.releaseUnstarted(first)
    const second = await f.credits.reserve(f.command)
    if (!second) throw new Error('Expected claim C2')
    expect(second.targetSubscriptionId).not.toBe(first.targetSubscriptionId)
    if (action === 'start') expect(await f.credits.start(first)).toBeNull()
    if (action === 'release') await f.credits.releaseUnstarted(first)
    if (action === 'observe') {
      const started = await f.credits.start(second)
      if (!started) throw new Error('Expected C2 executor')
      await f.credits.observe(first, false, null)
      expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('EXECUTING')
    } else
      expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('RESERVED')
    expect((await f.payments.findById(f.source.id))?.planChangeCredit?.targetSubscriptionId).toBe(
      second.targetSubscriptionId,
    )
  })
}

test('review011: retomada automática de primeira cobrança sem fonte vinculada falha antes do provedor', async () => {
  const f = await fixture()
  const target = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(9700),
    firstChargeAmountInCents: 2710,
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'plan',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
    metadata: { ...f.command.metadata },
  })
  target.registerProviderSubscription('missing-funding-source')
  target.registerFirstCharge('missing-funding-capture')
  await f.subscriptions.save(target)
  let consulted = 0
  const get = f.gateway.getSubscription.bind(f.gateway)
  f.gateway.getSubscription = async (...args) => {
    consulted++
    return get(...args)
  }
  await expect(f.setup.resume(target.id)).rejects.toThrow()
  expect(consulted).toBe(0)
  expect(f.gateway.activationCount).toBe(0)
})

test('review011-start-race: perdedor do CAS de execução não anuncia ausência de efeito do outro executor', async () => {
  const f = await fixture()
  const save = f.payments.save.bind(f.payments)
  let claimed = false
  f.payments.save = async (payment) => {
    const claim = payment.planChangeCredit
    if (!claimed && payment.id === f.source.id && claim?.state === 'EXECUTING') {
      claimed = true
      await f.credits.start(claim)
    }
    await save(payment)
  }
  let failure: unknown
  try {
    await f.service.execute(f.command)
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(DomainError)
  if (!(failure instanceof DomainError)) throw new Error('Expected domain conflict')
  expect(paymentWasNotCreated(failure)).toBe(false)
  const currentClaim = (await f.payments.findById(f.source.id))?.planChangeCredit
  if (!currentClaim) throw new Error('Expected winner claim')
  expect((await f.subscriptions.findById(currentClaim.targetSubscriptionId))?.status).toBe(
    'PENDING',
  )
  expect(currentClaim.state).toBe('EXECUTING')
  expect(f.gateway.activationCount).toBe(0)
})

test('review011: worker retoma fechamento local após crash; histórico C1 não altera reserva C2', async () => {
  const f = await fixture()
  const first = await f.credits.reserve(f.command)
  if (!first) throw new Error('Reserva C1 esperada')
  const draft = SubscriptionAggregate.create({
    id: first.targetSubscriptionId,
    consumerId: 'funnel',
    amount: Money.fromCents(9700),
    firstChargeAmountInCents: 2710,
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'plan',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create(f.command.idempotencyKey),
    metadata: { ...f.command.metadata, planChangeCreditSource: f.source.id },
  })
  await f.subscriptions.save(draft)
  await f.credits.releaseUnstarted(first)
  const second = await f.credits.reserve(f.command)
  await f.setup.resume(draft.id)
  expect((await f.subscriptions.findById(draft.id))?.status).toBe('CANCELED')
  expect((await f.subscriptions.findById(draft.id))?.cancellationRecord?.origin).toBe('CONSUMER')
  expect((await f.payments.findById(f.source.id))?.planChangeCredit?.targetSubscriptionId).toBe(
    second?.targetSubscriptionId,
  )
  expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('RESERVED')
  expect(f.gateway.preparationCount).toBe(0)
  expect(f.gateway.activationCount).toBe(0)
})

test('review011-before-start-race: erro Efí real anterior a start mantém resposta incerta se C2 executou', async () => {
  const f = await fixture()
  f.gateway.createPlan = async () => {
    const first = (await f.payments.findById(f.source.id))?.planChangeCredit
    if (!first) throw new Error('Reserva C1 esperada')
    await f.credits.releaseUnstarted(first)
    const second = await f.credits.reserve(f.command)
    if (!second) throw new Error('Reserva C2 esperada')
    await f.credits.start(second)
    throw new EfiGatewayError('Falha de infraestrutura anterior ao start do executor C1')
  }
  let failure: unknown
  try {
    await f.service.execute(f.command)
  } catch (error) {
    failure = error
  }
  if (!(failure instanceof EfiGatewayError)) throw new Error('Erro de infraestrutura Efí esperado')
  const response = buildErrorResponse({ error: failure, code: 'UNKNOWN', logger: silentLogger })
  expect(response.body.paymentCreation).toBeUndefined()
  expect((await f.payments.findById(f.source.id))?.planChangeCredit?.state).toBe('EXECUTING')
})
