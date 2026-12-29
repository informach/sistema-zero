import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { ensurePaymentsOnlineIndexes } from '../../scripts/online-indexes'
import type {
  FamilySubscriptionAction,
  FamilySubscriptionNoticeLease,
} from '../../src/domain/family-billing/family-billing'
import { paymentKindOf } from '../../src/domain/payment/payment-kind'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleFamilySubscriptionActionRepository,
  DrizzleFamilySubscriptionNoticeRepository,
  DrizzleFamilySubscriptionReadRepository,
} from '../../src/infrastructure/persistence/drizzle/family-subscription.repository'
import {
  DrizzlePaymentMyReadRepository,
  paymentKindSql,
} from '../../src/infrastructure/persistence/drizzle/payment-my-read.repository'
import { payments } from '../../src/infrastructure/persistence/drizzle/schema'
import { PAYMENT_KIND_TABLE, PAYMENT_KIND_TABLE_AMOUNT_CENTS } from '../fakes/payment-kind-table'
import { prepareTestDatabase } from './test-database'

/**
 * A cobrança da família no SQL de verdade (Mesa da família, lote 6): a migration 0043 e os índices
 * de tabela grande (CONCURRENTLY, fora da transação), o escopo da família nas assinaturas, a trava
 * da primeira ação sob corrida, os avisos duráveis, o histórico da família (as do outro adulto só
 * quando são da família) e o `kind` do SQL igual ao da função.
 */
