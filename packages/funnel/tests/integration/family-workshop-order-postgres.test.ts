import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import type { FamilyAccountWorkshopOrderRequest } from '@sistemazero/core/commerce/family-order'
import type {
  LiveGroupHoldCommand,
  LiveGroupHoldView,
  LiveSeatHoldCommand,
  LiveSeatHoldView,
} from '@sistemazero/core/live'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import * as schema from '../../src/db/schema'
import { componentAcceptances, familyOrders, workshopWithdrawals } from '../../src/db/schema'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import { createAccountSubscribe } from '../../src/server/family-order/account-subscribe'
import { createCourseCreditAuthorizationStore } from '../../src/server/family-order/course-credit-authorization-store'
import {
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  PartialRefundRefusedError,
} from '../../src/server/family-order/ports'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { createWorkshopCancellations } from '../../src/server/family-order/workshop-cancellation'
import { createWorkshopCancellationStore } from '../../src/server/family-order/workshop-cancellation-store'
import { createFamilyWorkshopRefunds } from '../../src/server/family-order/workshop-refund-overview'
import { createWorkshopWithdrawals } from '../../src/server/family-order/workshop-withdrawal'
import { createWorkshopWithdrawalStore } from '../../src/server/family-order/workshop-withdrawal-store'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import {
  courseCreditFacts,
  inMemoryCredits,
  membersDouble,
  PAYER,
  paymentEvents,
  pendingStageDoubles,
  recordingPayments,
} from '../fixtures/family-order'

// Proposta Família, Etapa 4: o ingresso da oficina oficial pela conta, gravado no PostgreSQL real
// do funil. Members (a reserva), Auth e Payments são fontes sintéticas declaradas.

