import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CourseCreditService } from '../../src/application/course-credit/course-credit.service'
import { CourseCreditFirstChargeGuard } from '../../src/application/create-subscription/course-credit-first-charge'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import {
  COURSE_CREDIT_CHARGE_AUTHORITY_MS,
  CourseCreditConflictError,
  CourseCreditReleasePendingError,
  courseCreditAuthorizesCharge,
} from '../../src/domain/payment/course-credit-claim'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { RefundOperationState } from '../../src/domain/payment/refund-operation'
import { ValidationError } from '../../src/domain/shared/errors'
import type { Currency } from '../../src/domain/value-objects/money'
import {
  FakePixGateway,
  InMemoryCourseCreditLookup,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

const consumer = 'funnel'

/**
 * Proposta Família: no mensal, o crédito do curso reduz só a primeira cobrança da base (R$ 297 −
 * R$ 197 = R$ 100); as seguintes cobram R$ 297. O Payments só aceita a redução com a reserva do
 * crédito iniciada para o mesmo pedido, a mesma cobrança e o valor exato.
 */
async function fixture(consumer = 'funnel') {
  const payments = new InMemoryPaymentRepository()
  const subscriptions = new InMemorySubscriptionRepository()
  const gateway = new FakePixGateway()
  const lookup = new InMemoryCourseCreditLookup(payments)
  let now = new Date()
  const clock = () => now
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
  )
  const setup = new FirstChargeSetupService(subscriptions, payments, gateway, cycles, silentLogger)
  const create = new CreateSubscriptionService(
    subscriptions,
    payments,
    new InMemorySubscriptionPlanRegistry(),
    gateway,
    new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
    setup,
    undefined,
    new CourseCreditFirstChargeGuard(payments, lookup, clock),
  )
  const credits = new CourseCreditService(payments, lookup, subscriptions, clock)

  const owner = randomUUID()
  const course = PaymentAggregate.restore({
    id: randomUUID(),
    version: 1,
    cycleAccess: null,
    periodConfirmation: null,
    priorFailureReason: null,
    priorFailedAt: null,
    consumerId: consumer,
    amountInCents: 19700n,
    currency: 'BRL' as Currency,
    methodType: 'PIX',
    card: null,
    status: 'PAID',
    provider: 'EFI',
    idempotencyKey: `curso-${randomUUID()}`,
    providerPaymentId: 'curso-1',
    txid: `txid${randomUUID().replaceAll('-', '')}`.slice(0, 35),
    pixQrCode: { copiaECola: 'x' },
    boleto: null,
    boletoRequest: null,
    customer: null,
    description: null,
    metadata: { accountUserId: owner },
    failureReason: null,
    subscriptionId: null,
    createdAt: now,
    updatedAt: now,
    paidAt: now,
    expiresAt: null,
  })
  await payments.save(course)
  const orderId = randomUUID()
  const chargeId = randomUUID()
  const key = `family-order:${orderId}:subscription:base`
  const { claim } = await credits.reserve(consumer, {
    operationId: randomUUID(),
    orderId,
    familyId: randomUUID(),
    sourcePaymentId: course.id,
    buyerAccountId: owner,
    amountCents: 19700,
  })
  const command = {
    consumerId: consumer,
    idempotencyKey: key,
    requestHash: 'pedido-da-familia',
    amountInCents: 29700,
    firstChargeAmountInCents: 10000,
    courseCreditId: claim.id,
    intervalMonths: 1,
    description: 'Sistema Zero — plano da família',
    card: { token: 'token-de-uso-unico', brand: 'visa', last4: '4242' },
    metadata: { familyOrderId: orderId, chargeId },
    customer: {
      name: 'Adulta Responsável',
      email: 'familia@example.test',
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
  return {
    payments,
    subscriptions,
    gateway,
    create,
    credits,
    claim,
    command,
    orderId,
    chargeId,
    key,
    start: () => credits.start(consumer, claim.id, [{ idempotencyKey: key, chargeId }]),
    advance(ms: number) {
      now = new Date(now.getTime() + ms)
    },
  }
}

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => error,
  )
}

