import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import { componentAcceptances, familyOrders, schema } from '../../src/db/schema'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { handlePaymentWebhook } from '../../src/server/webhook'
import {
  ANNUAL_LIBRARY,
  acceptancesFor,
  familyQuote,
  inMemoryCredits,
  MONTHLY_EXTRA,
  MONTHLY_PLAN,
  membersDouble,
  pendingStageDoubles,
  recordingPayments,
} from '../fixtures/family-order'

/** Banco isolado fornecido explicitamente (cria um banco novo por bateria). */
const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL obrigatória nesta bateria.')
const TOKEN = 'funnel-internal-token-p105'
const payer = {
  name: 'Responsável Teste',
  email: 'responsavel@example.invalid',
  document: '00000000000',
  phone: '11999999999',
  birth: '1990-01-01',
  address: { zipcode: '01000000' },
}
const card = { token: 'tok', brand: 'visa', last4: '4242' }

describe.skipIf(!url)('P1-05: pedido familiar no PostgreSQL real', () => {
  const dbName = `funnel_p105_${randomUUID().replaceAll('-', '')}`
  let admin: ReturnType<typeof postgres>
  let client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>
  let now = new Date('2026-12-01T12:03:00.000Z')
  const clock = () => now

  beforeAll(async () => {
    const base = new URL(url as string)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${dbName}"`)
    base.pathname = `/${dbName}`
    client = postgres(base.toString(), { max: 5, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  }, 120_000)
  afterAll(async () => {
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${dbName}"`)
      await admin.end({ timeout: 2 })
    }
  }, 30_000)

  function setup(balance = 0) {
    const stages = pendingStageDoubles()
    const payments = recordingPayments()
    const credits = inMemoryCredits(balance)
    const members = membersDouble()
    const service = createFamilyOrderService({
      store: createFamilyOrderStore(db),
      catalog: { claim: async () => quoteRef.current },
      family: stages.family,
      libraries: stages.libraries,
      workshops: stages.workshops,
      payments: payments.port,
      credits: credits.port,
      members: members.port,
      clock,
      log: () => {},
    })
    const quoteRef = { current: familyQuote([MONTHLY_PLAN]) }
    return { service, stages, payments, credits, members, quoteRef }
  }

  function webhook(
    service: ReturnType<typeof setup>['service'],
    body: unknown,
    deliveryId: string,
  ) {
    return handlePaymentWebhook(
      new Request('http://funnel.test/api/webhooks/payments', {
        method: 'POST',
        headers: { 'x-internal-token': TOKEN, 'x-delivery-id': deliveryId },
        body: JSON.stringify(body),
      }),
      {
        repo: createFunnelRepo(db),
        internalToken: TOKEN,
        fulfill: async () => {},
        familyOrders: service,
      },
    )
  }
  const cycle = (startsAt: string, endsAt: string) => ({
    version: 1,
    kind: 'VERIFIED_PERIOD',
    period: { startsAt, endsAt },
  })

  test('cenários 1 e 2: mensal + anual + oficina, vigências próprias, webhook repetido uma licença', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup()
    ctx.quoteRef.current = familyQuote([MONTHLY_PLAN, ANNUAL_LIBRARY])
    const order = await ctx.service.create({
      accountId: randomUUID(),
      idempotencyKey: randomUUID(),
      quoteId: ctx.quoteRef.current.snapshot.id,
      checkoutContextId: ctx.quoteRef.current.checkoutContextId,
      acceptances: acceptancesFor(ctx.quoteRef.current),
      workshopRefs: ['oficina-online-dezembro'],
      payer,
      oneTimeMethod: { kind: 'pix' },
      recurringCard: card,
    })
    expect(order.state).toBe('awaiting_payment')
    expect(ctx.payments.calls.map((call) => [call.kind, call.amountCents])).toEqual([
      ['subscription', 9700],
      ['one_time', 19900 + 8990],
    ])
    const [subscription, oneTime] = [...ctx.payments.ids.values()]
    const planPeriod = cycle('2026-12-01T12:05:00.000Z', '2027-01-01T12:05:00.000Z')
    const paidPlan = {
      event: 'payment.paid',
      data: {
        paymentId: subscription?.paymentId,
        subscriptionId: subscription?.subscriptionId,
        paidAt: '2026-12-01T12:05:00.000Z',
        cycleAccess: planPeriod,
      },
    }
    const paidOneTime = {
      event: 'payment.paid',
      data: { paymentId: oneTime?.paymentId, paidAt: '2026-12-01T12:06:00.000Z' },
    }
    // Fora de ordem e repetidos: avulso antes do plano, cada um entregue duas vezes.
    for (const [body, delivery] of [
      [paidOneTime, 'd-1'],
      [paidPlan, 'd-2'],
      [paidOneTime, 'd-3'],
      [paidPlan, 'd-2'],
    ] as const)
      expect((await webhook(ctx.service, body, delivery)).status).toBe(200)
    const view = await ctx.service.status(
      (await db.select().from(familyOrders).where(eq(familyOrders.id, order.orderId)))[0]
        ?.accountId as string,
      order.orderId,
    )
    const [plan, library, workshop] = view.components
    expect(plan?.period).toEqual({
      startsAt: '2026-12-01T12:05:00.000Z',
      endsAt: '2027-01-01T12:05:00.000Z',
    })
    expect(library?.period).toEqual({
      startsAt: '2026-12-01T12:06:00.000Z',
      endsAt: '2027-12-01T12:06:00.000Z',
    })
    expect(workshop).toMatchObject({ deliveryState: 'awaiting_dependency', dependency: 'P1-16' })
    expect(view.state).toBe('paid_pending_fulfillment')
    // Uma operação por componente: as reentregas repetiram o mesmo operationId.
    expect(new Set(ctx.members.commands.map((command) => command.operationId)).size).toBe(3)
    expect(ctx.members.receipts.size).toBe(3)
    const terms = await db
      .select()
      .from(componentAcceptances)
      .where(eq(componentAcceptances.orderId, order.orderId))
    expect(new Set(terms.map((row) => row.termsVersion))).toEqual(
      new Set(['familia-completa-v1', 'biblioteca-escolar-v1', 'oficina-oficial-v1']),
    )
  }, 60_000)

  test('renovação verificada: geração seguinte só do recorrente; reentrega do mesmo ciclo não duplica', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup()
    ctx.quoteRef.current = familyQuote([MONTHLY_PLAN, MONTHLY_EXTRA])
    const accountId = randomUUID()
    const order = await ctx.service.create({
      accountId,
      idempotencyKey: randomUUID(),
      quoteId: ctx.quoteRef.current.snapshot.id,
      checkoutContextId: ctx.quoteRef.current.checkoutContextId,
      acceptances: acceptancesFor(ctx.quoteRef.current),
      payer,
      recurringCard: card,
    })
    expect(ctx.payments.calls).toHaveLength(1)
    const [subscription] = [...ctx.payments.ids.values()]
    await webhook(
      ctx.service,
      {
        event: 'payment.paid',
        data: {
          paymentId: subscription?.paymentId,
          subscriptionId: subscription?.subscriptionId,
          paidAt: '2026-12-01T12:05:00.000Z',
          cycleAccess: cycle('2026-12-01T12:05:00.000Z', '2027-01-01T12:05:00.000Z'),
        },
      },
      'r-1',
    )
    const renewal = {
      event: 'payment.subscription_period_confirmed',
      data: {
        paymentId: randomUUID(),
        subscriptionId: subscription?.subscriptionId,
        paidAt: '2027-01-01T12:05:00.000Z',
        cycleAccess: cycle('2027-01-01T12:05:00.000Z', '2027-02-01T12:05:00.000Z'),
      },
    }
    await webhook(ctx.service, renewal, 'r-2')
    await webhook(ctx.service, renewal, 'r-3')
    const generations = ctx.members.commands.map((command) => [
      command.component.description,
      command.generation,
    ])
    expect(new Set(generations.map(String))).toEqual(
      new Set([
        'Família completa mensal,1',
        'Perfil extra mensal,1',
        'Família completa mensal,2',
        'Perfil extra mensal,2',
      ]),
    )
    const view = await ctx.service.status(accountId, order.orderId)
    expect(view.state).toBe('fulfilled')
  }, 60_000)

  test('cenário 3: escolha tardia dos perfis sem nenhuma cobrança nova', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup()
    ctx.quoteRef.current = familyQuote([MONTHLY_PLAN])
    const accountId = randomUUID()
    const order = await ctx.service.create({
      accountId,
      idempotencyKey: randomUUID(),
      quoteId: ctx.quoteRef.current.snapshot.id,
      checkoutContextId: ctx.quoteRef.current.checkoutContextId,
      acceptances: acceptancesFor(ctx.quoteRef.current),
      payer,
      recurringCard: card,
    })
    const [subscription] = [...ctx.payments.ids.values()]
    await webhook(
      ctx.service,
      {
        event: 'payment.paid',
        data: {
          paymentId: subscription?.paymentId,
          subscriptionId: subscription?.subscriptionId,
          paidAt: '2026-12-01T12:05:00.000Z',
          cycleAccess: cycle('2026-12-01T12:05:00.000Z', '2027-01-01T12:05:00.000Z'),
        },
      },
      's-1',
    )
    const charged = ctx.payments.calls.length
    const plan = (await ctx.service.status(accountId, order.orderId)).components[0]
    const selected = await ctx.service.selectProfiles({
      accountId,
      orderId: order.orderId,
      componentId: plan?.componentId as string,
      operationId: randomUUID(),
      profileIds: [randomUUID(), randomUUID()],
    })
    expect(selected.allocated).toBe(2)
    expect(ctx.members.selections).toHaveLength(1)
    expect(ctx.members.selections[0]?.beneficiary).toEqual({
      kind: 'family',
      familyId: ctx.stages.familyId,
    })
    expect(ctx.payments.calls).toHaveLength(charged)
  }, 60_000)

  test('cenário 4: pagamento confirmado com Members fora fica visível e o ciclo recupera', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup()
    ctx.quoteRef.current = familyQuote([ANNUAL_LIBRARY])
    const accountId = randomUUID()
    const order = await ctx.service.create({
      accountId,
      idempotencyKey: randomUUID(),
      quoteId: ctx.quoteRef.current.snapshot.id,
      checkoutContextId: ctx.quoteRef.current.checkoutContextId,
      acceptances: acceptancesFor(ctx.quoteRef.current),
      payer,
      oneTimeMethod: { kind: 'pix' },
    })
    ctx.members.setDown(true)
    const [charge] = [...ctx.payments.ids.values()]
    const paid = {
      event: 'payment.paid',
      data: { paymentId: charge?.paymentId, paidAt: '2026-12-01T12:05:00.000Z' },
    }
    expect((await webhook(ctx.service, paid, 'm-1')).status).toBe(200)
    expect((await ctx.service.status(accountId, order.orderId)).state).toBe(
      'paid_pending_fulfillment',
    )
    now = new Date('2026-12-01T12:20:00.000Z')
    expect((await ctx.service.attention()).map((item) => item.orderId)).toContain(order.orderId)
    ctx.members.setDown(false)
    expect(await ctx.service.runCycle()).toBe(1)
    const view = await ctx.service.status(accountId, order.orderId)
    expect(view.state).toBe('fulfilled')
    // Nunca pede para pagar de novo.
    expect(ctx.payments.calls).toHaveLength(1)
  }, 60_000)

  test('cenário 5: 100% crédito entrega sem cobrança externa nem payment.paid', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup(30000)
    ctx.quoteRef.current = familyQuote([ANNUAL_LIBRARY])
    const accountId = randomUUID()
    const order = await ctx.service.create({
      accountId,
      idempotencyKey: randomUUID(),
      quoteId: ctx.quoteRef.current.snapshot.id,
      checkoutContextId: ctx.quoteRef.current.checkoutContextId,
      acceptances: acceptancesFor(ctx.quoteRef.current),
      creditCents: 19900,
    })
    expect(ctx.payments.calls).toHaveLength(0)
    expect(order).toMatchObject({ state: 'fulfilled', appliedCreditCents: 19900, newMoneyCents: 0 })
    expect([...ctx.credits.applications.values()].map((item) => item.state)).toEqual(['applied'])
    expect(ctx.credits.available()).toBe(10100)
  }, 60_000)

  test('mesma chave repete o pedido; outra compra da mesma família espera; snapshot inválido vai à revisão', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup()
    ctx.quoteRef.current = familyQuote([ANNUAL_LIBRARY])
    const accountId = randomUUID()
    const input = {
      accountId,
      idempotencyKey: randomUUID(),
      quoteId: ctx.quoteRef.current.snapshot.id,
      checkoutContextId: ctx.quoteRef.current.checkoutContextId,
      acceptances: acceptancesFor(ctx.quoteRef.current),
      payer,
      oneTimeMethod: { kind: 'pix' as const },
    }
    const first = await ctx.service.create(input)
    expect((await ctx.service.create(input)).orderId).toBe(first.orderId)
    const other = await ctx.service.create({ ...input, idempotencyKey: randomUUID() }).then(
      () => null,
      (error: Error) => error.message,
    )
    expect(other).toBe('A família já tem um pedido aguardando pagamento; conclua ou cancele antes.')
    // Snapshot adulterado no banco: a entrega para em revisão, sem reler o catálogo.
    await db
      .update(familyOrders)
      .set({ snapshot: sql`jsonb_set(${familyOrders.snapshot}, '{saleTotalCents}', '1')` })
      .where(eq(familyOrders.id, first.orderId))
    const [charge] = [...ctx.payments.ids.values()]
    await webhook(
      ctx.service,
      {
        event: 'payment.paid',
        data: { paymentId: charge?.paymentId, paidAt: '2026-12-01T12:05:00.000Z' },
      },
      'n-1',
    )
    const view = await ctx.service.status(accountId, first.orderId)
    expect(view.state).toBe('needs_review')
    expect(ctx.members.commands).toHaveLength(0)
  }, 60_000)

  test('biblioteca sem id publicado recusa com a dependência P1-10, sem cobrar nem gravar pedido', async () => {
    now = new Date('2026-12-01T12:03:00.000Z')
    const ctx = setup()
    const quote = familyQuote([ANNUAL_LIBRARY])
    const service = createFamilyOrderService({
      store: createFamilyOrderStore(db),
      catalog: { claim: async () => quote },
      family: ctx.stages.family,
      libraries: { publishedLibraryId: async () => null },
      workshops: ctx.stages.workshops,
      payments: ctx.payments.port,
      credits: ctx.credits.port,
      members: ctx.members.port,
      clock,
      log: () => {},
    })
    const accountId = randomUUID()
    const failure = await service
      .create({
        accountId,
        idempotencyKey: randomUUID(),
        quoteId: quote.snapshot.id,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesFor(quote),
        payer,
        oneTimeMethod: { kind: 'pix' },
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(failure instanceof OrderDependencyUnavailableError).toBe(true)
    expect((failure as OrderDependencyUnavailableError).dependency).toBe('P1-10')
    expect(ctx.payments.calls).toHaveLength(0)
    const stored = await db.select().from(familyOrders).where(eq(familyOrders.accountId, accountId))
    expect(stored).toHaveLength(0)
  }, 60_000)
})
