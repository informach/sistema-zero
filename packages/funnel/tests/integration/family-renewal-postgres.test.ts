import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import {
  FamilyOwnedRenewalQuerySchema,
  FamilyRenewalFactsResponseSchema,
  FamilyRenewalPageRequestSchema,
  familyRenewalFactContracts,
} from '@sistemazero/core/commerce/family-renewal'
import { FamilyRenewalReviewQuerySchema } from '@sistemazero/core/commerce/family-renewal-review'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  familyOrders,
  familyRenewalInspections,
  familyRenewalRequests,
  familySubscriptionClosures,
  fulfillmentOperations,
  orderCharges,
  schema,
} from '../../src/db/schema'
import { CurrentFamilyAccountAuthority } from '../../src/server/family-order/account-authority'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import { FamilyOrderConflictError } from '../../src/server/family-order/ports'
import { createFamilyRenewals } from '../../src/server/family-order/renewal'
import {
  CurrentFamilyRenewalAuthority,
  type FamilyRenewalFamilySource,
} from '../../src/server/family-order/renewal-authority'
import { createFamilyRenewalReviewStore } from '../../src/server/family-order/renewal-review-store'
import { createFamilyRenewalStore } from '../../src/server/family-order/renewal-store'
import { createFamilySubscriptionClosureStore } from '../../src/server/family-order/subscription-closure-store'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'
import { acceptancesFor, familyQuote, MONTHLY_PLAN } from '../fixtures/family-order'
import { syntheticRiderReviewAuthority } from '../fixtures/rider-review-authority'

const baseUrl = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && !baseUrl)
  throw new Error('Banco de teste obrigatório')
