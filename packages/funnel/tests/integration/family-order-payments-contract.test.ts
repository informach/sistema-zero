import { beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { CreateFamilyOrderInputSchema } from '../../src/server/checkout-components'
import { gatewayPayments } from '../../src/server/family-order/gateway-adapters'
import { CARD, PAYER, paymentEvents, verifiedPeriod } from '../fixtures/family-order'

/**
 * Contrato real com o Payments (P1-05): os eventos saem das classes de domínio do Payments e os
 * corpos das cobranças passam pelos DTOs dele. Serve para nenhum teste do pedido depender de um
 * campo que o Payments não envia ou de um dado que ele recusaria. O import é por caminho, sem
 * tipo, para o typecheck do funil não puxar o serviço inteiro.
 */
const PAYMENTS = resolve(import.meta.dir, '../../../payments')
const load = (file: string) => import(resolve(PAYMENTS, 'src', file))
const PAID_AT = new Date('2026-12-01T12:05:00.000Z')

type Event = { eventName: string; toPayload(): Record<string, unknown> }
/** Campos que chegam ao funil: o JSON descarta os indefinidos. */
const fields = (payload: unknown) =>
  Object.keys(JSON.parse(JSON.stringify(payload)) as Record<string, unknown>).sort()

describe('P1-05: contrato com o Payments', () => {
  // Módulos de outro pacote, carregados por caminho (sem tipo, de propósito).
  let payments: Record<string, any>
  let http: { handle(request: Request): Promise<Response> }

  beforeAll(async () => {
    payments = Object.assign(
      {},
      ...(await Promise.all(
        [
          'domain/subscription/subscription.aggregate.ts',
          'domain/payment/payment.aggregate.ts',
          'domain/value-objects/money.ts',
          'domain/value-objects/idempotency-key.ts',
          'domain/value-objects/payment-method.ts',
          'application/subscription/cycle-payment.ts',
          'application/mappers/payment-view.ts',
          'interfaces/http/dtos.ts',
        ].map(load),
      )),
    )
    const { Elysia } = await import(Bun.resolveSync('elysia', PAYMENTS))
    http = new Elysia()
      .post('/payments', () => ({ accepted: true }), { body: payments.ProcessPaymentBody })
      .post('/subscriptions', () => ({ accepted: true }), { body: payments.CreateSubscriptionBody })
  }, 60_000)

  function subscription(metadata: Record<string, unknown> = {}) {
    const created = payments.SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: payments.Money.fromCents(9700),
      intervalMonths: 1,
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plano-teste',
      idempotencyKey: payments.IdempotencyKey.create(randomUUID()),
      metadata,
    })
    created.registerProviderSubscription('assinatura-teste')
    created.activate()
    created.pullEvents()
    return created
  }
  function paidEvent(payment: { pullEvents(): Event[] }) {
    const event = payment.pullEvents().find((item) => item.eventName === 'payment.paid')
    if (!event) throw new Error('O Payments não emitiu payment.paid.')
    return event.toPayload()
  }

  function oneTimePayment(
    metadata: Record<string, unknown> = {},
    consumerId = 'funnel',
  ): {
    id: string
    idempotencyKey: string
    markPaid(at: Date): void
    pullEvents(): Event[]
  } {
    return payments.PaymentAggregate.create({
      consumerId,
      amount: payments.Money.fromCents(19_900),
      method: payments.PaymentMethod.pix(),
      idempotencyKey: payments.IdempotencyKey.create(randomUUID()),
      metadata,
    })
  }

  test.each([
    'gateway',
    'funnel',
  ] as const)('consulta canônica conserva a data do Payments para o consumidor %s', async (consumerId) => {
    const metadata = { familyOrderId: randomUUID(), chargeId: randomUUID() }
    const payment = oneTimePayment(metadata, consumerId)
    payment.markPaid(PAID_AT)
    const view: unknown = payments.toPaymentView(payment)
    const fetchImpl: typeof fetch = Object.assign(async () => Response.json(view), {
      preconnect() {},
    })
    const port = gatewayPayments(
      createGatewayClient({
        baseUrl: 'http://payments.test',
        consumerId: 'funnel',
        hmacSecret: 'segredo-de-teste',
        fetchImpl,
      }),
      consumerId,
    )
    expect(await port.lookupPaidOneTime(payment.idempotencyKey)).toEqual({
      paymentId: payment.id,
      orderId: metadata.familyOrderId,
      chargeId: metadata.chargeId,
      amountCents: 19_900,
      subscriptionId: null,
      paidAt: PAID_AT,
    })
  })

  test('a captura inicial da assinatura não traz cycleAccess; a renovação traz', () => {
    const owner = subscription()
    const first = paidEvent(
      payments.buildCyclePayment({
        subscription: owner,
        chargeId: 'cobranca-1',
        status: 'PAID',
        paidAt: PAID_AT,
      }),
    )
    expect(first.cycleAccess).toEqual({
      version: 1,
      kind: 'REVIEW_REQUIRED',
      reason: 'PERIOD_UNAVAILABLE',
    })
    expect(first.subscriptionId).toBe(owner.id)
    expect(fields(first)).toEqual(
      fields(paymentEvents.firstCyclePaid('p', 's', PAID_AT.toISOString()).data),
    )
    const access = verifiedPeriod('2027-01-01T12:00:00.000Z', '2027-02-01T12:00:00.000Z')
    const renewal = paidEvent(
      payments.buildCyclePayment({
        subscription: owner,
        chargeId: 'cobranca-2',
        status: 'PAID',
        paidAt: PAID_AT,
        cycleAccess: access,
      }),
    )
    expect(renewal.cycleAccess).toEqual(access)
    expect(fields(renewal)).toEqual(
      fields(paymentEvents.renewalPaid('p', 's', PAID_AT.toISOString(), access).data),
    )
  })

  test('cobrança única paga e os eventos de encerramento têm os campos que o funil lê', async () => {
    const payment = oneTimePayment()
    payment.markPaid(PAID_AT)
    expect(fields(paidEvent(payment))).toEqual(
      fields(paymentEvents.oneTimePaid('p', PAID_AT.toISOString()).data),
    )
    const events = await load('domain/payment/payment.events.ts')
    const subscriptionEvents = await load('domain/subscription/subscription.events.ts')
    const data = { consumerId: 'funnel' }
    for (const [real, fixture] of [
      [new events.PaymentExpiredEvent('p', data), paymentEvents.expired('p')],
      [
        new events.PaymentFailedEvent('p', { ...data, reason: 'recusada', subscriptionId: null }),
        paymentEvents.failed('p', null),
      ],
      [
        new events.PaymentSubscriptionPeriodConfirmedEvent('p', {
          ...data,
          subscriptionId: 's',
          paidAt: PAID_AT.toISOString(),
          cycleAccess: verifiedPeriod('2027-01-01T12:00:00.000Z', '2027-02-01T12:00:00.000Z'),
        }),
        paymentEvents.periodConfirmed(
          'p',
          's',
          PAID_AT.toISOString(),
          verifiedPeriod('2027-01-01T12:00:00.000Z', '2027-02-01T12:00:00.000Z'),
        ),
      ],
      [
        new subscriptionEvents.SubscriptionCanceledEvent('s', {
          ...data,
          cancellationOrigin: 'CUSTOMER',
        }),
        paymentEvents.subscriptionCanceled('s', 'CUSTOMER'),
      ],
    ] as const) {
      expect(real.eventName).toBe(fixture.event)
      expect(fields(real.toPayload())).toEqual(fields(fixture.data))
    }
  })

  /** Adaptador real do funil; cada chamada HTTP passa pelo DTO real antes da resposta simulada. */
  function adapter(answer: (path: string) => { status: number; body: unknown }) {
    const accepted: number[] = []
    const port = gatewayPayments(
      createGatewayClient({
        baseUrl: 'http://payments.test',
        consumerId: 'funnel',
        hmacSecret: 'segredo-de-teste',
        fetchImpl: (async (target: string | URL | Request, init?: RequestInit) => {
          const { pathname } = new URL(String(target))
          if (init?.method === 'POST') {
            const checked = await http.handle(
              new Request(`http://payments.test${pathname}`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: init.body as string,
              }),
            )
            accepted.push(checked.status)
          }
          const { status, body } = answer(pathname)
          return Response.json(body, { status })
        }) as typeof fetch,
      }),
      'funnel',
    )
    return { port, accepted }
  }
  const common = {
    idempotencyKey: 'family-order:teste',
    amountCents: 9700,
    description: 'Sistema Zero — compra da família',
    payer: PAYER,
    metadata: { familyOrderId: randomUUID(), chargeId: randomUUID() },
  }

  test('os corpos de PIX, cartão e assinatura são aceitos pelos DTOs do Payments', async () => {
    const id = randomUUID()
    const { port, accepted } = adapter(() => ({ status: 201, body: { id, status: 'PENDING' } }))
    await port.createOneTime({ ...common, method: { kind: 'pix' } })
    await port.createOneTime({ ...common, method: { kind: 'card', ...CARD } })
    await port.createSubscription({ ...common, intervalMonths: 1, card: CARD, courseCredit: null })
    const payer = { ...PAYER, address: { ...PAYER.address, complement: 'Casa 2' } }
    await port.createSubscription({
      ...common,
      payer,
      intervalMonths: 1,
      card: CARD,
      courseCredit: null,
    })
    // Mensal com o crédito do curso: primeira cobrança reduzida e a reserva que a financia.
    await port.createSubscription({
      ...common,
      amountCents: 29_700,
      intervalMonths: 1,
      card: CARD,
      courseCredit: { firstChargeCents: 10_000, courseCreditId: randomUUID() },
    })
    expect(accepted).toEqual([200, 200, 200, 200, 200])
  })

  test('o pedido recusa, antes de cobrar, o endereço incompleto que o Payments recusaria', async () => {
    const { port, accepted } = adapter(() => ({ status: 400, body: {} }))
    const address = { zipcode: '01000000' } as unknown as typeof PAYER.address
    await port.createSubscription({
      ...common,
      payer: { ...PAYER, address },
      intervalMonths: 1,
      card: CARD,
      courseCredit: null,
    })
    expect(accepted).toEqual([422])
    const payer = CreateFamilyOrderInputSchema.shape.payer
    expect(payer.safeParse(PAYER).success).toBe(true)
    expect(payer.safeParse({ ...PAYER, address }).success).toBe(false)
  })

  test('as respostas reais viram o desfecho certo, e só prova de não criação libera a cobrança', async () => {
    const id = randomUUID()
    const first = randomUUID()
    const subscriptionCases = [
      [{ id, status: 'ACTIVE', firstPayment: { id: first, status: 'PAID' } }, first, 'open'],
      [{ id, status: 'PENDING' }, null, 'open'],
      [{ id, status: 'PENDING', firstPayment: null }, null, 'open'],
      [{ id, status: 'PENDING', firstPayment: { id: first, status: 'FAILED' } }, first, 'refused'],
      [{ id, status: 'CANCELED' }, null, 'closed'],
    ] as const
    for (const [body, paymentId, outcome] of subscriptionCases)
      expect(
        await adapter(() => ({ status: 201, body })).port.createSubscription({
          ...common,
          intervalMonths: 1,
          card: CARD,
          courseCredit: null,
        }),
      ).toEqual({ state: 'recorded', subscriptionId: id, paymentId, outcome })
    const oneTime = (status: number, body: unknown) =>
      adapter(() => ({ status, body })).port.createOneTime({ ...common, method: { kind: 'pix' } })
    for (const [status, outcome] of [
      ['PENDING', 'open'],
      ['PAID', 'open'],
      ['FAILED', 'closed'],
      ['EXPIRED', 'closed'],
    ] as const)
      expect(await oneTime(201, { id, status })).toEqual({
        state: 'recorded',
        subscriptionId: null,
        paymentId: id,
        outcome,
      })
    const error = { code: 'VALIDATION_ERROR', message: 'Dados inválidos.' }
    expect(await oneTime(422, { error, paymentCreation: 'not_started' })).toEqual({
      state: 'rejected',
      reason: 'Dados inválidos.',
    })
    // Sem a prova do Payments, ou com erro incerto, a cobrança pode existir.
    for (const [status, body] of [
      [422, { error }],
      [502, { error: { code: 'PROVIDER_ERROR' }, paymentCreation: 'not_started' }],
      [409, { error: { code: 'IDEMPOTENCY_IN_FLIGHT' } }],
      [201, { status: 'PENDING' }],
    ] as const)
      expect(await oneTime(status, body)).toEqual({ state: 'unknown' })
  })

  test('a origem sai da view real do pagamento, inclusive do ciclo de assinatura', async () => {
    const origin = { familyOrderId: randomUUID(), chargeId: randomUUID() }
    const owner = subscription(origin)
    const cycle = payments.buildCyclePayment({
      subscription: owner,
      chargeId: 'cobranca-1',
      status: 'PENDING',
    })
    const view = payments.toPaymentView(cycle)
    const read = (body: unknown, status = 200) =>
      adapter(() => ({ status, body })).port.origin(cycle.id)
    expect(await read(view)).toEqual({
      orderId: origin.familyOrderId,
      chargeId: origin.chargeId,
      amountCents: 9700,
      subscriptionId: owner.id,
    })
    expect(await read({ ...view, metadata: { leadId: randomUUID() } })).toBeNull()
    expect(await read({ ...view, id: randomUUID() })).toBeNull()
    expect(await read({}, 404)).toBeNull()
    const unavailable = await read({}, 503).then(
      () => null,
      (error: Error) => error.message,
    )
    expect(unavailable).toBe('Pagamento não pôde ser conferido.')
  })
})
