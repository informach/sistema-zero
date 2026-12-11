import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  FamilyRiderReviewListSchema,
  type FamilyRiderReviewPageRequest,
  type RecurringAmountLookupView,
} from '@sistemazero/core/commerce/family-order'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { ReadOwnRegularSessionService } from '../../../auth/src/application/internal/read-own-regular-session.service'
import { DrizzleOwnRegularSessionRepository } from '../../../auth/src/infrastructure/persistence/drizzle/own-regular-session.repository'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { orderCharges, recurringRiders, riderReviewAcceptances, schema } from '../../src/db/schema'
import { CurrentFamilyOperationsAuthority } from '../../src/server/family-order/family-operations-authority'
import { createRecurringRiderStore } from '../../src/server/family-order/recurring-rider-store'
import {
  createRecurringRiders,
  recurringRiderKey,
} from '../../src/server/family-order/recurring-riders'
import { syntheticRiderReviewAuthority } from '../fixtures/rider-review-authority'

const base = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error) => error,
  )
/** SQL/Auth/login reais. A fonte financeira readonly é dublê explícito; nenhuma chamada à Efí. */
describe.skipIf(!base)('FAM65–68: conferência nominal, comando original e cursor', () => {
  let admin: ReturnType<typeof postgres>, client: ReturnType<typeof postgres>, name: string
  let db: ReturnType<typeof drizzle<typeof schema>>
  let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  beforeAll(async () => {
    if (!base) throw new Error('URL local ausente')
    const url = new URL(base)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      throw new Error('Somente GUID local')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    name = `fam65_review_${randomUUID().replaceAll('-', '')}`
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    client = postgres(url.toString(), { max: 6, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
    auth = await familyShowcaseAuthFixture(base)
  }, 60000)
  afterAll(async () => {
    await auth?.close()
    await client?.end({ timeout: 2 })
    if (admin) {
      if (name) await admin.unsafe(`drop database if exists "${name}"`)
      await admin.end({ timeout: 2 })
    }
  }, 15000)
  async function seeded() {
    const now = new Date(),
      ref = { orderId: randomUUID(), componentId: randomUUID() },
      chargeId = randomUUID(),
      subscriptionId = randomUUID(),
      familyId = randomUUID()
    const change = {
      key: recurringRiderKey(ref.orderId, ref.componentId, 'join', 0),
      direction: 'join' as const,
      amountCents: 34690,
      previousCents: 29700,
      itemName: 'Assinatura familiar + 1 criança extra',
    }
    await db.insert(orderCharges).values({
      id: chargeId,
      orderId: randomUUID(),
      kind: 'subscription',
      agreementRef: randomUUID(),
      componentIds: [],
      amountCents: 29700,
      idempotencyKey: randomUUID(),
      subscriptionId,
      state: 'paid',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(recurringRiders).values({
      ...ref,
      familyId,
      baseOrderId: randomUUID(),
      baseComponentId: randomUUID(),
      baseChargeId: chargeId,
      monthlyCents: 4990,
      state: 'review',
      pendingChange: change,
      note: 'Conferir na fonte',
      createdAt: now,
      updatedAt: now,
    })
    return {
      ref,
      change,
      subscriptionId,
      familyId,
      now,
      async row() {
        const [row] = await db
          .select()
          .from(recurringRiders)
          .where(eq(recurringRiders.componentId, ref.componentId))
        if (!row) throw new Error('Linha ausente')
        return row
      },
    }
  }
  function service(
    mode:
      | RecurringAmountLookupView['result']
      | ((
          id: string,
          command: { key: string; amountCents: number; itemName: string },
        ) => RecurringAmountLookupView['result']),
  ) {
    return createRecurringRiders({
      store: createRecurringRiderStore(db),
      payments: {
        async change() {
          throw new Error('Nenhuma alteração financeira neste teste')
        },
      },
      family: {
        async buyerFamily() {
          throw new Error('Nenhum contexto infantil/familiar inventado')
        },
      },
      reviewReceipts: {
        async read(id, command) {
          const at = new Date()
          return {
            request: { subscriptionId: id, command },
            checkedAt: at.toISOString(),
            validUntil: new Date(+at + 2000).toISOString(),
            result: typeof mode === 'function' ? mode(id, command) : mode,
          }
        },
      },
      clock: () => new Date(),
      log() {},
    })
  }
  test('papel atual/SID vêm do Auth SQL real; header antigo não concede equipe', async () => {
    const actor = await auth.session(),
      own = new ReadOwnRegularSessionService(
        new DrizzleOwnRegularSessionRepository(auth.connection.db, () => new Date()),
      )
    const input = {
      actor: {
        userId: actor.userId,
        sessionId: actor.sessionId,
        sessionExpiresAt: actor.sessionExpiresAt,
      },
      action: 'rider-reviews' as const,
      body: { limit: 25, after: null },
      clock: () => new Date(),
      read: own.execute.bind(own),
    }
    expect(await rejection(CurrentFamilyOperationsAuthority.capture(input))).toMatchObject({
      code: 'FAMILY_OPERATIONS_FORBIDDEN',
    })
    await auth.connection.sql`update auth.users set role='staff' where id=${actor.userId}`
    expect((await CurrentFamilyOperationsAuthority.capture(input)).actorId).toBe(actor.userId)
    expect(
      await rejection(
        CurrentFamilyOperationsAuthority.capture({ ...input, action: 'rider-review-retry' }),
      ),
    ).toMatchObject({ code: 'FAMILY_OPERATIONS_FORBIDDEN' })
    await auth.connection.sql`update auth.users set role='admin' where id=${actor.userId}`
    expect(
      (await CurrentFamilyOperationsAuthority.capture({ ...input, action: 'rider-review-retry' }))
        .actorId,
    ).toBe(actor.userId)
    await auth.connection
      .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
    expect(await rejection(CurrentFamilyOperationsAuthority.capture(input))).toMatchObject({
      code: 'FAMILY_ACCOUNT_AUTHORITY_DENIED',
    })
  }, 10000)
  test('101º alcançável com cursor de µs e sem repetição ou truncamento', async () => {
    await client`delete from funil.recurring_riders`
    const seed = await seeded(),
      row = await seed.row()
    await db.delete(recurringRiders)
    await db.insert(recurringRiders).values(
      Array.from({ length: 101 }, (_, i) => ({
        ...row,
        orderId: `65000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
        componentId: randomUUID(),
        pendingChange: null,
      })),
    )
    await client`update funil.recurring_riders set updated_at='2026-12-04T12:00:00.123456Z'`
    const store = createRecurringRiderStore(db),
      ids: string[] = []
    let after: FamilyRiderReviewPageRequest['after'] = null
    for (const count of [50, 50, 1]) {
      const query = { limit: 50, after },
        page = await store.reviews(
          query,
          await syntheticRiderReviewAuthority('rider-reviews', query, () => new Date(), 'staff'),
        )
      expect(FamilyRiderReviewListSchema.safeParse(page).success).toBe(true)
      expect(page.items).toHaveLength(count)
      ids.push(...page.items.map((i) => i.orderId))
      if (page.nextCursor) expect(page.nextCursor.updatedAt).toBe('2026-12-04T12:00:00.123456Z')
      after = page.nextCursor
    }
    expect(after).toBeNull()
    expect(new Set(ids).size).toBe(101)
  })
  test('NOT_SENT correlacionado permite encerrar sem mudar período; UNKNOWN/missing/null não', async () => {
    const s = await seeded(),
      body = { ...s.ref, key: s.change.key, note: 'Fonte financeira conferida pela equipe.' }
    const make = (outcome: 'UNKNOWN' | 'NOT_SENT' | null): RecurringAmountLookupView['result'] => ({
      state: 'found',
      executionOutcome: outcome,
      receipt: {
        subscriptionId: s.subscriptionId,
        key: s.change.key,
        previousCents: 29700,
        amountCents: 34690,
        state: outcome === 'UNKNOWN' ? 'review' : 'abandoned',
        requestedAt: s.now.toISOString(),
        resolvedAt: s.now.toISOString(),
        currentCents: 29700,
      },
    })
    for (const result of [{ state: 'missing' } as const, make('UNKNOWN'), make(null)]) {
      expect(
        await rejection(
          service(result).endReview(
            body,
            await syntheticRiderReviewAuthority('rider-review-end', body),
          ),
        ),
      ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
      expect((await s.row()).state).toBe('review')
    }
    const paidBefore =
      await client`select * from funil.fulfillment_operations where order_id=${s.ref.orderId}`
    expect(
      await service(make('NOT_SENT')).endReview(
        body,
        await syntheticRiderReviewAuthority('rider-review-end', body),
      ),
    ).toMatchObject({ state: 'ended' })
    expect((await s.row()).leftAt).not.toBeNull()
    const paidAfter =
      await client`select * from funil.fulfillment_operations where order_id=${s.ref.orderId}`
    expect(Array.from(paidAfter)).toEqual(Array.from(paidBefore))
  })
  test('RED66: writer não encerra extra diante de execução financeira UNKNOWN', async () => {
    const s = await seeded(),
      body = { ...s.ref, key: s.change.key, note: 'Conferência financeira ainda incerta.' }
    const lookup: RecurringAmountLookupView = {
      request: {
        subscriptionId: s.subscriptionId,
        command: {
          key: s.change.key,
          amountCents: s.change.amountCents,
          itemName: s.change.itemName,
        },
      },
      checkedAt: s.now.toISOString(),
      validUntil: new Date(+s.now + 2000).toISOString(),
      result: {
        state: 'found',
        executionOutcome: 'UNKNOWN',
        receipt: {
          subscriptionId: s.subscriptionId,
          key: s.change.key,
          previousCents: 29700,
          amountCents: 34690,
          currentCents: 29700,
          state: 'review',
          requestedAt: s.now.toISOString(),
          resolvedAt: s.now.toISOString(),
        },
      },
    }
    expect(
      await rejection(
        createRecurringRiderStore(db).endReview(
          s.ref,
          { key: body.key, note: body.note },
          new Date(),
          await syntheticRiderReviewAuthority('rider-review-end', body),
          { ...s.ref, subscriptionId: s.subscriptionId, change: s.change },
          lookup,
        ),
      ),
    ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    expect((await s.row()).state).toBe('review')
  })

  test('recheck guarda comando COMPLETO/aceite sem repricing; legado sem comando fica em Review', async () => {
    const s = await seeded(),
      body = { ...s.ref, key: s.change.key },
      instance = service({ state: 'missing' })
    expect(
      await instance.retryReview(
        body,
        await syntheticRiderReviewAuthority('rider-review-retry', body),
      ),
    ).toMatchObject({ state: 'joining' })
    expect((await s.row()).pendingChange).toEqual(s.change)
    const records = await db
      .select()
      .from(riderReviewAcceptances)
      .where(eq(riderReviewAcceptances.componentId, s.ref.componentId))
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({
      command: body,
      financialCommand: s.change,
      actorRole: 'admin',
      action: 'rider-review-retry',
    })
    expect(
      await instance.retryReview(
        body,
        await syntheticRiderReviewAuthority('rider-review-retry', body),
      ),
    ).toMatchObject({ state: 'joining' })
    expect(
      await db
        .select()
        .from(riderReviewAcceptances)
        .where(eq(riderReviewAcceptances.componentId, s.ref.componentId)),
    ).toHaveLength(1)
    await createRecurringRiderStore(db).resolve(
      s.ref.orderId,
      s.ref.componentId,
      s.change.key,
      { kind: 'confirmed', resolvedAt: new Date() },
      new Date(),
    )
    expect((await s.row()).pendingChange).toBeNull()
    expect(
      await db
        .select()
        .from(riderReviewAcceptances)
        .where(eq(riderReviewAcceptances.componentId, s.ref.componentId)),
    ).toHaveLength(1)
    for (const query of [
      'update funil.rider_review_acceptances set actor_role=actor_role',
      'delete from funil.rider_review_acceptances',
      'truncate funil.rider_review_acceptances',
    ])
      expect(await rejection(client.unsafe(query))).toMatchObject({ code: '23514' })
    const legacy = await seeded()
    await db
      .update(recurringRiders)
      .set({ pendingChange: null })
      .where(eq(recurringRiders.componentId, legacy.ref.componentId))
    const old = { ...legacy.ref, key: legacy.change.key }
    expect(
      await rejection(
        instance.retryReview(old, await syntheticRiderReviewAuthority('rider-review-retry', old)),
      ),
    ).toMatchObject({ code: 'FAMILY_ORDER_CONFLICT' })
    expect((await legacy.row()).state).toBe('review')
  })
  test('trava SQL expira dentro da janela original e reverte sem recibo', async () => {
    const s = await seeded(),
      body = { ...s.ref, key: s.change.key }
    let unlock: () => void = () => {},
      ready: () => void = () => {}
    const held = new Promise<void>((r) => {
        unlock = r
      }),
      entered = new Promise<void>((r) => {
        ready = r
      })
    const blocker = client.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`family-order:${s.familyId}`},0))`
      ready()
      await held
    })
    await entered
    const at = new Date(),
      cap = await CurrentFamilyOperationsAuthority.capture({
        actor: {
          userId: randomUUID(),
          sessionId: randomUUID(),
          sessionExpiresAt: new Date(+at + 10000).toISOString(),
        },
        action: 'rider-review-retry',
        body,
        clock: () => new Date(),
        read: async (request) => ({
          state: 'resolved',
          request,
          accountId: request.actor.userId,
          role: 'admin',
          userVersion: 1,
          checkedAt: at.toISOString(),
          validUntil: new Date(+at + 200).toISOString(),
          ...(request.includeAuthentication
            ? {
                authentication: {
                  authenticatedAt: at.toISOString(),
                  passwordSet: true,
                },
              }
            : {}),
        }),
      })
    try {
      expect(await rejection(service({ state: 'missing' }).retryReview(body, cap))).toMatchObject({
        code: 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE',
      })
      expect((await s.row()).state).toBe('review')
      expect((await s.row()).pendingChange).toEqual(s.change)
    } finally {
      unlock()
      await blocker
    }
  }, 5000)
  test('constraint diferida lenta não confirma aceite depois do prazo', async () => {
    const s = await seeded(),
      body = { ...s.ref, key: s.change.key }
    await client.unsafe(
      `create function funil.fam65_delay() returns trigger language plpgsql as $$ begin if NEW.component_id::text='${s.ref.componentId}' then perform pg_sleep(0.5); end if; return NEW; end $$`,
    )
    await client.unsafe(
      'create constraint trigger fam65_delay after update on funil.recurring_riders deferrable initially deferred for each row execute function funil.fam65_delay()',
    )
    const at = new Date(),
      cap = await CurrentFamilyOperationsAuthority.capture({
        actor: {
          userId: randomUUID(),
          sessionId: randomUUID(),
          sessionExpiresAt: new Date(+at + 10000).toISOString(),
        },
        action: 'rider-review-retry',
        body,
        clock: () => new Date(),
        read: async (request) => ({
          state: 'resolved',
          request,
          accountId: request.actor.userId,
          role: 'admin',
          userVersion: 1,
          checkedAt: at.toISOString(),
          validUntil: new Date(+at + 200).toISOString(),
          ...(request.includeAuthentication
            ? {
                authentication: {
                  authenticatedAt: at.toISOString(),
                  passwordSet: true,
                },
              }
            : {}),
        }),
      })
    try {
      expect(await rejection(service({ state: 'missing' }).retryReview(body, cap))).toMatchObject({
        code: 'FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE',
      })
      expect((await s.row()).state).toBe('review')
      expect((await s.row()).pendingChange).toEqual(s.change)
    } finally {
      await client.unsafe(
        'drop trigger fam65_delay on funil.recurring_riders; drop function funil.fam65_delay()',
      )
    }
  }, 5000)
})
