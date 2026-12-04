import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { familyAnnualNoticeDue } from '@sistemazero/core/family-commerce'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  annualRenewalNotices,
  familyOrders,
  fulfillmentOperations,
  purchasedComponents,
  schema,
} from '../../src/db/schema'
import { createAnnualNoticeStore } from '../../src/server/family-order/annual-notice-store'

/** Banco isolado fornecido explicitamente (cria um banco novo por bateria). */
const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL obrigatória nesta bateria.')

// Proposta Família, "Plano de 12 meses": aviso 30 e 7 dias antes do fim, com novo aceite.
const NOW = new Date('2026-12-16T13:00:00.000Z')
const UNTIL = new Date('2027-01-16T13:00:00.000Z')
const END = '2027-01-15T15:00:00.000Z'
const NEXT_END = '2028-01-15T15:00:00.000Z'

const kidsJourney = { kind: 'journey', audience: 'kids' }
const baseDelivery = {
  kind: 'resource_access',
  resources: [kidsJourney],
  actions: ['view'],
  profileCapacity: 2,
}
type Component = Readonly<{
  id: string
  duration: Record<string, unknown>
  delivery: Record<string, unknown>
  acquisition: Record<string, unknown>
}>
const annualBase = (overrides: Partial<Component> = {}): Component => ({
  id: randomUUID(),
  duration: { kind: 'calendar_months', months: 12 },
  delivery: baseDelivery,
  acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
  ...overrides,
})

