import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { FamilyEarlyExitLineSchema } from '@sistemazero/core/commerce/family-order'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  componentEarlyExits,
  familyOrders,
  fulfillmentOperations,
  orderCharges,
  orderFundings,
  purchasedComponents,
  schema,
} from '../../src/db/schema'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import { createEarlyExits } from '../../src/server/family-order/early-exit'
import { createEarlyExitStore } from '../../src/server/family-order/early-exit-store'
import { syntheticEarlyExitAuthority } from '../fixtures/early-exit-authority'
import { ANNUAL_LIBRARY, ANNUAL_PLAN, acceptancesFor, familyQuote } from '../fixtures/family-order'

const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL obrigatória.')
const now = new Date('2026-12-04T12:00:00.000Z'),
  start = '2026-12-01T12:05:00.000Z',
  end = '2027-12-01T12:05:00.000Z'
/** PG/migrations/projeção/hash reais; fatos financeiros e Auth são fixtures sintéticas declaradas. */
describe.skipIf(!url)('visão anual: população qualificada antes do limite público', () => {
  let client: ReturnType<typeof postgres>,
    admin: ReturnType<typeof postgres>,
    db: ReturnType<typeof drizzle<typeof schema>>
  const name = `annual_candidates_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!url) throw new Error('URL ausente')
    const target = new URL(url)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname))
      throw new Error('Só GUID local')
    target.pathname = '/postgres'
    admin = postgres(target.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${name}"`)
    target.pathname = `/${name}`
    client = postgres(target.toString(), { max: 5, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  }, 120000)
  afterAll(async () => {
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${name}"`)
      await admin.end()
    }
  }, 30000)
  function record(familyId: string, annual: boolean, position: number) {
    const orderId = randomUUID(),
      accountId = randomUUID(),
      quote = familyQuote([annual ? ANNUAL_PLAN : ANNUAL_LIBRARY]),
      built = buildFamilyOrder({
        orderId,
        accountId,
        quote,
        acceptances: acceptancesFor(quote),
        libraryIds: { school: randomUUID() },
        workshops: [],
        courseCredit: null,
        acceptedAt: '2026-12-01T12:03:00.000Z',
      }),
      component = built.snapshot.components[0]
    if (!component) throw new Error('Componente ausente')
    return {
      familyId,
      orderId,
      componentId: component.id,
      quote,
      built,
      component,
      accountId,
      chargeId: randomUUID(),
      paymentId: randomUUID(),
      operationId: randomUUID(),
      sourceId: randomUUID(),
      at: new Date(Date.parse(start) + position),
    }
  }
  async function persist(rows: ReturnType<typeof record>[]) {
    await db.insert(familyOrders).values(
      rows.map((r) => ({
        id: r.orderId,
        accountId: r.accountId,
        familyId: r.familyId,
        idempotencyKey: randomUUID(),
        requestHash: 'a'.repeat(64),
        state: 'fulfilled' as const,
        snapshot: r.built.snapshot,
        snapshotSha256: r.built.sha256,
        quoteId: r.quote.snapshot.id,
        saleTotalCents: r.built.snapshot.saleTotalCents,
        appliedCreditCents: 0,
        newMoneyCents: r.built.snapshot.saleTotalCents,
        creditState: 'none' as const,
        createdAt: r.at,
        updatedAt: r.at,
      })),
    )
    await db.insert(purchasedComponents).values(
      rows.map((r) => ({
        orderId: r.orderId,
        componentId: r.componentId,
        position: 0,
        fundingKind: 'one_time' as const,
        netCents: r.component.netCents,
        creditCents: 0,
        offerId: r.component.sourceOffer.offerId,
        offerRevision: r.component.sourceOffer.offerRevision,
        termsVersion: r.component.sourceOffer.termsVersion,
        termsSha256: r.component.sourceOffer.termsSha256,
        fundingState: 'funded' as const,
        fundedAt: new Date(start),
        deliveryState: 'completed' as const,
      })),
    )
    await db.insert(orderCharges).values(
      rows.map((r) => ({
        id: r.chargeId,
        orderId: r.orderId,
        kind: 'one_time' as const,
        componentIds: [r.componentId],
        amountCents: r.component.netCents,
        idempotencyKey: randomUUID(),
        paymentId: r.paymentId,
        state: 'paid' as const,
        createdAt: r.at,
        updatedAt: r.at,
      })),
    )
    await db.insert(orderFundings).values(
      rows.map((r) => ({
        id: randomUUID(),
        orderId: r.orderId,
        componentId: r.componentId,
        sourceKind: 'payment' as const,
        chargeId: r.chargeId,
        paymentId: r.paymentId,
        amountCents: r.component.netCents,
        state: 'confirmed' as const,
        confirmedAt: new Date(start),
      })),
    )
    await db.insert(fulfillmentOperations).values(
      rows.map((r) => ({
        id: r.operationId,
        orderId: r.orderId,
        componentId: r.componentId,
        generation: 1,
        state: 'completed' as const,
        fundedAt: new Date(start),
        period: { startsAt: start, endsAt: end },
        receipt: {
          status: 'completed' as const,
          operationId: r.operationId,
          source: { kind: 'purchase' as const, id: r.sourceId, version: 1 },
          grantIds: [],
          allocationIds: [],
        },
        createdAt: r.at,
        updatedAt: r.at,
      })),
    )
  }
  function exit(
    familyId: string,
    orderId: string,
    componentId: string,
    at: Date,
    lines: ReturnType<typeof FamilyEarlyExitLineSchema.parse>[] = [],
    state: 'requested' | 'needs_review' | 'not_active' = 'requested',
  ) {
    return {
      operationId: randomUUID(),
      familyId,
      orderId,
      componentId,
      actorId: randomUUID(),
      reason: 'Histórico sintético persistido.',
      endsAt: now,
      state,
      note: null,
      lines,
      acceptanceRecord: null,
      createdAt: at,
      updatedAt: at,
    }
  }
  async function overview(familyId: string) {
    const exits = createEarlyExits({
      store: createEarlyExitStore(db),
      members: {
        async endLicenseEarly() {
          throw new Error('Não pode executar entrega em leitura')
        },
      },
      refunds: {
        async request() {
          throw new Error('Não pode devolver em leitura')
        },
      },
      clock: () => now,
      log: () => {},
    })
    return exits.overview(
      { familyId },
      await syntheticEarlyExitAuthority('early-exits', { familyId }, () => new Date()),
    )
  }
  test('200 bibliotecas one_time vigentes não escondem a base anual201', async () => {
    const family = randomUUID(),
      rows = Array.from({ length: 200 }, (_, i) => record(family, false, i)),
      annual = record(family, true, 200)
    await persist([...rows, annual])
    // Todas as datas cabem no mesmo milissegundo: o cursor não pode perder UTC6.
    await client`update funil.family_orders o set created_at='2026-12-01T12:05:00Z'::timestamptz + ranked.n * interval '1 microsecond' from (select id,row_number() over(order by created_at,id) n from funil.family_orders where family_id=${family}::uuid) ranked where o.id=ranked.id`
    expect((await overview(family)).candidates.map((r) => r.componentId)).toEqual([
      annual.componentId,
    ])
  })
  test('200 anuais já pedidos não consomem o limite da base ainda disponível', async () => {
    const family = randomUUID(),
      closed = Array.from({ length: 200 }, (_, i) => record(family, true, i)),
      annual = record(family, true, 200)
    await persist([...closed, annual])
    await db
      .insert(componentEarlyExits)
      .values(closed.map((r) => exit(family, r.orderId, r.componentId, r.at)))
    expect((await overview(family)).candidates.map((r) => r.componentId)).toEqual([
      annual.componentId,
    ])
  })
  test('200 elegíveis cabem no contrato; o201º exige conferência explícita', async () => {
    const family = randomUUID(),
      rows = Array.from({ length: 200 }, (_, i) => record(family, true, i))
    await persist(rows)
    expect((await overview(family)).candidates).toHaveLength(200)
    await persist([record(family, true, 200)])
    const error = await overview(family).then(
      () => null,
      (error) => error,
    )
    expect(error).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    expect(error instanceof Error ? error.message : '').toContain('Mais de 200')
  })
  for (const linked of [false, true])
    test(`saída antiga fora do histórico200 exclui tupla ${linked ? 'vinculada em linha' : 'principal'}`, async () => {
      const family = randomUUID(),
        annual = record(family, true, 0)
      await persist([annual])
      const old = exit(
        family,
        linked ? randomUUID() : annual.orderId,
        linked ? randomUUID() : annual.componentId,
        new Date('2026-12-01T00:00:00Z'),
        linked
          ? [
              FamilyEarlyExitLineSchema.parse({
                sourceId: annual.sourceId,
                role: 'extra',
                orderId: annual.orderId,
                componentId: annual.componentId,
                paymentId: null,
                memory: null,
                refundCents: 0,
                refundState: 'needs_review',
                providerStatus: null,
                note: 'Conferência financeira pendente.',
              }),
            ]
          : [],
        linked ? 'needs_review' : 'requested',
      )
      await db
        .insert(componentEarlyExits)
        .values([
          old,
          ...Array.from({ length: 200 }, (_, i) =>
            exit(family, randomUUID(), randomUUID(), new Date(+now + i), [], 'not_active'),
          ),
        ])
      const result = await overview(family)
      expect(result.exits).toHaveLength(200)
      expect(result.candidates).toEqual([])
    })
})
