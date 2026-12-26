import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import {
  addCalendarMonths,
  FamilyRiderReviewListSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  type CourseCreditReceipt,
  CourseCreditReserveCommandSchema,
  FamilyPricingQuoteSchema,
  familyQuoteLibraryScope,
  PurchasedOfferSnapshotV2Schema,
} from '@sistemazero/core/family-commerce'
import { FAMILY_BONUS_BASIS_KEYS } from '@sistemazero/core/referrals'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import { createFunnelRepo } from '../../src/db/repo'
import {
  componentAcceptances,
  componentEarlyExits,
  courseCreditAuthorizations,
  familyOrders,
  fulfillmentOperations,
  orderCharges,
  orderCycles,
  orderFundings,
  paymentRefunds,
  purchasedComponents,
  recurringRiders,
  schema,
} from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import {
  type CreateFamilyOrderInput,
  createFamilyOrderService,
} from '../../src/server/checkout-components'
import { createExtraBaseBillingStore } from '../../src/server/family-order/account-extra-store'
import { createCourseCreditAuthorizationStore } from '../../src/server/family-order/course-credit-authorization-store'
import { createEarlyExits } from '../../src/server/family-order/early-exit'
import { createEarlyExitStore } from '../../src/server/family-order/early-exit-store'
import { gatewayCredits } from '../../src/server/family-order/gateway-adapters'
import { handleFamilyOrderAction } from '../../src/server/family-order/http'
import {
  type CreditsPort,
  FamilyExtraRefusedError,
  FamilyOrderConflictError,
  FamilyOrderInventoryUnavailableError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  FamilyQuoteExpiredError,
  OrderDependencyUnavailableError,
  type RecurringAmountResult,
} from '../../src/server/family-order/ports'
import { createRecurringRiderStore } from '../../src/server/family-order/recurring-rider-store'
import {
  createRecurringRiders,
  recurringItemName,
  recurringRiderKey,
} from '../../src/server/family-order/recurring-riders'
import { snapshotSha256 } from '../../src/server/family-order/snapshot'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { createPaymentRefundStore } from '../../src/server/payment-refunds'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { EARLY_EXIT_ADMIN, syntheticEarlyExitAuthority } from '../fixtures/early-exit-authority'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import {
  ANNUAL_EXTRA,
  ANNUAL_LIBRARY,
  ANNUAL_PLAN,
  acceptancesFor,
  CARD,
  COURSE_PAYMENT_ID,
  cotermQuote,
  courseCreditFacts,
  familyQuote,
  inMemoryCredits,
  MONTHLY_EXTRA,
  MONTHLY_PLAN,
  membersDouble,
  PAYER,
  paymentEvents,
  pendingStageDoubles,
  QUOTED_AT,
  recordingPayments,
  verifiedPeriod,
} from '../fixtures/family-order'
import {
  syntheticRiderReviewAuthority,
  unusedRiderReviewReceipts,
} from '../fixtures/rider-review-authority'

/** Banco isolado fornecido explicitamente (cria um banco novo por bateria). */
const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL obrigatória nesta bateria.')
const TOKEN = 'funnel-internal-token-p105'
const NO_RIDERS = {
  list: async () => {
    throw new Error('as extras na mensalidade não entram neste teste')
  },
  leave: async () => {
    throw new Error('as extras na mensalidade não entram neste teste')
  },
}
const PAID_AT = '2026-12-01T12:05:00.000Z'
/** Período explicitamente conferido pelo produtor de teste; o consumidor não o calcula. */
const FIRST_PERIOD = { startsAt: PAID_AT, endsAt: '2027-01-01T12:05:00.000Z' }
const JANUARY = verifiedPeriod('2027-01-01T12:00:00.000Z', '2027-02-01T12:00:00.000Z')
const FEBRUARY = verifiedPeriod('2027-02-01T12:00:00.000Z', '2027-03-01T12:00:00.000Z')
/** Bun 1.3.11 trava em `expect(promise).rejects` sobre transação do Drizzle. */
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
const failureMessage = async (promise: Promise<unknown>) => {
  const error = await failure(promise)
  return error instanceof Error ? error.message : null
}

