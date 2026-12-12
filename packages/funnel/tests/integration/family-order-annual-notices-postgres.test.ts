import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { familyAnnualNoticeDue } from '@sistemazero/core/family-commerce'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  annualRenewalNoticeAttempts,
  annualRenewalNotices,
  componentEarlyExits,
  familyOrders,
  fulfillmentOperations,
  purchasedComponents,
  schema,
} from '../../src/db/schema'
import { createAnnualNoticeStore } from '../../src/server/family-order/annual-notice-store'
import { createAnnualRenewalNotices } from '../../src/server/family-order/annual-notices'
import { snapshotSha256 } from '../../src/server/family-order/snapshot'

/** Banco isolado fornecido explicitamente (cria um banco novo por bateria). */
const url = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL obrigatória nesta bateria.')

function sqlState(error: unknown): string | null {
  let current = error
  while (current instanceof Error) {
    if ('code' in current && typeof current.code === 'string') return current.code
    current = current.cause
  }
  return null
}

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
      sourceId?: string
    }> = {},
  ) {
    const orderId = randomUUID(),
      accountId = randomUUID()
    const at = new Date('2026-01-15T15:00:00.000Z')
    await db.insert(familyOrders).values({
      id: orderId,
      accountId,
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
    const operationId = randomUUID()
    if (options.period !== null)
      await db.insert(fulfillmentOperations).values({
        id: operationId,
        orderId,
        componentId: component.id,
        generation: 1,
        state: options.operation ?? 'completed',
        receipt: options.sourceId
          ? {
              status: 'completed',
              operationId,
              source: { kind: 'purchase', id: options.sourceId, version: 1 },
              grantIds: [],
              allocationIds: [],
            }
          : null,
        fundedAt: at,
        period: options.period ?? { startsAt: '2026-01-15T15:00:00.000Z', endsAt: END },
        createdAt: at,
        updatedAt: at,
      })
    return { orderId, componentId: component.id, accountId }
  }

  /** Fato durável sintético do protocolo Members→Funnel; não simula devolução ou SMTP. */
  async function exit(
    item: { orderId: string; componentId: string },
    familyId: string,
    input: {
      state: 'requested' | 'not_active' | 'completed' | 'refunding' | 'needs_review'
      sourceId?: string
      role?: 'base' | 'extra'
      endsAt?: Date
    },
  ) {
    await db.insert(componentEarlyExits).values({
      operationId: randomUUID(),
      familyId,
      orderId: item.orderId,
      componentId: item.componentId,
      actorId: randomUUID(),
      reason: 'Saída sintética conferida',
      endsAt: input.endsAt ?? NOW,
      state: input.state,
      note: null,
      createdAt: NOW,
      updatedAt: NOW,
      lines: input.sourceId
        ? [
            {
              sourceId: input.sourceId,
              role: input.role ?? 'base',
              orderId: item.orderId,
              componentId: item.componentId,
              paymentId: null,
              memory: null,
              refundCents: 0,
              refundState: 'needs_review',
              providerStatus: null,
              note: 'Sem pagamento sintético',
            },
          ]
        : [],
    })
  }

  test('F48: catálogo digital sem Jornada participa da seleção, lease, rechecagem e recibo anual', async () => {
    await db.delete(fulfillmentOperations)
    const catalog = { kind: 'digital_catalog', audience: 'family' }
    const library = { kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' }
    const base = await order(
      randomUUID(),
      annualBase({ delivery: { ...baseDelivery, resources: [catalog] } }),
    )
    const combined = await order(
      randomUUID(),
      annualBase({ delivery: { ...baseDelivery, resources: [catalog, library] } }),
    )
    const legacy = await order(randomUUID(), annualBase())
    await order(
      randomUUID(),
      annualBase({ delivery: { ...baseDelivery, resources: [kidsJourney, library] } }),
    )
    await order(randomUUID(), annualBase({ delivery: { ...baseDelivery, resources: [library] } }))
    await order(
      randomUUID(),
      annualBase({ delivery: { ...baseDelivery, resources: [catalog], profileCapacity: null } }),
    )
    const store = createAnnualNoticeStore(db)
    const expected = [base.componentId, combined.componentId, legacy.componentId].sort()
    expect(
      (await store.candidates({ now: NOW, until: UNTIL, limit: 200 }))
        .map((item) => item.componentId)
        .sort(),
    ).toEqual(expected)
    const claims = await store.claim({ now: NOW, until: UNTIL, limit: 200, leaseMs: 60000 })
    expect(claims.map((item) => item.componentId).sort()).toEqual(expected)
    for (const claim of claims) {
      expect(await store.current(claim, NOW)).toBe(true)
      expect(await store.finish(claim, { outcome: 'sent', at: NOW })).toBe(true)
    }
    expect((await store.candidates({ now: NOW, until: UNTIL, limit: 200 })).length).toBe(0)
    const [unchanged] = await db
      .select({ snapshot: familyOrders.snapshot })
      .from(familyOrders)
      .where(eq(familyOrders.id, base.orderId))
    expect(snapshotSha256(unchanged?.snapshot.components[0]?.delivery)).toBe(
      snapshotSha256({ ...baseDelivery, resources: [catalog] }),
    )
  })

  test('FAM-37: 200 bases encerradas saem antes do LIMIT e a vigente201 progride', async () => {
    await db.delete(fulfillmentOperations)
    for (let index = 0; index < 200; index++) {
      const familyId = randomUUID(),
        sourceId = randomUUID()
      const item = await order(familyId, annualBase(), {
        sourceId,
        period: { startsAt: '2026-01-14T15:00:00.000Z', endsAt: '2027-01-14T15:00:00.000Z' },
      })
      await exit(item, familyId, { state: 'completed', sourceId })
    }
    const live = await order(randomUUID(), annualBase()),
      store = createAnnualNoticeStore(db)
    expect(
      (await store.candidates({ now: NOW, until: UNTIL, limit: 200 })).map(
        (row) => row.componentId,
      ),
    ).toEqual([live.componentId])
    expect(
      (await store.claim({ now: NOW, until: UNTIL, limit: 200, leaseMs: 60000 })).map(
        (row) => row.componentId,
      ),
    ).toEqual([live.componentId])
  }, 60000)

  test('FAM-37: pedido pendente segura; not_active, extra e fonte divergente não fingem corte da base', async () => {
    await db.delete(fulfillmentOperations)
    const allowed: string[] = []
    for (const kind of [
      'requested',
      'not_active',
      'extra',
      'other_source',
      'unproven',
      'future',
      'refunding',
      'needs_review',
    ] as const) {
      const familyId = randomUUID(),
        sourceId = randomUUID(),
        item = await order(familyId, annualBase(), { sourceId })
      await exit(item, familyId, {
        state:
          kind === 'requested' || kind === 'not_active'
            ? kind
            : kind === 'refunding' || kind === 'needs_review'
              ? kind
              : 'completed',
        sourceId:
          kind === 'requested' || kind === 'not_active' || kind === 'unproven'
            ? undefined
            : kind === 'other_source'
              ? randomUUID()
              : sourceId,
        role: kind === 'extra' ? 'extra' : 'base',
        endsAt: kind === 'future' ? new Date(NOW.getTime() + 60000) : NOW,
      })
      if (!['requested', 'refunding', 'needs_review'].includes(kind)) allowed.push(item.componentId)
    }
    expect(
      (await createAnnualNoticeStore(db).candidates({ now: NOW, until: UNTIL, limit: 200 }))
        .map((row) => row.componentId)
        .sort(),
    ).toEqual(allowed.sort())
  })

  test('FAM-37: base encerrada durante RPC de contatos não chega ao Messaging nem ganha recibo', async () => {
    await db.delete(fulfillmentOperations)
    const familyId = randomUUID(),
      sourceId = randomUUID(),
      item = await order(familyId, annualBase(), { sourceId }),
      store = createAnnualNoticeStore(db)
    let sends = 0
    const run = createAnnualRenewalNotices({
      store,
      async recipients(ids) {
        await exit(item, familyId, { state: 'refunding', sourceId })
        return new Map(
          ids.map((id) => [id, { email: 'sintetica@example.invalid', firstName: 'Sintética' }]),
        )
      },
      async send() {
        sends++
        return true
      },
      clock: () => NOW,
      accountUrl: 'https://familia.example.invalid/conta',
      log: () => {},
    })
    expect(await run()).toBe(0)
    expect(sends).toBe(0)
    expect(
      await db
        .select()
        .from(annualRenewalNotices)
        .where(eq(annualRenewalNotices.orderId, item.orderId)),
    ).toHaveLength(0)
    const [attempt] = await db
      .select()
      .from(annualRenewalNoticeAttempts)
      .where(eq(annualRenewalNoticeAttempts.orderId, item.orderId))
    expect(attempt?.lastOutcome).toBe('stale_due')
    expect(attempt?.attempts).toBe(1)
  })

  test('FAM-37: extra encerrada de outro componente não silencia o aviso da base', async () => {
    await db.delete(fulfillmentOperations)
    const familyId = randomUUID(),
      base = await order(familyId, annualBase()),
      sourceId = randomUUID()
    const extra = await order(
      familyId,
      annualBase({
        delivery: {
          kind: 'family_profile_extension',
          parent: {
            kind: 'existing_family_license',
            licenseId: randomUUID(),
            expectedLicenseVersion: 1,
          },
          additionalProfiles: 1,
          allocation: { kind: 'pending_selection' },
        },
      }),
      { sourceId },
    )
    await exit(extra, familyId, { state: 'completed', sourceId, role: 'extra' })
    const store = createAnnualNoticeStore(db),
      [claim] = await store.claim({ now: NOW, until: UNTIL, limit: 200, leaseMs: 60000 })
    if (!claim) throw new Error('Claim base ausente.')
    expect(claim.componentId).toBe(base.componentId)
    expect(await store.current(claim, NOW)).toBe(true)
  })

  test('FAM-37: leitura atual prende token, tentativa, conta, período e lease sem renovação', async () => {
    await db.delete(fulfillmentOperations)
    await order(randomUUID(), annualBase())
    const store = createAnnualNoticeStore(db),
      [claim] = await store.claim({ now: NOW, until: UNTIL, limit: 1, leaseMs: 60000 })
    if (!claim) throw new Error('Claim ausente.')
    expect(await store.current(claim, NOW)).toBe(true)
    for (const changed of [
      { ...claim, leaseToken: randomUUID() },
      { ...claim, attempt: claim.attempt + 1 },
      { ...claim, accountId: randomUUID() },
      { ...claim, periodEnd: NEXT_END },
      { ...claim, leaseUntil: new Date(NOW.getTime() + 120000).toISOString() },
      { ...claim, componentId: randomUUID() },
    ])
      expect(await store.current(changed, NOW)).toBe(false)
    expect(await store.current(claim, new Date(claim.leaseUntil))).toBe(false)
    const [row] = await db
      .select()
      .from(annualRenewalNoticeAttempts)
      .where(eq(annualRenewalNoticeAttempts.orderId, claim.orderId))
    expect(row?.leaseUntil?.toISOString()).toBe(claim.leaseUntil)
    expect(row?.attempts).toBe(1)
    expect(row?.lastOutcome).toBeNull()
  })

  test('FAM-37: timeout SQL real da rechecagem não envia nem registra ausência/ACK', async () => {
    await db.delete(fulfillmentOperations)
    const item = await order(randomUUID(), annualBase())
    const endpoint = new URL(url as string)
    endpoint.pathname = `/${dbName}`
    const sourceClient = postgres(endpoint.toString(), {
      max: 1,
      onnotice: () => {},
      connection: { statement_timeout: 200 },
    })
    const store = createAnnualNoticeStore(drizzle(sourceClient, { schema, casing: 'snake_case' }))
    const ready = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let locked: Promise<unknown> | null = null,
      sends = 0
    try {
      const run = createAnnualRenewalNotices({
        store,
        async recipients(ids) {
          locked = client.begin(async (held) => {
            await held`lock table funil.component_early_exits in access exclusive mode`
            ready.resolve()
            await release.promise
          })
          await ready.promise
          return new Map(
            ids.map((id) => [id, { email: 'sintetica@example.invalid', firstName: 'Sintética' }]),
          )
        },
        async send() {
          sends++
          return true
        },
        clock: () => NOW,
        accountUrl: 'https://familia.example.invalid/conta',
        log: () => {},
      })
      const error = await run().then(
        () => null,
        (error: unknown) => error,
      )
      expect(sqlState(error)).toBe('57014')
      expect(sends).toBe(0)
      expect(
        await db
          .select()
          .from(annualRenewalNotices)
          .where(eq(annualRenewalNotices.orderId, item.orderId)),
      ).toHaveLength(0)
      const [attempt] = await db
        .select()
        .from(annualRenewalNoticeAttempts)
        .where(eq(annualRenewalNoticeAttempts.orderId, item.orderId))
      expect(attempt?.lastOutcome).toBeNull()
      expect(attempt?.attempts).toBe(1)
    } finally {
      release.resolve()
      await locked
      await sourceClient.end({ timeout: 2 })
    }
  }, 10000)

  test('FAM-20: 201º candidato progride após prefixo sem contato/envio recusado e restart', async () => {
    await db.delete(fulfillmentOperations)
    await db.delete(annualRenewalNotices)
    const missing = new Set<string>(),
      refused = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const item = await order(randomUUID(), annualBase(), {
        period: { startsAt: '2026-01-14T15:00:00.000Z', endsAt: '2027-01-14T15:00:00.000Z' },
      })
      if (i < 100) missing.add(item.accountId)
      else refused.add(item.accountId)
    }
    const valid = await order(randomUUID(), annualBase())
    let now = NOW
    const store = createAnnualNoticeStore(db),
      sent: string[] = []
    const restart = () =>
      createAnnualRenewalNotices({
        store,
        async recipients(ids) {
          return new Map(
            ids
              .filter((id) => !missing.has(id))
              .map((id) => [id, { email: `${id}@example.invalid`, firstName: 'Sintética' }]),
          )
        },
        async send(input) {
          const email = input.recipient.email
          if (!email) throw new Error('O aviso de teste exige destinatário por email')
          const id = email.slice(0, email.indexOf('@'))
          if (refused.has(id)) return false
          sent.push(id)
          return true
        },
        accountUrl: 'https://familia.example.invalid/conta',
        clock: () => now,
        log: () => {},
      })
    expect(await restart()()).toBe(0)
    expect(await db.select().from(annualRenewalNotices)).toHaveLength(0)
    now = new Date(NOW.getTime() + 600000)
    expect(await restart()()).toBe(1)
    expect(sent).toEqual([valid.accountId])
    const receipts = await db.select().from(annualRenewalNotices)
    expect(receipts).toHaveLength(1)
    expect(receipts[0]?.componentId).toBe(valid.componentId)
  }, 60000)

  test('FAM-14: 200 avisos de 30 dias já enviados não escondem o próximo devido', async () => {
    await db.delete(fulfillmentOperations)
    const store = createAnnualNoticeStore(db)
    for (let i = 0; i < 200; i++) {
      const old = await order(randomUUID(), annualBase())
      await db
        .insert(annualRenewalNotices)
        .values({ ...old, periodEndsAt: new Date(END), sentAt: NOW, noticeDays: 30 })
    }
    const nextEnd = '2027-01-15T16:00:00.000Z'
    const next = await order(randomUUID(), annualBase(), {
      period: { startsAt: '2026-01-15T16:00:00.000Z', endsAt: nextEnd },
    })
    const rows = await store.candidates({ now: NOW, until: UNTIL, limit: 200 })
    expect(rows.map((item) => item.componentId)).toEqual([next.componentId])
  }, 60_000)

  test('FAM-14: Jornada sem capacidade familiar não ocupa o limite antes da base devida', async () => {
    await db.delete(fulfillmentOperations)
    await order(
      randomUUID(),
      annualBase({ delivery: { ...baseDelivery, profileCapacity: null } }),
      {
        period: { startsAt: '2026-01-14T15:00:00.000Z', endsAt: '2027-01-14T15:00:00.000Z' },
      },
    )
    const valid = await order(randomUUID(), annualBase())
    const store = createAnnualNoticeStore(db)
    expect(
      (await store.candidates({ now: NOW, until: UNTIL, limit: 1 })).map(
        (item) => item.componentId,
      ),
    ).toEqual([valid.componentId])
  })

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
        await db
          .insert(annualRenewalNotices)
          .values({ ...item, periodEndsAt: new Date(END), sentAt: NOW, noticeDays })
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
    await order(randomUUID(), annualBase())
    const [thirty] = await store.claim({ now: NOW, until: UNTIL, limit: 50, leaseMs: 60000 })
    if (!thirty) throw new Error('Claim30 ausente.')
    expect(await store.finish(thirty, { outcome: 'sent', at: NOW })).toBe(true)
    expect(await store.finish(thirty, { outcome: 'sent', at: NOW })).toBe(true)
    expect(await store.candidates({ now: NOW, until: UNTIL, limit: 50 })).toEqual([])
    const sevenDays = new Date('2027-01-08T13:00:00.000Z')
    const [seven] = await store.claim({ now: sevenDays, until: UNTIL, limit: 50, leaseMs: 60000 })
    if (!seven) throw new Error('Claim7 ausente.')
    expect(seven).toMatchObject({ noticeDays: 7, sentDays: [30] })
    expect(await store.finish(seven, { outcome: 'sent', at: sevenDays })).toBe(true)
    expect(await store.candidates({ now: sevenDays, until: UNTIL, limit: 50 })).toEqual([])
    const refused = await db
      .insert(annualRenewalNotices)
      .values({
        orderId: seven.orderId,
        componentId: seven.componentId,
        periodEndsAt: new Date(END),
        sentAt: sevenDays,
        noticeDays: 15,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(sqlState(refused)).toBe('23514')
  })
  test('FAM-20: lease vencida e ACK antigo não concluem; replay exato não duplica recibo', async () => {
    await db.delete(fulfillmentOperations)
    const item = await order(randomUUID(), annualBase()),
      store = createAnnualNoticeStore(db)
    const [slow] = await store.claim({ now: NOW, until: UNTIL, limit: 1, leaseMs: 60000 })
    if (!slow) throw new Error('Claim ausente.')
    const late = new Date(NOW.getTime() + 60001)
    expect(await store.finish(slow, { outcome: 'sent', at: late })).toBe(false)
    const [fast] = await store.claim({ now: late, until: UNTIL, limit: 1, leaseMs: 60000 })
    if (!fast) throw new Error('Novo claim ausente.')
    expect(fast.attempt).toBe(slow.attempt + 1)
    expect(fast.leaseToken === slow.leaseToken).toBe(false)
    expect(await store.finish(slow, { outcome: 'sent', at: late })).toBe(false)
    expect(
      await store.finish(
        { ...fast, periodEnd: '2027-01-16T15:00:00.000Z' },
        { outcome: 'sent', at: late },
      ),
    ).toBe(false)
    expect(await store.finish(fast, { outcome: 'sent', at: late })).toBe(true)
    expect(
      await store.finish(fast, { outcome: 'sent', at: new Date(late.getTime() + 600001) }),
    ).toBe(true)
    expect(await store.finish(slow, { outcome: 'sent', at: late })).toBe(false)
    expect(await store.finish(fast, { outcome: 'delivery_failed', at: late, retryAt: late })).toBe(
      false,
    )
    expect(
      await db
        .select()
        .from(annualRenewalNotices)
        .where(eq(annualRenewalNotices.orderId, item.orderId)),
    ).toHaveLength(1)
  })

  test('FAM-20: falha30 adiada para depois do fim não silencia7', async () => {
    await db.delete(fulfillmentOperations)
    await order(randomUUID(), annualBase())
    const store = createAnnualNoticeStore(db)
    const [thirty] = await store.claim({ now: NOW, until: UNTIL, limit: 1, leaseMs: 60000 })
    if (!thirty) throw new Error('Claim30 ausente.')
    expect(
      await store.finish(thirty, {
        outcome: 'recipient_missing',
        at: NOW,
        retryAt: new Date('2027-02-01T13:00:00.000Z'),
      }),
    ).toBe(true)
    const sevenAt = new Date('2027-01-08T13:00:00.000Z'),
      [seven] = await store.claim({ now: sevenAt, until: UNTIL, limit: 1, leaseMs: 60000 })
    if (!seven) throw new Error('Claim7 ausente.')
    expect(seven.noticeDays).toBe(7)
    expect(await store.finish(seven, { outcome: 'sent', at: sevenAt })).toBe(true)
    const receipts = await db
      .select()
      .from(annualRenewalNotices)
      .where(eq(annualRenewalNotices.orderId, thirty.orderId))
    expect(receipts.map((row) => row.noticeDays)).toEqual([7])
  })

  test('FAM-20: duas réplicas não reivindicam a mesma tentativa e constraints recusam origem inválida', async () => {
    await db.delete(fulfillmentOperations)
    const item = await order(randomUUID(), annualBase()),
      store = createAnnualNoticeStore(db)
    const claims = await Promise.all([
      store.claim({ now: NOW, until: UNTIL, limit: 1, leaseMs: 60000 }),
      store.claim({ now: NOW, until: UNTIL, limit: 1, leaseMs: 60000 }),
    ])
    expect(claims.flat()).toHaveLength(1)
    const [row] = await db
      .select()
      .from(annualRenewalNoticeAttempts)
      .where(eq(annualRenewalNoticeAttempts.orderId, item.orderId))
    if (!row) throw new Error('Tentativa ausente.')
    const invalidFk = await db
      .insert(annualRenewalNoticeAttempts)
      .values({ ...row, componentId: randomUUID() })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(sqlState(invalidFk)).toBe('23503')
    const invalidDay = await db
      .insert(annualRenewalNoticeAttempts)
      .values({ ...row, noticeDays: 15 })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(sqlState(invalidDay)).toBe('23514')
    const invalidDate = await db
      .execute(
        sql`insert into funil.annual_renewal_notice_attempts (order_id,component_id,notice_days,period_ends_at,attempts,last_attempt_at,next_attempt_at,lease_token,lease_until,last_outcome) select order_id,component_id,7,'infinity'::timestamptz,attempts,last_attempt_at,next_attempt_at,lease_token,lease_until,last_outcome from funil.annual_renewal_notice_attempts where order_id=${item.orderId}::uuid`,
      )
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(sqlState(invalidDate)).toBe('23514')
    const nullToken = await db
      .execute(
        sql`insert into funil.annual_renewal_notice_attempts (order_id,component_id,notice_days,period_ends_at,attempts,last_attempt_at,next_attempt_at,lease_token,lease_until,last_outcome) select order_id,component_id,7,period_ends_at,attempts,last_attempt_at,next_attempt_at,null,lease_until,last_outcome from funil.annual_renewal_notice_attempts where order_id=${item.orderId}::uuid`,
      )
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(sqlState(nullToken)).toBe('23502')
  })

  test('FAM-20: falha da origem de contatos fica explícita e retomável sem envio fictício', async () => {
    await db.delete(fulfillmentOperations)
    const item = await order(randomUUID(), annualBase()),
      store = createAnnualNoticeStore(db)
    let now = NOW,
      down = true
    const restart = () =>
      createAnnualRenewalNotices({
        store,
        async recipients(ids) {
          if (down) throw new Error('Fonte de contatos indisponível.')
          return new Map(
            ids.map((id) => [id, { email: 'sintetica@example.invalid', firstName: 'Sintética' }]),
          )
        },
        send: async () => true,
        clock: () => now,
        accountUrl: 'https://familia.example.invalid/conta',
        log: () => {},
      })
    const error = await restart()().then(
      () => null,
      (error: unknown) => error,
    )
    expect(error instanceof Error && error.message).toBe('Fonte de contatos indisponível.')
    const [attempt] = await db
      .select()
      .from(annualRenewalNoticeAttempts)
      .where(eq(annualRenewalNoticeAttempts.orderId, item.orderId))
    expect(attempt?.lastOutcome).toBe('contacts_unavailable')
    expect(
      await db
        .select()
        .from(annualRenewalNotices)
        .where(eq(annualRenewalNotices.orderId, item.orderId)),
    ).toHaveLength(0)
    down = false
    now = new Date(NOW.getTime() + 600000)
    expect(await restart()()).toBe(1)
  })

  test('FAM-20: falha depois do INSERT do recibo reverte o ACK junto e permite repetir', async () => {
    await db.delete(fulfillmentOperations)
    const item = await order(randomUUID(), annualBase()),
      store = createAnnualNoticeStore(db),
      [claim] = await store.claim({ now: NOW, until: UNTIL, limit: 1, leaseMs: 60000 })
    if (!claim) throw new Error('Claim ausente.')
    await client.unsafe(
      `create function funil.test_annual_ack_fault() returns trigger language plpgsql as $$begin if NEW.last_outcome='sent' then raise exception 'Falha sintética do ACK' using errcode='P0001';end if;return NEW;end$$;create trigger test_annual_ack_fault before update on funil.annual_renewal_notice_attempts for each row execute function funil.test_annual_ack_fault()`,
    )
    try {
      const error = await store.finish(claim, { outcome: 'sent', at: NOW }).then(
        () => null,
        (error: unknown) => error,
      )
      expect(sqlState(error)).toBe('P0001')
      expect(
        await db
          .select()
          .from(annualRenewalNotices)
          .where(eq(annualRenewalNotices.orderId, item.orderId)),
      ).toHaveLength(0)
    } finally {
      await client.unsafe(
        'drop trigger test_annual_ack_fault on funil.annual_renewal_notice_attempts;drop function funil.test_annual_ack_fault()',
      )
    }
    expect(await store.finish(claim, { outcome: 'sent', at: NOW })).toBe(true)
  })

  test('FAM-20: reinício após Messaging aceitar e antes do recibo repete a chave, não a mensagem', async () => {
    await db.delete(fulfillmentOperations)
    const item = await order(randomUUID(), annualBase()),
      store = createAnnualNoticeStore(db)
    let now = NOW,
      lost = true,
      requests = 0
    const messages = new Set<string>()
    const restart = () =>
      createAnnualRenewalNotices({
        store: {
          ...store,
          async finish(claim, result) {
            if (result.outcome === 'sent' && lost) {
              lost = false
              throw new Error('Resposta perdida antes do recibo.')
            }
            return store.finish(claim, result)
          },
        },
        async recipients(ids) {
          return new Map(
            ids.map((id) => [id, { email: 'sintetica@example.invalid', firstName: 'Sintética' }]),
          )
        },
        async send(_input, key) {
          requests++
          messages.add(key)
          return true
        },
        clock: () => now,
        accountUrl: 'https://familia.example.invalid/conta',
        log: () => {},
      })
    const error = await restart()().then(
      () => null,
      (error: unknown) => error,
    )
    expect(error instanceof Error && error.message).toBe('Resposta perdida antes do recibo.')
    expect(
      await db
        .select()
        .from(annualRenewalNotices)
        .where(eq(annualRenewalNotices.orderId, item.orderId)),
    ).toHaveLength(0)
    now = new Date(NOW.getTime() + 300001)
    expect(await restart()()).toBe(1)
    expect(requests).toBe(2)
    expect(messages.size).toBe(1)
    expect(
      await db
        .select()
        .from(annualRenewalNotices)
        .where(eq(annualRenewalNotices.orderId, item.orderId)),
    ).toHaveLength(1)
  })

  test('FAM-20: expiração da lease na consulta de contatos impede send e pode retomar', async () => {
    await db.delete(fulfillmentOperations)
    await order(randomUUID(), annualBase())
    const store = createAnnualNoticeStore(db)
    let now = NOW,
      slow = true,
      sends = 0
    const restart = () =>
      createAnnualRenewalNotices({
        store,
        async recipients(ids) {
          if (slow) now = new Date(NOW.getTime() + 300000)
          return new Map(
            ids.map((id) => [id, { email: 'sintetica@example.invalid', firstName: 'Sintética' }]),
          )
        },
        async send() {
          sends++
          return true
        },
        clock: () => now,
        accountUrl: 'https://familia.example.invalid/conta',
        log: () => {},
      })
    expect(await restart()()).toBe(0)
    expect(sends).toBe(0)
    slow = false
    now = new Date(now.getTime() + 1)
    expect(await restart()()).toBe(1)
    expect(sends).toBe(1)
  })
})