/** Fato persistido na fronteira de leitura; não simula um bypass do endpoint de estorno. */
async function persistSourceRefund(
  f: Awaited<ReturnType<typeof fixture>>,
  state: 'REFUNDED' | Exclude<RefundOperationState, 'SUCCEEDED'>,
) {
  const source = await f.payments.findById(f.claim.sourcePaymentId)
  if (!source) throw new Error('Fonte do crédito ausente.')
  if (state === 'REFUNDED') {
    source.refund()
    await f.payments.save(source)
  } else {
    const snapshot = source.toSnapshot()
    const { courseCredit, ...metadata } = snapshot.metadata
    const refundSource = PaymentAggregate.restore({ ...snapshot, metadata })
    const operation = refundSource.requestRefund(snapshot.updatedAt)
    if (!operation) throw new Error('Operação de estorno ausente.')
    if (state !== 'EXECUTING')
      refundSource.observeRefund(operation.executionId, state, state, snapshot.updatedAt)
    await f.payments.save(
      PaymentAggregate.restore({
        ...snapshot,
        metadata: { ...refundSource.metadata, courseCredit },
      }),
    )
  }
}

describe('crédito do curso na primeira cobrança do plano mensal (proposta Família)', () => {
  test('crédito usa o consumidor financeiro da reserva, inclusive o Gateway re-assinante', async () => {
    for (const owner of ['gateway', 'billing-owner-qa']) {
      const f = await fixture(owner)
      await f.start()
      const view = await f.create.execute(f.command)
      expect(view.consumerId).toBe(owner)
      expect(view.firstPayment?.status).toBe('PAID')
      expect((await f.payments.findById(view.firstPayment!.id))?.consumerId).toBe(owner)
      expect(f.gateway.preparationCount).toBe(1)
      expect(f.gateway.activationCount).toBe(1)
      expect((await f.credits.apply(owner, f.claim.id, false)).state).toBe('APPLIED')
      expect((await f.create.execute(f.command)).id).toBe(view.id)
      expect(f.gateway.preparationCount).toBe(1)
    }
  })

  test('fonte estornada não autoriza nova primeira cobrança reduzida', async () => {
    const f = await fixture()
    await f.start()
    const source = await f.payments.findById(f.claim.sourcePaymentId)
    if (!source) throw new Error('Fonte do crédito ausente.')
    // O fluxo normal já recusa estornar EXECUTING. Este teste qualifica a leitura do fato.
    expect(() => source.requestRefund(new Date())).toThrow()
    await persistSourceRefund(f, 'REFUNDED')
    expect((await f.payments.findById(source.id))?.status).toBe('REFUNDED')
    expect(await failure(f.create.execute(f.command))).toBeInstanceOf(CourseCreditConflictError)
    expect(f.gateway.planCreatedCount).toBe(0)
    expect(f.gateway.preparationCount).toBe(0)
    expect(f.gateway.activationCount).toBe(0)
    expect(await f.subscriptions.findByIdempotencyKey(consumer, f.key)).toBeNull()
  })

  test('estorno em execução, pendente ou incerto impede novo efeito; recusa comprovada permite', async () => {
    for (const state of ['EXECUTING', 'PENDING', 'UNKNOWN'] as const) {
      const f = await fixture()
      await f.start()
      await persistSourceRefund(f, state)
      expect((await f.payments.findById(f.claim.sourcePaymentId))?.status).toBe('PAID')
      expect((await f.payments.findById(f.claim.sourcePaymentId))?.refundOperation?.state).toBe(
        state,
      )
      expect(await failure(f.create.execute(f.command))).toBeInstanceOf(CourseCreditConflictError)
      expect(f.gateway.preparationCount).toBe(0)
      expect(f.gateway.activationCount).toBe(0)
      expect((await f.payments.findById(f.claim.sourcePaymentId))?.courseCredit?.state).toBe(
        'EXECUTING',
      )
    }
    const rejected = await fixture()
    await rejected.start()
    await persistSourceRefund(rejected, 'REJECTED')
    expect((await rejected.create.execute(rejected.command)).firstPayment?.status).toBe('PAID')
    expect(rejected.gateway.preparationCount).toBe(1)
    expect(rejected.gateway.activationCount).toBe(1)
  })

  test.each([
    'prepare',
    'activate',
  ] as const)('reconfere a fonte antes de %s sem devolver a reserva incerta', async (phase) => {
    for (const state of ['REFUNDED', 'EXECUTING', 'PENDING', 'UNKNOWN'] as const) {
      const f = await fixture()
      await f.start()
      if (phase === 'prepare') {
        const createPlan = f.gateway.createPlan.bind(f.gateway)
        f.gateway.createPlan = async (input) => {
          const result = await createPlan(input)
          await persistSourceRefund(f, state)
          return result
        }
      } else {
        const prepare = f.gateway.prepareCardSubscription.bind(f.gateway)
        f.gateway.prepareCardSubscription = async (input) => {
          const result = await prepare(input)
          await persistSourceRefund(f, state)
          return result
        }
      }
      await failure(f.create.execute(f.command))
      expect(f.gateway.preparationCount).toBe(phase === 'prepare' ? 0 : 1)
      expect(f.gateway.activationCount).toBe(0)
      const source = await f.payments.findById(f.claim.sourcePaymentId)
      expect(source?.courseCredit?.state).toBe('EXECUTING')
      expect(source?.status).toBe(state === 'REFUNDED' ? 'REFUNDED' : 'PAID')
      if (state !== 'REFUNDED') expect(source?.refundOperation?.state).toBe(state)
    }
  })

  test('assinatura já criada conserva replay após estorno da fonte sem novo efeito', async () => {
    const f = await fixture()
    await f.start()
    const view = await f.create.execute(f.command)
    await persistSourceRefund(f, 'REFUNDED')
    f.advance(COURSE_CREDIT_CHARGE_AUTHORITY_MS)
    expect(await f.create.execute(f.command)).toEqual(view)
    expect(f.gateway.preparationCount).toBe(1)
    expect(f.gateway.activationCount).toBe(1)
  })

  test('primeira cobrança R$ 100, recorrência R$ 297 e o crédito aplicado pela cobrança paga', async () => {
    const f = await fixture()
    await f.start()
    const view = await f.create.execute(f.command)
    expect(view.amountInCents).toBe('29700')
    expect(view.firstPayment?.status).toBe('PAID')
    const first = await f.payments.findById(view.firstPayment!.id)
    expect(first?.amount.amountInCents).toBe(10000n)
    expect(first?.metadata).toMatchObject({ familyOrderId: f.orderId, chargeId: f.chargeId })
    expect(f.gateway.recurringAmounts.get(view.providerSubscriptionId!)).toBe(29700n)
    expect(await f.credits.apply(consumer, f.claim.id, false)).toMatchObject({
      state: 'APPLIED',
      targetPaymentIds: [first!.id],
    })
    // Repetir o pedido devolve a mesma assinatura, mesmo com o crédito já aplicado.
    expect((await f.create.execute(f.command)).id).toBe(view.id)
    expect(f.gateway.preparationCount).toBe(1)
    expect(f.gateway.activationCount).toBe(1)
  })

  test('sem a reserva iniciada, com outro valor, outra cobrança ou fora do prazo: nada vai à Efí', async () => {
    const cases: Array<
      (f: Awaited<ReturnType<typeof fixture>>) => Promise<Record<string, unknown>>
    > = [
      async (f) => f.command,
      async (f) => {
        await f.start()
        return { ...f.command, firstChargeAmountInCents: 10001 }
      },
      async (f) => {
        await f.start()
        return { ...f.command, metadata: { ...f.command.metadata, chargeId: randomUUID() } }
      },
      async (f) => {
        await f.start()
        return { ...f.command, idempotencyKey: `${f.key}-outra` }
      },
      async (f) => {
        await f.start()
        return { ...f.command, metadata: { ...f.command.metadata, familyOrderId: randomUUID() } }
      },
      async (f) => {
        await f.start()
        return { ...f.command, courseCreditId: randomUUID() }
      },
      async (f) => {
        await f.start()
        f.advance(COURSE_CREDIT_CHARGE_AUTHORITY_MS)
        return f.command
      },
    ]
    for (const build of cases) {
      const f = await fixture()
      const command = await build(f)
      expect(await failure(f.create.execute(command as typeof f.command))).toBeInstanceOf(
        CourseCreditConflictError,
      )
      expect(f.gateway.preparationCount).toBe(0)
      expect(await f.subscriptions.findByIdempotencyKey(consumer, f.key)).toBeNull()
    }
  })

  test('autoridade perdida entre preparar e ativar: a Efí não recebe a ativação', async () => {
    const f = await fixture()
    await f.start()
    const prepare = f.gateway.prepareCardSubscription.bind(f.gateway)
    f.gateway.prepareCardSubscription = async (input) => {
      const prepared = await prepare(input)
      f.advance(COURSE_CREDIT_CHARGE_AUTHORITY_MS)
      return prepared
    }
    await f.create.execute(f.command).catch(() => null)
    expect(f.gateway.preparationCount).toBe(1)
    expect(f.gateway.activationCount).toBe(0)
  })

  test('redução num pedido da família sem crédito, crédito sem redução ou de outro consumidor é recusado', async () => {
    const f = await fixture()
    await f.start()
    const { courseCreditId: _, ...withoutCredit } = f.command
    const { firstChargeAmountInCents: __, ...fullPrice } = f.command
    for (const command of [
      withoutCredit,
      fullPrice,
      {
        ...f.command,
        planChangeCredit: {
          sourcePaymentId: randomUUID(),
          changeId: randomUUID(),
          accountId: randomUUID(),
          targetLeadId: randomUUID(),
          accountEmail: 'familia@example.test',
          creditCents: 19700,
        },
      },
    ]) {
      expect(await failure(f.create.execute(command))).toBeInstanceOf(ValidationError)
    }
    expect(await failure(f.create.execute({ ...f.command, consumerId: 'outro' }))).toBeInstanceOf(
      CourseCreditConflictError,
    )
    expect(f.gateway.preparationCount).toBe(0)
  })

  test('sem o crédito do curso composto, o Payments recusa a redução (falha fechada)', async () => {
    const f = await fixture()
    await f.start()
    const bare = new CreateSubscriptionService(
      f.subscriptions,
      f.payments,
      new InMemorySubscriptionPlanRegistry(),
      f.gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
    )
    expect(await failure(bare.execute(f.command))).toBeInstanceOf(ValidationError)
    expect(f.gateway.preparationCount).toBe(0)
  })

  test('primeira cobrança recusada ou pendente mantém o crédito reservado', async () => {
    // Recusa de ciclo de cartão pode ser recuperada na mesma assinatura: não devolve.
    const recusada = await fixture()
    recusada.gateway.firstChargeStatus = 'FAILED'
    recusada.gateway.cardStatus = 'FAILED'
    await recusada.start()
    const view = await recusada.create.execute(recusada.command)
    expect(view.firstPayment?.status).toBe('FAILED')
    expect(await failure(recusada.credits.release(consumer, recusada.claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    expect(
      await failure(recusada.credits.apply(consumer, recusada.claim.id, false)),
    ).toBeInstanceOf(CourseCreditConflictError)

    const pendente = await fixture()
    pendente.gateway.firstChargeStatus = 'PENDING'
    pendente.gateway.cardStatus = 'PENDING'
    pendente.gateway.subscriptionStatus = 'PENDING'
    await pendente.start()
    await pendente.create.execute(pendente.command)
    pendente.advance(600_000)
    expect(await failure(pendente.credits.release(consumer, pendente.claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    expect(
      await failure(pendente.credits.apply(consumer, pendente.claim.id, false)),
    ).toBeInstanceOf(CourseCreditConflictError)
  })

  test('a regra de autoridade confere estado, pedido, cobrança, valor e prazo', () => {
    const startedAt = new Date('2026-12-04T12:00:00.000Z')
    const claim = {
      id: randomUUID(),
      operationId: randomUUID(),
      consumerId: consumer,
      sourcePaymentId: randomUUID(),
      orderId: randomUUID(),
      familyId: randomUUID(),
      ownerAccountId: randomUUID(),
      buyerAccountId: randomUUID(),
      amountInCents: '19700',
      sourcePaidInCents: '19700',
      targets: [{ idempotencyKey: 'k', chargeId: randomUUID() }],
      targetPaymentIds: [],
      state: 'EXECUTING' as const,
      createdAt: startedAt.toISOString(),
      startedAt: startedAt.toISOString(),
      observedAt: null,
      releaseReason: null,
    }
    const charge = {
      consumerId: consumer,
      orderId: claim.orderId,
      idempotencyKey: 'k',
      chargeId: claim.targets[0]!.chargeId,
      creditInCents: 19700n,
    }
    const at = (ms: number) => new Date(startedAt.getTime() + ms)
    expect(courseCreditAuthorizesCharge(claim, charge, at(1000))).toBe(true)
    expect(courseCreditAuthorizesCharge(claim, charge, at(COURSE_CREDIT_CHARGE_AUTHORITY_MS))).toBe(
      false,
    )
    expect(courseCreditAuthorizesCharge(claim, charge, at(-1))).toBe(false)
    expect(courseCreditAuthorizesCharge(null, charge, at(1000))).toBe(false)
    for (const over of [
      { state: 'RESERVED' as const, startedAt: null, targets: [] },
      { state: 'APPLIED' as const },
      { consumerId: 'outro' },
      { orderId: randomUUID() },
      { amountInCents: '19699' },
    ])
      expect(courseCreditAuthorizesCharge({ ...claim, ...over }, charge, at(1000))).toBe(false)
    expect(
      courseCreditAuthorizesCharge(claim, { ...charge, chargeId: randomUUID() }, at(1000)),
    ).toBe(false)
  })
})