const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL obrigatória nesta bateria.')
const TOKEN = 'funnel-internal-token-workshop'
/** Bun 1.3.11 trava em `expect(promise).rejects` sobre transação do Drizzle. */
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!url)('ingresso da oficina no PostgreSQL real', () => {
  const dbName = `funnel_workshop_${randomUUID().replaceAll('-', '')}`
  let admin: ReturnType<typeof postgres>
  let client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>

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

  function setup() {
    const now = new Date('2026-12-05T12:00:00.000Z')
    const stages = pendingStageDoubles()
    const child = randomUUID()
    stages.familyProfiles.add(child)
    const payments = recordingPayments()
    const members = membersDouble()
    const cohortId = randomUUID()
    const holds = new Map<string, LiveSeatHoldView>()
    const groups = new Map<string, LiveGroupHoldView>()
    const asked: LiveSeatHoldCommand[] = []
    const released: { kind: 'seat' | 'group'; id: string; operationId: string }[] = []
    const workshopHolds = {
      async hold(input: LiveSeatHoldCommand): Promise<LiveSeatHoldView> {
        asked.push(input)
        const known = holds.get(input.operationId)
        if (known) return known
        const view: LiveSeatHoldView = {
          holdId: randomUUID(),
          cohortId: input.cohortId,
          status: 'held',
          current: true,
          expiresAt: '2026-12-05T13:00:00.000Z',
          courseId: randomUUID(),
          title: 'Jogos de sábado',
          timeZone: 'America/Sao_Paulo',
          deliveryMode: 'online_live',
          occurrencePriceCents: 8990,
          occurrences: [
            {
              occurrenceId: randomUUID(),
              sessionId: randomUUID(),
              startsAt: '2026-12-12T17:00:00.000Z',
              endsAt: '2026-12-12T18:00:00.000Z',
            },
            {
              occurrenceId: randomUUID(),
              sessionId: randomUUID(),
              startsAt: '2026-12-19T17:00:00.000Z',
              endsAt: '2026-12-19T18:00:00.000Z',
            },
          ],
        }
        holds.set(input.operationId, view)
        return view
      },
      async release(holdId: string, operationId: string): Promise<LiveSeatHoldView> {
        released.push({ kind: 'seat', id: holdId, operationId })
        const known = holds.get(operationId)
        if (!known || known.holdId !== holdId) throw new Error('Reserva desconhecida.')
        return { ...known, status: 'released', current: false }
      },
      async holdGroup(input: LiveGroupHoldCommand): Promise<LiveGroupHoldView> {
        const known = groups.get(input.operationId)
        if (known) return known
        const seat = await workshopHolds.hold({ ...input, profileId: null })
        const { holdId: _holdId, occurrencePriceCents: _price, ...base } = seat
        const view: LiveGroupHoldView = {
          ...base,
          status: 'held',
          expiresAt: '2026-12-05T13:00:00.000Z',
          groupBookingId: randomUUID(),
          capacity: 6,
          groupOccurrencePriceCents: 39900,
        }
        groups.set(input.operationId, view)
        return view
      },
      async releaseGroup(cohortId: string, operationId: string): Promise<LiveGroupHoldView> {
        released.push({ kind: 'group', id: cohortId, operationId })
        const known = groups.get(operationId)
        if (!known || known.cohortId !== cohortId) throw new Error('Turma desconhecida.')
        return { ...known, status: 'released', current: false }
      },
    }
    const service = createFamilyOrderService({
      store: createFamilyOrderStore(db),
      catalog: {
        scope: async () => {
          throw new Error('O ingresso não passa pelo Catalog.')
        },
        claim: async () => {
          throw new Error('O ingresso não passa pelo Catalog.')
        },
      },
      family: stages.family,
      libraries: stages.libraries,
      workshops: stages.workshops,
      payments: payments.port,
      credits: inMemoryCredits(0).port,
      courseCredits: courseCreditFacts().port,
      courseCreditAuthorizations: createCourseCreditAuthorizationStore(db),
      members: members.port,
      workshopHolds,
      clock: () => now,
      log: () => {},
    })
    const unused = async () => {
      throw new Error('Fora desta prova.')
    }
    const subscribe = createAccountSubscribe({
      family: stages.family,
      catalog: { offerId: unused, quote: unused, libraryOffer: unused, libraryOffers: unused },
      orders: service,
      workshopHolds,
      enabled: true,
      clock: () => now,
      pix: { pix: async () => null },
    })
    const accountId = randomUUID()
    const authority = (action: 'workshop-quote' | 'workshop-order', body: unknown) =>
      syntheticFamilyAccountAuthority(action, accountId, body, () => now)
    const { email: _email, ...payer } = PAYER
    return {
      accountId,
      child,
      cohortId,
      asked,
      released,
      payments,
      members,
      service,
      subscribe,
      async quote(operationId: string = randomUUID(), profileId: string | null = child) {
        const body = { operationId, cohortId, profileId }
        return subscribe.workshopQuoteForAccount(
          accountId,
          body,
          await authority('workshop-quote', body),
        )
      },
      orderBody(
        quote: Awaited<ReturnType<typeof subscribe.workshopQuoteForAccount>>,
        patch: Partial<FamilyAccountWorkshopOrderRequest> = {},
      ): FamilyAccountWorkshopOrderRequest {
        return {
          idempotencyKey: randomUUID(),
          operationId: quote.operationId,
          cohortId,
          profileId: child,
          termsVersion: quote.terms.version,
          termsSha256: quote.terms.sha256,
          payer,
          payment: { kind: 'pix' },
          ...patch,
        }
      },
      async groupQuote(operationId: string = randomUUID()) {
        const body = { operationId, cohortId }
        return subscribe.workshopGroupQuoteForAccount(
          accountId,
          body,
          await syntheticFamilyAccountAuthority('workshop-group-quote', accountId, body, () => now),
        )
      },
      async groupOrder(body: Record<string, unknown>) {
        return subscribe.workshopGroupOrderForAccount(
          accountId,
          body,
          PAYER.email,
          await syntheticFamilyAccountAuthority('workshop-group-order', accountId, body, () => now),
        )
      },
      payer,
      async order(body: FamilyAccountWorkshopOrderRequest) {
        return subscribe.workshopOrderForAccount(
          accountId,
          body,
          PAYER.email,
          await authority('workshop-order', body),
        )
      },
      async webhook(body: unknown, deliveryId: string) {
        const response = await handlePaymentWebhook(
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
        return response.status
      },
    }
  }

  test('cotar e pedir: uma cobrança Pix do ingresso, o aceite gravado e a entrega ao Members', async () => {
    const ctx = setup()
    const quote = await ctx.quote()
    expect(quote.totalCents).toBe(17980)
    const body = ctx.orderBody(quote)
    const view = await ctx.order(body)
    expect(view).toMatchObject({ state: 'awaiting_payment', saleTotalCents: 17980 })
    expect(ctx.payments.calls.map((call) => [call.kind, call.amountCents])).toEqual([
      ['one_time', 17980],
    ])
    // A mesma chave retoma o mesmo pedido, sem cobrar de novo.
    expect((await ctx.order(body)).orderId).toBe(view.orderId)
    expect(ctx.payments.calls).toHaveLength(1)
    const [row] = await db.select().from(familyOrders).where(eq(familyOrders.id, view.orderId))
    expect(row?.accountId).toBe(ctx.accountId)
    const [acceptance] = await db
      .select()
      .from(componentAcceptances)
      .where(eq(componentAcceptances.orderId, view.orderId))
    expect(acceptance).toMatchObject({
      termsVersion: quote.terms.version,
      termsSha256: quote.terms.sha256,
    })

    expect(
      await ctx.webhook(
        paymentEvents.oneTimePaid(ctx.payments.oneTime(), '2026-12-05T12:10:00.000Z'),
        'oficina-1',
      ),
    ).toBe(200)
    await ctx.service.runCycle()
    const [command] = ctx.members.commands
    expect(command?.component.duration).toMatchObject({
      kind: 'workshop_occurrences',
      offeringId: ctx.cohortId,
    })
    expect(command?.component.delivery).toMatchObject({
      kind: 'resource_access',
      resources: quote.occurrences.map((occurrence) => ({
        kind: 'official_workshop_participation',
        occurrenceId: occurrence.occurrenceId,
        participantId: quote.holdId,
      })),
    })
  }, 60_000)

  test('o Pix que vence sem pagamento devolve a vaga e a turma reservadas na hora', async () => {
    const ctx = setup()
    const quote = await ctx.quote()
    const seat = await ctx.order(ctx.orderBody(quote))
    expect(ctx.released).toEqual([])
    const expired = (paymentId: string) => ({
      event: 'payment.expired',
      data: { paymentId, consumerId: 'funnel', subscriptionId: null },
    })
    expect(await ctx.webhook(expired(ctx.payments.oneTime()), 'vaga-vencida')).toBe(200)
    expect(ctx.released).toEqual([
      { kind: 'seat', id: quote.holdId, operationId: quote.operationId },
    ])
    const [row] = await db.select().from(familyOrders).where(eq(familyOrders.id, seat.orderId))
    expect(row?.state).toBe('canceled')
    // Entregue de novo, pede a MESMA liberação (o Members só libera o que ainda está `held`).
    expect(await ctx.webhook(expired(ctx.payments.oneTime()), 'vaga-vencida-2')).toBe(200)
    expect(new Set(ctx.released.map((item) => JSON.stringify(item))).size).toBe(1)

    const group = await ctx.groupQuote()
    await ctx.groupOrder({
      idempotencyKey: randomUUID(),
      operationId: group.operationId,
      cohortId: ctx.cohortId,
      termsVersion: group.terms.version,
      termsSha256: group.terms.sha256,
      payer: ctx.payer,
      payment: { kind: 'pix' },
    })
    const groupPayment = ctx.payments.created.filter((item) => item.kind === 'one_time').at(-1)
    expect(await ctx.webhook(expired(groupPayment?.paymentId ?? ''), 'turma-vencida')).toBe(200)
    expect(ctx.released.at(-1)).toEqual({
      kind: 'group',
      id: ctx.cohortId,
      operationId: group.operationId,
    })
  }, 60_000)

  test('a turma cancelada por não formar devolve inteira cada compra paga, uma vez', async () => {
    const ctx = setup()
    const quote = await ctx.quote()
    const view = await ctx.order(ctx.orderBody(quote))
    expect(
      await ctx.webhook(
        paymentEvents.oneTimePaid(ctx.payments.oneTime(), '2026-12-05T12:10:00.000Z'),
        'cancelada-1',
      ),
    ).toBe(200)
    await ctx.service.runCycle()
    const componentId = ctx.members.commands[0]?.component.id ?? ''
    const devolvidos: { paymentId: string; key: string; amountCents: number; reason?: string }[] =
      []
    const cancellations = createWorkshopCancellations({
      store: createWorkshopCancellationStore(db),
      source: {
        canceledPurchases: async () => [
          {
            cohortId: ctx.cohortId,
            orderId: view.orderId,
            componentId,
            canceledAt: '2026-12-09T17:00:00.000Z',
          },
          // Componente sem pagamento confirmado (outra compra): nada a devolver.
          {
            cohortId: ctx.cohortId,
            orderId: randomUUID(),
            componentId: randomUUID(),
            canceledAt: '2026-12-09T17:00:00.000Z',
          },
        ],
      },
      refunds: {
        async request(command) {
          devolvidos.push(command)
          return {
            refund: {
              id: randomUUID(),
              paymentId: command.paymentId,
              key: command.key,
              amountCents: command.amountCents,
              state: 'succeeded',
              providerStatus: 'REFUNDED',
              requestedAt: '2026-12-09T17:01:00.000Z',
              completedAt: '2026-12-09T17:01:01.000Z',
            },
            refundedCents: command.amountCents,
          }
        },
      },
      clock: () => new Date('2026-12-09T17:01:00.000Z'),
    })
    expect(await cancellations.cycle()).toBe(1)
    expect(devolvidos).toEqual([
      {
        paymentId: ctx.payments.oneTime(),
        key: `workshop-cancellation:${ctx.cohortId}:${componentId}:${ctx.payments.oneTime()}`,
        amountCents: 17980,
        reason: 'Turma da oficina cancelada por não juntar o mínimo de crianças.',
      },
    ])
    // A lista repete a compra na próxima volta: a operação já terminou e nada é devolvido de novo.
    expect(await cancellations.cycle()).toBe(0)
    expect(devolvidos).toHaveLength(1)
    // A equipe vê a devolução na família (Admin › Família).
    const [order] = await db.select().from(familyOrders).where(eq(familyOrders.id, view.orderId))
    expect(await createFamilyWorkshopRefunds(db)(order?.familyId ?? '')).toEqual([
      expect.objectContaining({
        kind: 'cancellation',
        orderId: view.orderId,
        componentId,
        state: 'refunded',
        totalCents: 17980,
        refundedCents: 17980,
        note: null,
      }),
    ])
  }, 60_000)

  test('a devolução recusada (cartão) vai para a equipe financeira, com aviso no log e na família', async () => {
    const ctx = setup()
    const quote = await ctx.quote()
    const view = await ctx.order(ctx.orderBody(quote))
    expect(
      await ctx.webhook(
        paymentEvents.oneTimePaid(ctx.payments.oneTime(), '2026-12-05T12:10:00.000Z'),
        'cancelada-cartao',
      ),
    ).toBe(200)
    await ctx.service.runCycle()
    const componentId = ctx.members.commands[0]?.component.id ?? ''
    const logs: string[] = []
    const cancellations = createWorkshopCancellations({
      store: createWorkshopCancellationStore(db),
      source: {
        canceledPurchases: async () => [
          {
            cohortId: ctx.cohortId,
            orderId: view.orderId,
            componentId,
            canceledAt: '2026-12-09T17:00:00.000Z',
          },
        ],
      },
      refunds: {
        async request() {
          throw new PartialRefundRefusedError('A devolução parcial no cartão fica com a equipe.')
        },
      },
      clock: () => new Date('2026-12-09T17:01:00.000Z'),
      log: (message) => logs.push(message),
    })
    expect(await cancellations.cycle()).toBe(1)
    expect(logs).toContain('family_order.workshop_cancellation_review')
    const [order] = await db.select().from(familyOrders).where(eq(familyOrders.id, view.orderId))
    expect(await createFamilyWorkshopRefunds(db)(order?.familyId ?? '')).toEqual([
      expect.objectContaining({
        state: 'review',
        refundedCents: 0,
        note: 'A devolução parcial no cartão fica com a equipe.',
      }),
    ])
  }, 60_000)

  test('texto trocado, criança de outra família ou corpo fora do autorizado: nada é gravado', async () => {
    const ctx = setup()
    const quote = await ctx.quote()
    const changed = ctx.orderBody(quote, { termsSha256: 'f'.repeat(64) })
    const refused = await failure(ctx.order(changed))
    expect(refused).toBeInstanceOf(FamilyOrderConflictError)
    expect((refused as Error).message).toBe(
      'O texto do ingresso mudou. Leia de novo antes de pagar.',
    )
    expect(
      await failure(ctx.order(ctx.orderBody(quote, { profileId: randomUUID() }))),
    ).toBeInstanceOf(FamilyOrderValidationError)
    // A capacidade autoriza um corpo; outro comando financeiro é recusado.
    const body = ctx.orderBody(quote)
    const other = {
      ...body,
      payment: { kind: 'card' as const, token: 't', brand: 'visa', last4: '4242' },
    }
    expect(
      await failure(
        ctx.service.createWorkshopForAccount(
          {
            accountId: ctx.accountId,
            idempotencyKey: other.idempotencyKey,
            operationId: other.operationId,
            cohortId: other.cohortId,
            profileId: other.profileId,
            termsVersion: other.termsVersion,
            termsSha256: other.termsSha256,
            payer: PAYER,
            oneTimeMethod: other.payment,
          },
          await syntheticFamilyAccountAuthority('workshop-order', ctx.accountId, body),
          body,
        ),
      ),
    ).toBeInstanceOf(FamilyOrderValidationError)
    expect(
      await db.select().from(familyOrders).where(eq(familyOrders.accountId, ctx.accountId)),
    ).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
    // A mesma operação devolve a mesma reserva e o mesmo texto.
    expect((await ctx.quote(quote.operationId)).terms.sha256).toBe(quote.terms.sha256)
  }, 60_000)

  test('turma exclusiva: um pedido da turma inteira e a entrega do grupo ao Members', async () => {
    const ctx = setup()
    const quote = await ctx.groupQuote()
    expect(quote.totalCents).toBe(79800)
    const body = {
      idempotencyKey: randomUUID(),
      operationId: quote.operationId,
      cohortId: ctx.cohortId,
      termsVersion: quote.terms.version,
      termsSha256: quote.terms.sha256,
      payer: ctx.payer,
      payment: { kind: 'pix' },
    }
    const view = await ctx.groupOrder(body)
    expect(view).toMatchObject({ state: 'awaiting_payment', saleTotalCents: 79800 })
    expect((await ctx.groupOrder(body)).orderId).toBe(view.orderId)
    expect(ctx.payments.calls.map((call) => [call.kind, call.amountCents])).toEqual([
      ['one_time', 79800],
    ])
    expect(
      await ctx.webhook(
        paymentEvents.oneTimePaid(ctx.payments.oneTime(), '2026-12-05T12:10:00.000Z'),
        'grupo-1',
      ),
    ).toBe(200)
    await ctx.service.runCycle()
    const [command] = ctx.members.commands
    expect(command?.component.delivery).toMatchObject({
      kind: 'resource_access',
      resources: [
        {
          kind: 'official_workshop_group',
          groupBookingId: quote.groupBookingId,
          offeringId: ctx.cohortId,
        },
      ],
      profileCapacity: 6,
    })
    // A desistência no prazo: a compra é achada pelo pedido gravado; o Members libera; o Payments
    // devolve o pagamento confirmado com a chave da operação. Repetir não devolve de novo.
    const store = createWorkshopWithdrawalStore(db)
    const compra = await store.groupPurchase(ctx.accountId, ctx.cohortId)
    expect(compra).toMatchObject({
      orderId: view.orderId,
      groupBookingId: quote.groupBookingId,
      funded: true,
    })
    expect(await store.groupPurchase(randomUUID(), ctx.cohortId)).toBeNull()
    const devolvidos: { paymentId: string; key: string; amountCents: number }[] = []
    const withdrawals = createWorkshopWithdrawals({
      store,
      members: {
        withdraw: async (_cohortId, command) => ({
          kind: 'withdrawn',
          groupBookingId: command.groupBookingId,
          withdrawnAt: '2026-12-06T10:00:00.000Z',
        }),
      },
      refunds: {
        async request(command) {
          devolvidos.push(command)
          return {
            refund: {
              id: randomUUID(),
              paymentId: command.paymentId,
              key: command.key,
              amountCents: command.amountCents,
              state: 'succeeded',
              providerStatus: 'REFUNDED',
              requestedAt: '2026-12-06T10:00:00.000Z',
              completedAt: '2026-12-06T10:00:01.000Z',
            },
            refundedCents: command.amountCents,
          }
        },
      },
      clock: () => new Date('2026-12-06T10:00:00.000Z'),
      enabled: true,
    })
    const pedido = { cohortId: ctx.cohortId }
    const desistir = async () =>
      withdrawals.withdrawForAccount(
        ctx.accountId,
        pedido,
        await syntheticFamilyAccountAuthority(
          'workshop-group-withdraw',
          ctx.accountId,
          pedido,
          () => new Date('2026-12-06T10:00:00.000Z'),
        ),
      )
    expect(await desistir()).toMatchObject({
      state: 'refunded',
      totalCents: 79800,
      refundedCents: 79800,
    })
    expect(devolvidos.map((item) => item.amountCents)).toEqual([79800])
    expect((await desistir()).state).toBe('refunded')
    expect(devolvidos).toHaveLength(1)
    const [gravada] = await db.select().from(workshopWithdrawals)
    expect(gravada).toMatchObject({ state: 'refunded', orderId: view.orderId, leaseUntil: null })
  }, 60_000)
})