const url = await prepareTestDatabase()
describe.skipIf(!url)('cobrança da família: Postgres real', () => {
  let conn: DbConnection
  const paymentIds: string[] = []
  const subscriptionIds: string[] = []
  const tag = randomUUID().slice(0, 8)

  beforeAll(async () => {
    conn = createDbConnection(url!)
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
    })
    // Como o `db:migrate` (scripts/migrate.ts): os índices de tabela grande depois das migrations.
    await ensurePaymentsOnlineIndexes(conn.sql)
  })
  afterAll(async () => {
    if (!conn) return
    if (paymentIds.length)
      await conn.sql`delete from payments.payments where id in ${conn.sql(paymentIds)}`
    if (subscriptionIds.length)
      await conn.sql`delete from payments.subscriptions where id in ${conn.sql(subscriptionIds)}`
    await conn.close()
  })

  async function subscription(
    metadata: Record<string, unknown>,
    createdAt = '2026-12-01T12:00:00Z',
  ) {
    const id = randomUUID()
    subscriptionIds.push(id)
    await conn.sql`insert into payments.subscriptions (
        id, consumer_id, status, provider, provider_subscription_id, provider_plan_id,
        interval_months, amount_in_cents, currency, card, idempotency_key, metadata, customer,
        created_at, updated_at
      ) values (
        ${id}, 'funnel', 'ACTIVE', 'EFI', ${`efi-${id}`}, 'plan-family', 1, 29700, 'BRL',
        '{"brand":"visa","last4":"4242"}'::jsonb, ${`idem-${id}`},
        ${JSON.stringify(metadata)}::jsonb,
        ${JSON.stringify({ name: 'Ana Souza', email: `ana-${tag}@example.com`, document: '52998224725' })}::jsonb,
        ${createdAt}::timestamptz, now()
      )`
    return id
  }
  async function payment(input: {
    email: string
    metadata?: Record<string, unknown>
    subscriptionId?: string | null
    createdAt?: string
  }) {
    const id = randomUUID()
    paymentIds.push(id)
    await conn.sql`insert into payments.payments
      (id, consumer_id, status, method, amount_in_cents, currency, provider, idempotency_key,
       customer, metadata, subscription_id, created_at, updated_at)
      values (${id}, 'funnel', 'PAID', 'PIX', ${PAYMENT_KIND_TABLE_AMOUNT_CENTS}, 'BRL', 'fake', ${id},
        ${JSON.stringify({ email: input.email, name: 'Família', document: '52998224725' })}::jsonb,
        ${JSON.stringify(input.metadata ?? {})}::jsonb, ${input.subscriptionId ?? null},
        ${input.createdAt ?? '2026-12-10T12:00:00Z'}::timestamptz, now())`
    return id
  }

  test('a migration 0043 criou a trava e o CHECK; os dois índices nascem fora dela', async () => {
    const migrationSql = await Bun.file(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0043_friendly_the_professor.sql',
      ),
    ).text()
    const statements = migrationSql
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n')
    for (const name of [
      'payments_customer_email_created_idx',
      'subscriptions_family_order_family_idx',
    ])
      expect(statements.includes(name)).toBe(false)
    const indexes = await conn.sql<{ indexname: string; indexdef: string }[]>`
      select indexname, indexdef from pg_indexes
      where schemaname = 'payments'
        and indexname in ('payments_customer_email_created_idx', 'subscriptions_family_order_family_idx')`
    expect(indexes.map((row) => row.indexname).sort()).toEqual([
      'payments_customer_email_created_idx',
      'subscriptions_family_order_family_idx',
    ])
    const family = indexes.find((row) => row.indexname === 'subscriptions_family_order_family_idx')
    expect(family?.indexdef.includes("'family-order-v1'")).toBe(true)
    const subscriptionId = await subscription({})
    let code: string | undefined
    try {
      await conn.sql`insert into payments.family_subscription_actions
        (subscription_id, family_id, action, actor_account_id, requested_at)
        values (${subscriptionId}, ${randomUUID()}, 'resume', ${randomUUID()}, now())`
    } catch (error) {
      code = (error as { code?: string }).code
    }
    expect(code).toBe('23514')
  })

  test('índices de tabela grande: válidos, idempotentes, refeitos se sumirem, nunca trocados', async () => {
    const state = async (name: string) =>
      (
        await conn.sql<{ valid: boolean; ready: boolean }[]>`
          select i.indisvalid as valid, i.indisready as ready from pg_index i
          join pg_class c on c.oid = i.indexrelid
          join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'payments' and c.relname = ${name}`
      )[0] ?? null
    await ensurePaymentsOnlineIndexes(conn.sql)
    expect(await state('payments_customer_email_created_idx')).toEqual({ valid: true, ready: true })
    await conn.sql.unsafe(
      'DROP INDEX CONCURRENTLY "payments"."subscriptions_family_order_family_idx"',
    )
    await ensurePaymentsOnlineIndexes(conn.sql)
    expect(await state('subscriptions_family_order_family_idx')).toEqual({
      valid: true,
      ready: true,
    })
    // Mesmo nome com outra definição: erro, e o índice de lá continua como estava.
    await conn.sql.unsafe(
      'DROP INDEX CONCURRENTLY "payments"."subscriptions_family_order_family_idx"',
    )
    await conn.sql.unsafe(
      `CREATE INDEX CONCURRENTLY "subscriptions_family_order_family_idx" ON "payments"."subscriptions" ("created_at")`,
    )
    let message = ''
    try {
      await ensurePaymentsOnlineIndexes(conn.sql)
    } catch (error) {
      message = (error as Error).message
    }
    expect(message.includes('definição inesperada')).toBe(true)
    expect(await state('subscriptions_family_order_family_idx')).toEqual({
      valid: true,
      ready: true,
    })
    await conn.sql.unsafe(
      'DROP INDEX CONCURRENTLY "payments"."subscriptions_family_order_family_idx"',
    )
    await ensurePaymentsOnlineIndexes(conn.sql)
  })

  test('a leitura da família só vê o pedido familiar DESTA família', async () => {
    const familyId = randomUUID()
    const read = new DrizzleFamilySubscriptionReadRepository(conn.db)
    const older = await subscription(
      { billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE, familyOrderId: randomUUID(), familyId },
      '2026-11-01T12:00:00Z',
    )
    const newer = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: randomUUID(),
      familyId,
    })
    const foreign = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: randomUUID(),
      familyId: randomUUID(),
    })
    // Mesmo familyId, mas sem a origem do pedido familiar: não é do pacote.
    const common = await subscription({ familyId })
    expect((await read.listByFamily(familyId)).map((sub) => sub.id)).toEqual([newer, older])
    expect((await read.listByFamily(familyId.toUpperCase())).map((sub) => sub.id)).toEqual([
      newer,
      older,
    ])
    expect((await read.findByFamilyAndId(familyId, newer))?.id).toBe(newer)
    for (const id of [foreign, common])
      expect(await read.findByFamilyAndId(familyId, id)).toBeNull()
    expect(await read.findByFamilyAndId('não-é-uuid', newer)).toBeNull()
  })

  test('pausa e cancelamento ao mesmo tempo: uma linha só, a mesma para os dois', async () => {
    const familyId = randomUUID()
    const subscriptionId = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: randomUUID(),
      familyId,
    })
    const claims = new DrizzleFamilySubscriptionActionRepository(conn.db)
    const requestedAt = new Date('2026-12-16T15:00:00.123Z')
    const attempts: FamilySubscriptionAction[] = Array.from({ length: 8 }, (_, index) => ({
      subscriptionId,
      familyId,
      action: index % 2 === 0 ? 'pause' : 'cancel',
      actorAccountId: randomUUID(),
      requestedAt,
    }))
    const outcomes = await Promise.all(attempts.map((attempt) => claims.claim(attempt)))
    expect(outcomes.filter((outcome) => outcome.claimed)).toHaveLength(1)
    const winner = outcomes.find((outcome) => outcome.claimed)?.current
    for (const outcome of outcomes) expect(outcome.current).toEqual(winner!)
    const rows = await conn.sql`select * from payments.family_subscription_actions
      where subscription_id = ${subscriptionId}`
    expect(rows).toHaveLength(1)
    expect(await claims.find(subscriptionId)).toEqual(winner!)

    // Soltar com outro ator não apaga; o dono solta e a próxima ação pode entrar.
    const loser = attempts.find((attempt) => attempt.actorAccountId !== winner?.actorAccountId)!
    await claims.release(loser)
    expect(await claims.find(subscriptionId)).toEqual(winner!)
    await claims.release(winner!)
    expect(await claims.find(subscriptionId)).toBeNull()
    expect((await claims.claim(loser)).claimed).toBe(true)
    // Apagar a assinatura leva a trava junto (cascata).
    await conn.sql`delete from payments.subscriptions where id = ${subscriptionId}`
    expect(await claims.find(subscriptionId)).toBeNull()
  })

  test('o histórico da família: as de quem vê, e as do outro adulto só quando são da família', async () => {
    const repo = new DrizzlePaymentMyReadRepository(conn.db)
    const familyId = randomUUID()
    const ana = `ana-hist-${tag}@example.com`
    const bruno = `bruno-hist-${tag}@example.com`
    const offerId = randomUUID()
    const familyOrderId = randomUUID()
    const familySub = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId,
      familyId,
    })
    // Assinatura com o mesmo familyId mas sem a origem do pedido familiar: não conta.
    const commonSub = await subscription({ familyId })
    const otherFamilySub = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: randomUUID(),
      familyId: randomUUID(),
    })
    const ids = {
      anaPersonal: await payment({
        email: ana,
        metadata: { offerId },
        createdAt: '2026-12-01T12:00:00Z',
      }),
      anaFamily: await payment({
        email: ana.toUpperCase(),
        metadata: { familyId: familyId.toUpperCase(), offerId },
        createdAt: '2026-12-02T12:00:00Z',
      }),
      anaOrder: await payment({
        email: ana,
        metadata: { familyOrderId },
        createdAt: '2026-12-03T12:00:00Z',
      }),
      anaCycle: await payment({
        email: ana,
        subscriptionId: familySub,
        createdAt: '2026-12-04T12:00:00Z',
      }),
      anaCommonCycle: await payment({ email: ana, subscriptionId: commonSub }),
      anaOtherFamilyCycle: await payment({ email: ana, subscriptionId: otherFamilySub }),
      anaOrderNotString: await payment({
        email: ana,
        metadata: { familyOrderId: [familyOrderId] },
      }),
      brunoPersonal: await payment({ email: bruno, createdAt: '2026-12-05T12:00:00Z' }),
      stranger: await payment({ email: `estranho-${tag}@example.com`, metadata: { familyId } }),
    }
    const page = await repo.listForFamily!({
      ownEmail: ` ${bruno.toUpperCase()} `,
      otherEmails: [ana, bruno],
      familyId,
      limit: 10,
      offset: 0,
    })
    expect(page.items.map((item) => item.id)).toEqual([
      ids.brunoPersonal,
      ids.anaCycle,
      ids.anaOrder,
      ids.anaFamily,
    ])
    expect(page.total).toBe(4)
    const courses = await repo.listForFamily!({
      ownEmail: bruno,
      otherEmails: [ana],
      familyId,
      limit: 10,
      offset: 0,
      kind: 'course',
    })
    expect(courses.items.map((item) => item.id)).toEqual([ids.anaFamily])
    // Quem paga vê todas as próprias; sem outros adultos, só as próprias.
    const anaPage = await repo.listForFamily!({
      ownEmail: ana,
      otherEmails: [],
      familyId,
      limit: 20,
      offset: 0,
    })
    expect(anaPage.total).toBe(7)
    expect(anaPage.items.some((item) => item.id === ids.brunoPersonal)).toBe(false)
    // Outra família: nada da Ana.
    const foreign = await repo.listForFamily!({
      ownEmail: bruno,
      otherEmails: [ana],
      familyId: randomUUID(),
      limit: 10,
      offset: 0,
    })
    expect(foreign.items.map((item) => item.id)).toEqual([ids.brunoPersonal])
    expect(
      (await repo.listForFamily!({ ownEmail: '', otherEmails: [], familyId, limit: 10, offset: 0 }))
        .total,
    ).toBe(0)
    const mine = await repo.listByEmail({ email: ana, limit: 10, offset: 0, kind: 'one_time' })
    expect(mine.items.some((item) => item.id === ids.anaPersonal)).toBe(false)
  })

  test('os avisos duráveis: só da ação gravada, um por adulto, com posse e espera', async () => {
    const familyId = randomUUID()
    const subscriptionId = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: randomUUID(),
      familyId,
    })
    const claims = new DrizzleFamilySubscriptionActionRepository(conn.db)
    const repo = new DrizzleFamilySubscriptionNoticeRepository(conn.db)
    const ana = randomUUID()
    const bruno = randomUUID()
    const requestedAt = new Date('2030-01-01T10:00:00.000Z')
    const action: FamilySubscriptionAction = {
      subscriptionId,
      familyId,
      action: 'pause',
      actorAccountId: bruno,
      requestedAt,
      reminderDays: 60,
    }
    expect((await claims.claim(action)).claimed).toBe(true)
    // Sem o pedido de encerramento gravado, a varredura não pega a ação.
    const later = new Date(requestedAt.getTime() + 10 * 60_000)
    const listed = async () =>
      (await repo.listUnnotified({ now: later, olderThan: later, limit: 100 })).filter(
        (item) => item.subscriptionId === subscriptionId,
      )
    expect(await listed()).toHaveLength(0)
    await conn.sql`update payments.subscriptions set cancel_requested_at = ${requestedAt.toISOString()}::timestamptz
      where id = ${subscriptionId}`
    expect(await listed()).toEqual([{ ...action, reminderDays: 60 }])

    // Outra ação (outro ator) não vira aviso.
    expect(
      await repo.enqueue({
        action: { ...action, actorAccountId: ana },
        recipients: [ana, bruno],
        reminderDays: 60,
        now: requestedAt,
      }),
    ).toBe(0)
    const enqueue = () =>
      repo.enqueue({
        action,
        recipients: [ana, bruno, bruno.toUpperCase(), 'nao-e-uuid'],
        // Uma aba desatualizada pede 30 dias depois de a família já ter escolhido 60.
        reminderDays: 30,
        now: requestedAt,
      })
    const [first, second] = await Promise.all([enqueue(), enqueue()])
    expect([first, second].sort()).toEqual([0, 2])
    expect(await listed()).toHaveLength(0)

    const claimAt = new Date(requestedAt.getTime() + 1_000)
    const mine = (leases: FamilySubscriptionNoticeLease[]) =>
      leases.filter((lease) => lease.notice.subscriptionId === subscriptionId)
    const [a, b] = await Promise.all([
      repo.claimDue({ now: claimAt, limit: 100, leaseMs: 60_000 }),
      repo.claimDue({ now: claimAt, limit: 100, leaseMs: 60_000 }),
    ])
    const leases = [...mine(a ?? []), ...mine(b ?? [])]
    expect(leases.map((lease) => lease.notice.accountId).sort()).toEqual([ana, bruno].sort())
    expect(leases.map(({ notice }) => notice.reminderDays)).toEqual([60, 60])
    expect(leases[0]?.notice).toMatchObject({
      familyId,
      action: 'pause',
      actorAccountId: bruno,
      reminderDays: 60,
      state: 'PENDING',
      attempts: 0,
    })
    // Com a posse viva, ninguém mais pega.
    expect(mine(await repo.claimDue({ now: claimAt, limit: 100, leaseMs: 60_000 }))).toHaveLength(0)

    const anaLease = leases.find((lease) => lease.notice.accountId === ana)!
    const brunoLease = leases.find((lease) => lease.notice.accountId === bruno)!
    await repo.markSent(anaLease, 'msg-1', claimAt)
    // Repetir com a mesma posse, ou com token errado: conflito, nada muda.
    for (const stale of [anaLease, { ...brunoLease, token: randomUUID() }]) {
      let caught: unknown
      try {
        await repo.markSent(stale, 'msg-2', claimAt)
      } catch (error) {
        caught = error
      }
      expect(caught instanceof ConcurrencyConflictError).toBe(true)
    }
    const retryAt = new Date(claimAt.getTime() + 60_000)
    await repo.postpone(brunoLease, retryAt, claimAt)
    expect(mine(await repo.claimDue({ now: claimAt, limit: 100, leaseMs: 60_000 }))).toHaveLength(0)
    const again = mine(await repo.claimDue({ now: retryAt, limit: 100, leaseMs: 60_000 }))
    expect(again.map((lease) => [lease.notice.accountId, lease.notice.attempts])).toEqual([
      [bruno, 1],
    ])
    await repo.markFailed(again[0]!, retryAt)
    const rows = await conn.sql<
      { account_id: string; state: string; attempts: number; message_id: string | null }[]
    >`select account_id, state, attempts, message_id from payments.family_subscription_notices
      where subscription_id = ${subscriptionId} order by state`
    expect(rows.map((row) => [row.account_id, row.state, row.attempts, row.message_id])).toEqual([
      [bruno, 'FAILED', 2, null],
      [ana, 'SENT', 1, 'msg-1'],
    ])
    // Posse vencida: outra réplica pode pegar e a antiga não grava mais.
    const thirdSub = await subscription({
      billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      familyOrderId: randomUUID(),
      familyId,
    })
    const cancelAction: FamilySubscriptionAction = {
      subscriptionId: thirdSub,
      familyId,
      action: 'cancel',
      actorAccountId: ana,
      requestedAt,
    }
    await claims.claim(cancelAction)
    expect(
      await repo.enqueue({
        action: cancelAction,
        recipients: [ana],
        reminderDays: 60,
        now: requestedAt,
      }),
    ).toBe(1)
    const pick = async (at: Date) =>
      (await repo.claimDue({ now: at, limit: 100, leaseMs: 30_000 })).filter(
        (lease) => lease.notice.subscriptionId === thirdSub,
      )
    const [old] = await pick(claimAt)
    expect(old?.notice.reminderDays).toBeNull()
    const expired = new Date(claimAt.getTime() + 31_000)
    const [fresh] = await pick(expired)
    expect(fresh?.token).not.toBe(old?.token)
    let caught: unknown
    try {
      await repo.markSent(old!, 'msg-velha', expired)
    } catch (error) {
      caught = error
    }
    expect(caught instanceof ConcurrencyConflictError).toBe(true)
    await repo.markSkipped(fresh!, expired)
    // Apagar a assinatura leva os avisos junto.
    await conn.sql`delete from payments.subscriptions where id = ${thirdSub}`
    expect(
      await conn.sql`select 1 from payments.family_subscription_notices where subscription_id = ${thirdSub}`,
    ).toHaveLength(0)
  })

  test('o kind do SQL é o mesmo da função, linha por linha da tabela', async () => {
    const email = `kind-${tag}@example.com`
    const parent = await subscription({})
    const expected = new Map<string, string>()
    const rowsInDb = PAYMENT_KIND_TABLE.filter((row) => row.persistable !== false)
    for (const row of rowsInDb) {
      const id = await payment({
        email,
        metadata: row.metadata,
        subscriptionId: row.subscriptionId ? parent : null,
      })
      expected.set(
        id,
        paymentKindOf({ subscriptionId: row.subscriptionId, metadata: row.metadata }),
      )
    }
    const rows = await conn.db
      .select({ id: payments.id, kind: paymentKindSql() })
      .from(payments)
      .where(sql`lower(${payments.customer} ->> 'email') = ${email}`)
    expect(rows).toHaveLength(rowsInDb.length)
    for (const row of rows) expect(row.kind).toBe(expected.get(row.id)!)
  })
})