const rejection = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!baseUrl)('renovação familiar — intenção e retomada no PostgreSQL real', () => {
  let admin: ReturnType<typeof postgres>, client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>
  const dbName = `family_renewal_${crypto.randomUUID().replaceAll('-', '')}`
  let now = new Date('2026-12-11T12:00:00.000Z')
  beforeAll(async () => {
    if (!baseUrl) throw new Error('URL ausente')
    const url = new URL(baseUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Somente banco descartável local')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${dbName}"`)
    url.pathname = `/${dbName}`
    client = postgres(url.toString(), { max: 5, onnotice() {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  }, 60000)
  beforeEach(async () => {
    now = new Date('2026-12-11T12:00:00.000Z')
    await db.delete(familySubscriptionClosures)
    await db.delete(familyRenewalInspections)
    await db.delete(familyRenewalRequests)
  })
  afterAll(async () => {
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${dbName}"`)
      await admin.end({ timeout: 2 })
    }
  }, 10000)

  async function fixture(familyId: string = crypto.randomUUID(), purchaserId?: string) {
    const adults: string[] = [purchaserId ?? crypto.randomUUID(), crypto.randomUUID()]
    const accountId = adults[0]
    if (!accountId) throw new Error('Fixture sem adulto')
    const orderId = crypto.randomUUID(),
      chargeId = crypto.randomUUID(),
      subscriptionId = crypto.randomUUID()
    const quote = familyQuote([
      {
        ...MONTHLY_PLAN,
        cents: 29700,
        benefits: { ...MONTHLY_PLAN.benefits, journey: false, digitalCatalog: true },
      },
    ])
    const built = buildFamilyOrder({
      orderId,
      accountId,
      quote,
      acceptances: acceptancesFor(quote),
      libraryIds: {},
      workshops: [],
      courseCredit: null,
      acceptedAt: '2026-12-01T12:02:00.000Z',
    })
    const component = built.snapshot.components[0]
    if (!component?.billingAgreementRef) throw new Error('Fixture sem contrato recorrente')
    await db.insert(familyOrders).values({
      id: orderId,
      accountId,
      familyId,
      idempotencyKey: crypto.randomUUID(),
      requestHash: 'fixture-renewal',
      state: 'fulfilled',
      snapshot: built.snapshot,
      snapshotSha256: built.sha256,
      quoteId: quote.snapshot.id,
      saleTotalCents: 29700,
      appliedCreditCents: 0,
      newMoneyCents: 29700,
      creditState: 'none',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(orderCharges).values({
      id: chargeId,
      orderId,
      kind: 'subscription',
      agreementRef: component.billingAgreementRef,
      componentIds: [component.id],
      amountCents: 29700,
      idempotencyKey: crypto.randomUUID(),
      subscriptionId,
      state: 'paid',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(fulfillmentOperations).values({
      id: crypto.randomUUID(),
      orderId,
      componentId: component.id,
      generation: 1,
      state: 'completed',
      fundedAt: now,
      period: { startsAt: '2026-12-01T12:00:00.000Z', endsAt: '2027-01-01T12:00:00.000Z' },
      createdAt: now,
      updatedAt: now,
    })
    const command = {
      operationId: crypto.randomUUID(),
      familyId,
      target: { orderId, chargeId, subscriptionId },
      confirmed: true as const,
    }
    const source: FamilyRenewalFamilySource = {
      capture: async () => ({
        familyId,
        adultAccountIds: adults,
        assertCurrent() {},
        remainingMs: () => 2000,
      }),
    }
    const authority = async (
      actorId = accountId,
      action = 'renewal-cancel',
      body: unknown = command,
    ) =>
      CurrentFamilyRenewalAuthority.capture(
        source,
        await syntheticFamilyAccountAuthority(action, actorId, body, () => now),
        actorId,
        familyId,
      )
    return { command, adults, accountId, authority, built, source }
  }

  async function reviewFixture() {
    const f = await fixture()
    await createFamilyRenewalStore(db, () => now).request(f.command, await f.authority())
    await db
      .update(familyRenewalRequests)
      .set({ state: 'needs_review', lastError: 'contract_refused' })
      .where(eq(familyRenewalRequests.id, f.command.operationId))
    return { ...f, reviews: createFamilyRenewalReviewStore(db, () => now) }
  }
  test('encerramento operacional é factual e idempotente, sem criar intenção humana', async () => {
    const f = await fixture(),
      store = createFamilySubscriptionClosureStore(db, () => now)
    const target = {
      id: f.command.target.chargeId,
      orderId: f.command.target.orderId,
      subscriptionId: f.command.target.subscriptionId,
    }
    const id = await store.record(
      target,
      { sourceStatus: 'canceled', cancellationOrigin: 'admin' },
      now,
    )
    expect(
      await store.record(target, { sourceStatus: 'expired', cancellationOrigin: null }, now),
    ).toBe(id)
    const rows = await db.select().from(familySubscriptionClosures)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      id,
      familyId: f.command.familyId,
      sourceStatus: 'canceled',
      cancellationOrigin: 'admin',
      recipientAccountIds: null,
      completedAt: null,
    })
    expect(await db.select().from(familyRenewalRequests)).toEqual([])
    expect(
      await rejection(
        store.record(
          { ...target, subscriptionId: crypto.randomUUID() },
          { sourceStatus: 'expired', cancellationOrigin: null },
          now,
        ),
      ),
    ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
  })
  test('avisos operacionais preservam destinatários e CAS entre workers sem concluir falha de contato', async () => {
    const f = await fixture(),
      store = createFamilySubscriptionClosureStore(db, () => now)
    await store.record(
      {
        id: f.command.target.chargeId,
        orderId: f.command.target.orderId,
        subscriptionId: f.command.target.subscriptionId,
      },
      { sourceStatus: 'expired', cancellationOrigin: null },
      now,
    )
    const [claimed] = await store.claim(now)
    if (!claimed) throw new Error('Claim ausente')
    expect(await store.claim(now)).toEqual([])
    const resolved = await store.resolveRecipients(claimed, {
      familyId: f.command.familyId,
      adultAccountIds: f.adults,
      assertCurrent() {},
      remainingMs: () => 2000,
    })
    if (!resolved) throw new Error('Destinatários não resolvidos')
    expect(await store.finish(resolved, [], 'recipient_missing')).toBe(true)
    expect(await store.finish(resolved, f.adults, null)).toBe(false)
    now = new Date(+now + 60000)
    const [retry] = await store.claim(now)
    if (!retry) throw new Error('Retomada ausente')
    expect(retry.recipientAccountIds).toEqual([...f.adults].sort())
    expect(await store.finish(retry, [...f.adults].sort(), null)).toBe(true)
    expect((await db.select().from(familySubscriptionClosures))[0]).toMatchObject({
      completedAt: now,
      nextAttemptAt: null,
      lastError: null,
    })
    expect(await db.select().from(familyRenewalRequests)).toEqual([])
  })
  test('fonte com zero adultos resolve sem criar destinatário; prova vencida não grava destinatários', async () => {
    const f = await fixture(),
      store = createFamilySubscriptionClosureStore(db, () => now)
    await store.record(
      {
        id: f.command.target.chargeId,
        orderId: f.command.target.orderId,
        subscriptionId: f.command.target.subscriptionId,
      },
      { sourceStatus: 'canceled', cancellationOrigin: 'provider' },
      now,
    )
    const [claim] = await store.claim(now)
    if (!claim) throw new Error('Claim ausente')
    const invalid = {
      familyId: f.command.familyId,
      adultAccountIds: f.adults,
      assertCurrent() {
        throw new Error('Prova vencida')
      },
      remainingMs: () => 0,
    }
    expect(await rejection(store.resolveRecipients(claim, invalid))).toBeInstanceOf(Error)
    expect((await db.select().from(familySubscriptionClosures))[0]?.recipientAccountIds).toBeNull()
    const resolved = await store.resolveRecipients(claim, {
      ...invalid,
      adultAccountIds: [],
      assertCurrent() {},
      remainingMs: () => 1000,
    })
    expect(resolved?.recipientAccountIds).toEqual([])
    expect((await db.select().from(familySubscriptionClosures))[0]?.completedAt).toEqual(now)
  })
  async function inspectReview(
    f: Awaited<ReturnType<typeof reviewFixture>>,
    role: 'staff' | 'admin' = 'admin',
  ) {
    const command = { operationId: f.command.operationId, requestId: crypto.randomUUID() }
    return f.reviews.inspect(
      command,
      await syntheticRiderReviewAuthority('renewal-inspect', command, () => now, role),
    )
  }
  test('equipe lista e confere sem inventar cancelamento, autoria, destinatários ou poder de retomada', async () => {
    const f = await reviewFixture()
    const query = FamilyRenewalReviewQuerySchema.parse({})
    const page = await f.reviews.list(
      query,
      await syntheticRiderReviewAuthority('renewal-reviews', query, () => now, 'staff'),
    )
    expect(page.items.map((row) => row.operationId)).toEqual([f.command.operationId])
    expect(page.nextCursor).toBeNull()
    const inspection = await inspectReview(f, 'staff')
    expect(inspection.contract).toBe('matched')
    expect(inspection.canRetry).toBe(false)
    expect(Object.keys(inspection.snapshot).sort()).toEqual([
      'attempts',
      'familyId',
      'issue',
      'nextAttemptAt',
      'operationId',
      'requestedAt',
      'state',
      'target',
      'workerActive',
    ])
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.state).toBe('needs_review')
    expect(row?.actorId).toBe(f.accountId)
    expect(row?.recipientAccountIds).toEqual(f.adults)
    const [ledger] = await db.select().from(familyRenewalInspections)
    expect(ledger?.actorRole).toBe('staff')
    expect(ledger?.actorSessionId).toBeTruthy()
  })
  test('admin retoma a mesma intenção uma única vez; recibo perdido é histórico, sem mudar autor ou avisos', async () => {
    const f = await reviewFixture()
    const [before] = await db.select().from(familyRenewalRequests)
    if (!before) throw new Error('Intenção de teste ausente')
    const inspection = await inspectReview(f)
    expect(inspection.canRetry).toBe(true)
    const command = {
      operationId: f.command.operationId,
      inspectionId: inspection.inspectionId,
      inspectionHash: inspection.inspectionHash,
      requestId: crypto.randomUUID(),
      confirmed: true as const,
    }
    const retry = async (body = command) =>
      f.reviews.retry(body, await syntheticRiderReviewAuthority('renewal-retry', body, () => now))
    const receipt = await retry()
    expect(receipt.state).toBe('accepted')
    const [after] = await db.select().from(familyRenewalRequests)
    expect(after).toEqual({ ...before, state: 'requested', lastError: null, nextAttemptAt: now })
    now = new Date(+now + 16 * 60000)
    expect(await retry()).toEqual(receipt)
    expect(await rejection(retry({ ...command, requestId: crypto.randomUUID() }))).toMatchObject({
      code: 'FAMILY_ORDER_CONFLICT',
    })
  })
  test('inspeção não sobrevive à mudança da fonte, lease, expiração, operador ou finalidade', async () => {
    const f = await reviewFixture()
    const inspection = await inspectReview(f)
    const command = {
      operationId: f.command.operationId,
      inspectionId: inspection.inspectionId,
      inspectionHash: inspection.inspectionHash,
      requestId: crypto.randomUUID(),
      confirmed: true as const,
    }
    const retry = async (actorId?: string) =>
      f.reviews.retry(
        command,
        await syntheticRiderReviewAuthority('renewal-retry', command, () => now, 'admin', actorId),
      )
    expect(await rejection(retry(crypto.randomUUID()))).toMatchObject({
      code: 'FAMILY_ORDER_CONFLICT',
    })
    await db
      .update(familyRenewalRequests)
      .set({ attempts: 1 })
      .where(eq(familyRenewalRequests.id, f.command.operationId))
    expect(await rejection(retry())).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    await db
      .update(familyRenewalRequests)
      .set({ attempts: 0, leaseToken: crypto.randomUUID(), leaseUntil: new Date(+now + 60000) })
      .where(eq(familyRenewalRequests.id, f.command.operationId))
    expect(await rejection(retry())).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    await db
      .update(familyRenewalRequests)
      .set({ leaseToken: null, leaseUntil: null })
      .where(eq(familyRenewalRequests.id, f.command.operationId))
    now = new Date(+now + 15 * 60000)
    expect(await rejection(retry())).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.state).toBe('needs_review')
    expect((await db.select().from(familyRenewalInspections))[0]?.retryRequestId).toBeNull()
  })
  test('fila filtra antes do limite e pagina sem perder microssegundos do PostgreSQL', async () => {
    const hidden = await fixture()
    await createFamilyRenewalStore(db, () => now).request(hidden.command, await hidden.authority())
    const f = await reviewFixture(),
      g = await reviewFixture()
    await db.execute(
      sql`update ${familyRenewalRequests} set requested_at='2026-12-11T11:59:59.000001Z' where id=${f.command.operationId}::uuid`,
    )
    await db.execute(
      sql`update ${familyRenewalRequests} set requested_at='2026-12-11T11:59:59.000002Z' where id=${g.command.operationId}::uuid`,
    )
    const list = async (raw: unknown) => {
      const query = FamilyRenewalReviewQuerySchema.parse(raw)
      return f.reviews.list(
        query,
        await syntheticRiderReviewAuthority('renewal-reviews', query, () => now),
      )
    }
    const first = await list({ limit: 1 })
    expect(first.items.map((row) => row.operationId)).toEqual([f.command.operationId])
    expect(first.nextCursor?.requestedAt).toBe('2026-12-11T11:59:59.000001Z')
    const second = await list({ limit: 1, cursor: first.nextCursor })
    expect(second.items.map((row) => row.operationId)).toEqual([g.command.operationId])
    expect(second.nextCursor).toBeNull()
  })

  test('segundo adulto confirma o mesmo contrato e conserva o pagador, a autoria do primeiro pedido e os dois avisos', async () => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const first = await store.request(f.command, await f.authority())
    const otherId = f.adults[1]
    if (!otherId) throw new Error('Fixture sem segundo adulto')
    const other = { ...f.command, operationId: crypto.randomUUID() }
    const repeated = await store.request(other, await f.authority(otherId, 'renewal-cancel', other))
    expect(repeated).toEqual(first)
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.actorId).toBe(f.accountId)
    expect(row?.recipientAccountIds).toEqual(f.adults)
    expect(row?.state).toBe('requested')
    const [order] = await db
      .select()
      .from(familyOrders)
      .where(eq(familyOrders.id, f.command.target.orderId))
    expect(order?.accountId).toBe(f.accountId)
    expect(order?.snapshot).toEqual(f.built.snapshot)
  })

  test('a escolha de pausa é durável e a mesma intenção não muda os dias do lembrete', async () => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const command = { ...f.command, reminderDays: 30 as const }
    const saved = await store.request(
      command,
      await f.authority(f.accountId, 'renewal-cancel', command),
    )
    expect(saved.reminderDays).toBe(30)
    const [claim] = await store.claim(now, 1, 120000)
    expect(claim?.receipt.reminderDays).toBe(30)
    for (const operationId of [command.operationId, crypto.randomUUID()]) {
      const changed = { ...command, operationId, reminderDays: 60 as const }
      expect(
        await rejection(
          store.request(changed, await f.authority(f.accountId, 'renewal-cancel', changed)),
        ),
      ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    }
    const [persisted] = await db
      .select()
      .from(familyRenewalRequests)
      .where(eq(familyRenewalRequests.id, command.operationId))
    expect(persisted?.reminderDays).toBe(30)
  })

  test('comprador que saiu confirma apenas a própria contratação, sem virar membro nem ler a família', async () => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const currentAdult = crypto.randomUUID()
    const buyer = async (actorId: string) =>
      CurrentFamilyRenewalAuthority.captureOriginalPurchaser(
        {
          capture: async () => ({
            familyId: f.command.familyId,
            adultAccountIds: [currentAdult],
            assertCurrent() {},
            remainingMs: () => 1500,
          }),
        },
        await syntheticFamilyAccountAuthority('renewal-cancel', actorId, f.command, () => now),
        actorId,
        f.command.familyId,
        f.command.target,
      )
    const intruder = crypto.randomUUID()
    expect(await rejection(store.request(f.command, await buyer(intruder)))).toMatchObject({
      code: 'FAMILY_ORDER_NOT_FOUND',
    })
    expect((await db.select().from(familyRenewalRequests)).length).toBe(0)
    const accepted = await store.request(f.command, await buyer(f.accountId))
    expect(accepted.state).toBe('requested')
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.requestAuthority).toBe('original_purchaser')
    expect(row?.recipientAccountIds).toEqual([currentAdult])
    expect(row?.actorId).toBe(f.accountId)
    // Conhecer a operação do comprador não dá ao terceiro um recibo nem um novo efeito.
    expect(await rejection(store.request(f.command, await buyer(intruder)))).toMatchObject({
      code: 'FAMILY_ORDER_NOT_FOUND',
    })
    const own = await buyer(f.accountId)
    expect(
      await rejection(
        store.list(FamilyRenewalPageRequestSchema.parse({ familyId: f.command.familyId }), own),
      ),
    ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
  })

  test('comprador de família sem participantes preserva a intenção sem destinatário fictício', async () => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const own = await CurrentFamilyRenewalAuthority.captureOriginalPurchaser(
      {
        capture: async () => ({
          familyId: f.command.familyId,
          adultAccountIds: [],
          assertCurrent() {},
          remainingMs: () => 1500,
        }),
      },
      await syntheticFamilyAccountAuthority('renewal-cancel', f.accountId, f.command, () => now),
      f.accountId,
      f.command.familyId,
      f.command.target,
    )
    await store.request(f.command, own)
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.recipientAccountIds).toEqual([])
    expect(row?.requestAuthority).toBe('original_purchaser')
    const invalid = await rejection(
      db
        .update(familyRenewalRequests)
        .set({ requestAuthority: 'financial_adult' })
        .where(eq(familyRenewalRequests.id, f.command.operationId)),
    )
    expect(invalid instanceof Error).toBe(true)
    expect((await db.select().from(familyRenewalRequests))[0]?.requestAuthority).toBe(
      'original_purchaser',
    )
    let queriedContacts = false,
      sentNotice = false
    const service = createFamilyRenewals({
      store,
      family: f.source,
      billingRecipients: {
        capture: async () => {
          throw new Error('Não consultar destinatários fora do fluxo do comprador')
        },
      },
      directory: {
        read: async () => {
          throw new Error('Sem diretório no ciclo')
        },
      },
      payments: {
        read: async () => {
          throw new Error('Sem leitura no ciclo')
        },
        cancel: async (command) => {
          expect(command.actorId).toBe(f.accountId)
          return 'completed'
        },
      },
      recipients: async () => {
        queriedContacts = true
        return new Map()
      },
      send: async () => {
        sentNotice = true
        return true
      },
      accountUrl: 'https://familia.test/conta/compras',
      clock: () => now,
      log() {},
    })
    expect(await service.cycle()).toBe(1)
    expect(queriedContacts).toBe(false)
    expect(sentNotice).toBe(false)
    expect((await db.select().from(familyRenewalRequests))[0]?.state).toBe('canceled')
  })

  test('página é familiar, limitada e encadeada; catálogo sem Jornada mantém o período pago', async () => {
    const first = await fixture(),
      second = await fixture(first.command.familyId)
    const third = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const input = FamilyRenewalPageRequestSchema.parse({
      familyId: first.command.familyId,
      limit: 1,
    })
    const page = await store.list(
      input,
      await first.authority(first.accountId, 'renewal-contracts', input),
    )
    expect(page.items.length).toBe(1)
    expect(page.items[0]?.paidUntil).toBe('2027-01-01T12:00:00.000Z')
    expect(page.items[0]?.pauseAvailable).toBe(true)
    expect(page.nextCursor !== null).toBe(true)
    if (!page.nextCursor) throw new Error('Fixture sem cursor')
    const next = { ...input, cursor: page.nextCursor }
    const tail = await store.list(
      next,
      await first.authority(first.accountId, 'renewal-contracts', next),
    )
    const ids = [...page.items, ...tail.items].map((item) => item.target.orderId).sort()
    expect(ids).toEqual([first.command.target.orderId, second.command.target.orderId].sort())
    expect(ids.includes(third.command.target.orderId)).toBe(false)
    expect(tail.nextCursor).toBeNull()
  })

  test('a página do comprador atravessa famílias e exclui contratos de outro comprador da mesma família', async () => {
    const first = await fixture(),
      second = await fixture(crypto.randomUUID(), first.accountId)
    const other = await fixture(first.command.familyId)
    const store = createFamilyRenewalStore(db, () => now)
    const account = () =>
      syntheticFamilyAccountAuthority('renewal-contracts', first.accountId, {}, () => now)
    const query = FamilyOwnedRenewalQuerySchema.parse({ limit: 1 })
    const page = await store.listOwned(query, await account())
    expect(page.items.length).toBe(1)
    if (!page.nextCursor) throw new Error('Página própria sem continuação')
    const tail = await store.listOwned({ ...query, cursor: page.nextCursor }, await account())
    expect([...page.items, ...tail.items].map((item) => item.target.orderId).sort()).toEqual(
      [first.command.target.orderId, second.command.target.orderId].sort(),
    )
    expect([...page.items, ...tail.items].map((item) => item.familyId).sort()).toEqual(
      [first.command.familyId, second.command.familyId].sort(),
    )
    expect(tail.nextCursor).toBeNull()
    expect(
      await store.ownsContract(first.command.familyId, first.command.target, await account()),
    ).toBe(true)
    expect(
      await store.ownsContract(first.command.familyId, other.command.target, await account()),
    ).toBe(false)
    expect(
      await store.ownsContract(crypto.randomUUID(), first.command.target, await account()),
    ).toBe(false)
    const stranger = await syntheticFamilyAccountAuthority(
      'renewal-contracts',
      crypto.randomUUID(),
      {},
      () => now,
    )
    expect((await store.listOwned(query, stranger)).items).toEqual([])
    expect(await store.ownsContract(first.command.familyId, first.command.target, stranger)).toBe(
      false,
    )
  })

  test('a porta própria lê em lote e o comprador que saiu confirma sem depender da participação atual', async () => {
    const first = await fixture(),
      second = await fixture(crypto.randomUUID(), first.accountId)
    await fixture(first.command.familyId)
    const store = createFamilyRenewalStore(db, () => now)
    const currentAdult = crypto.randomUUID()
    let factsReads = 0,
      recipientReads = 0
    const service = createFamilyRenewals({
      store,
      family: {
        capture: async () => {
          throw new FamilyOrderConflictError('Sem participação atual')
        },
      },
      billingRecipients: {
        capture: async (familyId) => {
          recipientReads++
          return {
            familyId,
            adultAccountIds: [currentAdult],
            assertCurrent() {},
            remainingMs: () => 1500,
          }
        },
      },
      directory: {
        read: async () => {
          throw new Error('Diretório de participantes não é do comprador')
        },
      },
      payments: {
        read: async (input, account) => {
          factsReads++
          account.assertAccount(first.accountId)
          return FamilyRenewalFactsResponseSchema.parse({
            request: input,
            facts: familyRenewalFactContracts(input).map(({ target }) => ({
              target,
              resolution: 'found',
              status: 'renewing',
            })),
            window: {
              checkedAt: now.toISOString(),
              validUntil: new Date(+now + 1500).toISOString(),
            },
          })
        },
        cancel: async () => 'completed',
      },
      recipients: async () => new Map(),
      send: async () => true,
      accountUrl: 'https://familia.test/conta/compras',
      clock: () => now,
      log() {},
    })
    const query = FamilyOwnedRenewalQuerySchema.parse({})
    const own = await service.ownedForAccount(
      first.accountId,
      query,
      await syntheticFamilyAccountAuthority(
        'renewal-owned-contracts',
        first.accountId,
        query,
        () => now,
      ),
    )
    expect(own.items.map((item) => item.target.orderId).sort()).toEqual(
      [first.command.target.orderId, second.command.target.orderId].sort(),
    )
    expect(factsReads).toBe(1)
    expect(recipientReads).toBe(0)
    expect(
      (
        await service.cancelForAccount(
          first.accountId,
          first.command,
          await syntheticFamilyAccountAuthority(
            'renewal-cancel',
            first.accountId,
            first.command,
            () => now,
          ),
        )
      ).state,
    ).toBe('requested')
    expect(recipientReads).toBe(1)
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.requestAuthority).toBe('original_purchaser')
    expect(row?.recipientAccountIds).toEqual([currentAdult])
    expect(row?.actorId).toBe(first.accountId)
  })

  test('cursor do comprador conserva microssegundos e não pula contratos no mesmo milissegundo', async () => {
    const first = await fixture(),
      second = await fixture(crypto.randomUUID(), first.accountId)
    await db.execute(
      sql`update ${familyOrders} set created_at='2026-12-11T12:00:00.123456Z'::timestamptz where id=${first.command.target.orderId}::uuid`,
    )
    await db.execute(
      sql`update ${familyOrders} set created_at='2026-12-11T12:00:00.123123Z'::timestamptz where id=${second.command.target.orderId}::uuid`,
    )
    const store = createFamilyRenewalStore(db, () => now)
    const account = () =>
      syntheticFamilyAccountAuthority('renewal-contracts', first.accountId, {}, () => now)
    const query = FamilyOwnedRenewalQuerySchema.parse({ limit: 1 })
    const page = await store.listOwned(query, await account())
    expect(page.items[0]?.target.orderId).toBe(first.command.target.orderId)
    expect(page.nextCursor?.createdAt).toBe('2026-12-11T12:00:00.123456Z')
    if (!page.nextCursor) throw new Error('Cursor ausente')
    const tail = await store.listOwned({ ...query, cursor: page.nextCursor }, await account())
    expect(tail.items[0]?.target.orderId).toBe(second.command.target.orderId)
    expect(tail.nextCursor).toBeNull()
  })

  test('outra família, alteração do snapshot e reutilização da operação para outro alvo não criam intenção', async () => {
    const f = await fixture(),
      foreign = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const denied = { ...f.command, target: foreign.command.target }
    expect(
      await rejection(
        store.request(denied, await f.authority(f.accountId, 'renewal-cancel', denied)),
      ),
    ).toMatchObject({ code: 'FAMILY_ORDER_NOT_FOUND' })
    await db
      .update(familyOrders)
      .set({ snapshotSha256: '0'.repeat(64) })
      .where(eq(familyOrders.id, f.command.target.orderId))
    expect((await rejection(store.request(f.command, await f.authority()))) instanceof Error).toBe(
      true,
    )
    expect((await db.select().from(familyRenewalRequests)).length).toBe(0)
    await db
      .update(familyOrders)
      .set({ snapshotSha256: f.built.sha256 })
      .where(eq(familyOrders.id, f.command.target.orderId))
    await store.request(f.command, await f.authority())
    expect(
      await rejection(
        store.request(denied, await f.authority(f.accountId, 'renewal-cancel', denied)),
      ),
    ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    expect((await db.select().from(familyRenewalRequests)).length).toBe(1)
  })

  test('réplicas dividem a fila e ACK com outro token não altera a intenção', async () => {
    const store = createFamilyRenewalStore(db, () => now)
    for (let index = 0; index < 2; index++) {
      const f = await fixture()
      await store.request(f.command, await f.authority())
    }
    const [left, right] = await Promise.all([
      store.claim(now, 1, 120000),
      store.claim(now, 1, 120000),
    ])
    const claims = [...left, ...right]
    expect(claims.length).toBe(2)
    expect(new Set(claims.map((claim) => claim.receipt.operationId)).size).toBe(2)
    const claim = claims[0]
    if (!claim) throw new Error('Fixture sem claim')
    const firstRecipient = claim.recipientAccountIds[0]
    if (!firstRecipient) throw new Error('Fixture sem destinatário')
    expect(
      await store.finish(
        { ...claim, leaseToken: crypto.randomUUID() },
        {
          state: 'canceled',
          completedAt: now.toISOString(),
          notifiedAccountIds: claim.recipientAccountIds,
          lastError: null,
          retryAt: null,
        },
        now,
      ),
    ).toBe(false)
    expect(
      await store.finish(
        claim,
        {
          state: 'canceled',
          completedAt: now.toISOString(),
          notifiedAccountIds: [firstRecipient],
          lastError: 'delivery_failed',
          retryAt: new Date(+now + 60000),
        },
        now,
      ),
    ).toBe(true)
    now = new Date(+now + 60001)
    const retried = (await store.claim(now, 1, 120000))[0]
    if (!retried) throw new Error('Aviso pendente desapareceu')
    expect(retried.receipt.state).toBe('canceled')
    expect(retried.notifiedAccountIds.length).toBe(1)
    expect(
      await store.finish(
        retried,
        {
          state: 'canceled',
          completedAt: retried.receipt.completedAt,
          notifiedAccountIds: retried.recipientAccountIds,
          lastError: null,
          retryAt: null,
        },
        now,
      ),
    ).toBe(true)
  })

  test('ciclo retoma resposta perdida com a mesma operação e avisa somente o adulto ainda pendente', async () => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    const command = { ...f.command, reminderDays: 60 as const }
    const actor = f.adults[1]
    if (!actor) throw new Error('Fixture sem segundo adulto')
    const calls: unknown[] = [],
      keys: string[] = []
    let attempts = 0,
      missed = false
    const contactBatches: string[][] = []
    const service = createFamilyRenewals({
      store,
      family: f.source,
      billingRecipients: {
        capture: async () => {
          throw new Error('Não consultar destinatários fora do fluxo do comprador')
        },
      },
      directory: {
        read: async () => {
          throw new Error('Diretório não participa da retomada')
        },
      },
      payments: {
        read: async () => {
          throw new Error('Leitura privada não participa da retomada')
        },
        cancel: async (input) => {
          calls.push(input)
          attempts++
          if (attempts === 1) throw new Error('Resposta perdida sintética')
          return 'completed'
        },
      },
      recipients: async (ids) => {
        contactBatches.push([...ids])
        return new Map(
          ids.map((id) => [id, { email: `${id}@example.invalid`, firstName: 'Pessoa' }]),
        )
      },
      send: async (_input, key) => {
        keys.push(key)
        if (!missed && key.endsWith(`:${actor}`)) {
          missed = true
          return false
        }
        return true
      },
      accountUrl: 'https://familia.test/conta/compras',
      clock: () => now,
      log() {},
    })
    await service.cancelForAccount(
      actor,
      command,
      await syntheticFamilyAccountAuthority('renewal-cancel', actor, command, () => now),
    )
    expect(await service.cycle()).toBe(1)
    const [pending] = await db.select().from(familyRenewalRequests)
    expect(pending?.state).toBe('requested')
    expect(pending?.actorId).toBe(actor)
    expect(pending?.notifiedAccountIds.length).toBe(1)
    now = new Date(+now + 60001)
    expect(await service.cycle()).toBe(1)
    const [done] = await db.select().from(familyRenewalRequests)
    expect(done?.state).toBe('canceled')
    expect(done?.notifiedAccountIds.slice().sort()).toEqual(f.adults.slice().sort())
    expect(done?.nextAttemptAt).toBeNull()
    expect(calls.length).toBe(2)
    expect(calls[0]).toEqual(calls[1])
    expect(calls[0]).toMatchObject({ reminderDays: 60 })
    expect(contactBatches.map((batch) => batch.length)).toEqual([2, 1])
    expect(keys.filter((key) => key.endsWith(`:${actor}`)).length).toBe(2)
    expect(new Set(keys).size).toBe(2)
    expect(await service.cycle()).toBe(0)
    expect(calls.length).toBe(2)
  })

  test.each([
    'needs_review',
    'pending',
  ] as const)('a operação alerta %s somente após persistir o resultado, sem anunciar confirmação', async (outcome) => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    await store.request(f.command, await f.authority())
    now = new Date(+now + 31 * 60_000)
    const events: { name: string; context?: Record<string, unknown> }[] = []
    const service = createFamilyRenewals({
      store,
      family: f.source,
      billingRecipients: {
        capture: async () => {
          throw new Error('Não é consulta do comprador')
        },
      },
      directory: {
        read: async () => {
          throw new Error('Não é consulta do diretório')
        },
      },
      payments: {
        read: async () => {
          throw new Error('Não é consulta de contratos')
        },
        cancel: async () => outcome,
      },
      recipients: async (ids) =>
        new Map(ids.map((id) => [id, { firstName: 'Pessoa', email: `${id}@example.invalid` }])),
      send: async () => true,
      clock: () => now,
      accountUrl: 'https://familia.test/conta/compras',
      log: (name, context) => events.push({ name, context }),
    })
    expect(await service.cycle()).toBe(1)
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.state).toBe(outcome === 'pending' ? 'requested' : 'needs_review')
    expect(row?.completedAt).toBeNull()
    expect(events).toEqual([
      {
        name:
          outcome === 'pending'
            ? 'family_order.renewal_confirmation_failed'
            : 'family_order.renewal_needs_review_error',
        context: { operationId: f.command.operationId, familyId: f.command.familyId, attempt: 1 },
      },
    ])
    expect(row?.notifiedAccountIds.length).toBe(2)
    expect(row?.nextAttemptAt === null).toBe(outcome === 'needs_review')
    expect(await service.cycle()).toBe(0)
    expect(events.length).toBe(1)
  })

  test('constraint impede apagar o relógio de intenção pendente', async () => {
    const f = await fixture(),
      store = createFamilyRenewalStore(db, () => now)
    await store.request(f.command, await f.authority())
    const error = await rejection(
      db
        .update(familyRenewalRequests)
        .set({ nextAttemptAt: null })
        .where(eq(familyRenewalRequests.id, f.command.operationId)),
    )
    const cause = error instanceof Error ? error.cause : null
    expect(typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : null).toBe(
      '23514',
    )
    const [row] = await db.select().from(familyRenewalRequests)
    expect(row?.nextAttemptAt instanceof Date).toBe(true)
  })

  test('espera real pela trava familiar consome a janela original e reverte a intenção', async () => {
    const f = await fixture()
    let release = () => {},
      ready = () => {},
      blockerPid = 0
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    const locked = new Promise<void>((resolve) => {
      ready = resolve
    })
    const blocker = client.begin(async (tx) => {
      const [identity] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!identity) throw new Error('Fixture sem processo SQL')
      blockerPid = identity.pid
      await tx`select pg_advisory_xact_lock(hashtextextended(${`family-renewal:${f.command.familyId}`},0))`
      ready()
      await held
    })
    let pending: Promise<unknown> | null = null
    try {
      await locked
      const at = new Date()
      const session = await CurrentFamilyAccountAuthority.capture({
        actor: {
          userId: f.accountId,
          sessionId: crypto.randomUUID(),
          sessionExpiresAt: new Date(+at + 3600000).toISOString(),
        },
        action: 'renewal-cancel',
        body: f.command,
        clock: () => new Date(),
        requireRecentAuthentication: true,
        read: async (request) => ({
          state: 'resolved',
          request,
          accountId: f.accountId,
          role: 'customer',
          userVersion: 1,
          checkedAt: at.toISOString(),
          validUntil: new Date(+at + 500).toISOString(),
          authentication: { authenticatedAt: at.toISOString(), passwordSet: false },
        }),
      })
      const authority = await CurrentFamilyRenewalAuthority.capture(
        f.source,
        session,
        f.accountId,
        f.command.familyId,
      )
      let done = false
      pending = rejection(createFamilyRenewalStore(db).request(f.command, authority)).then(
        (error) => {
          done = true
          return error
        },
      )
      let observed = false
      const deadline = performance.now() + 1500
      while (!observed && !done && performance.now() < deadline) {
        const [state] = await client<
          { waiting: boolean }[]
        >`select exists(select 1 from pg_stat_activity a where a.datname=${dbName} and pg_blocking_pids(a.pid) @> array[${blockerPid}]::integer[]) as waiting`
        observed = state?.waiting === true
        if (!observed && !done) await new Promise((resolve) => setTimeout(resolve, 3))
      }
      expect(observed).toBe(true)
      expect(await pending).toMatchObject({ code: 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE' })
      expect((await db.select().from(familyRenewalRequests)).length).toBe(0)
    } finally {
      release()
      await blocker
      await pending
    }
  })
})