describe.skipIf(!url)('P1-05: pedido familiar no PostgreSQL real', () => {
  const dbName = `funnel_p105_${randomUUID().replaceAll('-', '')}`
  let admin: ReturnType<typeof postgres>
  let client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>
  let now = new Date('2026-12-01T12:03:00.000Z')
  let deliveries = 0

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

  /** Uma família nova por cenário, com a compra já descrita pelos itens cotados. */
  function setup(items: Parameters<typeof familyQuote>[0], balance = 0, creditPort?: CreditsPort) {
    now = new Date('2026-12-01T12:03:00.000Z')
    const stages = pendingStageDoubles()
    const payments = recordingPayments()
    const credits = inMemoryCredits(balance)
    const facts = courseCreditFacts()
    const members = membersDouble()
    const store = createFamilyOrderStore(db)
    const authorizations = createCourseCreditAuthorizationStore(db)
    const logs: string[] = []
    let quote = familyQuote(items)
    const quotes = new Map([[quote.snapshot.id, quote]])
    const storedQuote = (id: string) => {
      const found = quotes.get(id)
      if (!found) throw new Error('Cotação de teste ausente.')
      return found
    }
    const catalog = {
      scope: async (id: string) => familyQuoteLibraryScope(storedQuote(id)),
      claim: async (id: string) => storedQuote(id),
    }
    const service = createFamilyOrderService({
      store,
      catalog,
      family: stages.family,
      libraries: stages.libraries,
      workshops: stages.workshops,
      payments: payments.port,
      credits: creditPort ?? credits.port,
      courseCredits: facts.port,
      courseCreditAuthorizations: authorizations,
      members: members.port,
      clock: () => now,
      log: (message) => {
        logs.push(message)
      },
    })
    const accountId = randomUUID()
    const input = (extra: Partial<CreateFamilyOrderInput> = {}): CreateFamilyOrderInput => ({
      accountId,
      idempotencyKey: randomUUID(),
      quoteId: quote.snapshot.id,
      checkoutContextId: quote.checkoutContextId,
      acceptances: acceptancesFor(quote),
      payer: PAYER,
      oneTimeMethod: { kind: 'pix' },
      recurringCard: CARD,
      ...extra,
    })
    return {
      service,
      store,
      catalog,
      stages,
      payments,
      credits,
      members,
      accountId,
      input,
      logs,
      facts,
      authorizations,
      /** Crédito de um curso do comprador que abate exatamente `cents` da base de 12 meses. */
      credit: (cents: number): Partial<CreateFamilyOrderInput> => {
        facts.state.paidCents = cents
        return cents > 0
          ? { courseCredit: { sourcePaymentId: COURSE_PAYMENT_ID, expectedCreditCents: cents } }
          : {}
      },
      cycle: async () => {
        await service.runPaymentRecoveryCycle()
        await service.runFinancialCycle()
        return service.runCycle()
      },
      create: (extra: Partial<CreateFamilyOrderInput> = {}) => service.create(input(extra)),
      status: (orderId: string) => service.status(accountId, orderId),
      /** Cotação nova, para uma segunda compra da mesma família. */
      requote: (
        next: Parameters<typeof familyQuote>[0],
        revise?: (value: ReturnType<typeof familyQuote>) => ReturnType<typeof familyQuote>,
      ) => {
        const nextQuote = familyQuote(next)
        quote = revise ? revise(nextQuote) : nextQuote
        quotes.set(quote.snapshot.id, quote)
        return quote
      },
      attention: async () => (await service.attention()).orders.map((item) => item.orderId),
      /** Entrega pelo webhook real; sem `deliveryId`, cada chamada é uma reentrega diferente. */
      async webhook(body: unknown, deliveryId = `entrega-${++deliveries}`) {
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
            refunds: {
              store: createPaymentRefundStore(db),
              revokeLead: async () => {
                throw new Error('o fluxo antigo não entra neste teste')
              },
              clock: () => now,
            },
          },
        )
        return response.status
      },
      /** Cenário com período explicitamente conferido; ausência é provada separadamente. */
      firstCycle: (paidAt = PAID_AT) => {
        const { paymentId, subscriptionId } = payments.subscription()
        const event = paymentEvents.firstCyclePaid(paymentId, subscriptionId, paidAt)
        return {
          ...event,
          data: {
            ...event.data,
            cycleAccess: verifiedPeriod(FIRST_PERIOD.startsAt, FIRST_PERIOD.endsAt),
          },
        }
      },
    }
  }
  const operationsOf = (orderId: string) =>
    db
      .select()
      .from(fulfillmentOperations)
      .where(eq(fulfillmentOperations.orderId, orderId))
      .orderBy(fulfillmentOperations.componentId, fulfillmentOperations.generation)
  const generations = async (orderId: string) =>
    (await operationsOf(orderId)).map((item) => `${item.generation}:${item.state}`).sort()

  async function removeOrders(ids: string[]) {
    if (!ids.length) return
    await db.transaction(async (tx) => {
      await tx.delete(fulfillmentOperations).where(inArray(fulfillmentOperations.orderId, ids))
      await tx.delete(orderCycles).where(inArray(orderCycles.orderId, ids))
      await tx.delete(componentAcceptances).where(inArray(componentAcceptances.orderId, ids))
      await tx.delete(orderFundings).where(inArray(orderFundings.orderId, ids))
      await tx.delete(orderCharges).where(inArray(orderCharges.orderId, ids))
      await tx.delete(purchasedComponents).where(inArray(purchasedComponents.orderId, ids))
      await tx.delete(familyOrders).where(inArray(familyOrders.id, ids))
    })
  }

  test('saída anual: fila guarda tentativa antes do RPC e alcança o item21 mesmo após reiniciar', async () => {
    const exits = createEarlyExitStore(db)
    const familyId = randomUUID()
    const ids: string[] = []
    for (let i = 0; i < 21; i++) {
      const operationId = randomUUID()
      ids.push(operationId)
      await db.insert(componentEarlyExits).values({
        operationId,
        familyId,
        orderId: randomUUID(),
        componentId: randomUUID(),
        actorId: 'review-queue',
        reason: 'Tentativa sem resposta.',
        endsAt: new Date('2000-01-01T00:00:00Z'),
        createdAt: new Date(Date.UTC(2000, 0, 1, 0, i)),
        updatedAt: new Date(Date.UTC(2000, 0, 1, 0, i)),
        state: 'requested',
        lines: [],
        note: null,
        attemptedAt: new Date(Date.UTC(2000, 0, 1, 0, i)),
        acceptanceRecord: null,
      })
    }
    const cutoff = new Date('2001-01-01T00:00:00Z')
    const attempt = new Date('2002-01-01T00:00:00Z')
    const first = await exits.due(cutoff, 20, attempt)
    expect(first).toEqual(ids.slice(0, 20))
    // Nenhum RPC/settle/ACK: simula queda logo após obter a fila.
    const restarted = createEarlyExitStore(db)
    expect(await restarted.due(cutoff, 20, attempt)).toEqual(ids.slice(20))
    expect(await restarted.due(cutoff, 20, attempt)).toEqual([])
    const persisted = await restarted.get(ids[0]!)
    expect(persisted?.state).toBe('requested')
    expect(persisted?.lines).toEqual([])
    expect(persisted?.updatedAt).toBe(attempt.toISOString())
    expect(persisted?.endsAt).toBe('2000-01-01T00:00:00.000Z')
    const waves = await Promise.all(
      [exits, restarted].map((store) =>
        store.due(new Date('2003-01-01T00:00:00Z'), 10, new Date('2004-01-01T00:00:00Z')),
      ),
    )
    expect(waves.map((wave) => wave.length)).toEqual([10, 10])
    expect(new Set(waves.flat()).size).toBe(20)
    // Limpeza só das linhas desta prova no banco GUID descartável.
    await db.delete(componentEarlyExits).where(eq(componentEarlyExits.familyId, familyId))
  })

  test('saída: extra coterminal exige o contrato anual factual da fonte, não preço ou fim restante', async () => {
    for (const term of ['annual', 'monthly', 'zero-month'] as const) {
      const ctx = setup([ANNUAL_PLAN, ANNUAL_EXTRA])
      const created = await ctx.create()
      await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
      const [order] = await db
        .select()
        .from(familyOrders)
        .where(eq(familyOrders.id, created.orderId))
      const operations = await operationsOf(created.orderId)
      if (!order) throw new Error('Pedido ausente.')
      const base = order.snapshot.components.find(
        (c) => c.delivery.kind !== 'family_profile_extension',
      )
      const extra = order.snapshot.components.find(
        (c) => c.delivery.kind === 'family_profile_extension',
      )
      const nativeBase = operations.find((op) => op.componentId === base?.id)
      if (!base || !extra || nativeBase?.receipt?.status !== 'completed')
        throw new Error('Fonte ausente.')
      const endsAt = term === 'annual' ? '2027-12-01T12:05:00.000Z' : '2027-01-01T12:05:00.000Z'
      // Fixture explícita de contratos já confirmados: não exercita aqui o produtor da cotação.
      // Mantém inclusive o mesmo preço, para impedir inferência de anual por valor cobrado.
      const baseSourceId = nativeBase.receipt.source.id
      const snapshot = {
        ...order.snapshot,
        pricingMode: term === 'monthly' ? 'mixed' : 'one_time',
        components: order.snapshot.components.map((c) => {
          if (c.id === base.id)
            return {
              ...c,
              duration:
                term === 'monthly'
                  ? { kind: 'billing_cycle', intervalMonths: 1 }
                  : { kind: 'calendar_months', months: term === 'annual' ? 12 : 1 },
              billingAgreementRef: term === 'monthly' ? randomUUID() : null,
              autoRenew: term === 'monthly',
            }
          return {
            ...c,
            delivery: {
              ...extra.delivery,
              parent: {
                kind: 'existing_family_license',
                licenseId: baseSourceId,
                expectedLicenseVersion: 1,
              },
            },
            duration: {
              kind: 'co_termed',
              parentComponentId: baseSourceId,
              parentContractVersion: 1,
              endsAt,
            },
            billingAgreementRef: null,
            autoRenew: false,
          }
        }),
      }
      await db
        .update(familyOrders)
        .set({
          snapshot: PurchasedOfferSnapshotV2Schema.parse(snapshot),
          snapshotSha256: snapshotSha256(snapshot),
        })
        .where(eq(familyOrders.id, order.id))
      await db
        .update(purchasedComponents)
        .set({ fundingKind: term === 'monthly' ? 'recurring' : 'one_time' })
        .where(eq(purchasedComponents.componentId, base.id))
      await db
        .update(fulfillmentOperations)
        .set({ period: { startsAt: PAID_AT, endsAt } })
        .where(eq(fulfillmentOperations.orderId, order.id))
      const store = createEarlyExitStore(db)
      const facts = await store.componentFacts(
        order.id,
        extra.id,
        await syntheticEarlyExitAuthority(
          'early-exit',
          {
            operationId: randomUUID(),
            orderId: order.id,
            componentId: extra.id,
            reason: 'Prova do contrato anual.',
          },
          () => now,
        ),
      )
      expect(facts).not.toBeNull()
      expect(facts?.annualParent).toBe(term === 'annual')
      const candidates = await store.candidates(order.familyId, new Date('2026-12-15T12:00:00Z'))
      const candidate = candidates.find((c) => c.componentId === extra.id)
      if (term === 'annual') expect(candidate?.annualParent).toBe(true)
      else expect(candidate).toBeUndefined()
      const { earlyExitRole } = await import('../../src/server/family-order/early-exit')
      if (!facts) throw new Error('Fatos ausentes.')
      expect(earlyExitRole(facts.component, facts.fundingKind, facts.annualParent)).toBe(
        term === 'annual' ? 'extra' : null,
      )
    }
  })

  test('proposta Família: saída antecipada do anual grava a memória e devolve por componente uma vez', async () => {
    const ctx = setup([ANNUAL_PLAN, ANNUAL_EXTRA])
    const created = await ctx.create()
    await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
    const operations = (await operationsOf(created.orderId)).filter(
      (item) => item.state === 'completed',
    )
    expect(operations).toHaveLength(2)
    const [order] = await db.select().from(familyOrders).where(eq(familyOrders.id, created.orderId))
    if (!order) throw new Error('Pedido ausente.')
    const snapshot = order.snapshot.components
    const roleOf = (componentId: string) =>
      snapshot.find((item) => item.id === componentId)?.delivery.kind === 'family_profile_extension'
        ? ('extra' as const)
        : ('base' as const)
    const baseOperation = operations.find((item) => roleOf(item.componentId) === 'base')
    if (!baseOperation) throw new Error('Base ausente.')
    const sources = operations.map((item) => {
      if (item.receipt?.status !== 'completed' || !item.period?.endsAt)
        throw new Error('Entrega sem fonte.')
      return {
        id: item.receipt.source.id,
        version: item.receipt.source.version + 1,
        role: roleOf(item.componentId),
        purchasedStart: item.period.startsAt,
        purchasedEnd: item.period.endsAt,
      }
    })
    const ends: string[] = []
    const refunds: { key: string; paymentId: string; amountCents: number }[] = []
    const exitNow = new Date('2027-06-01T12:05:00.000Z')
    const exits = createEarlyExits({
      store: createEarlyExitStore(db),
      members: {
        async endLicenseEarly(command) {
          ends.push(command.componentId)
          return {
            status: 'completed',
            operationId: command.operationId,
            endsAt: command.endsAt,
            sources,
          }
        },
      },
      refunds: {
        async request(command) {
          refunds.push(command)
          return {
            refund: {
              id: randomUUID(),
              paymentId: command.paymentId,
              key: command.key,
              amountCents: command.amountCents,
              state: 'succeeded',
              providerStatus: 'DEVOLVIDO',
              requestedAt: exitNow.toISOString(),
              completedAt: exitNow.toISOString(),
            },
            refundedCents: command.amountCents,
          }
        },
      },
      clock: () => exitNow,
      log: () => {},
    })
    const before = await exits.overview(
      { familyId: order.familyId },
      await syntheticEarlyExitAuthority('early-exits', { familyId: order.familyId }, () => exitNow),
    )
    expect(before.candidates.map((item) => [item.role, item.paidCents]).sort()).toEqual([
      ['base', 319_000],
      ['extra', 53_900],
    ])
    const operationId = randomUUID()
    const request = {
      operationId,
      orderId: created.orderId,
      componentId: baseOperation.componentId,
      reason: 'A família pediu para sair do plano.',
    }
    const accepted = await exits.request(
      request,
      EARLY_EXIT_ADMIN,
      await syntheticEarlyExitAuthority('early-exit', request, () => exitNow),
    )
    expect(accepted.state).toBe('requested')
    expect(ends).toHaveLength(0)
    await exits.cycle()
    const exit = await createEarlyExitStore(db).get(operationId)
    if (!exit) throw new Error('Saída ausente')
    expect(exit.state).toBe('completed')
    expect(exit.endsAt).toBe(exitNow.toISOString())
    // Um pagamento financia os dois componentes: duas devoluções parciais dele, cada uma com a sua parte.
    const paymentId = ctx.payments.oneTime()
    expect(refunds.map((item) => item.paymentId)).toEqual([paymentId, paymentId])
    expect(exit.lines.map((line) => line.memory?.paidCents).sort()).toEqual(
      [319_000, 53_900].sort(),
    )
    expect(
      exit.lines.every(
        (line) =>
          line.refundState === 'succeeded' &&
          line.memory?.exitAt === exitNow.toISOString() &&
          line.refundCents === line.memory.refundCents &&
          line.refundCents > 0,
      ),
    ).toBe(true)
    // Repetir retoma a mesma operação: nada é encerrado ou devolvido de novo.
    expect(
      await exits.request(
        request,
        EARLY_EXIT_ADMIN,
        await syntheticEarlyExitAuthority('early-exit', request, () => exitNow),
      ),
    ).toEqual(exit)
    expect(ends).toHaveLength(1)
    expect(refunds).toHaveLength(2)
    const after = await exits.overview(
      { familyId: order.familyId },
      await syntheticEarlyExitAuthority('early-exits', { familyId: order.familyId }, () => exitNow),
    )
    expect(after.candidates).toEqual([])
    expect(after.exits.map((item) => item.operationId)).toEqual([operationId])
    expect(
      await createEarlyExitStore(db).due(
        new Date('2030-01-01T00:00:00.000Z'),
        10,
        new Date('2030-01-01T00:02:00.000Z'),
      ),
    ).toEqual([])
    // O banco recusa linhas de devolução antes da resposta do Members.
    const invalid = await db
      .execute(sql`
        insert into funil.component_early_exits (operation_id, family_id, order_id, component_id,
          actor_id, reason, ends_at, state, note, lines, created_at, updated_at)
        values (${randomUUID()}::uuid, ${order.familyId}::uuid, ${order.id}::uuid,
          ${baseOperation.componentId}::uuid, 'admin-1', 'x', now(), 'requested', null,
          '[{"sourceId":"x"}]'::jsonb, now(), now())`)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(invalid).toBeInstanceOf(Error)
  })

  test('saída em aceite impede compra concorrente, inclusive se já existia antes de conferir a cotação', async () => {
    const previous = now
    try {
      for (const moment of ['before', 'during'] as const) {
        now = new Date('2026-12-01T12:03:00Z')
        const ctx = setup([ANNUAL_PLAN])
        const base = await ctx.create()
        await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
        const detail = await ctx.store.detail(base.orderId)
        if (!detail) throw new Error('Pedido ausente.')
        const componentId = detail.order.snapshot.components[0]!.id
        now = new Date('2026-12-01T12:07:00Z')
        const priorState = await ctx.store.captureFamilyState(detail.order.familyId)
        const begin = async () => {
          const command = {
            operationId: randomUUID(),
            orderId: base.orderId,
            componentId,
            reason: 'Saída aguardando confirmação nativa.',
          }
          const authority = await syntheticEarlyExitAuthority('early-exit', command, () => now)
          const exitStore = createEarlyExitStore(db),
            facts = await exitStore.componentFacts(base.orderId, componentId, authority)
          if (!facts?.basis) throw new Error('Fatos entregues ausentes')
          const result = await exitStore.begin(
            {
              ...command,
              familyId: facts.familyId,
              actorId: EARLY_EXIT_ADMIN,
              endsAt: now,
              now,
              expectedState: facts.expectedState,
              basis: facts.basis,
            },
            authority,
          )
          expect(await ctx.store.captureFamilyState(detail.order.familyId)).not.toBe(priorState)
          return result
        }
        ctx.requote([ANNUAL_LIBRARY])
        const claim = ctx.catalog.claim
        if (moment === 'before') await begin()
        else
          ctx.catalog.claim = async (id) => {
            const quote = await claim(id)
            await begin()
            return quote
          }
        const calls = ctx.payments.calls.length
        expect(await failure(ctx.create())).toBeInstanceOf(FamilyOrderConflictError)
        expect(ctx.payments.calls.length).toBe(calls)
      }
    } finally {
      now = previous
    }
  })

  test('FAM36B: pedido aceito entre snapshot e begin recusa saída; pendência anterior também recusa', async () => {
    const previous = now
    const ids: string[] = []
    try {
      const ctx = setup([ANNUAL_PLAN]),
        base = await ctx.create()
      ids.push(base.orderId)
      await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
      const detail = await ctx.store.detail(base.orderId),
        componentId = detail?.order.snapshot.components[0]?.id
      if (!detail || !componentId) throw new Error('Pedido entregue ausente')
      now = new Date('2026-12-01T12:07:00Z')
      const command = {
          operationId: randomUUID(),
          orderId: base.orderId,
          componentId,
          reason: 'Conferência concorrente da saída.',
        },
        store = createEarlyExitStore(db)
      const authority = await syntheticEarlyExitAuthority('early-exit', command, () => now),
        facts = await store.componentFacts(base.orderId, componentId, authority)
      if (!facts?.basis) throw new Error('Fatos entregues ausentes')
      ctx.requote([ANNUAL_LIBRARY])
      ids.push((await ctx.create()).orderId)
      const begin = (f: NonNullable<typeof facts>) => {
        if (!f.basis) throw new Error('Período ausente')
        return store.begin(
          {
            ...command,
            familyId: f.familyId,
            actorId: EARLY_EXIT_ADMIN,
            endsAt: now,
            now,
            expectedState: f.expectedState,
            basis: f.basis,
          },
          authority,
        )
      }
      expect(await failure(begin(facts))).toBeInstanceOf(FamilyOrderConflictError)
      const fresh = await store.componentFacts(base.orderId, componentId, authority)
      if (!fresh) throw new Error('Fatos ausentes')
      expect(await failure(begin(fresh))).toBeInstanceOf(FamilyOrderConflictError)
      expect(await store.get(command.operationId)).toBeNull()
    } finally {
      await removeOrders(ids)
      now = previous
    }
  })

  test('FAM33 budget: expiração depois de INSERT reverte aceite; trava anterior não renova janela', async () => {
    const ctx = setup([ANNUAL_PLAN]),
      base = await ctx.create()
    await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
    const detail = await ctx.store.detail(base.orderId),
      componentId = detail?.order.snapshot.components[0]?.id
    if (!detail || !componentId) throw new Error('Pedido entregue ausente')
    for (const point of ['family_lock', 'after_insert', 'deferred_insert'] as const) {
      let observed = new Date('2026-12-01T12:07:00Z')
      const command = {
          operationId: randomUUID(),
          orderId: base.orderId,
          componentId,
          reason: 'Teste da janela original.',
        },
        store = createEarlyExitStore(db),
        authority = await syntheticEarlyExitAuthority('early-exit', command, () => observed),
        facts = await store.componentFacts(base.orderId, componentId, authority)
      if (!facts?.basis) throw new Error('Fatos ausentes')
      const key =
        point === 'family_lock'
          ? `family-order:${facts.familyId}`
          : `fam33-insert:${command.operationId}`
      let release = () => {},
        ready = () => {}
      const gate = new Promise<void>((resolve) => {
          release = resolve
        }),
        arrived = new Promise<void>((resolve) => {
          ready = resolve
        })
      const triggerDefinition =
        point === 'deferred_insert'
          ? 'create constraint trigger fam33_wait_insert after insert on funil.component_early_exits deferrable initially deferred'
          : 'create trigger fam33_wait_insert before insert on funil.component_early_exits'
      if (point !== 'family_lock')
        await client.unsafe(
          `create function funil.fam33_wait_insert() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('${key}',0)); return NEW; end $$; ${triggerDefinition} for each row when (NEW.operation_id='${command.operationId}'::uuid) execute function funil.fam33_wait_insert()`,
        )
      const blocker = client.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
        ready()
        await gate
      })
      await arrived
      const pending = failure(
        store.begin(
          {
            ...command,
            familyId: facts.familyId,
            actorId: EARLY_EXIT_ADMIN,
            endsAt: observed,
            now: observed,
            expectedState: facts.expectedState,
            basis: facts.basis,
          },
          authority,
        ),
      )
      try {
        let witnessed = false
        for (let i = 0; i < 200; i++) {
          const [row] =
            await client`select exists(select 1 from pg_locks where locktype='advisory' and not granted and database=(select oid from pg_database where datname=current_database())) as blocked`
          if (row?.blocked) {
            witnessed = true
            break
          }
          await Bun.sleep(5)
        }
        expect(witnessed).toBe(true)
        observed = new Date(observed.getTime() + 2001)
        release()
        await blocker
        expect(await pending).toMatchObject({ code: 'EARLY_EXIT_AUTHORITY_UNAVAILABLE' })
        expect(await store.get(command.operationId)).toBeNull()
      } finally {
        release()
        await blocker
        await pending
        if (point !== 'family_lock')
          await client.unsafe(
            'drop trigger fam33_wait_insert on funil.component_early_exits; drop function funil.fam33_wait_insert()',
          )
      }
    }
  }, 15000)

  test('FAM-11: base entregue depois do claim impede segunda cobrança com cobertura antiga', async () => {
    const ctx = setup([MONTHLY_PLAN])
    const originalClaim = ctx.catalog.claim
    let release = () => {}
    let claimed = () => {}
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    const arrived = new Promise<void>((resolve) => {
      claimed = resolve
    })
    let first = true
    ctx.catalog.claim = async (id) => {
      const quote = await originalClaim(id)
      if (first) {
        first = false
        claimed()
        await held
      }
      return quote
    }
    const secondInput = ctx.input()
    const second = failure(ctx.service.create(secondInput))
    try {
      await arrived
      ctx.requote([MONTHLY_PLAN])
      const winnerInput = ctx.input()
      const winner = await ctx.service.create(winnerInput)
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect((await ctx.status(winner.orderId)).state).toBe('fulfilled')
      release()
      expect(await second).toBeInstanceOf(FamilyOrderConflictError)
      expect(ctx.payments.calls).toHaveLength(1)
      // O Catalog pode reentregar o mesmo claim antigo: a cobertura atual não o promove.
      ctx.stages.family.coverage = async () => ({
        asOf: now.toISOString(),
        activeFamilyPlan: {
          includesGame: true,
          includesFreeTools: true,
          includesDigitalCatalog: true,
        },
        admittedProfiles: 0,
        gameCoveredProfiles: 0,
        freeToolsCoveredProfiles: 0,
        libraries: [],
      })
      expect(await failure(ctx.service.create(secondInput))).toBeInstanceOf(
        FamilyOrderConflictError,
      )
      expect(
        await ctx.store.findByIdempotency(ctx.accountId, secondInput.idempotencyKey),
      ).toBeNull()
      expect(ctx.payments.calls).toHaveLength(1)
      // O replay do vencedor atravessa a cerca sem novo efeito nem nova cotação.
      expect((await ctx.service.create(winnerInput)).orderId).toBe(winner.orderId)
      expect(ctx.payments.calls).toHaveLength(1)
    } finally {
      release()
      await second
    }
  }, 60_000)

  test('FAM-11: captura nova permite renovação anual explícita e contratação após o fim', async () => {
    const ctx = setup([ANNUAL_PLAN])
    const first = await ctx.create()
    await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
    expect((await ctx.status(first.orderId)).state).toBe('fulfilled')
    const receipt = [...ctx.members.receipts.values()][0]
    const operation = (await operationsOf(first.orderId))[0]
    if (receipt?.status !== 'completed' || !operation?.period?.endsAt)
      throw new Error('Entrega ausente.')
    const base = {
      licenseId: receipt.source.id,
      licenseVersion: receipt.source.version,
      pricingMode: 'one_time' as const,
      periodStart: PAID_AT,
      periodEnd: operation.period.endsAt,
      extraProfiles: 0,
      renewed: false,
    }
    const startsAt = base.periodEnd
    const endsAt = '2028-12-01T12:05:00.000Z'
    now = new Date('2027-11-15T12:00:00.000Z')
    ctx.stages.family.coverage = async () => ({
      asOf: now.toISOString(),
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: true,
        base,
      },
      admittedProfiles: 0,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: [],
    })
    const renewalQuote = ctx.requote([ANNUAL_PLAN], (quote) =>
      FamilyPricingQuoteSchema.parse({
        ...quote,
        snapshot: {
          ...quote.snapshot,
          quotedAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + 3600000).toISOString(),
        },
        eligibility: {
          ...quote.eligibility,
          coverage: {
            ...quote.eligibility.coverage,
            asOf: now.toISOString(),
            activeFamilyPlan: {
              includesGame: true,
              includesFreeTools: true,
              includesDigitalCatalog: true,
              base,
            },
          },
        },
        components: quote.components.map((item) => ({
          ...item,
          renewsLicense: {
            licenseId: base.licenseId,
            licenseVersion: base.licenseVersion,
            startsAt,
            endsAt,
          },
        })),
      }),
    )
    const renewalInput = ctx.input({ acceptances: acceptancesFor(renewalQuote, now.toISOString()) })
    const renewal = await ctx.service.create(renewalInput)
    expect(ctx.payments.calls).toHaveLength(2)
    expect((await ctx.service.create(renewalInput)).orderId).toBe(renewal.orderId)
    expect(ctx.payments.calls).toHaveLength(2)
    const renewalPayment = ctx.payments.created.find((item) => item.orderId === renewal.orderId)
    if (!renewalPayment) throw new Error('Cobrança da renovação ausente.')
    await ctx.webhook(paymentEvents.oneTimePaid(renewalPayment.paymentId, now.toISOString()))
    expect((await ctx.status(renewal.orderId)).state).toBe('fulfilled')
    now = new Date('2029-01-01T12:00:00.000Z')
    ctx.stages.family.coverage = async () => ({
      asOf: now.toISOString(),
      activeFamilyPlan: null,
      admittedProfiles: 0,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: [],
    })
    const freshQuote = ctx.requote([MONTHLY_PLAN], (quote) =>
      FamilyPricingQuoteSchema.parse({
        ...quote,
        snapshot: {
          ...quote.snapshot,
          quotedAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + 3600000).toISOString(),
        },
        eligibility: {
          ...quote.eligibility,
          coverage: { ...quote.eligibility.coverage, asOf: now.toISOString() },
        },
      }),
    )
    await ctx.create({ acceptances: acceptancesFor(freshQuote, now.toISOString()) })
    expect(ctx.payments.calls).toHaveLength(3)
  }, 60_000)

  test('autoridade revogada não retoma cobrança de pedido conhecido antes sem efeito financeiro', async () => {
    const source = inMemoryCredits(10000)
    let unavailable = true
    const ctx = setup([ANNUAL_PLAN], 10000, {
      ...source.port,
      async reserve(command) {
        if (unavailable)
          throw new OrderDependencyUnavailableError(
            'payments',
            'Indisponível na primeira tentativa.',
          )
        return source.port.reserve(command)
      },
    })
    const input = ctx.input(ctx.credit(5000))
    try {
      expect(await failure(ctx.service.create(input))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
      unavailable = false
      ctx.stages.family.buyerFamily = async () => {
        throw new FamilyOrderConflictError('Permissão de cobrança revogada.')
      }
      expect(await failure(ctx.service.create(input))).toBeInstanceOf(FamilyOrderConflictError)
      expect(ctx.payments.calls).toHaveLength(0)
      expect(source.applications.size).toBe(0)
    } finally {
      const stored = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      if (stored) await removeOrders([stored.id])
    }
  })

  test('assinatura pela conta: o aceite gravado é o que a mesma chave repete', async () => {
    const ctx = setup([ANNUAL_PLAN])
    const input = ctx.input()
    try {
      expect(await ctx.service.acceptedAt(ctx.accountId, input.idempotencyKey)).toBeNull()
      const order = await ctx.service.create(input)
      const lookup = { idempotencyKey: input.idempotencyKey, quoteId: input.quoteId }
      async function recover(id: string, request = lookup) {
        const authority = await syntheticFamilyAccountAuthority('subscribe-status', id, request)
        return ctx.service.status(id, request, authority)
      }
      const calls = ctx.payments.calls.length
      expect((await recover(ctx.accountId)).orderId).toBe(order.orderId)
      expect(await failure(recover(randomUUID()))).toBeInstanceOf(FamilyOrderNotFoundError)
      expect(
        await failure(recover(ctx.accountId, { ...lookup, quoteId: randomUUID() })),
      ).toBeInstanceOf(FamilyOrderNotFoundError)
      expect(ctx.payments.calls).toHaveLength(calls)
      const stored = await ctx.service.acceptedAt(ctx.accountId, input.idempotencyKey)
      expect(stored).toBe(input.acceptances[0]?.acceptedAt ?? null)
      // Outra conta com a mesma chave não enxerga o aceite.
      expect(await ctx.service.acceptedAt(randomUUID(), input.idempotencyKey)).toBeNull()
      // Com o instante gravado, a repetição é o mesmo pedido; com outro, outra compra recusada.
      expect((await ctx.service.create(input)).orderId).toBe(order.orderId)
      const later = new Date(Date.parse(stored ?? '') + 1000).toISOString()
      expect(
        await failure(
          ctx.service.create({
            ...input,
            acceptances: input.acceptances.map((item) => ({ ...item, acceptedAt: later })),
          }),
        ),
      ).toBeInstanceOf(FamilyOrderConflictError)
      expect(ctx.payments.calls).toHaveLength(1)
    } finally {
      const stored = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      if (stored) await removeOrders([stored.id])
    }
  })

  test('lote 6: criança extra depois de assinar pela conta; mensal entra na fila, anual termina com a base', async () => {
    for (const plano of ['mensal', 'anual'] as const) {
      const monthly = plano === 'mensal'
      const ctx = setup([monthly ? MONTHLY_PLAN : ANNUAL_PLAN])
      const base = await ctx.create()
      now = new Date('2026-12-01T12:06:00.000Z')
      expect(
        await ctx.webhook(
          monthly ? ctx.firstCycle() : paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT),
        ),
      ).toBe(200)
      const [baseOperation] = await operationsOf(base.orderId)
      if (baseOperation?.receipt?.status !== 'completed') throw new Error('Base não entregue.')
      const source = baseOperation.receipt.source
      const term = {
        licenseId: source.id,
        licenseVersion: source.version,
        periodStart: QUOTED_AT,
        periodEnd: monthly ? JANUARY.period.startsAt : '2027-12-01T12:00:00.000Z',
      }
      let extraProfiles = 0
      const family = ctx.stages.family
      family.coverage = async ({ libraries }) => ({
        asOf: QUOTED_AT,
        activeFamilyPlan: {
          includesGame: true,
          includesFreeTools: true,
          includesDigitalCatalog: true,
          base: cotermQuote(term, { item: monthly ? MONTHLY_EXTRA : ANNUAL_EXTRA, extraProfiles })
            .base,
        },
        admittedProfiles: 2,
        gameCoveredProfiles: 2,
        freeToolsCoveredProfiles: 2,
        libraries: libraries.map((library) => ({ library, coveredProfiles: 2 })),
      })
      const quote = ctx.requote(
        [MONTHLY_EXTRA],
        () => cotermQuote(term, { item: monthly ? MONTHLY_EXTRA : ANNUAL_EXTRA }).quote,
      )
      // A mensalidade da base como a régua da criança extra a lê (SQL real).
      const reader = createExtraBaseBillingStore(db)
      const readAuthority = await syntheticFamilyAccountAuthority('extra-quote', ctx.accountId, {
        extras: 1,
      })
      expect(await reader.billing(ctx.stages.familyId, source.id, readAuthority)).toEqual(
        monthly
          ? {
              kind: 'monthly',
              chargeState: 'paid',
              paidThrough: FIRST_PERIOD.endsAt,
              awaitingPeriod: false,
            }
          : { kind: 'none' },
      )
      const { email: _email, ...payer } = PAYER
      const card = { kind: 'card' as const, ...CARD }
      const pay = monthly ? card : { kind: 'pix' as const }
      const request = (payment: typeof card | { kind: 'pix' } = pay) => ({
        idempotencyKey: randomUUID(),
        quoteId: quote.snapshot.id,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesFor(quote).map(({ acceptedAt: _at, ...item }) => item),
        payer,
        payment,
      })
      const extraInput = (body: ReturnType<typeof request>): CreateFamilyOrderInput => ({
        accountId: ctx.accountId,
        idempotencyKey: body.idempotencyKey,
        quoteId: body.quoteId,
        checkoutContextId: body.checkoutContextId,
        acceptances: acceptancesFor(quote),
        workshopRefs: [],
        courseCredit: null,
        payer: PAYER,
        oneTimeMethod: body.payment,
        recurringCard: null,
      })
      const createExtra = async (body: ReturnType<typeof request>) =>
        ctx.service.createExtraForAccount(
          extraInput(body),
          await syntheticFamilyAccountAuthority('extra-order', ctx.accountId, body),
          body,
        )
      const created: string[] = []
      try {
        if (monthly) {
          // A extra coterminal não entra pela porta da assinatura (sem login recente nem as
          // guardas da mensalidade).
          const body = {
            idempotencyKey: randomUUID(),
            quoteId: quote.snapshot.id,
            checkoutContextId: quote.checkoutContextId,
            acceptances: acceptancesFor(quote).map(({ acceptedAt: _at, ...item }) => item),
            courseCredit: null,
            payer,
            payment: card,
          }
          expect(
            await failureMessage(
              ctx.service.createForAccount(
                {
                  ...extraInput({ ...request(), idempotencyKey: body.idempotencyKey }),
                  oneTimeMethod: card,
                  recurringCard: CARD,
                },
                await syntheticFamilyAccountAuthority('subscribe-order', ctx.accountId, body),
                body,
              ),
            ),
          ).toBe('Esta cotação é de criança extra. Inclua a criança extra pela Conta.')
          // A mensal é só no cartão, como a cotação mostrou.
          expect(await failure(createExtra(request({ kind: 'pix' })))).toBeInstanceOf(
            FamilyOrderValidationError,
          )
        }
        // Cotação de outra coisa (a base inteira) pela porta da criança extra: recusada.
        const other = familyQuote([monthly ? MONTHLY_PLAN : ANNUAL_PLAN])
        const otherBody = {
          ...request(),
          quoteId: other.snapshot.id,
          checkoutContextId: other.checkoutContextId,
          acceptances: acceptancesFor(other).map(({ acceptedAt: _at, ...item }) => item),
        }
        ctx.requote([MONTHLY_EXTRA], () => other)
        expect(
          await failureMessage(
            ctx.service.createExtraForAccount(
              { ...extraInput(otherBody), acceptances: acceptancesFor(other) },
              await syntheticFamilyAccountAuthority('extra-order', ctx.accountId, otherBody),
              otherBody,
            ),
          ),
        ).toBe('Esta cotação não é de criança extra da sua família.')
        // A quarta extra, conferida de novo depois de reservar a cotação.
        extraProfiles = 3
        const limit = await failure(createExtra(request()))
        expect(limit).toBeInstanceOf(FamilyExtraRefusedError)
        expect((limit as FamilyExtraRefusedError).reason).toBe('FAMILY_EXTRA_LIMIT')
        extraProfiles = 0
        // Cotação vencida.
        const before = now
        now = new Date('2026-12-01T13:00:00.000Z')
        expect(await failure(createExtra(request()))).toBeInstanceOf(FamilyQuoteExpiredError)
        now = before
        // O pedido: cobrança única coterminal, sem assinatura nova.
        const body = request()
        const order = await createExtra(body)
        created.push(order.orderId)
        const [stored] = await db
          .select()
          .from(familyOrders)
          .where(eq(familyOrders.id, order.orderId))
        const component = stored?.snapshot.components[0]
        expect(component?.delivery).toMatchObject({
          parent: {
            kind: 'existing_family_license',
            licenseId: source.id,
            expectedLicenseVersion: source.version,
          },
        })
        expect(component?.duration).toEqual({
          kind: 'co_termed',
          parentComponentId: source.id,
          parentContractVersion: source.version,
          endsAt: term.periodEnd,
        })
        const charges = await db
          .select()
          .from(orderCharges)
          .where(eq(orderCharges.orderId, order.orderId))
        expect(charges.map((charge) => charge.kind)).toEqual(['one_time'])
        const payment = ctx.payments.created.find((item) => item.orderId === order.orderId)
        if (!payment) throw new Error('Cobrança da extra ausente.')
        now = new Date(now.getTime() + 60_000)
        expect(
          await ctx.webhook(paymentEvents.oneTimePaid(payment.paymentId, now.toISOString())),
        ).toBe(200)
        expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
        const riders = await db
          .select()
          .from(recurringRiders)
          .where(eq(recurringRiders.orderId, order.orderId))
        if (monthly) {
          expect(riders).toHaveLength(1)
          expect(riders[0]).toMatchObject({
            state: 'joining',
            baseOrderId: base.orderId,
            monthlyCents: MONTHLY_EXTRA.cents,
          })
        } else expect(riders).toEqual([])
        // Já paga e entregue, a extra conta no teto: a mesma chave devolve o mesmo pedido.
        extraProfiles = 3
        expect((await createExtra(body)).orderId).toBe(order.orderId)
      } finally {
        await db.delete(recurringRiders).where(inArray(recurringRiders.orderId, created))
        await removeOrders([...created, base.orderId])
      }
    }
  })

  test('gestor familiar atual seleciona licença paga por outro adulto sem assumir a compra', async () => {
    const ctx = setup([ANNUAL_LIBRARY]),
      profileId = randomUUID(),
      guardianId = randomUUID()
    ctx.stages.familyProfiles.add(profileId)
    const order = await ctx.create()
    await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
    const component = order.components[0]
    if (!component) throw new Error('Componente ausente.')
    expect(
      await ctx.service.selectProfiles({
        accountId: guardianId,
        orderId: order.orderId,
        componentId: component.componentId,
        operationId: randomUUID(),
        profileIds: [profileId],
      }),
    ).toMatchObject({ allocated: 1 })
    expect(await failure(ctx.service.status(guardianId, order.orderId))).toBeInstanceOf(Error)
    expect((await ctx.store.detail(order.orderId))?.order.accountId).toBe(ctx.accountId)
    expect(ctx.payments.calls).toHaveLength(1)
  })

  test('janela original vencida aguardando a trava familiar desfaz a criação antes de crédito/cobrança', async () => {
    const ctx = setup([ANNUAL_PLAN], 5000),
      held = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    ctx.stages.family.buyerFamily = async () => {
      const startedAt = now.getTime()
      return {
        familyId: ctx.stages.familyId,
        remainingMs: () => 2_000,
        assertCurrent() {
          if (now.getTime() - startedAt >= 2000)
            throw new OrderDependencyUnavailableError('P1-02', 'Janela original vencida.')
        },
      }
    }
    const blocker = db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`family-order:${ctx.stages.familyId}`}, 0))`,
      )
      const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
      if (!row) throw new Error('PID da barreira ausente.')
      held.resolve(row.pid)
      await release.promise
    })
    const pid = await held.promise
    const attempt = failure(ctx.create(ctx.credit(5000)))
    try {
      const deadline = performance.now() + 3000
      let blocked = false
      while (!blocked && performance.now() < deadline) {
        const [row] = await db.execute<{ blocked: boolean }>(
          sql`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`,
        )
        blocked = row?.blocked === true
        if (!blocked) await new Promise<void>((resolve) => setImmediate(resolve))
      }
      expect(blocked).toBe(true)
      now = new Date(now.getTime() + 2001)
    } finally {
      release.resolve()
      await blocker
    }
    expect(await attempt).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(
      await db.select().from(familyOrders).where(eq(familyOrders.accountId, ctx.accountId)),
    ).toHaveLength(0)
    expect(ctx.credits.applications.size).toBe(0)
    expect(ctx.payments.calls).toHaveLength(0)
  })

  test('consultas canônicas avançam em lote5 e reivindicações concorrentes não repetem o lote', async () => {
    const contexts: ReturnType<typeof setup>[] = [],
      ids: string[] = []
    try {
      for (let index = 0; index < 6; index++) {
        const ctx = setup([ANNUAL_LIBRARY])
        ids.push((await ctx.create()).orderId)
        contexts.push(ctx)
      }
      const first = contexts[0]
      if (!first) throw new Error('Cenários ausentes.')
      now = new Date('2026-12-01T12:10:00.000Z')
      expect(await first.service.runPaymentRecoveryCycle()).toBe(5)
      expect(await first.service.runPaymentRecoveryCycle()).toBe(1)
      expect(new Set(first.payments.paidLookups).size).toBe(6)
      for (const ctx of contexts) expect(ctx.payments.calls).toHaveLength(1)
      now = new Date('2026-12-01T12:30:00.000Z')
      const claim = { now, cutoff: new Date('2026-12-01T12:28:00.000Z'), limit: 3 }
      const claims = await Promise.all([
        first.store.claimPaymentLookups(claim),
        first.store.claimPaymentLookups(claim),
      ])
      expect(claims.map((items) => items.length)).toEqual([3, 3])
      expect(new Set(claims.flat().map((item) => item.id)).size).toBe(6)
      expect(claims.flat().every((item) => ids.includes(item.orderId))).toBe(true)
    } finally {
      await removeOrders(ids)
    }
  }, 60_000)

  test('retomada financeira limita o lote e avança além dos pedidos que continuam falhando', async () => {
    const source = inMemoryCredits(10000)
    const attempts: string[] = []
    const contexts: ReturnType<typeof setup>[] = []
    const ids: string[] = []
    try {
      for (let count = 0; count < 6; count++) {
        const ctx = setup([ANNUAL_PLAN], 10000, {
          ...source.port,
          reserve: async (command) => {
            attempts.push(command.orderId)
            throw new OrderDependencyUnavailableError('payments', 'Payments indisponível.')
          },
        })
        const input = ctx.input(ctx.credit(5000))
        expect(await failure(ctx.service.create(input))).toBeInstanceOf(
          OrderDependencyUnavailableError,
        )
        const order = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
        if (!order) throw new Error('Intenção de crédito não gravada.')
        contexts.push(ctx)
        ids.push(order.id)
      }
      const first = contexts[0]
      if (!first) throw new Error('Família ausente.')
      now = new Date('2026-12-01T12:20:00.000Z')
      attempts.length = 0
      await first.cycle()
      const firstBatch = attempts.length
      await first.cycle()
      expect(firstBatch).toBe(5)
      expect(attempts).toHaveLength(6)
      expect(new Set(attempts).size).toBe(6)
      expect(ids.every((id) => attempts.includes(id))).toBe(true)
      for (const ctx of contexts) expect(ctx.payments.created).toHaveLength(0)
      for (const id of ids) {
        const detail = await first.store.detail(id)
        expect(detail?.order.creditState).toBe('pending')
        expect(detail?.charges).toMatchObject([{ state: 'pending', attemptedAt: null }])
      }
      now = new Date('2026-12-01T12:30:00.000Z')
      const claim = { cutoff: new Date('2026-12-01T12:28:00.000Z'), now, limit: 3 }
      const parallel = await Promise.all([
        first.store.claimCreditDue(claim),
        first.store.claimCreditDue(claim),
      ])
      expect(parallel.map((batch) => batch.length)).toEqual([3, 3])
      expect(new Set(parallel.flat()).size).toBe(6)
      expect(ids.every((id) => parallel.flat().includes(id))).toBe(true)
    } finally {
      await removeOrders(ids)
    }
  }, 60000)

  test.each([
    ['open', 0],
    ['lost', 0],
    ['lost', 5_000],
  ] as const)(
    'avulso pago sem webhook, criação %s e crédito %d, é recuperado uma vez',
    async (creation, creditCents) => {
      const ctx = setup([ANNUAL_PLAN], creditCents)
      ctx.payments.behavior.one_time = creation
      const order = await ctx.create(ctx.credit(creditCents))
      const payment = ctx.payments.created.find((item) => item.kind === 'one_time')
      const call = ctx.payments.calls.find((item) => item.kind === 'one_time')
      if (!payment || !call) throw new Error('Cobrança original ausente.')
      ctx.payments.paidByKey.set(call.idempotencyKey, { ...payment, paidAt: new Date(PAID_AT) })
      now = new Date('2026-12-01T12:10:00.000Z')
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      expect(ctx.payments.calls).toHaveLength(1)
      expect(ctx.members.commands).toHaveLength(1)
      const detail = await ctx.store.detail(order.orderId)
      expect(
        detail?.fundings.find((item) => item.sourceKind === 'payment')?.confirmedAt?.toISOString(),
      ).toBe(PAID_AT)
      expect(ctx.credits.states()).toEqual(creditCents > 0 ? ['applied'] : [])
      expect(await ctx.webhook(paymentEvents.oneTimePaid(payment.paymentId, PAID_AT))).toBe(200)
      await ctx.cycle()
      expect(ctx.members.commands).toHaveLength(1)
      expect(await operationsOf(order.orderId)).toHaveLength(1)
    },
    60_000,
  )

  test('webhook e reconciliação concorrentes deixam uma entrega e não repetem cobrança', async () => {
    const ctx = setup([ANNUAL_LIBRARY])
    const order = await ctx.create()
    const payment = ctx.payments.created.find((item) => item.kind === 'one_time')
    const call = ctx.payments.calls.find((item) => item.kind === 'one_time')
    if (!payment || !call) throw new Error('Cobrança original ausente.')
    ctx.payments.paidByKey.set(call.idempotencyKey, { ...payment, paidAt: new Date(PAID_AT) })
    now = new Date('2026-12-01T12:10:00.000Z')
    expect(
      (
        await Promise.all([
          ctx.webhook(paymentEvents.oneTimePaid(payment.paymentId, PAID_AT)),
          ctx.service.runPaymentRecoveryCycle(),
        ])
      )[0],
    ).toBe(200)
    await ctx.cycle()
    expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    expect(ctx.members.receipts.size).toBe(1)
    expect(await operationsOf(order.orderId)).toHaveLength(1)
    expect(ctx.payments.calls).toHaveLength(1)
  }, 60_000)

  test.each([
    'missing',
    'amount',
    'origin',
    'identity',
    'future',
  ] as const)('consulta %s mantém UNKNOWN e não cria financiamento sem fonte compatível', async (kind) => {
    const ctx = setup([ANNUAL_LIBRARY])
    ctx.payments.behavior.one_time = 'lost'
    const order = await ctx.create()
    try {
      const payment = ctx.payments.created.find((item) => item.kind === 'one_time')
      const call = ctx.payments.calls.find((item) => item.kind === 'one_time')
      if (!payment || !call) throw new Error('Cobrança original ausente.')
      if (kind !== 'missing')
        ctx.payments.paidByKey.set(call.idempotencyKey, {
          ...payment,
          amountCents: kind === 'amount' ? payment.amountCents + 1 : payment.amountCents,
          orderId: kind === 'origin' ? randomUUID() : payment.orderId,
          chargeId: kind === 'identity' ? randomUUID() : payment.chargeId,
          paidAt: new Date(kind === 'future' ? '2026-12-02T12:05:00.000Z' : PAID_AT),
        })
      now = new Date('2026-12-01T12:10:00.000Z')
      await ctx.cycle()
      const detail = await ctx.store.detail(order.orderId)
      expect(detail?.charges).toMatchObject([{ state: 'pending', paymentId: null }])
      expect(detail?.fundings).toMatchObject([{ state: 'pending', confirmedAt: null }])
      expect(ctx.payments.calls).toHaveLength(1)
      expect(ctx.members.commands).toHaveLength(0)
      expect((await ctx.status(order.orderId)).state).toBe('awaiting_payment')
    } finally {
      await removeOrders([order.orderId])
    }
  }, 60_000)

  describe('cenários do aceite', () => {
    test('1 e 2: mensal, anual e oficina com vigências próprias; aviso repetido e fora de ordem, uma licença', async () => {
      const ctx = setup([MONTHLY_PLAN, ANNUAL_LIBRARY])
      const order = await ctx.create({ workshopRefs: ['oficina-online-dezembro'] })
      expect(order.state).toBe('awaiting_payment')
      expect(ctx.payments.calls.map((call) => [call.kind, call.amountCents])).toEqual([
        ['subscription', 9700],
        ['one_time', 19900 + 8990],
      ])
      for (const call of ctx.payments.calls)
        expect(call.metadata).toMatchObject({
          billingAudienceSource: 'family-order-v1',
          familyOrderId: order.orderId,
        })
      const paidPlan = ctx.firstCycle()
      const paidOneTime = paymentEvents.oneTimePaid(
        ctx.payments.oneTime(),
        '2026-12-01T12:06:00.000Z',
      )
      // Avulso antes do plano; cada um repetido com a mesma entrega e com entregas diferentes.
      for (const [body, delivery] of [
        [paidOneTime, 'a-1'],
        [paidPlan, 'a-2'],
        [paidOneTime, 'a-3'],
        [paidPlan, 'a-2'],
        [paidPlan, 'a-4'],
      ] as const)
        expect(await ctx.webhook(body, delivery)).toBe(200)
      const view = await ctx.status(order.orderId)
      const [plan, library, workshop] = view.components
      expect(plan).toMatchObject({ deliveryState: 'completed', period: FIRST_PERIOD })
      expect(library).toMatchObject({
        deliveryState: 'completed',
        period: { startsAt: '2026-12-01T12:06:00.000Z', endsAt: '2027-12-01T12:06:00.000Z' },
      })
      expect(workshop).toMatchObject({ deliveryState: 'awaiting_dependency', dependency: 'P1-16' })
      expect(view.state).toBe('paid_pending_fulfillment')
      expect(ctx.members.receipts.size).toBe(3)
      expect(new Set(ctx.members.commands.map((item) => item.operationId)).size).toBe(3)
      expect(await operationsOf(order.orderId)).toHaveLength(3)
      const terms = await db
        .select()
        .from(componentAcceptances)
        .where(eq(componentAcceptances.orderId, order.orderId))
      expect(new Set(terms.map((row) => row.termsVersion))).toEqual(
        new Set(['familia-completa-v1', 'biblioteca-escolar-v1', 'oficina-oficial-v1']),
      )
    }, 60_000)

    test('3: escolha posterior sem cobrança nova; perfil de outra família é recusado', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      const select = (profileIds: string[]) =>
        ctx.service.selectProfiles({
          accountId: ctx.accountId,
          orderId: order.orderId,
          componentId: order.components[0]?.componentId as string,
          operationId: randomUUID(),
          profileIds,
        })
      const children = [randomUUID(), randomUUID()]
      for (const child of children) ctx.stages.familyProfiles.add(child)
      expect(await failureMessage(select(children))).toBe('Este componente ainda não foi entregue.')
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      const charged = ctx.payments.calls.length
      expect(await failureMessage(select([children[0] as string, randomUUID()]))).toContain(
        'todos precisam ser dela',
      )
      expect(ctx.members.selections).toHaveLength(0)
      expect((await select(children)).allocated).toBe(2)
      expect(ctx.members.selections[0]?.beneficiary).toEqual({
        kind: 'family',
        familyId: ctx.stages.familyId,
      })
      expect(ctx.payments.calls).toHaveLength(charged)
    }, 60_000)

    test('diagnóstico persistido da entrega não copia dados privados da exceção SQL', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const restricted = 'SQL params: responsavel@example.invalid CPF52998224725 card-token-ensaio'
      ctx.members.port.fulfill = async () => {
        throw new Error(restricted)
      }
      const order = await ctx.create()
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      const detail = await ctx.store.detail(order.orderId)
      expect(detail?.operations[0]?.state).toBe('pending')
      expect(detail?.operations[0]?.lastError).toBe(
        'Falha inesperada na operação; conferir o pedido.',
      )
      expect(JSON.stringify(await ctx.service.attention())).not.toContain(restricted)
    }, 60_000)

    test('4: pago com o Members fora do ar fica visível e o ciclo recupera sem cobrar de novo', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const order = await ctx.create()
      ctx.members.setMode('down')
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        200,
      )
      expect((await ctx.status(order.orderId)).state).toBe('paid_pending_fulfillment')
      expect(await ctx.attention()).not.toContain(order.orderId)
      now = new Date('2026-12-01T12:20:00.000Z')
      const alert = (await ctx.service.attention()).orders.find(
        (item) => item.orderId === order.orderId,
      )
      expect(alert?.operations).toMatchObject([
        { generation: 1, state: 'pending', attempts: 1, lastError: 'Members indisponível.' },
      ])
      ctx.members.setMode('up')
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      expect(await ctx.attention()).not.toContain(order.orderId)
      expect(ctx.payments.calls).toHaveLength(1)
    }, 60_000)

    test('4: entrega feita com a resposta perdida é reconhecida pelo mesmo recibo, sem segunda licença', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const order = await ctx.create()
      ctx.members.setMode('lost')
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        200,
      )
      expect(await generations(order.orderId)).toEqual(['1:pending'])
      ctx.members.setMode('up')
      now = new Date('2026-12-01T12:20:00.000Z')
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      expect(ctx.members.receipts.size).toBe(1)
    }, 60_000)

    test('5: 100% crédito entrega sem cobrança externa nem payment.paid', async () => {
      const ctx = setup([ANNUAL_PLAN], 330_000)
      const order = await ctx.create({
        ...ctx.credit(319_000),
        payer: null,
        oneTimeMethod: null,
        recurringCard: null,
      })
      expect(ctx.payments.calls).toHaveLength(0)
      expect(order).toMatchObject({
        state: 'fulfilled',
        appliedCreditCents: 319_000,
        newMoneyCents: 0,
        charges: [],
      })
      expect(ctx.credits.states()).toEqual(['applied'])
      expect(ctx.credits.available()).toBe(11_000)
    }, 60_000)
  })

  describe('assinatura', () => {
    test.each([
      true,
      false,
    ])('primeiro ciclo sem período aguarda confirmação sem inventar vigência a partir da captura (legado=%s)', async (legacy) => {
      const ctx = setup([MONTHLY_PLAN, MONTHLY_EXTRA])
      const order = await ctx.create()
      expect(ctx.payments.calls).toHaveLength(1)
      const { paymentId, subscriptionId } = ctx.payments.subscription()
      const current = paymentEvents.firstCyclePaid(paymentId, subscriptionId, PAID_AT)
      const event = legacy
        ? {
            ...current,
            data: Object.fromEntries(
              Object.entries(current.data).filter(([key]) => key !== 'cycleAccess'),
            ),
          }
        : current
      expect('cycleAccess' in event.data).toBe(!legacy)
      expect(await ctx.webhook(event)).toBe(200)
      const view = await ctx.status(order.orderId)
      expect(view.state).toBe('paid_pending_fulfillment')
      expect(view.components.map((item) => item.period)).toEqual([null, null])
      expect(view.components.every((item) => item.dependency === 'payments_period')).toBe(true)
      expect(ctx.members.commands).toHaveLength(0)
      now = new Date('2026-12-01T12:20:00.000Z')
      const waiting = (await ctx.service.attention()).orders.find(
        (item) => item.orderId === order.orderId,
      )
      expect(waiting?.unplannedCycles).toEqual([])
      const original = verifiedPeriod('2026-12-01T12:00:00.000Z', '2027-01-01T12:00:00.000Z')
      await ctx.webhook(paymentEvents.periodConfirmed(paymentId, subscriptionId, PAID_AT, original))
      const confirmed = await ctx.status(order.orderId)
      expect(confirmed.state).toBe('fulfilled')
      expect(confirmed.components.map((item) => item.period)).toEqual([
        original.period,
        original.period,
      ])
    }, 60_000)

    test('renovação verificada cria a geração seguinte; reentregas do mesmo ciclo não duplicam', async () => {
      const ctx = setup([MONTHLY_PLAN, MONTHLY_EXTRA])
      const order = await ctx.create()
      const { subscriptionId } = ctx.payments.subscription()
      await ctx.webhook(ctx.firstCycle())
      const renewal = paymentEvents.renewalPaid(
        randomUUID(),
        subscriptionId,
        '2027-01-01T12:05:00.000Z',
        verifiedPeriod(FIRST_PERIOD.endsAt, '2027-02-01T12:05:00.000Z'),
      )
      now = new Date('2027-01-01T12:06:00.000Z')
      for (let time = 0; time < 3; time++) expect(await ctx.webhook(renewal)).toBe(200)
      // A captura inicial reentregue depois da renovação também não muda nada.
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect(await generations(order.orderId)).toEqual([
        '1:completed',
        '1:completed',
        '2:completed',
        '2:completed',
      ])
      const view = await ctx.status(order.orderId)
      expect(view.state).toBe('fulfilled')
      expect(view.components[0]?.period).toEqual({
        startsAt: FIRST_PERIOD.endsAt,
        endsAt: '2027-02-01T12:05:00.000Z',
      })
      for (const component of view.components)
        expect(ctx.members.versionOf(order.orderId, component.componentId)).toBe(2)
    }, 60_000)

    test('decisão 5: estorno do avulso revoga a entrega que ele financiou; repetir não muda nada', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const order = await ctx.create()
      const paymentId = ctx.payments.oneTime()
      expect(await ctx.webhook(paymentEvents.oneTimePaid(paymentId, PAID_AT))).toBe(200)
      const [delivered] = await operationsOf(order.orderId)
      if (!delivered?.period) throw new Error('Entrega do avulso ausente.')
      const refund = { event: 'payment.refunded', data: { paymentId, subscriptionId: null } }
      expect(await ctx.webhook(refund, 'estorno-1')).toBe(200)
      expect(await ctx.webhook(refund, 'estorno-1')).toBe(200)
      expect(await ctx.webhook(refund, 'estorno-2')).toBe(200)
      expect(ctx.members.refunds).toHaveLength(2)
      // As duas reentregas mandam o MESMO comando (idempotente no Members pela operação).
      expect(new Set(ctx.members.refunds.map((item) => item.operationId)).size).toBe(1)
      expect(ctx.members.refunds[0]).toMatchObject({
        orderId: order.orderId,
        componentId: delivered.componentId,
        fulfillmentOperationId: delivered.id,
        period: delivered.period,
        notifyAccountIds: [ctx.accountId],
      })
      const [row] = await db.select().from(paymentRefunds).where(eq(paymentRefunds.id, paymentId))
      expect(row).toMatchObject({ kind: 'full', flow: 'family_order', state: 'applied' })
    }, 60_000)

    test('decisão 5: estorno antes da confirmação; o pagamento atrasado não entrega nada', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const order = await ctx.create()
      const paymentId = ctx.payments.oneTime()
      expect(
        await ctx.webhook({ event: 'payment.refunded', data: { paymentId, subscriptionId: null } }),
      ).toBe(200)
      expect(await ctx.webhook(paymentEvents.oneTimePaid(paymentId, PAID_AT))).toBe(200)
      expect(await operationsOf(order.orderId)).toHaveLength(0)
      expect(ctx.members.commands).toHaveLength(0)
      expect((await ctx.status(order.orderId)).state).toBe('awaiting_payment')
    }, 60_000)

    test('decisão 5: estorno do ciclo de renovação revoga só aquele ciclo, não o anterior', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      const { subscriptionId } = ctx.payments.subscription()
      await ctx.webhook(ctx.firstCycle())
      const renewalId = randomUUID()
      const renewalPeriod = { startsAt: FIRST_PERIOD.endsAt, endsAt: '2027-02-01T12:05:00.000Z' }
      now = new Date('2027-01-01T12:06:00.000Z')
      await ctx.webhook(
        paymentEvents.renewalPaid(
          renewalId,
          subscriptionId,
          '2027-01-01T12:05:00.000Z',
          verifiedPeriod(renewalPeriod.startsAt, renewalPeriod.endsAt),
        ),
      )
      expect(await generations(order.orderId)).toEqual(['1:completed', '2:completed'])
      const second = (await operationsOf(order.orderId)).find((item) => item.generation === 2)
      expect(
        await ctx.webhook({
          event: 'payment.refunded',
          data: { paymentId: renewalId, subscriptionId },
        }),
      ).toBe(200)
      expect(ctx.members.refunds).toHaveLength(1)
      expect(ctx.members.refunds[0]).toMatchObject({
        fulfillmentOperationId: second?.id,
        period: renewalPeriod,
      })
    }, 60_000)

    test('decisão 5: devolução parcial do pedido não revoga nada e fica para conferência', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      await ctx.create()
      const paymentId = ctx.payments.oneTime()
      await ctx.webhook(paymentEvents.oneTimePaid(paymentId, PAID_AT))
      expect(
        await ctx.webhook({
          event: 'payment.partially_refunded',
          data: { paymentId, partialRefundId: 'devolucao-1', amountInCents: '1000' },
        }),
      ).toBe(200)
      expect(ctx.members.refunds).toHaveLength(0)
      const [row] = await db
        .select()
        .from(paymentRefunds)
        .where(eq(paymentRefunds.id, `${paymentId}:partial:devolucao-1`))
      expect(row).toMatchObject({ kind: 'partial', state: 'review' })
    }, 60_000)

    test('renovação sem período conferido fica visível, não gasta geração e entrega quando for confirmada', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      const { subscriptionId } = ctx.payments.subscription()
      await ctx.webhook(ctx.firstCycle())
      const paymentId = randomUUID()
      const paidAt = '2027-01-01T12:05:00.000Z'
      const review = paymentEvents.renewalPaid(paymentId, subscriptionId, paidAt, {
        version: 1,
        kind: 'REVIEW_REQUIRED',
        reason: 'PERIOD_UNAVAILABLE',
      })
      now = new Date('2027-01-01T12:06:00.000Z')
      for (let time = 0; time < 3; time++) expect(await ctx.webhook(review)).toBe(200)
      expect(await generations(order.orderId)).toEqual(['1:completed'])
      expect(
        await db.select().from(orderCycles).where(eq(orderCycles.orderId, order.orderId)),
      ).toHaveLength(2)
      expect(await ctx.status(order.orderId)).toMatchObject({
        state: 'paid_pending_fulfillment',
        components: [{ dependency: 'payments_period', period: FIRST_PERIOD }],
      })
      now = new Date('2027-01-01T12:20:00.000Z')
      expect(await ctx.attention()).toContain(order.orderId)
      const confirmed = paymentEvents.periodConfirmed(paymentId, subscriptionId, paidAt, JANUARY)
      for (let time = 0; time < 2; time++) expect(await ctx.webhook(confirmed)).toBe(200)
      expect(await generations(order.orderId)).toEqual(['1:completed', '2:completed'])
      expect(await ctx.status(order.orderId)).toMatchObject({
        state: 'fulfilled',
        components: [{ dependency: null }],
      })
      expect(await ctx.attention()).not.toContain(order.orderId)
    }, 60_000)

    test('renovação com o Members fora aparece na atenção e as gerações saem em ordem', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      const { subscriptionId } = ctx.payments.subscription()
      ctx.members.setMode('down')
      await ctx.webhook(ctx.firstCycle())
      now = new Date('2027-01-01T12:06:00.000Z')
      await ctx.webhook(
        paymentEvents.renewalPaid(
          randomUUID(),
          subscriptionId,
          '2027-01-01T12:05:00.000Z',
          JANUARY,
        ),
      )
      expect(await generations(order.orderId)).toEqual(['1:pending', '2:pending'])
      expect(await ctx.attention()).toContain(order.orderId)
      ctx.members.setMode('up')
      now = new Date('2027-01-01T13:06:00.000Z')
      await ctx.cycle()
      expect(ctx.members.commands.map((item) => item.generation)).toEqual([1, 2])
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      // Pedido já concluído volta a alertar quando a renovação paga não chega ao Members.
      ctx.members.setMode('down')
      now = new Date('2027-02-01T12:06:00.000Z')
      await ctx.webhook(
        paymentEvents.renewalPaid(
          randomUUID(),
          subscriptionId,
          '2027-02-01T12:05:00.000Z',
          FEBRUARY,
        ),
      )
      expect((await ctx.status(order.orderId)).state).toBe('paid_pending_fulfillment')
      now = new Date('2027-02-01T12:20:00.000Z')
      expect(await ctx.attention()).toContain(order.orderId)
    }, 60_000)

    test('ciclo antigo confirmado depois de um mais novo não volta a vigência', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      const { subscriptionId } = ctx.payments.subscription()
      await ctx.webhook(ctx.firstCycle())
      now = new Date('2027-02-01T12:06:00.000Z')
      const february = paymentEvents.renewalPaid(
        randomUUID(),
        subscriptionId,
        '2027-02-01T12:05:00.000Z',
        FEBRUARY,
      )
      const january = paymentEvents.renewalPaid(
        randomUUID(),
        subscriptionId,
        '2027-01-01T12:05:00.000Z',
        JANUARY,
      )
      for (const event of [february, january, february]) expect(await ctx.webhook(event)).toBe(200)
      expect(await generations(order.orderId)).toEqual(['1:completed', '2:completed'])
      expect((await ctx.status(order.orderId)).components[0]?.period?.endsAt).toBe(
        '2027-03-01T12:00:00.000Z',
      )
    }, 60_000)

    test('assinatura criada sem o pagamento do 1º ciclo é reconhecida pelo id da assinatura', async () => {
      const ctx = setup([MONTHLY_PLAN])
      ctx.payments.behavior.subscription = 'no_first_payment'
      const order = await ctx.create()
      expect(order.charges).toMatchObject([{ state: 'dispatched', paymentId: null }])
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      expect(ctx.payments.lookups()).toBe(0)
    }, 60_000)

    test('1ª cobrança recusada não encerra a assinatura nem cobra os avulsos; a recuperada entrega', async () => {
      const ctx = setup([MONTHLY_PLAN, ANNUAL_LIBRARY])
      ctx.payments.behavior.subscription = 'refused'
      const input = ctx.input()
      const order = await ctx.service.create(input)
      expect(ctx.payments.calls.map((call) => call.kind)).toEqual(['subscription'])
      const { paymentId, subscriptionId } = ctx.payments.subscription()
      expect(await ctx.webhook(paymentEvents.failed(paymentId, subscriptionId))).toBe(200)
      expect((await ctx.status(order.orderId)).state).toBe('awaiting_payment')
      await ctx.service.create(input)
      expect(ctx.payments.calls.map((call) => call.kind)).toEqual(['subscription'])
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      const recovered = await ctx.status(order.orderId)
      expect(recovered.components[0]?.deliveryState).toBe('completed')
      // A biblioteca ainda não foi cobrada: a mesma chave retoma só o que falta.
      expect(recovered.state).toBe('awaiting_payment')
      await ctx.service.create(input)
      expect(ctx.payments.calls.map((call) => call.kind)).toEqual(['subscription', 'one_time'])
    }, 60_000)
  })

  describe('retomada', () => {
    test('100% crédito interrompido: a mesma chave retoma, e o ciclo também, sem aplicar duas vezes', async () => {
      for (const resume of ['mesma chave', 'ciclo'] as const) {
        for (const failed of [
          { call: 'reserve', mode: 'lost' },
          { call: 'apply', mode: 'down' },
          { call: 'apply', mode: 'lost' },
        ] as const) {
          const ctx = setup([ANNUAL_PLAN], 330_000)
          const input = ctx.input({
            ...ctx.credit(319_000),
            payer: null,
            oneTimeMethod: null,
            recurringCard: null,
          })
          ctx.credits.fail(failed)
          const error = await failure(ctx.service.create(input))
          expect(error instanceof OrderDependencyUnavailableError).toBe(true)
          ctx.credits.fail(null)
          if (resume === 'ciclo') {
            now = new Date('2026-12-01T12:10:00.000Z')
            await ctx.cycle()
          }
          expect((await ctx.service.create(input)).state).toBe('fulfilled')
          expect(ctx.credits.states()).toEqual(['applied'])
          expect(ctx.credits.available()).toBe(11_000)
          expect(ctx.members.receipts.size).toBe(1)
        }
      }
    }, 120_000)

    test('resposta da cobrança perdida: o webhook encontra o pedido pela origem no Payments', async () => {
      for (const item of [ANNUAL_LIBRARY, MONTHLY_PLAN]) {
        const ctx = setup([item])
        ctx.payments.behavior.one_time = 'lost'
        ctx.payments.behavior.subscription = 'lost'
        const order = await ctx.create()
        expect(order).toMatchObject({
          state: 'awaiting_payment',
          charges: [{ state: 'pending', paymentId: null }],
        })
        const event =
          item === MONTHLY_PLAN
            ? ctx.firstCycle()
            : paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT)
        expect(await ctx.webhook(event)).toBe(200)
        expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
        expect(ctx.payments.lookups()).toBe(1)
        // Depois de ligada ao pedido, a reentrega não consulta mais o Payments.
        expect(await ctx.webhook(event)).toBe(200)
        expect(ctx.payments.lookups()).toBe(1)
        expect(ctx.members.receipts.size).toBe(1)
      }
    }, 60_000)

    test('resposta perdida: a mesma chave repete a mesma cobrança, e valor ou pedido diferente não é adotado', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      ctx.payments.behavior.one_time = 'lost'
      const input = ctx.input()
      const order = await ctx.service.create(input)
      const payment = ctx.payments.created[0]
      if (!payment) throw new Error('Cobrança ausente.')
      const real = { ...payment }
      for (const wrong of [
        { amountCents: real.amountCents + 1 },
        { orderId: randomUUID() },
        { chargeId: randomUUID() },
        { subscriptionId: randomUUID() },
      ]) {
        Object.assign(payment, wrong)
        expect(await ctx.webhook(paymentEvents.oneTimePaid(real.paymentId, PAID_AT))).toBe(502)
        Object.assign(payment, real)
      }
      expect((await ctx.status(order.orderId)).state).toBe('awaiting_payment')
      ctx.payments.behavior.one_time = 'open'
      const resumed = await ctx.service.create(input)
      expect(resumed.charges).toMatchObject([{ state: 'dispatched', paymentId: payment.paymentId }])
      expect(ctx.payments.created).toHaveLength(1)
      expect(new Set(ctx.payments.calls.map((call) => call.idempotencyKey)).size).toBe(1)
    }, 60_000)

    test('pagamento que não é de pedido continua no fluxo antigo, sem ser marcado como processado', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const unknown = paymentEvents.oneTimePaid(randomUUID(), PAID_AT)
      expect(await ctx.webhook(unknown, 'desconhecido-1')).toBe(502)
      expect(await createFunnelRepo(db).isWebhookProcessed('desconhecido-1')).toBe(false)
    }, 60_000)

    test('processo interrompido entre financiar e abrir a entrega: a reentrega completa', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const order = await ctx.create()
      ctx.members.setMode('down')
      const paid = paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT)
      await ctx.webhook(paid)
      // Estado que a versão anterior deixava depois de uma queda: pago, sem operação de entrega.
      await db.delete(fulfillmentOperations).where(eq(fulfillmentOperations.orderId, order.orderId))
      now = new Date('2026-12-01T12:20:00.000Z')
      expect(await ctx.attention()).toContain(order.orderId)
      ctx.members.setMode('up')
      expect(await ctx.webhook(paid)).toBe(200)
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    }, 60_000)
  })

  test('ciclo confirmado sem entrega incremental permanece visível sem invalidar plano ou avulso', async () => {
    const ctx = setup([MONTHLY_PLAN, ANNUAL_LIBRARY])
    const order = await ctx.create()
    const other = setup([ANNUAL_LIBRARY])
    const otherOrder = await other.create()
    const { subscriptionId } = ctx.payments.subscription()
    const renewal = paymentEvents.renewalPaid(
      randomUUID(),
      subscriptionId,
      '2027-01-01T12:03:00.000Z',
      JANUARY,
    )
    now = new Date('2027-01-01T12:03:00.000Z')
    expect(await ctx.webhook(renewal)).toBe(200)
    expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(200)
    const first = ctx.firstCycle()
    now = new Date('2027-01-01T12:04:00.000Z')
    expect(await ctx.webhook(first)).toBe(200)
    expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    const before = await operationsOf(order.orderId)
    const delivered = ctx.members.commands.length
    expect(before).toHaveLength(2)
    expect(await ctx.attention()).not.toContain(order.orderId)
    now = new Date('2027-01-01T12:10:00.000Z')
    expect(await ctx.attention()).toContain(order.orderId)
    expect(await ctx.attention()).not.toContain(otherOrder.orderId)
    const page = await ctx.service.attention()
    const alert = page.orders.find((item) => item.orderId === order.orderId)
    const plan = order.components.find(
      (component) => component.description === MONTHLY_PLAN.description,
    )
    if (!plan) throw new Error('Plano ausente.')
    expect(alert).toMatchObject({
      state: 'fulfilled',
      unplannedCycles: [
        {
          paymentId: ctx.payments.subscription().paymentId,
          paidAt: PAID_AT,
          period: FIRST_PERIOD,
          componentIds: [plan.componentId],
          status: 'requires_review',
          reason: 'no_incremental_operation',
        },
      ],
    })
    expect(alert?.components.every((component) => component.reviewReason === null)).toBe(true)
    expect(await ctx.webhook(first)).toBe(200)
    expect(await operationsOf(order.orderId)).toEqual(before)
    expect(ctx.members.commands).toHaveLength(delivered)
    expect((await ctx.store.detail(order.orderId))?.cycles).toHaveLength(2)
  }, 60000)

  test('atenção recusa paginação inválida na rota autenticada', async () => {
    const ctx = setup([ANNUAL_LIBRARY])
    const cursor = { createdAt: '2026-11-01T01:02:03.123456Z', orderId: randomUUID() }
    for (const body of [
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
      { limit: '100' },
      { after: { ...cursor, orderId: 'outro-pedido' } },
      { after: { ...cursor, createdAt: '2026-11-01T01:02:03.123Z' } },
      { after: { ...cursor, createdAt: '2026-11-31T01:02:03.123456Z' } },
      { after: { ...cursor, createdAt: '0000-01-01T00:00:00.000000Z' } },
      { after: { ...cursor, extra: true } },
      { accountId: randomUUID() },
    ]) {
      const response = await handleFamilyOrderAction(
        new Request('http://funnel.test/api/internal/family-orders/attention', {
          method: 'POST',
          headers: { 'x-internal-token': TOKEN },
          body: JSON.stringify(body),
        }),
        'attention',
        { internalToken: TOKEN, orders: ctx.service, riders: NO_RIDERS },
      )
      expect(response.status).toBe(422)
    }
  }, 60000)

  test('alerta pagina100+1 na rota real, preserva microssegundos e não exige cursor ainda na fila', async () => {
    const ids: string[] = []
    const pageSchema = z.object({
      orders: z.array(z.object({ orderId: z.uuid() })),
      nextCursor: z.object({ createdAt: z.string(), orderId: z.uuid() }).nullable(),
    })
    const ctx = setup([ANNUAL_LIBRARY])
    try {
      for (let count = 0; count < 101; count++)
        ids.push((await setup([ANNUAL_LIBRARY]).create()).orderId)
      await db
        .update(familyOrders)
        .set({
          state: 'needs_review',
          reviewReason: 'Conferência financeira QA',
          createdAt: sql`'2026-11-01T01:02:03.123456Z'::timestamptz`,
        })
        .where(inArray(familyOrders.id, ids))
      let after: z.infer<typeof pageSchema>['nextCursor'] = null
      const seen: string[] = []
      for (let count = 0; count < 5; count++) {
        const response = await handleFamilyOrderAction(
          new Request('http://funnel.test/api/internal/family-orders/attention', {
            method: 'POST',
            headers: { 'x-internal-token': TOKEN },
            body: JSON.stringify({ limit: 100, ...(after ? { after } : {}) }),
          }),
          'attention',
          { internalToken: TOKEN, orders: ctx.service, riders: NO_RIDERS },
        )
        expect(response.status).toBe(200)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        const body: unknown = await response.json()
        expect(body).toHaveProperty('nextCursor')
        const page = pageSchema.parse(body)
        expect(page.orders.length).toBeLessThanOrEqual(100)
        seen.push(...page.orders.map((item) => item.orderId))
        if (count === 0) {
          expect(page.orders).toHaveLength(100)
          expect(page.nextCursor?.createdAt).toBe('2026-11-01T01:02:03.123456Z')
          expect(page.nextCursor?.orderId).toBe(page.orders.at(-1)?.orderId)
          if (!page.nextCursor) throw new Error('A página seguinte desapareceu.')
          await db
            .update(familyOrders)
            .set({ state: 'awaiting_payment', reviewReason: null })
            .where(eq(familyOrders.id, page.nextCursor.orderId))
        }
        after = page.nextCursor
        if (!after) break
      }
      expect(after).toBeNull()
      expect(new Set(seen).size).toBe(seen.length)
      expect(ids.every((id) => seen.includes(id))).toBe(true)
    } finally {
      if (ids.length)
        await db.transaction(async (tx) => {
          await tx.delete(componentAcceptances).where(inArray(componentAcceptances.orderId, ids))
          await tx.delete(orderFundings).where(inArray(orderFundings.orderId, ids))
          await tx.delete(orderCharges).where(inArray(orderCharges.orderId, ids))
          await tx.delete(purchasedComponents).where(inArray(purchasedComponents.orderId, ids))
          await tx.delete(familyOrders).where(inArray(familyOrders.id, ids))
        })
    }
  }, 120000)

  describe('recusa, vencimento e compras paralelas', () => {
    test('proposta Família: crédito do curso só na primeira base; a base cancelada não conta, a financiada sim', async () => {
      const ctx = setup([ANNUAL_PLAN], 10_000)
      ctx.facts.state.paidCents = 5_000
      const options = async () =>
        (
          await ctx.service.courseCreditOptions({
            accountId: ctx.accountId,
            baseNetCents: 319_000,
            baseRecurring: false,
          })
        ).options
      expect((await options()).map((item) => [item.creditCents, item.unusedCents])).toEqual([
        [5_000, 0],
      ])
      const canceled = await ctx.create()
      expect(await ctx.webhook(paymentEvents.expired(ctx.payments.oneTime()))).toBe(200)
      expect((await ctx.status(canceled.orderId)).state).toBe('canceled')
      expect((await options())[0]?.creditCents).toBe(5_000)
      ctx.requote([ANNUAL_PLAN])
      const paid = await ctx.create()
      const latest = ctx.payments.created.filter((item) => item.kind === 'one_time').at(-1)
      if (!latest) throw new Error('Cobrança da segunda base ausente.')
      expect(await ctx.webhook(paymentEvents.oneTimePaid(latest.paymentId, PAID_AT))).toBe(200)
      expect((await ctx.status(paid.orderId)).state).toBe('fulfilled')
      expect((await options())[0]?.refusal?.reason).toBe('not_first_subscription')
      ctx.requote([ANNUAL_PLAN])
      expect(await failureMessage(ctx.create(ctx.credit(5_000)))).toBe(
        'O crédito do curso vale só na primeira assinatura da família.',
      )
      expect(ctx.credits.calls).toEqual([])
    }, 60_000)

    test('recusa durável sem cobrança encerra crédito e pedido sem bloquear nova compra', async () => {
      const ctx = setup([ANNUAL_PLAN])
      const input = ctx.input(ctx.credit(5000))
      expect(await failureMessage(ctx.service.create(input))).toBe(
        'O pagamento do curso não pode mais gerar crédito.',
      )
      const order = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      if (!order) throw new Error('Pedido não encontrado.')
      expect(order).toMatchObject({
        state: 'canceled',
        creditState: 'released',
        creditApplicationId: null,
      })
      expect(ctx.payments.created).toHaveLength(0)
      expect(ctx.credits.calls).toEqual(['reserve'])
      expect((await ctx.service.create(input)).state).toBe('canceled')
      expect(ctx.credits.calls).toEqual(['reserve'])
      ctx.requote([ANNUAL_LIBRARY])
      expect((await ctx.create()).state).toBe('awaiting_payment')
    }, 60000)

    test('recusa durável após expiração conclui a liberação local sem revisão falsa', async () => {
      const source = inMemoryCredits(0)
      let expire = async (_orderId: string) => {}
      const ctx = setup([ANNUAL_PLAN], 0, {
        ...source.port,
        reserve: async (command) => {
          await expire(command.orderId)
          return source.port.reserve(command)
        },
      })
      expire = async (orderId) => {
        await ctx.store.closeUncharged(orderId, 'expired', now)
      }
      const input = ctx.input(ctx.credit(5000))
      expect(await failureMessage(ctx.service.create(input))).toBe(
        'O pagamento do curso não pode mais gerar crédito.',
      )
      const order = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      expect(order).toMatchObject({ state: 'expired', creditState: 'released' })
      expect(ctx.payments.created).toHaveLength(0)
      expect(await ctx.attention()).not.toContain(order?.id)
    }, 60000)

    test('assinatura que nem chega a ser criada encerra tudo: o avulso não é cobrado', async () => {
      const ctx = setup([MONTHLY_PLAN, ANNUAL_LIBRARY])
      ctx.payments.behavior.subscription = 'rejected'
      const order = await ctx.create()
      expect(order.state).toBe('canceled')
      expect(ctx.payments.calls.map((call) => call.kind)).toEqual(['subscription'])
      ctx.payments.behavior.subscription = 'open'
      ctx.requote([MONTHLY_PLAN])
      expect((await ctx.create()).state).toBe('awaiting_payment')
    }, 60_000)

    test('cartão avulso recusado ou PIX vencido devolve o crédito e libera a família', async () => {
      for (const how of ['cartão recusado', 'PIX vencido'] as const) {
        const ctx = setup([ANNUAL_PLAN], 10_000)
        if (how === 'cartão recusado') ctx.payments.behavior.one_time = 'closed'
        const order = await ctx.create(ctx.credit(5_000))
        if (how === 'PIX vencido') {
          // A cobrança já foi criada: a reserva está em execução até o PIX vencer.
          expect(ctx.credits.states()).toEqual(['executing'])
          const expired = paymentEvents.expired(ctx.payments.oneTime())
          for (let time = 0; time < 2; time++) expect(await ctx.webhook(expired)).toBe(200)
        }
        expect((await ctx.status(order.orderId)).state).toBe('canceled')
        expect(ctx.credits.states()).toEqual(['released'])
        expect(ctx.credits.available()).toBe(10_000)
        expect(ctx.members.commands).toHaveLength(0)
        ctx.requote([ANNUAL_LIBRARY])
        ctx.payments.behavior.one_time = 'open'
        expect((await ctx.create()).state).toBe('awaiting_payment')
      }
    }, 60_000)

    test('crédito recusado por falta de saldo encerra o pedido sem cobrar nada', async () => {
      const ctx = setup([ANNUAL_PLAN], 1_000)
      const input = ctx.input(ctx.credit(5_000))
      expect(await failureMessage(ctx.service.create(input))).toBe(
        'O pagamento do curso não pode mais gerar crédito.',
      )
      expect(ctx.payments.calls).toHaveLength(0)
      expect((await ctx.service.create(input)).state).toBe('canceled')
      expect(ctx.credits.available()).toBe(1_000)
      ctx.requote([ANNUAL_LIBRARY])
      expect((await ctx.create()).state).toBe('awaiting_payment')
    }, 60_000)

    test('devolução do crédito interrompida é concluída pelo ciclo', async () => {
      const ctx = setup([ANNUAL_PLAN], 10_000)
      await ctx.create(ctx.credit(5_000))
      ctx.credits.fail({ call: 'release', mode: 'down' })
      expect(await ctx.webhook(paymentEvents.expired(ctx.payments.oneTime()))).toBe(502)
      ctx.credits.fail(null)
      now = new Date('2026-12-01T12:20:00.000Z')
      await ctx.cycle()
      expect(ctx.credits.states()).toEqual(['released'])
      expect(ctx.credits.available()).toBe(10_000)
    }, 60_000)

    test('assinatura encerrada antes de pagar cancela só o plano; biblioteca paga continua entregue', async () => {
      const ctx = setup([MONTHLY_PLAN, ANNUAL_LIBRARY])
      const order = await ctx.create()
      await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
      const canceled = paymentEvents.subscriptionCanceled(
        ctx.payments.subscription().subscriptionId,
      )
      expect(await ctx.webhook(canceled)).toBe(200)
      const view = await ctx.status(order.orderId)
      expect(view.state).toBe('fulfilled')
      expect(view.components.map((item) => [item.fundingState, item.deliveryState])).toEqual([
        ['pending', 'pending'],
        ['funded', 'completed'],
      ])
    }, 60_000)

    test('assinatura já paga e depois cancelada não encerra o pedido (cancelamento é da P1-06)', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      await ctx.webhook(ctx.firstCycle())
      const { subscriptionId } = ctx.payments.subscription()
      expect(await ctx.webhook(paymentEvents.subscriptionCanceled(subscriptionId))).toBe(200)
      expect(await ctx.status(order.orderId)).toMatchObject({
        state: 'fulfilled',
        charges: [{ state: 'paid' }],
      })
      // Encerramento sem pedido de uma pessoa (operadora, falta de pagamento): a carência fica.
      expect(ctx.members.subscriptionEnds).toHaveLength(0)
    }, 60_000)

    test('proposta Família: cancelar o mensal a pedido tira a carência; acesso até o fim pago', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      await ctx.webhook(ctx.firstCycle())
      const { subscriptionId } = ctx.payments.subscription()
      const canceled = paymentEvents.subscriptionCanceled(subscriptionId, 'CUSTOMER')
      expect(await ctx.webhook(canceled)).toBe(200)
      const [component] = (await ctx.status(order.orderId)).components
      expect(ctx.members.subscriptionEnds).toEqual([
        expect.objectContaining({ orderId: order.orderId, componentId: component?.componentId }),
      ])
      // Reentrega do mesmo evento: a mesma operação (o Members repete o recibo).
      expect(await ctx.webhook({ ...canceled })).toBe(200)
      const ids = new Set(ctx.members.subscriptionEnds.map((item) => item.operationId))
      expect(ids.size).toBe(1)
      // Members fora do ar: o evento volta para ser reentregue.
      ctx.members.setMode('down')
      expect(await ctx.webhook(paymentEvents.subscriptionCanceled(subscriptionId, 'ADMIN'))).toBe(
        502,
      )
    }, 60_000)

    test('pagamento parcial segura outra compra da família e não vira alerta de entrega', async () => {
      const ctx = setup([MONTHLY_PLAN, ANNUAL_LIBRARY])
      const order = await ctx.create()
      await ctx.webhook(ctx.firstCycle())
      expect(await ctx.status(order.orderId)).toMatchObject({
        state: 'awaiting_payment',
        components: [{ deliveryState: 'completed' }, { deliveryState: 'pending' }],
      })
      now = new Date('2026-12-01T13:00:00.000Z')
      expect(await ctx.attention()).not.toContain(order.orderId)
      ctx.requote([MONTHLY_PLAN])
      expect(await failureMessage(ctx.create())).toContain('já tem um pedido aguardando pagamento')
      await ctx.webhook(
        paymentEvents.oneTimePaid(ctx.payments.oneTime(), '2026-12-01T13:01:00.000Z'),
      )
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    }, 60_000)

    test('proposta Família: base paga e ainda não entregue segura um segundo plano, não uma biblioteca', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      ctx.members.setMode('down')
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect((await ctx.status(order.orderId)).state).toBe('paid_pending_fulfillment')
      // A cobertura do Members ainda não mostra o plano: quem segura a segunda base é o pedido.
      ctx.requote([MONTHLY_PLAN])
      expect(await failureMessage(ctx.create())).toContain('já foi pago e está sendo liberado')
      expect(ctx.payments.calls).toHaveLength(1)
      // A cobrança da base leva a base do bônus do embaixador (dinheiro elegível da base).
      expect(ctx.payments.calls[0]?.metadata.familiaBaseCicloMeses).toBe('1')
      // E a origem que dá à base a carência da família na regularização do Payments.
      expect(ctx.payments.calls[0]?.kind).toBe('subscription')
      expect(ctx.payments.calls[0]?.metadata.billingAudienceSource).toBe('family-order-v1')
      // Compra que não é base segue normal.
      ctx.requote([ANNUAL_LIBRARY])
      const library = await ctx.create()
      expect((await ctx.status(library.orderId)).state).toBe('awaiting_payment')
      ctx.members.setMode('up')
      now = new Date('2026-12-01T12:20:00.000Z')
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    }, 60_000)

    test('duas compras simultâneas da mesma família: só uma cobra', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const results = await Promise.allSettled([ctx.create(), ctx.create()])
      expect(results.filter((item) => item.status === 'fulfilled')).toHaveLength(1)
      expect(ctx.payments.calls).toHaveLength(1)
    }, 60_000)

    test('tentativa com resposta perdida mantém pedido e crédito além de24h e concilia pagamento tardio', async () => {
      const ctx = setup([ANNUAL_PLAN], 10_000)
      ctx.payments.behavior.one_time = 'lost'
      const order = await ctx.create(ctx.credit(5_000))
      now = new Date('2026-12-02T12:00:00.000Z')
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('awaiting_payment')
      now = new Date('2026-12-02T12:10:00.000Z')
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('awaiting_payment')
      now = new Date('2026-12-02T12:15:00.000Z')
      await ctx.cycle()
      expect(ctx.credits.states()).toEqual(['executing'])
      ctx.requote([ANNUAL_LIBRARY])
      expect(await failure(ctx.create())).not.toBeNull()
      ctx.payments.behavior.one_time = 'open'
      const late = paymentEvents.oneTimePaid(ctx.payments.oneTime(), '2026-12-02T12:16:00.000Z')
      for (let time = 0; time < 2; time++) expect(await ctx.webhook(late)).toBe(200)
      await ctx.cycle()
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      expect(ctx.members.commands).toHaveLength(1)
      expect(ctx.credits.states()).toEqual(['applied'])
      expect(ctx.credits.available()).toBe(5_000)
    }, 60_000)

    test('intenção nunca tentada pode expirar e devolver crédito sem liberar uma cobrança incerta', async () => {
      const ctx = setup([ANNUAL_PLAN], 10_000)
      const input = ctx.input(ctx.credit(5_000))
      ctx.credits.fail({ call: 'reserve', mode: 'lost' })
      expect(await failure(ctx.service.create(input))).not.toBeNull()
      const order = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      if (!order) throw new Error('Pedido não persistido na fixture.')
      ctx.credits.fail(null)
      expect(ctx.payments.calls).toHaveLength(0)
      now = new Date('2026-12-02T12:10:00.000Z')
      await ctx.cycle()
      now = new Date('2026-12-02T12:13:00.000Z')
      await ctx.cycle()
      expect((await ctx.status(order.id)).state).toBe('expired')
      expect(ctx.credits.states()).toEqual(['released'])
      expect(ctx.credits.available()).toBe(10_000)
    }, 60_000)

    test('crédito que o Payments recusa depois do pagamento para em revisão, sem repetir para sempre', async () => {
      const ctx = setup([ANNUAL_PLAN], 10_000)
      const input = ctx.input(ctx.credit(5_000))
      const order = await ctx.service.create(input)
      const [application] = [...ctx.credits.applications.keys()]
      if (!application) throw new Error('Reserva de ensaio ausente.')
      ctx.credits.forceRelease(application)
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        200,
      )
      const view = await ctx.status(order.orderId)
      expect(view.state).toBe('needs_review')
      expect(view.components[0]?.reviewReason).toContain('recusou aplicar o crédito')
      expect(ctx.members.commands).toHaveLength(0)
      const attempts = ctx.credits.calls.length
      now = new Date('2026-12-01T12:20:00.000Z')
      await ctx.cycle()
      await ctx.service.create(input)
      await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
      expect(ctx.credits.calls.length).toBe(attempts)
      expect((await ctx.store.detail(order.orderId))?.order.creditState).toBe('reserved')
      expect(await ctx.attention()).toContain(order.orderId)
    }, 60_000)

    test('erro HTTP genérico de crédito não libera intenção e a mesma operação pode retomar', async () => {
      const credits = inMemoryCredits(10000)
      let outage = true
      const fetchImpl: typeof fetch = Object.assign(
        async (target: string | URL | Request, init?: RequestInit) => {
          if (outage)
            return Response.json(
              { error: { code: 'NOT_FOUND', message: 'Rota temporariamente ausente.' } },
              { status: 404 },
            )
          const body = JSON.parse(String(init?.body))
          const [, claimId, action] =
            new URL(String(target)).pathname.match(/course-credits\/([^/]+)\/(\w+)$/) ?? []
          if (claimId && action === 'start')
            return Response.json(await credits.port.start(claimId, body.targets))
          if (claimId && action === 'apply')
            return Response.json(await credits.port.apply(claimId, body.zeroCharge))
          if (claimId && action === 'release')
            return Response.json(await credits.port.release(claimId))
          const command = CourseCreditReserveCommandSchema.parse(body)
          return Response.json(await credits.port.reserve(command), { status: 201 })
        },
        { preconnect() {} },
      )
      const port = gatewayCredits(
        createGatewayClient({
          baseUrl: 'http://payments.test',
          consumerId: 'funnel',
          hmacSecret: 'segredo-de-teste',
          fetchImpl,
        }),
      )
      const ctx = setup([ANNUAL_PLAN], 10000, port)
      const input = ctx.input(ctx.credit(5000))
      expect(await failure(ctx.service.create(input))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
      const order = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      if (!order) throw new Error('Intenção de ensaio não persistida.')
      expect(order.state).toBe('awaiting_payment')
      expect(order.creditState).toBe('pending')
      expect(ctx.payments.calls).toHaveLength(0)
      outage = false
      await ctx.service.create(input)
      expect(ctx.payments.calls).toHaveLength(1)
      expect(credits.states()).toEqual(['executing'])
    })

    test('dinheiro confirmado com crédito temporariamente indisponível aparece após cinco minutos', async () => {
      const ctx = setup([ANNUAL_PLAN], 10000)
      const order = await ctx.create(ctx.credit(5000))
      ctx.credits.fail({ call: 'apply', mode: 'down' })
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        502,
      )
      now = new Date(Date.parse(PAID_AT) + 5 * 60000 - 1)
      expect(await ctx.attention()).not.toContain(order.orderId)
      now = new Date(Date.parse(PAID_AT) + 5 * 60000 + 1)
      expect(await ctx.attention()).toContain(order.orderId)
      expect(ctx.members.commands).toHaveLength(0)
      const detail = await ctx.store.detail(order.orderId)
      expect(detail?.components[0]?.fundingState).toBe('pending')
      expect(detail?.order.creditState).toBe('reserved')
      const attention = (await ctx.service.attention()).orders.find(
        (entry) => entry.orderId === order.orderId,
      )
      expect(attention?.credit).toEqual({ state: 'reserved', requiresReview: false })
    })

    test('proposta Família, mensal: a primeira cobrança sai de R$ 100 com a reserva iniciada e as seguintes são de R$ 297', async () => {
      const monthly = { ...MONTHLY_PLAN, cents: 29_700 }
      const ctx = setup([monthly, ANNUAL_LIBRARY], 19_700)
      const order = await ctx.create(ctx.credit(19_700))
      const subscription = ctx.payments.calls.find((call) => call.kind === 'subscription')
      const detail = await ctx.store.detail(order.orderId)
      const claimId = detail?.order.creditApplicationId
      if (typeof claimId !== 'string') throw new Error('o pedido não guardou a reserva do crédito')
      // A recorrência é o preço cheio; só a primeira cobrança leva o crédito, com a reserva.
      expect(subscription?.amountCents).toBe(29_700)
      expect(subscription?.courseCredit).toEqual({
        firstChargeCents: 10_000,
        courseCreditId: claimId,
      })
      expect(ctx.credits.calls.slice(0, 2)).toEqual(['reserve', 'start'])
      const base = detail?.charges.find((charge) => charge.kind === 'subscription')
      expect(base).toMatchObject({ amountCents: 29_700, firstChargeCents: 10_000 })
      // A biblioteca de 12 meses é cobrada inteira, sem crédito.
      const library = detail?.charges.find((charge) => charge.kind === 'one_time')
      expect(library?.firstChargeCents).toBeNull()
      expect(library?.amountCents).toBe(ANNUAL_LIBRARY.cents)
      const credited = detail?.fundings.filter((item) => item.componentId === base?.componentIds[0])
      expect(credited?.map((item) => [item.sourceKind, item.amountCents]).sort()).toEqual([
        ['credit', 19_700],
        ['payment', 10_000],
      ])
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        200,
      )
      const after = await ctx.store.detail(order.orderId)
      expect(after?.order.creditState).toBe('applied')
      expect(after?.components.every((item) => item.fundingState === 'funded')).toBe(true)
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    }, 60_000)

    test('mensal com crédito: resposta perdida da primeira cobrança é adotada pelo valor reduzido', async () => {
      const ctx = setup([{ ...MONTHLY_PLAN, cents: 29_700 }], 19_700)
      ctx.payments.behavior.subscription = 'lost'
      const order = await ctx.create(ctx.credit(19_700))
      const lost = ctx.payments.created.find((item) => item.kind === 'subscription')
      expect(lost?.amountCents).toBe(10_000)
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      const detail = await ctx.store.detail(order.orderId)
      expect(detail?.charges[0]?.paymentId).toBe(lost?.paymentId)
      expect(detail?.order.creditState).toBe('applied')
    }, 60_000)

    test('mensal: crédito que deixaria a primeira cobrança abaixo de R$ 3 é recusado antes de reservar', async () => {
      const ctx = setup([{ ...MONTHLY_PLAN, cents: 29_700 }], 29_500)
      const input = ctx.input(ctx.credit(29_500))
      expect(await failureMessage(ctx.service.create(input))).toBe(
        'O valor do crédito do curso mudou. Confira o novo valor antes de continuar.',
      )
      expect(await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)).toBeNull()
      expect(ctx.credits.calls).toEqual([])
      expect(ctx.payments.calls).toHaveLength(0)
    })

    // Proposta Família, "base R$ 0 ativa por benefício sem pagamento fictício".
    test('proposta Família, mensal: crédito que cobre a mensalidade zera o primeiro mês sem cartão nem cobrança', async () => {
      const ctx = setup([{ ...MONTHLY_PLAN, cents: 29_700 }], 29_700)
      const order = await ctx.create({
        ...ctx.credit(29_700),
        payer: null,
        oneTimeMethod: null,
        recurringCard: null,
      })
      expect(ctx.payments.calls).toHaveLength(0)
      expect(order).toMatchObject({
        state: 'fulfilled',
        appliedCreditCents: 29_700,
        newMoneyCents: 0,
        charges: [],
      })
      expect(ctx.credits.states()).toEqual(['applied'])
      const detail = await ctx.store.detail(order.orderId)
      const snapshot = detail?.order.snapshot
      // Um mês registrado, sem acordo recorrente: continuar é uma nova contratação.
      expect(snapshot?.pricingMode).toBe('one_time')
      expect(snapshot?.components[0]).toMatchObject({
        duration: { kind: 'calendar_months', months: 1 },
        billingAgreementRef: null,
        autoRenew: false,
      })
      expect(ctx.members.commands).toHaveLength(1)
      // O período conta da confirmação do crédito e dura um mês civil.
      const period = ctx.members.commands[0]?.period
      expect(period?.endsAt).toBe(addCalendarMonths(period?.startsAt ?? '', 1))
    }, 60_000)

    test('proposta Família, mensal: no primeiro mês zerado as extras continuam cobradas à parte', async () => {
      const ctx = setup(
        [
          { ...MONTHLY_PLAN, cents: 29_700 },
          { ...MONTHLY_EXTRA, cents: 4_990 },
        ],
        29_700,
      )
      const order = await ctx.create({ ...ctx.credit(29_700), recurringCard: null })
      // Nenhuma assinatura: só a extra do mês, numa cobrança única, com a reserva iniciada.
      expect(ctx.payments.calls.map((call) => call.kind)).toEqual(['one_time'])
      expect(ctx.payments.calls[0]?.amountCents).toBe(4_990)
      // A base R$ 0 não leva base de bônus: o bônus da aquisição é R$ 0.
      expect(
        Object.keys(ctx.payments.calls[0]?.metadata ?? {}).filter((key) =>
          Object.values(FAMILY_BONUS_BASIS_KEYS).includes(key as never),
        ),
      ).toEqual([])
      expect(ctx.credits.calls.slice(0, 2)).toEqual(['reserve', 'start'])
      const detail = await ctx.store.detail(order.orderId)
      for (const component of detail?.order.snapshot.components ?? [])
        expect(component).toMatchObject({
          duration: { kind: 'calendar_months', months: 1 },
          billingAgreementRef: null,
        })
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        200,
      )
      const after = await ctx.store.detail(order.orderId)
      expect(after?.order.creditState).toBe('applied')
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      const base = after?.order.snapshot.components.find(
        (item) => item.delivery.kind === 'resource_access',
      )
      const extra = after?.order.snapshot.components.find(
        (item) => item.delivery.kind === 'family_profile_extension',
      )
      if (!base || !extra || !after) throw new Error('Base ou extra ausentes na prova')
      expect(after.operations.find((item) => item.componentId === extra.id)?.period).toEqual(
        after.operations.find((item) => item.componentId === base.id)?.period,
      )
    }, 60_000)

    test('crédito do curso fora da base de 12 meses é recusado (biblioteca avulsa)', async () => {
      const ctx = setup([ANNUAL_LIBRARY], 10000)
      expect(await failureMessage(ctx.create(ctx.credit(5000)))).toBe(
        'O crédito do curso vale na assinatura familiar.',
      )
      expect(ctx.credits.calls).toEqual([])
    })

    test('erro tardio não põe em revisão o crédito cuja aplicação já foi confirmada', async () => {
      const ctx = setup([ANNUAL_PLAN], 10000)
      const order = await ctx.create(ctx.credit(5000))
      expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
        200,
      )
      await ctx.store.holdCredit(order.orderId, 'Erro de uma tentativa anterior.', now)
      const detail = await ctx.store.detail(order.orderId)
      expect(detail?.order.creditState).toBe('applied')
      expect(detail?.order.state).toBe('fulfilled')
      expect(detail?.components[0]?.reviewReason).toBeNull()
    })

    const changedReceipts: Record<string, (receipt: CourseCreditReceipt) => CourseCreditReceipt> = {
      operation: (receipt) => ({ claim: { ...receipt.claim, operationId: randomUUID() } }),
      buyer: (receipt) => ({ claim: { ...receipt.claim, buyerAccountId: randomUUID() } }),
      order: (receipt) => ({ claim: { ...receipt.claim, orderId: randomUUID() } }),
      family: (receipt) => ({ claim: { ...receipt.claim, familyId: randomUUID() } }),
      source: (receipt) => ({ claim: { ...receipt.claim, sourcePaymentId: randomUUID() } }),
      amount: (receipt) => ({ claim: { ...receipt.claim, amountCents: 1 } }),
      claim: (receipt) => ({ claim: { ...receipt.claim, id: randomUUID() } }),
    }
    for (const [field, change] of Object.entries(changedReceipts))
      test(`serviço recusa recibo de apply com ${field} divergente e recupera sem cobrar de novo`, async () => {
        const source = inMemoryCredits(10000)
        let divergent = true
        const port: CreditsPort = {
          ...source.port,
          async apply(id, zeroCharge) {
            const receipt = await source.port.apply(id, zeroCharge)
            return divergent ? change(receipt) : receipt
          },
        }
        const ctx = setup([ANNUAL_PLAN], 10000, port)
        const order = await ctx.create(ctx.credit(5000))
        const event = paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT)
        expect(await ctx.webhook(event)).toBe(502)
        expect((await ctx.store.detail(order.orderId))?.order.creditState).toBe('reserved')
        expect(ctx.members.commands).toHaveLength(0)
        divergent = false
        expect(await ctx.webhook(event)).toBe(200)
        expect(ctx.payments.calls).toHaveLength(1)
        expect(source.states()).toEqual(['applied'])
        expect(source.available()).toBe(5000)
        expect(ctx.members.commands).toHaveLength(1)
      })
  })

  describe('integridade da entrega', () => {
    test('snapshot adulterado antes do dispatch não reserva mais crédito nem cria cobrança', async () => {
      const ctx = setup([ANNUAL_PLAN], 10_000)
      const input = ctx.input(ctx.credit(5_000))
      ctx.credits.fail({ call: 'reserve', mode: 'down' })
      expect(await failure(ctx.service.create(input))).not.toBeNull()
      const order = await ctx.store.findByIdempotency(ctx.accountId, input.idempotencyKey)
      if (!order) throw new Error('Fixture sem pedido.')
      await db
        .update(familyOrders)
        .set({
          snapshot: {
            ...order.snapshot,
            components: order.snapshot.components.map((item, index) =>
              index === 0 ? { ...item, description: 'Descrição alterada no banco.' } : item,
            ),
          },
        })
        .where(eq(familyOrders.id, order.id))
      ctx.credits.fail(null)
      const resumed = await ctx.service.create(input)
      expect(resumed.state).toBe('needs_review')
      expect(ctx.payments.calls).toHaveLength(0)
      expect(ctx.credits.states()).toHaveLength(0)
    }, 60_000)
    test('mesma chave repete o pedido e recusa outro conteúdo', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const input = ctx.input()
      const first = await ctx.service.create(input)
      expect((await ctx.service.create(input)).orderId).toBe(first.orderId)
      expect(ctx.payments.calls).toHaveLength(1)
      expect(
        await failureMessage(
          ctx.service.create({ ...input, oneTimeMethod: { ...CARD, kind: 'card' } }),
        ),
      ).toBe('Esta chave já foi usada com outro pedido.')
    }, 60_000)

    test('snapshot alterado no banco, mesmo ainda válido no contrato, para em revisão sem entregar', async () => {
      for (const change of [
        sql`jsonb_set(${familyOrders.snapshot}, '{saleTotalCents}', '1')`,
        sql`jsonb_set(${familyOrders.snapshot}, '{components,0,description}', '"Outra compra"')`,
        sql`jsonb_set(${familyOrders.snapshot}, '{components,0,description}', to_jsonb(' ' || (${familyOrders.snapshot} #>> '{components,0,description}') || ' '))`,
      ]) {
        const ctx = setup([ANNUAL_LIBRARY])
        const order = await ctx.create()
        await db
          .update(familyOrders)
          .set({ snapshot: change })
          .where(eq(familyOrders.id, order.orderId))
        expect(await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))).toBe(
          200,
        )
        const view = await ctx.status(order.orderId)
        expect(view.state).toBe('needs_review')
        expect(view.reviewReason).toContain('Snapshot V2')
        expect(ctx.members.commands).toHaveLength(0)
        // Novo evento não tira o pedido da revisão.
        await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
        expect((await ctx.status(order.orderId)).state).toBe('needs_review')
      }
    }, 60_000)

    test('recusa definitiva do Members vira revisão; a renovação espera e nada é repetido sem fim', async () => {
      const ctx = setup([MONTHLY_PLAN])
      const order = await ctx.create()
      const { subscriptionId } = ctx.payments.subscription()
      ctx.members.refuse('A fonte foi alterada; recarregue antes de continuar.')
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect(await ctx.status(order.orderId)).toMatchObject({
        state: 'needs_review',
        components: [
          { reviewReason: 'A entrega foi recusada pelo Members; conferir o componente.' },
        ],
      })
      ctx.members.refuse(null)
      now = new Date('2027-01-01T12:06:00.000Z')
      await ctx.webhook(
        paymentEvents.renewalPaid(
          randomUUID(),
          subscriptionId,
          '2027-01-01T12:05:00.000Z',
          JANUARY,
        ),
      )
      now = new Date('2027-01-01T18:00:00.000Z')
      await ctx.cycle()
      expect(await generations(order.orderId)).toEqual(['1:needs_review', '2:pending'])
      expect(ctx.members.commands).toHaveLength(1)
      expect(await ctx.attention()).toContain(order.orderId)
    }, 60_000)

    test('cerca: tentativa antiga não desfaz a entrega concluída por outra réplica', async () => {
      const ctx = setup([ANNUAL_LIBRARY])
      const order = await ctx.create()
      ctx.members.setMode('down')
      await ctx.webhook(paymentEvents.oneTimePaid(ctx.payments.oneTime(), PAID_AT))
      const claim = (at: string) =>
        ctx.store.claimOperations({
          now: new Date(at),
          limit: 5,
          leaseMs: 60_000,
          orderId: order.orderId,
        })
      const [slow] = await claim('2026-12-01T13:00:00.000Z')
      expect(await claim('2026-12-01T13:00:30.000Z')).toHaveLength(0)
      const [fast] = await claim('2026-12-01T13:01:01.000Z')
      if (!slow || !fast) throw new Error('Operação não reivindicada.')
      expect(fast.attempts).toBe(slow.attempts + 1)
      const at = new Date('2026-12-01T13:01:05.000Z')
      const retry = { retryAt: new Date('2026-12-01T13:30:00.000Z'), error: 'timeout' }
      expect(await ctx.store.finishOperation(slow, retry, at)).toBe(false)
      const receipt = {
        status: 'completed' as const,
        operationId: fast.id,
        source: { kind: 'purchase' as const, id: randomUUID(), version: 1 },
        grantIds: [randomUUID()],
        allocationIds: [],
      }
      expect(await ctx.store.finishOperation(fast, { receipt }, at)).toBe(true)
      expect(await ctx.store.finishOperation(slow, retry, at)).toBe(false)
      expect(await ctx.store.finishOperation(slow, { receipt }, at)).toBe(false)
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
    }, 60_000)

    test('biblioteca sem id publicado recusa com a dependência P1-10, sem cobrar nem gravar pedido', async () => {
      const ctx = setup([ANNUAL_LIBRARY]),
        quote = familyQuote([ANNUAL_LIBRARY])
      const service = createFamilyOrderService({
        store: ctx.store,
        catalog: { scope: async () => familyQuoteLibraryScope(quote), claim: async () => quote },
        family: ctx.stages.family,
        libraries: { publishedLibraryId: async () => null },
        workshops: ctx.stages.workshops,
        payments: ctx.payments.port,
        credits: ctx.credits.port,
        courseCredits: ctx.facts.port,
        courseCreditAuthorizations: ctx.authorizations,
        members: ctx.members.port,
        clock: () => now,
        log: () => {},
      })
      const error = await failure(
        service.create(
          ctx.input({ quoteId: quote.snapshot.id, checkoutContextId: quote.checkoutContextId }),
        ),
      )
      expect(error instanceof OrderDependencyUnavailableError && error.dependency).toBe('P1-10')
      expect(ctx.payments.calls).toHaveLength(0)
      const stored = await db
        .select()
        .from(familyOrders)
        .where(eq(familyOrders.accountId, ctx.accountId))
      expect(stored).toHaveLength(0)
    }, 60_000)
  })

  describe('autorização do titular do curso (proposta Família)', () => {
    test('FAM-21: revogação espera a mesma trava da aceitação financeira', async () => {
      const ctx = setup([ANNUAL_PLAN])
      const fact = {
        familyId: randomUUID(),
        sourcePaymentId: randomUUID(),
        ownerAccountId: randomUUID(),
      }
      await ctx.authorizations.grant({ ...fact, granteeAccountId: randomUUID(), now })
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = client.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`family-order:${fact.familyId}`},0))`
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Backend de teste ausente')
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise
      const pending = ctx.authorizations.revoke({ ...fact, now })
      try {
        const deadline = Date.now() + 5000
        while (true) {
          const [row] = await client<
            { blocked: boolean }[]
          >`select exists(select 1 from pg_locks where locktype='advisory' and not granted and ${pid}::integer = any(pg_blocking_pids(pid))) as blocked`
          if (row?.blocked) break
          if (Date.now() >= deadline) throw new Error('Revogação não esperou a trava da família')
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(await ctx.authorizations.live(fact.familyId, [fact.sourcePaymentId])).toHaveLength(1)
      } finally {
        release.resolve()
        await gate
        await pending
      }
      expect(await pending).toBe(true)
      expect(await ctx.authorizations.live(fact.familyId, [fact.sourcePaymentId])).toHaveLength(0)
    })

    test('FAM-21: relógio capturado antes da fila não impede revogar ou trocar consentimento posterior', async () => {
      const ctx = setup([ANNUAL_PLAN])
      const fact = {
        familyId: randomUUID(),
        sourcePaymentId: randomUUID(),
        ownerAccountId: randomUUID(),
      }
      const future = new Date(now.getTime() + 1000)
      await ctx.authorizations.grant({ ...fact, granteeAccountId: randomUUID(), now: future })
      expect(await ctx.authorizations.revoke({ ...fact, now })).toBe(true)
      const latest = await ctx.authorizations.grant({
        ...fact,
        granteeAccountId: randomUUID(),
        now: future,
      })
      const replacement = await ctx.authorizations.grant({
        ...fact,
        granteeAccountId: randomUUID(),
        now,
      })
      expect(replacement.created).toBe(true)
      expect(Date.parse(replacement.authorization.grantedAt)).toBeGreaterThanOrEqual(
        Date.parse(latest.authorization.grantedAt),
      )
      const history = await db
        .select()
        .from(courseCreditAuthorizations)
        .where(eq(courseCreditAuthorizations.sourcePaymentId, fact.sourcePaymentId))
      expect(history.filter((row) => row.revokedAt === null)).toHaveLength(1)
      expect(history.every((row) => !row.revokedAt || row.revokedAt >= row.grantedAt)).toBe(true)
    })

    test('FAM-21: autorização revogada depois da leitura não aceita pedido nem reserva crédito', async () => {
      const ctx = setup([ANNUAL_PLAN], 19_700)
      const owner = randomUUID()
      ctx.stages.family.courseCreditAdults = async (accountId) => [accountId, owner]
      const purchases = ctx.facts.port.purchases,
        sources = ctx.facts.port.sources
      ctx.facts.port.purchases = async () => purchases([owner])
      ctx.facts.port.sources = async (_ids, paymentIds) => sources([owner], paymentIds)
      const credit = ctx.credit(19_700)
      const { familyId } = await ctx.stages.family.buyerFamily(ctx.accountId)
      await ctx.service.authorizeCourseCredit({
        accountId: owner,
        familyId,
        sourcePaymentId: COURSE_PAYMENT_ID,
        granteeAccountId: ctx.accountId,
      })
      const live = ctx.authorizations.live
      let revoked = false
      ctx.authorizations.live = async (...args) => {
        const observed = await live(...args)
        revoked = await ctx.authorizations.revoke({
          familyId,
          sourcePaymentId: COURSE_PAYMENT_ID,
          ownerAccountId: owner,
          now,
        })
        return observed
      }
      expect(await failure(ctx.service.create(ctx.input(credit)))).toBeInstanceOf(
        FamilyOrderConflictError,
      )
      expect(revoked).toBe(true)
      expect(ctx.payments.calls).toHaveLength(0)
      expect(
        await db.select().from(familyOrders).where(eq(familyOrders.accountId, ctx.accountId)),
      ).toHaveLength(0)
    })

    test('uma viva por família e curso: repetir devolve a mesma, trocar o adulto revoga a anterior', async () => {
      const ctx = setup([ANNUAL_PLAN])
      const family = randomUUID()
      const course = randomUUID()
      const owner = randomUUID()
      const first = randomUUID()
      const second = randomUUID()
      const fact = { familyId: family, sourcePaymentId: course, ownerAccountId: owner }
      const granted = await ctx.authorizations.grant({ ...fact, granteeAccountId: first, now })
      expect(granted.created).toBe(true)
      const again = await ctx.authorizations.grant({ ...fact, granteeAccountId: first, now })
      expect(again).toEqual({ authorization: granted.authorization, created: false })
      const swapped = await ctx.authorizations.grant({ ...fact, granteeAccountId: second, now })
      expect(swapped.created).toBe(true)
      expect(
        (await ctx.authorizations.live(family, [course])).map((row) => row.granteeAccountId),
      ).toEqual([second])
      // Outro titular não sobrescreve a autorização viva do curso.
      expect(
        await failure(
          ctx.authorizations.grant({
            ...fact,
            ownerAccountId: first,
            granteeAccountId: owner,
            now,
          }),
        ),
      ).toBeInstanceOf(FamilyOrderConflictError)
      expect(await ctx.authorizations.revoke({ ...fact, now })).toBe(true)
      expect(await ctx.authorizations.revoke({ ...fact, now })).toBe(false)
      expect(await ctx.authorizations.live(family, [course])).toEqual([])
      expect(await ctx.authorizations.ofOwner(owner)).toEqual([])
      const history = await db
        .select()
        .from(courseCreditAuthorizations)
        .where(eq(courseCreditAuthorizations.sourcePaymentId, course))
      expect(history).toHaveLength(2)
      expect(history.every((row) => row.revokedAt !== null)).toBe(true)
    })

    test('duas abas do titular ao mesmo tempo gravam uma só, e o banco recusa a segunda viva', async () => {
      const ctx = setup([ANNUAL_PLAN])
      const fact = {
        familyId: randomUUID(),
        sourcePaymentId: randomUUID(),
        ownerAccountId: randomUUID(),
        granteeAccountId: randomUUID(),
        now,
      }
      const both = await Promise.all([
        ctx.authorizations.grant(fact),
        ctx.authorizations.grant(fact),
      ])
      expect(both.filter((item) => item.created)).toHaveLength(1)
      expect(both[0]?.authorization.id).toBe(both[1]?.authorization.id)
      const error = await db
        .insert(courseCreditAuthorizations)
        .values({
          id: randomUUID(),
          familyId: fact.familyId,
          sourcePaymentId: fact.sourcePaymentId,
          ownerAccountId: fact.ownerAccountId,
          granteeAccountId: randomUUID(),
          grantedAt: now,
        })
        .then(
          () => null,
          (e) => e,
        )
      expect(error).not.toBeNull()
      const self = await db
        .insert(courseCreditAuthorizations)
        .values({
          ...fact,
          id: randomUUID(),
          granteeAccountId: fact.ownerAccountId,
          grantedAt: now,
        })
        .then(
          () => null,
          (e) => e,
        )
      expect(self).not.toBeNull()
    })

    test('o outro adulto contrata com o crédito do curso do titular só com a autorização viva', async () => {
      const ctx = setup([ANNUAL_PLAN], 19_700)
      const owner = randomUUID()
      // Os adultos atuais da família de quem compra: ele e o titular do curso.
      ctx.stages.family.courseCreditAdults = async (accountId) => [accountId, owner]
      const purchases = ctx.facts.port.purchases
      const sources = ctx.facts.port.sources
      ctx.facts.port.purchases = async () => purchases([owner])
      ctx.facts.port.sources = async (_ids, paymentIds) => sources([owner], paymentIds)
      const credit = ctx.credit(19_700)
      const { familyId } = await ctx.stages.family.buyerFamily(ctx.accountId)
      expect(await failure(ctx.service.create(ctx.input(credit)))).toBeInstanceOf(
        FamilyOrderValidationError,
      )
      await ctx.service.authorizeCourseCredit({
        accountId: owner,
        familyId,
        sourcePaymentId: COURSE_PAYMENT_ID,
        granteeAccountId: ctx.accountId,
      })
      // Pela ação interna: a lista do titular mostra a autorização; campo a mais é 422.
      const call = (action: string, body: unknown) =>
        handleFamilyOrderAction(
          new Request(`http://funnel.test/api/internal/family-orders/${action}`, {
            method: 'POST',
            headers: { 'x-internal-token': TOKEN },
            body: JSON.stringify(body),
          }),
          action,
          { internalToken: TOKEN, orders: ctx.service, riders: NO_RIDERS },
        )
      const listed = await call('course-credit-authorizations', { accountId: owner })
      expect(listed.status).toBe(200)
      expect(listed.headers.get('cache-control')).toBe('private, no-store')
      expect(await listed.json()).toMatchObject({
        courses: [
          {
            paymentId: COURSE_PAYMENT_ID,
            authorizations: [{ familyId, granteeAccountId: ctx.accountId }],
          },
        ],
      })
      expect(
        (await call('course-credit-authorization-revoke', { accountId: owner, familyId, extra: 1 }))
          .status,
      ).toBe(422)
      const command = ctx.input(credit)
      const order = await ctx.service.create(command)
      expect(order.appliedCreditCents).toBe(19_700)
      expect((await ctx.store.detail(order.orderId))?.order.creditState).toBe('reserved')
      expect(ctx.logs).toContain('family_order.course_credit_authorized')
      await ctx.service.revokeCourseCreditAuthorization({
        accountId: owner,
        familyId,
        sourcePaymentId: COURSE_PAYMENT_ID,
      })
      const calls = ctx.payments.calls.length
      expect((await ctx.service.create(command)).orderId).toBe(order.orderId)
      expect(ctx.payments.calls).toHaveLength(calls)
    })
  })

  test('FAM24 producer: only the factual monthly base offers pause; recurring library does not', async () => {
    const { SubscriptionAggregate } = await import(
      '../../../payments/src/domain/subscription/subscription.aggregate'
    )
    const { Money } = await import('../../../payments/src/domain/value-objects/money')
    const { IdempotencyKey } = await import(
      '../../../payments/src/domain/value-objects/idempotency-key'
    )
    const { isPausableSubscription } = await import(
      '../../../payments/src/domain/subscription-pause/pause-reminder'
    )
    for (const [item, expected] of [
      [MONTHLY_PLAN, true],
      [{ ...ANNUAL_LIBRARY, monthly: true }, false],
    ] as const) {
      const ctx = setup([item])
      const result = await ctx.create()
      const detail = await ctx.store.detail(result.orderId)
      const charge = ctx.payments.calls.find((call) => call.kind === 'subscription')
      if (!charge || !detail) throw new Error('No recurring source produced')
      expect(charge.metadata.familyId).toBe(detail.order.familyId)
      expect(charge.metadata).not.toHaveProperty('offerId')
      const sub = SubscriptionAggregate.create({
        consumerId: 'financial-owner-fam24',
        amount: Money.fromCents(charge.amountCents),
        card: { brand: 'visa', last4: '4242' },
        providerPlanId: 'plan-proof',
        intervalMonths: 1,
        idempotencyKey: IdempotencyKey.create(charge.idempotencyKey),
        metadata: charge.metadata,
      })
      sub.registerProviderSubscription(randomUUID())
      sub.activate()
      expect(isPausableSubscription(sub)).toBe(expected)
    }
  })
  /**
   * Base MENSAL entregue e `extras` crianças extras coterminais (cada uma num pedido da mesma
   * família) pagas e entregues. A extra termina onde a mensalidade de janeiro começa.
   */
  async function riderFamily(extras: number) {
    const ctx = setup([MONTHLY_PLAN])
    const base = await ctx.create()
    now = new Date('2026-12-01T12:06:00.000Z')
    expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
    expect((await ctx.status(base.orderId)).state).toBe('fulfilled')
    const [baseOperation] = await operationsOf(base.orderId)
    if (baseOperation?.receipt?.status !== 'completed') throw new Error('Base não entregue.')
    const source = baseOperation.receipt.source
    const orders = []
    for (let index = 0; index < extras; index += 1) {
      ctx.requote(
        [MONTHLY_EXTRA],
        () =>
          cotermQuote({
            licenseId: source.id,
            licenseVersion: source.version,
            periodStart: QUOTED_AT,
            periodEnd: JANUARY.period.startsAt,
          }).quote,
      )
      const order = await ctx.create()
      const payment = ctx.payments.created.find((item) => item.orderId === order.orderId)
      if (!payment) throw new Error('Cobrança da extra ausente.')
      now = new Date(now.getTime() + 60_000)
      expect(
        await ctx.webhook(paymentEvents.oneTimePaid(payment.paymentId, now.toISOString())),
      ).toBe(200)
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      const componentId = order.components[0]?.componentId
      if (!componentId) throw new Error('Extra sem componente.')
      orders.push({ orderId: order.orderId, componentId })
    }
    const [baseCharge] = await db
      .select()
      .from(orderCharges)
      .where(eq(orderCharges.orderId, base.orderId))
    if (!baseCharge) throw new Error('Cobrança da base ausente.')
    /** Valor que o Payments diz que as próximas cobranças levam. */
    let current = baseCharge.amountCents
    let mode: 'confirm' | 'requested' | 'conflict' = 'confirm'
    let receiptAbandoned = false
    const sent: { subscriptionId: string; key: string; amountCents: number; itemName: string }[] =
      []
    const riders = createRecurringRiders({
      reviewReceipts: {
        async read(subscriptionId, command) {
          return {
            request: { subscriptionId, command },
            checkedAt: now.toISOString(),
            validUntil: new Date(+now + 2000).toISOString(),
            result: receiptAbandoned
              ? {
                  state: 'found',
                  executionOutcome: 'NOT_SENT',
                  receipt: {
                    subscriptionId,
                    key: command.key,
                    previousCents: current,
                    amountCents: command.amountCents,
                    state: 'abandoned',
                    requestedAt: now.toISOString(),
                    resolvedAt: now.toISOString(),
                    currentCents: current,
                  },
                }
              : { state: 'missing' },
          }
        },
      },
      store: createRecurringRiderStore(db),
      payments: {
        async change(subscriptionId, command): Promise<RecurringAmountResult> {
          sent.push({ subscriptionId, ...command })
          if (mode === 'conflict') return { kind: 'conflict', message: 'Outra mudança na Efí.' }
          const resolved = mode === 'confirm'
          const receipt = {
            subscriptionId,
            key: command.key,
            previousCents: current,
            amountCents: command.amountCents,
            state: resolved ? ('confirmed' as const) : ('requested' as const),
            requestedAt: now.toISOString(),
            resolvedAt: resolved ? now.toISOString() : null,
            currentCents: resolved ? command.amountCents : current,
          }
          if (resolved) current = command.amountCents
          return { kind: 'receipt', receipt }
        },
      },
      family: ctx.stages.family,
      clock: () => now,
      log: () => {},
    })
    const rider = async (extra: { orderId: string; componentId: string }) => {
      const [row] = await db
        .select()
        .from(recurringRiders)
        .where(
          and(
            eq(recurringRiders.orderId, extra.orderId),
            eq(recurringRiders.componentId, extra.componentId),
          ),
        )
      if (!row) throw new Error('Extra sem linha na mensalidade.')
      return row
    }
    const leave = (extra: { orderId: string; componentId: string }) =>
      riders.leave({ accountId: ctx.accountId, familyId: ctx.stages.familyId, ...extra })
    const later = (minutes: number) => {
      now = new Date(now.getTime() + minutes * 60_000)
    }
    return {
      ctx,
      base,
      baseCharge,
      orders,
      riders,
      sent,
      rider,
      leave,
      later,
      reviewList: async () => {
        const query = { limit: 100, after: null }
        return riders.reviews(
          query,
          await syntheticRiderReviewAuthority('rider-reviews', query, () => now),
        )
      },
      retry: async (body: { orderId: string; componentId: string; key: string }) =>
        riders.retryReview(
          body,
          await syntheticRiderReviewAuthority('rider-review-retry', body, () => now),
        ),
      end: async (body: { orderId: string; componentId: string; key: string; note: string }) =>
        riders.endReview(
          body,
          await syntheticRiderReviewAuthority('rider-review-end', body, () => now),
        ),
      allowAbandonedReceipt: () => {
        receiptAbandoned = true
      },
      setMode: (value: typeof mode) => {
        mode = value
      },
    }
  }

  for (const extraCount of [2, 3]) {
    test(`FAM51: ${extraCount} extras mensais iniciais permitem retirar só uma e renovar as demais`, async () => {
      const ctx = setup([MONTHLY_PLAN, ...Array.from({ length: extraCount }, () => MONTHLY_EXTRA)])
      const order = await ctx.create()
      now = new Date('2026-12-01T12:06:00.000Z')
      expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
      expect((await ctx.status(order.orderId)).state).toBe('fulfilled')
      const rows = await db
        .select()
        .from(recurringRiders)
        .where(eq(recurringRiders.orderId, order.orderId))
      expect(rows).toHaveLength(extraCount)
      expect(
        rows.every(
          (row) =>
            row.state === 'active' &&
            row.monthlyCents === MONTHLY_EXTRA.cents &&
            row.joinedAt?.toISOString() === PAID_AT,
        ),
      ).toBe(true)
      const [removed] = rows
      if (!removed) throw new Error('Extra inicial ausente.')
      const sent: { amountCents: number; key: string }[] = []
      const total = MONTHLY_PLAN.cents + extraCount * MONTHLY_EXTRA.cents
      const riders = createRecurringRiders({
        reviewReceipts: unusedRiderReviewReceipts,
        store: createRecurringRiderStore(db),
        family: ctx.stages.family,
        clock: () => now,
        log: () => {},
        payments: {
          async change(subscriptionId, command) {
            sent.push(command)
            return {
              kind: 'receipt',
              receipt: {
                subscriptionId,
                key: command.key,
                previousCents: total,
                amountCents: command.amountCents,
                state: 'confirmed',
                requestedAt: now.toISOString(),
                resolvedAt: now.toISOString(),
                currentCents: command.amountCents,
              },
            }
          },
        },
      })
      const input = { accountId: ctx.accountId, familyId: ctx.stages.familyId }
      expect((await riders.list(input)).riders).toHaveLength(extraCount)
      now = new Date('2026-12-02T12:06:00.000Z')
      expect(
        await riders.leave({ ...input, orderId: order.orderId, componentId: removed.componentId }),
      ).toMatchObject({ state: 'leaving', coveredUntil: FIRST_PERIOD.endsAt })
      expect(await riders.cycle()).toBe(1)
      expect(sent[0]?.amountCents).toBe(MONTHLY_PLAN.cents + (extraCount - 1) * MONTHLY_EXTRA.cents)
      const after = await db
        .select()
        .from(recurringRiders)
        .where(eq(recurringRiders.orderId, order.orderId))
      expect(after.find((item) => item.componentId === removed.componentId)?.state).toBe('ended')
      expect(after.filter((item) => item.state === 'active')).toHaveLength(extraCount - 1)
      // O pedido pago mantém seu período; o próximo ciclo só renova base e extras ainda dentro.
      const { subscriptionId } = ctx.payments.subscription()
      now = new Date('2027-01-01T12:07:00.000Z')
      const cycle = verifiedPeriod(FIRST_PERIOD.endsAt, '2027-02-01T12:05:00.000Z')
      const paymentId = randomUUID()
      expect(
        await ctx.webhook(
          paymentEvents.renewalPaid(paymentId, subscriptionId, '2027-01-01T12:06:00.000Z', cycle),
        ),
      ).toBe(200)
      await ctx.cycle()
      const operations = await operationsOf(order.orderId)
      expect(operations.filter((item) => item.componentId === removed.componentId)).toHaveLength(1)
      expect(operations.find((item) => item.componentId === removed.componentId)?.period).toEqual(
        FIRST_PERIOD,
      )
      for (const active of after.filter((item) => item.state === 'active'))
        expect(
          operations
            .filter((item) => item.componentId === active.componentId)
            .map((item) => item.generation),
        ).toEqual([1, 2])
      expect(operations.filter((item) => item.generation === 2)).toHaveLength(extraCount)
    })
  }

  test('FAM51: extra coterminal soma ao valor original que já incluía duas extras iniciais', async () => {
    const ctx = setup([MONTHLY_PLAN, MONTHLY_EXTRA, MONTHLY_EXTRA])
    const original = await ctx.create()
    now = new Date('2026-12-01T12:06:00.000Z')
    expect(await ctx.webhook(ctx.firstCycle())).toBe(200)
    const [baseOperation] = await operationsOf(original.orderId)
    const base = (await ctx.status(original.orderId)).components.find(
      (item) => item.description === MONTHLY_PLAN.description,
    )
    const delivered = (await operationsOf(original.orderId)).find(
      (item) => item.componentId === base?.componentId,
    )
    if (!baseOperation || delivered?.receipt?.status !== 'completed')
      throw new Error('Base não entregue.')
    const source = delivered.receipt.source
    ctx.requote(
      [MONTHLY_EXTRA],
      () =>
        cotermQuote({
          licenseId: source.id,
          licenseVersion: source.version,
          periodStart: QUOTED_AT,
          periodEnd: FIRST_PERIOD.endsAt,
        }).quote,
    )
    const extra = await ctx.create()
    const payment = ctx.payments.created.find((item) => item.orderId === extra.orderId)
    if (!payment) throw new Error('Cobrança da extra ausente.')
    now = new Date('2026-12-01T12:10:00.000Z')
    expect(await ctx.webhook(paymentEvents.oneTimePaid(payment.paymentId, now.toISOString()))).toBe(
      200,
    )
    const sent: { amountCents: number }[] = []
    let confirmed = false
    const riders = createRecurringRiders({
      reviewReceipts: unusedRiderReviewReceipts,
      store: createRecurringRiderStore(db),
      family: ctx.stages.family,
      clock: () => now,
      log: () => {},
      payments: {
        async change(subscriptionId, command) {
          sent.push(command)
          if (!confirmed)
            return { kind: 'conflict', message: 'Conferir o valor atual antes de repetir.' }
          return {
            kind: 'receipt',
            receipt: {
              subscriptionId,
              key: command.key,
              previousCents: MONTHLY_PLAN.cents + 2 * MONTHLY_EXTRA.cents,
              amountCents: command.amountCents,
              state: 'confirmed',
              requestedAt: now.toISOString(),
              resolvedAt: now.toISOString(),
              currentCents: command.amountCents,
            },
          }
        },
      },
    })
    expect(await riders.cycle()).toBe(1)
    expect(sent[0]?.amountCents).toBe(MONTHLY_PLAN.cents + 3 * MONTHLY_EXTRA.cents)
    const componentId = extra.components[0]?.componentId
    if (!componentId) throw new Error('Componente extra ausente')
    const command = {
      orderId: extra.orderId,
      componentId,
      key: recurringRiderKey(extra.orderId, componentId, 'join', 0),
    }
    confirmed = true
    expect(
      await riders.retryReview(
        command,
        await syntheticRiderReviewAuthority('rider-review-retry', command, () => now),
      ),
    ).toMatchObject({ state: 'joining' })
    expect(await riders.cycle()).toBe(1)
    expect(sent).toHaveLength(2)
    expect(sent[1]).toEqual(sent[0])
    const listed = await riders.list({ accountId: ctx.accountId, familyId: ctx.stages.familyId })
    expect(listed.riders).toHaveLength(3)
    expect(listed.riders.every((item) => item.state === 'active')).toBe(true)
  })

  test('proposta Família: a equipe confere de novo ou encerra a extra em conferência', async () => {
    const family = await riderFamily(1),
      [first] = family.orders
    if (!first) throw new Error('Extra ausente')
    family.setMode('conflict')
    await family.riders.cycle()
    const initial = await family.rider(first),
      key = recurringRiderKey(first.orderId, first.componentId, 'join', 0)
    expect(initial).toMatchObject({ state: 'review', pendingChange: { key } })
    const page = await family.reviewList()
    expect(page.items).toContainEqual(expect.objectContaining({ ...first, key, direction: 'join' }))
    expect(FamilyRiderReviewListSchema.safeParse(page).success).toBe(true)
    expect(await failure(family.retry({ ...first, key: 'old-key' }))).toBeInstanceOf(
      FamilyOrderConflictError,
    )
    expect(
      await failure(family.retry({ orderId: randomUUID(), componentId: randomUUID(), key })),
    ).toBeInstanceOf(FamilyOrderNotFoundError)
    family.setMode('confirm')
    family.later(10)
    const before = family.sent.length
    expect(await family.retry({ ...first, key })).toMatchObject({ state: 'joining' })
    expect(family.sent).toHaveLength(before)
    await family.riders.cycle()
    expect(await family.rider(first)).toMatchObject({ state: 'active' })
    expect(family.sent.at(-1)).toMatchObject({
      key,
      amountCents: initial.pendingChange?.amountCents,
      itemName: initial.pendingChange?.itemName,
    })
    expect(await family.retry({ ...first, key })).toMatchObject({ state: 'active' })
    await family.leave(first)
    family.setMode('conflict')
    family.later(10)
    await family.riders.cycle()
    const leaveKey = recurringRiderKey(first.orderId, first.componentId, 'leave', 1)
    expect(
      await failure(
        family.end({ ...first, key: leaveKey, note: 'A família pediu para encerrar.' }),
      ),
    ).toBeInstanceOf(FamilyOrderConflictError)
    family.setMode('confirm')
    family.later(10)
    expect(await family.retry({ ...first, key: leaveKey })).toMatchObject({ state: 'leaving' })
    await family.riders.cycle()
    expect(await family.rider(first)).toMatchObject({ state: 'ended' })
    const other = await riderFamily(1),
      [second] = other.orders
    if (!second) throw new Error('Segunda extra ausente')
    other.setMode('conflict')
    await other.riders.cycle()
    const body = {
      ...second,
      key: recurringRiderKey(second.orderId, second.componentId, 'join', 0),
      note: 'Fonte financeira comprovou abandono sem execução.',
    }
    const paidBefore = await operationsOf(second.orderId)
    expect(paidBefore.length).toBeGreaterThan(0)
    expect(await failure(other.end(body))).toBeInstanceOf(FamilyOrderConflictError)
    expect(await other.rider(second)).toMatchObject({ state: 'review', joinedAt: null })
    other.allowAbandonedReceipt()
    expect(await other.end(body)).toMatchObject({ state: 'ended' })
    expect(await other.end(body)).toMatchObject({ state: 'ended' })
    expect(await operationsOf(second.orderId)).toEqual(paidBefore)
  }, 90000)

  test('proposta Família: base encerrada também termina a extra em conferência', async () => {
    const family = await riderFamily(1)
    const [extra] = family.orders
    if (!extra) throw new Error('Extra ausente.')
    family.setMode('conflict')
    await family.riders.cycle()
    expect(await family.rider(extra)).toMatchObject({ state: 'review' })
    const subscriptionId = family.baseCharge.subscriptionId
    if (!subscriptionId) throw new Error('Base sem assinatura.')
    expect(
      await family.ctx.webhook(paymentEvents.subscriptionCanceled(subscriptionId, 'CUSTOMER')),
    ).toBe(200)
    expect(await family.rider(extra)).toMatchObject({ state: 'ended' })
    expect((await family.reviewList()).items).toEqual([])
  }, 90_000)

  test('FAM44: histórico encerrado não esconde a extra vigente e período pago continua visível', async () => {
    const family = await riderFamily(1)
    const [extra] = family.orders
    if (!extra) throw new Error('Extra ausente.')
    await family.riders.cycle()
    const active = await family.rider(extra)
    // Native historical projections without any remaining paid fulfillment.
    await db.insert(recurringRiders).values(
      Array.from({ length: 50 }, (_, index) => ({
        ...active,
        orderId: randomUUID(),
        componentId: randomUUID(),
        state: 'ended' as const,
        leftAt: new Date('2026-11-01T00:00:00.000Z'),
        createdAt: new Date(Date.parse('2026-10-01T00:00:00.000Z') + index),
      })),
    )
    const input = { accountId: family.ctx.accountId, familyId: family.ctx.stages.familyId }
    expect((await family.riders.list(input)).riders.map((row) => row.componentId)).toEqual([
      extra.componentId,
    ])
    await db
      .update(recurringRiders)
      .set({ state: 'ended', leftAt: now })
      .where(
        and(
          eq(recurringRiders.orderId, extra.orderId),
          eq(recurringRiders.componentId, extra.componentId),
        ),
      )
    const [paid] = (await family.riders.list(input)).riders
    expect(paid).toMatchObject({
      componentId: extra.componentId,
      state: 'ended',
      coveredUntil: JANUARY.period.startsAt,
    })
    // An inconsistent native inventory is unavailable, never a plausible truncated list.
    await db
      .update(recurringRiders)
      .set({ state: 'active', leftAt: null })
      .where(
        and(
          eq(recurringRiders.familyId, family.ctx.stages.familyId),
          sql`${recurringRiders.componentId} <> ${extra.componentId}`,
        ),
      )
    expect(await failure(family.riders.list(input))).toBeInstanceOf(
      FamilyOrderInventoryUnavailableError,
    )
  })

  test('FAM43: o COMMIT respeita a janela menor da fonte Auth e reverte a retirada', async () => {
    const family = await riderFamily(1)
    const [extra] = family.orders
    if (!extra) throw new Error('Extra ausente.')
    await family.riders.cycle()
    family.ctx.stages.family.buyerFamily = async () => {
      const until = performance.now() + 1_000
      return {
        familyId: family.ctx.stages.familyId,
        assertCurrent() {
          if (performance.now() >= until)
            throw new OrderDependencyUnavailableError('P1-02', 'Vínculo terminou.')
        },
        remainingMs: () => Math.max(0, until - performance.now()),
      }
    }
    // Only this disposable database: delay the actual COMMIT past the shorter source window.
    await client.unsafe(
      `create function funil.fam43_commit_delay() returns trigger language plpgsql as $$ begin perform pg_sleep(1.1); return NEW; end $$`,
    )
    await client.unsafe(
      `create constraint trigger fam43_commit_delay after update on funil.recurring_riders deferrable initially deferred for each row execute function funil.fam43_commit_delay()`,
    )
    try {
      expect(await failure(family.leave(extra))).toBeInstanceOf(OrderDependencyUnavailableError)
      const row = await family.rider(extra)
      expect(row.state).toBe('active')
      expect(row.leaveRequestedAt).toBeNull()
    } finally {
      await client.unsafe(`drop trigger fam43_commit_delay on funil.recurring_riders`)
      await client.unsafe(`drop function funil.fam43_commit_delay()`)
    }
  })

  test('FAM43: autoridade expirada durante a trava da família não retira a extra', async () => {
    const family = await riderFamily(1)
    const [extra] = family.orders
    if (!extra) throw new Error('Extra ausente.')
    await family.riders.cycle()
    let current = true
    family.ctx.stages.family.buyerFamily = async () => ({
      familyId: family.ctx.stages.familyId,
      remainingMs: () => 2_000,
      assertCurrent() {
        if (!current) throw new OrderDependencyUnavailableError('P1-02', 'Autoridade encerrada.')
      },
    })
    const held = Promise.withResolvers<number>()
    const release = Promise.withResolvers<void>()
    const blocker = client.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`family-order:${family.ctx.stages.familyId}`},0))`
      const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!row) throw new Error('PID ausente.')
      held.resolve(row.pid)
      await release.promise
    })
    const pid = await held.promise
    const leaving = failure(family.leave(extra))
    try {
      let blocked = false
      const deadline = performance.now() + 1_500
      while (!blocked && performance.now() < deadline) {
        const [row] = await client<
          { blocked: boolean }[]
        >`select exists(select 1 from pg_locks where locktype='advisory' and not granted and ${pid}::integer = any(pg_blocking_pids(pid))) as blocked`
        blocked = row?.blocked === true
        if (!blocked) await new Promise<void>((resolve) => setImmediate(resolve))
      }
      expect(blocked).toBe(true)
      current = false
    } finally {
      release.resolve()
      await blocker
    }
    const error = await leaving
    expect(error).toBeInstanceOf(OrderDependencyUnavailableError)
    const row = await family.rider(extra)
    expect(row.state).toBe('active')
    expect(row.leaveRequestedAt).toBeNull()
  })

  test('proposta Família: a extra entra na mensalidade, renova com a base e sai mantendo o pago', async () => {
    const family = await riderFamily(2)
    const { ctx, base, baseCharge, riders, sent, rider, later } = family
    const [first, second] = family.orders
    if (!first || !second) throw new Error('Extras ausentes.')
    const firstRow = await rider(first)
    expect(firstRow).toMatchObject({
      state: 'joining',
      baseOrderId: base.orderId,
      baseChargeId: baseCharge.id,
      monthlyCents: MONTHLY_EXTRA.cents,
      joinedAt: null,
    })
    expect((await rider(second)).state).toBe('joining')

    // Efí ainda sem o valor novo: só a primeira extra pede; a segunda espera a vez.
    family.setMode('requested')
    expect(await riders.cycle()).toBe(2)
    const plan = baseCharge.amountCents
    expect(sent).toEqual([
      {
        subscriptionId: baseCharge.subscriptionId as string,
        key: `rider:${first.orderId}:${first.componentId}:join:0`,
        amountCents: plan + MONTHLY_EXTRA.cents,
        itemName: recurringItemName(1),
      },
    ])
    expect((await rider(first)).pendingChange?.key).toBe(sent[0]?.key)
    expect((await rider(second)).pendingChange).toBeNull()

    // Confirmada pela mesma chave; a segunda soma sobre a primeira.
    family.setMode('confirm')
    later(6)
    await riders.cycle()
    const joinKey = sent[0]?.key as string
    expect(sent.slice(1).map((item) => [item.key, item.amountCents, item.itemName])).toEqual([
      [joinKey, plan + MONTHLY_EXTRA.cents, recurringItemName(1)],
      [
        `rider:${second.orderId}:${second.componentId}:join:0`,
        plan + 2 * MONTHLY_EXTRA.cents,
        recurringItemName(2),
      ],
    ])
    const listed = await riders.list({ accountId: ctx.accountId, familyId: ctx.stages.familyId })
    expect(listed.riders.map((item) => [item.orderId, item.state, item.coveredUntil])).toEqual([
      [first.orderId, 'active', JANUARY.period.startsAt],
      [second.orderId, 'active', JANUARY.period.startsAt],
    ])
    expect(listed.riders.every((item) => item.joinedAt === now.toISOString())).toBe(true)

    // Janeiro pago com as duas na mensalidade: a base e cada extra ganham a geração do ciclo.
    const { subscriptionId } = ctx.payments.subscription()
    now = new Date('2027-01-01T12:03:00.000Z')
    const january = randomUUID()
    expect(
      await ctx.webhook(
        paymentEvents.renewalPaid(january, subscriptionId, '2027-01-01T12:02:00.000Z', JANUARY),
      ),
    ).toBe(200)
    await ctx.cycle()
    expect(await generations(base.orderId)).toEqual(['1:completed', '2:completed'])
    for (const extra of family.orders) {
      expect(await generations(extra.orderId)).toEqual(['1:completed', '2:completed'])
      const renewal = (await operationsOf(extra.orderId)).find((item) => item.generation === 2)
      expect(renewal).toMatchObject({ cyclePaymentId: january, period: JANUARY.period })
      const command = ctx.members.commands.find(
        (item) => item.orderId === extra.orderId && item.generation === 2,
      )
      expect(command).toMatchObject({ fundedAt: JANUARY.period.startsAt, period: JANUARY.period })
      expect(command?.component).toMatchObject({
        netCents: MONTHLY_EXTRA.cents,
        discountCents: 0,
        duration: { endsAt: JANUARY.period.endsAt, parentContractVersion: 2 },
        delivery: { parent: { kind: 'existing_family_license', expectedLicenseVersion: 2 } },
      })
    }

    // Retirar a primeira: o valor baixa; o período pago (até fevereiro) continua.
    later(1)
    expect(await family.leave(first)).toMatchObject({
      state: 'leaving',
      coveredUntil: JANUARY.period.endsAt,
    })
    later(1)
    await riders.cycle()
    expect(sent.at(-1)).toMatchObject({
      key: `rider:${first.orderId}:${first.componentId}:leave:1`,
      amountCents: plan + MONTHLY_EXTRA.cents,
      itemName: recurringItemName(1),
    })
    expect(await rider(first)).toMatchObject({ state: 'ended', leftAt: now })

    // Fevereiro pago depois da saída: só a extra que ficou renova.
    now = new Date('2027-02-01T12:03:00.000Z')
    expect(
      await ctx.webhook(
        paymentEvents.renewalPaid(
          randomUUID(),
          subscriptionId,
          '2027-02-01T12:02:00.000Z',
          FEBRUARY,
        ),
      ),
    ).toBe(200)
    await ctx.cycle()
    expect(await generations(first.orderId)).toEqual(['1:completed', '2:completed'])
    expect(await generations(second.orderId)).toEqual(['1:completed', '2:completed', '3:completed'])

    // A família cancela a mensalidade: a extra que ficou não renova nem muda valor.
    later(5)
    expect(await ctx.webhook(paymentEvents.subscriptionCanceled(subscriptionId, 'CUSTOMER'))).toBe(
      200,
    )
    expect(await rider(second)).toMatchObject({
      state: 'ended',
      note: 'A assinatura da base não está mais ativa.',
    })
    const calls = sent.length
    later(60)
    expect(await riders.cycle()).toBe(0)
    expect(sent).toHaveLength(calls)
  }, 90_000)

  test('proposta Família: base renovada antes de a extra entrar encerra a extra; retirar antes não muda a mensalidade', async () => {
    const family = await riderFamily(2)
    const { ctx, riders, sent, rider } = family
    const [first, second] = family.orders
    if (!first || !second) throw new Error('Extras ausentes.')

    // Ainda fora da mensalidade e sem mudança pedida: só não entra.
    expect(await family.leave(second)).toMatchObject({ state: 'ended', leftAt: now.toISOString() })

    // A base renovou antes do pedido de valor novo: a extra termina com o período pago.
    const { subscriptionId } = ctx.payments.subscription()
    now = new Date('2027-01-01T12:03:00.000Z')
    expect(
      await ctx.webhook(
        paymentEvents.renewalPaid(
          randomUUID(),
          subscriptionId,
          '2027-01-01T12:02:00.000Z',
          JANUARY,
        ),
      ),
    ).toBe(200)
    await ctx.cycle()
    expect(await riders.cycle()).toBe(1)
    expect(sent).toEqual([])
    expect(await rider(first)).toMatchObject({ state: 'ended', joinedAt: null })
    expect((await rider(first)).note).toContain('renovou antes')
    expect(await generations(first.orderId)).toEqual(['1:completed'])

    // Em conferência, a família não retira sozinha.
    await db
      .update(recurringRiders)
      .set({ state: 'review', leftAt: null })
      .where(
        and(
          eq(recurringRiders.orderId, first.orderId),
          eq(recurringRiders.componentId, first.componentId),
        ),
      )
    expect(await failure(family.leave(first))).toBeInstanceOf(FamilyOrderConflictError)
    // De outra família, a extra não existe.
    expect(
      await failure(riders.leave({ accountId: ctx.accountId, familyId: randomUUID(), ...first })),
    ).toBeInstanceOf(Error)
  }, 90_000)
})