describe.skipIf(!url)('avisos do plano de 12 meses no PostgreSQL real', () => {
  const dbName = `funnel_annual_${randomUUID().replaceAll('-', '')}`
  let admin: ReturnType<typeof postgres>
  let client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>

  beforeAll(async () => {
    const base = new URL(url as string)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${dbName}"`)
    base.pathname = `/${dbName}`
    client = postgres(base.toString(), { max: 3, onnotice: () => {} })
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

  /** Um pedido com um componente; `period` é o que o Members gravou na entrega concluída. */
  async function order(
    familyId: string,
    component: Component,
    options: Readonly<{
      period?: { startsAt: string; endsAt: string | null } | null
      operation?: 'completed' | 'pending'
      funded?: boolean
      reviewReason?: string
    }> = {},
  ) {
    const orderId = randomUUID()
    const at = new Date('2026-01-15T15:00:00.000Z')
    await db.insert(familyOrders).values({
      id: orderId,
      accountId: randomUUID(),
      familyId,
      idempotencyKey: randomUUID(),
      requestHash: 'h',
      state: 'fulfilled',
      snapshot: { components: [component] } as never,
      snapshotSha256: 'a'.repeat(64),
      quoteId: randomUUID(),
      saleTotalCents: 319000,
      appliedCreditCents: 0,
      newMoneyCents: 319000,
      creditState: 'none',
      createdAt: at,
      updatedAt: at,
    })
    const funded = options.funded ?? true
    await db.insert(purchasedComponents).values({
      orderId,
      componentId: component.id,
      position: 0,
      fundingKind: 'one_time',
      netCents: 319000,
      creditCents: 0,
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'termos-v1',
      termsSha256: 'b'.repeat(64),
      fundingState: funded ? 'funded' : 'pending',
      fundedAt: funded ? at : null,
      deliveryState: options.operation ?? 'completed',
      reviewReason: options.reviewReason ?? null,
    })
    if (options.period !== null)
      await db.insert(fulfillmentOperations).values({
        id: randomUUID(),
        orderId,
        componentId: component.id,
        generation: 1,
        state: options.operation ?? 'completed',
        fundedAt: at,
        period: options.period ?? { startsAt: '2026-01-15T15:00:00.000Z', endsAt: END },
        createdAt: at,
        updatedAt: at,
      })
    return { orderId, componentId: component.id }
  }

  test('FAM-14: 200 avisos de 30 dias já enviados não escondem o próximo devido', async () => {
    await db.delete(fulfillmentOperations)
    const store = createAnnualNoticeStore(db)
    for (let i = 0; i < 200; i++) {
      const old = await order(randomUUID(), annualBase())
      await store.record({ ...old, periodEnd: END, sentAt: NOW, noticeDays: 30 })
    }
    const nextEnd = '2027-01-15T16:00:00.000Z'
    const next = await order(randomUUID(), annualBase(), {
      period: { startsAt: '2026-01-15T16:00:00.000Z', endsAt: nextEnd },
    })
    const rows = await store.candidates({ now: NOW, until: UNTIL, limit: 200 })
    expect(rows.map((item) => item.componentId)).toEqual([next.componentId])
  }, 60_000)

  test('FAM-14: seleção SQL respeita o Core nos limites civis de São Paulo', async () => {
    await db.delete(fulfillmentOperations)
    const store = createAnnualNoticeStore(db)
    const item = await order(randomUUID(), annualBase())
    const cases: ReadonlyArray<Readonly<{ at: string; sent: readonly number[] }>> = [
      { at: '2026-12-15T13:00:00.000Z', sent: [] },
      { at: NOW.toISOString(), sent: [] },
      { at: NOW.toISOString(), sent: [7] },
      { at: '2026-12-17T13:00:00.000Z', sent: [30] },
      { at: '2027-01-08T13:00:00.000Z', sent: [30] },
      { at: '2027-01-09T13:00:00.000Z', sent: [] },
      { at: '2027-01-15T01:00:00.000Z', sent: [] },
      { at: '2027-01-15T13:00:00.000Z', sent: [] },
      { at: END, sent: [] },
    ]
    for (const sample of cases) {
      await db.delete(annualRenewalNotices)
      for (const noticeDays of sample.sent)
        await store.record({ ...item, periodEnd: END, sentAt: NOW, noticeDays })
      const due = familyAnnualNoticeDue({ now: sample.at, periodEnd: END, sent: sample.sent })
      const rows = await store.candidates({ now: new Date(sample.at), until: UNTIL, limit: 200 })
      expect(rows.map((row) => row.componentId)).toEqual(due === null ? [] : [item.componentId])
    }
  })

  test('lista só a base de 12 meses entregue que termina na janela, sem renovação paga', async () => {
    await db.delete(fulfillmentOperations)
    const store = createAnnualNoticeStore(db)
    const due = await order(randomUUID(), annualBase())
    // Fora da janela, pendente, retida, sem período, mensal ou biblioteca não entram.
    await order(randomUUID(), annualBase(), {
      period: { startsAt: '2026-03-15T15:00:00.000Z', endsAt: '2027-03-15T15:00:00.000Z' },
    })
    await order(randomUUID(), annualBase(), { operation: 'pending' })
    await order(randomUUID(), annualBase(), { reviewReason: 'conferência' })
    await order(randomUUID(), annualBase(), { period: null })
    await order(
      randomUUID(),
      annualBase({ duration: { kind: 'billing_cycle', intervalMonths: 1 } }),
    )
    await order(
      randomUUID(),
      annualBase({
        delivery: {
          ...baseDelivery,
          resources: [kidsJourney, { kind: 'activity_library', libraryId: randomUUID() }],
        },
      }),
    )
    // Renovada: a mesma família pagou a base que começa no fim deste período.
    const renewedFamily = randomUUID()
    await order(renewedFamily, annualBase())
    const renewal = annualBase({
      acquisition: {
        kind: 'renew_license',
        targetLicenseId: randomUUID(),
        expectedLicenseVersion: 1,
        acquiredStartsAt: END,
        acquiredEndsAt: NEXT_END,
      },
    })
    await order(renewedFamily, renewal, { period: { startsAt: END, endsAt: NEXT_END } })
    // Renovação ainda não paga não conta: a família continua recebendo o aviso.
    const unpaidFamily = randomUUID()
    const unpaid = await order(unpaidFamily, annualBase())
    await order(unpaidFamily, { ...renewal, id: randomUUID() }, { funded: false, period: null })

    const found = await store.candidates({ now: NOW, until: UNTIL, limit: 50 })
    expect(found.map((row) => row.componentId).sort()).toEqual(
      [due.componentId, unpaid.componentId].sort(),
    )
    expect(found[0]).toMatchObject({ periodEnd: END, sentDays: [] })
  })

  test('registra o aviso uma vez; depois do de 7 dias a base sai da fila', async () => {
    const store = createAnnualNoticeStore(db)
    await db.delete(fulfillmentOperations)
    const due = await order(randomUUID(), annualBase())
    const notice = { ...due, periodEnd: END, sentAt: NOW }
    await store.record({ ...notice, noticeDays: 30 })
    await store.record({ ...notice, noticeDays: 30 })
    expect(await store.candidates({ now: NOW, until: UNTIL, limit: 50 })).toEqual([])
    const sevenDays = new Date('2027-01-08T13:00:00.000Z')
    expect(await store.candidates({ now: sevenDays, until: UNTIL, limit: 50 })).toMatchObject([
      { componentId: due.componentId, sentDays: [30] },
    ])
    await store.record({ ...notice, noticeDays: 7 })
    expect(await store.candidates({ now: NOW, until: UNTIL, limit: 50 })).toEqual([])
    const refused = await store.record({ ...notice, noticeDays: 15 }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused instanceof Error).toBe(true)
  })
})
