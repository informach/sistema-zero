import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { familyPauseReminderAt } from '@sistemazero/core/family-commerce'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePauseReminderRepository } from '../../src/infrastructure/persistence/drizzle/pause-reminder.repository'
import { subscriptions } from '../../src/infrastructure/persistence/drizzle/schema'
import { openIsolatedPeriodDatabase } from './isolated-period-database'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_pause_reminders_test')
const NOW = new Date('2026-12-04T15:00:00.000Z')
const PAUSED_FROM = new Date('2026-12-20T03:00:00.000Z')
const REMIND_AT = new Date('2027-01-19T03:00:00.000Z')
const AFTER = new Date(REMIND_AT.getTime() + 1_000)

/**
 * Lembretes da pausa mensal (proposta Família) no PostgreSQL real, com as migrations oficiais:
 * um por assinatura, repetição idempotente, posse exclusiva no envio e resultado só com a posse.
 */
describe.skipIf(!databaseUrl)('lembretes da pausa (SQL)', () => {
  let connection: DbConnection
  let repository: DrizzlePauseReminderRepository
  let closeDatabase: (() => Promise<void>) | undefined

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Banco não configurado.')
    const isolated = await openIsolatedPeriodDatabase(databaseUrl)
    connection = isolated.connection
    closeDatabase = isolated.close
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzlePauseReminderRepository(connection.db)
  }, 60_000)

  afterAll(async () => {
    await closeDatabase?.()
  }, 30_000)

  async function subscription(): Promise<string> {
    const id = randomUUID()
    await connection.db.insert(subscriptions).values({
      id,
      consumerId: 'funnel',
      status: 'CANCELED',
      provider: 'efi',
      providerSubscriptionId: `prov-${id}`,
      providerPlanId: 'plano',
      intervalMonths: 1,
      amountInCents: 29_700n,
      currency: 'BRL',
      card: { brand: 'visa', last4: '4242' },
      customer: { email: 'ana@example.com', name: 'Ana' } as never,
      idempotencyKey: `idem-${id}`,
      metadata: {},
      createdAt: NOW,
      updatedAt: NOW,
    })
    return id
  }

  const request = (subscriptionId: string, days: 30 | 60 = 30) =>
    repository.request({
      subscriptionId,
      consumerId: 'funnel',
      actorId: 'ator',
      days,
      pausedFrom: PAUSED_FROM,
      remindAt: new Date(PAUSED_FROM.getTime() + days * 86_400_000),
      now: NOW,
    })

  test('um lembrete por assinatura; outro número de dias troca só enquanto espera', async () => {
    const id = await subscription()
    const first = await request(id)
    expect(first).toMatchObject({ days: 30, state: 'PENDING', attempts: 0 })
    expect(first.remindAt.toISOString()).toBe(REMIND_AT.toISOString())
    expect((await request(id)).createdAt.toISOString()).toBe(first.createdAt.toISOString())
    expect((await request(id, 60)).days).toBe(60)
    expect((await repository.listForSubscriptions([id, randomUUID()])).map((r) => r.days)).toEqual([
      60,
    ])
    // Bun 1.3.11: `.rejects` sobre transação do postgres-js deixa a transação parada.
    const otherConsumer = await repository
      .request({
        subscriptionId: id,
        consumerId: 'outro-consumidor',
        actorId: 'ator',
        days: 30,
        pausedFrom: PAUSED_FROM,
        remindAt: REMIND_AT,
        now: NOW,
      })
      .then(
        () => null,
        (error: Error) => error.message,
      )
    expect(otherConsumer).not.toBeNull()
  })

  test('FAM-23: repetir depois do fim pago não move o início nem adia o lembrete', async () => {
    const id = await subscription()
    const first = await request(id)
    const later = new Date('2026-12-24T03:00:00.000Z')
    const retry = (days: 30 | 60) =>
      repository.request({
        subscriptionId: id,
        consumerId: 'funnel',
        actorId: 'ator',
        days,
        pausedFrom: later,
        remindAt: new Date(
          familyPauseReminderAt({
            paidEndsAt: PAUSED_FROM.toISOString(),
            requestedAt: later.toISOString(),
            days,
          }),
        ),
        now: later,
      })
    const same = await retry(30)
    expect(same.pausedFrom).toEqual(first.pausedFrom)
    expect(same.remindAt).toEqual(first.remindAt)
    const changed = await retry(60)
    expect(changed.days).toBe(60)
    expect(changed.pausedFrom).toEqual(first.pausedFrom)
    expect(changed.remindAt).toEqual(new Date(first.pausedFrom.getTime() + 60 * 86_400_000))
  })

  test('recusa dias fora da tabela e datas invertidas', async () => {
    const id = await subscription()
    const refused = (days: number, pausedFrom: Date, remindAt: Date) =>
      repository
        .request({
          subscriptionId: id,
          consumerId: 'funnel',
          actorId: 'ator',
          days: days as 30,
          pausedFrom,
          remindAt,
          now: NOW,
        })
        .then(
          () => null,
          (error: Error) => error.message,
        )
    expect(await refused(45, PAUSED_FROM, REMIND_AT)).not.toBeNull()
    expect(await refused(30, REMIND_AT, PAUSED_FROM)).not.toBeNull()
  })

  test('posse exclusiva: só vence o devido, e só o dono da posse grava o resultado', async () => {
    const id = await subscription()
    await request(id)
    const early = await repository.claimDue({ now: NOW, limit: 100, leaseMs: 60_000 })
    expect(early.some((lease) => lease.reminder.subscriptionId === id)).toBe(false)

    const [lease] = (await repository.claimDue({ now: AFTER, limit: 100, leaseMs: 60_000 })).filter(
      (item) => item.reminder.subscriptionId === id,
    )
    if (!lease) throw new Error('Lembrete devido não foi tomado.')
    const again = await repository.claimDue({ now: AFTER, limit: 100, leaseMs: 60_000 })
    expect(again.some((item) => item.reminder.subscriptionId === id)).toBe(false)
    // Com a posse viva, outro número de dias não muda o que está saindo.
    expect((await request(id, 60)).days).toBe(30)

    const refused = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
    expect(
      await refused(repository.markSent({ ...lease, token: randomUUID() }, 'msg-forjada', AFTER)),
    ).toBeInstanceOf(Error)
    const retryAt = new Date(AFTER.getTime() + 900_000)
    await repository.postpone(lease, retryAt, true, AFTER)
    const postponed = await repository.findBySubscription(id)
    expect(postponed).toMatchObject({ state: 'PENDING', attempts: 1 })
    expect(postponed?.nextAttemptAt.toISOString()).toBe(retryAt.toISOString())
    expect(await refused(repository.markSent(lease, 'msg-tarde', AFTER))).toBeInstanceOf(Error)

    const [second] = (
      await repository.claimDue({ now: retryAt, limit: 100, leaseMs: 60_000 })
    ).filter((item) => item.reminder.subscriptionId === id)
    if (!second) throw new Error('Lembrete adiado não voltou à fila.')
    await repository.markSent(second, 'msg-1', retryAt)
    const sent = await repository.findBySubscription(id)
    expect(sent).toMatchObject({ state: 'SENT', messageId: 'msg-1', attempts: 1 })
    expect(sent?.resolvedAt?.toISOString()).toBe(retryAt.toISOString())
    // Resolvido não volta à fila nem troca de dias.
    expect(
      (await repository.claimDue({ now: retryAt, limit: 100, leaseMs: 60_000 })).some(
        (item) => item.reminder.subscriptionId === id,
      ),
    ).toBe(false)
    expect((await request(id, 60)).state).toBe('SENT')
  })

  test('pulado e desistido ficam resolvidos com o motivo', async () => {
    const skippedId = await subscription()
    const failedId = await subscription()
    await request(skippedId)
    await request(failedId)
    const leases = (await repository.claimDue({ now: AFTER, limit: 100, leaseMs: 60_000 })).filter(
      (item) => [skippedId, failedId].includes(item.reminder.subscriptionId),
    )
    for (const lease of leases) {
      if (lease.reminder.subscriptionId === skippedId)
        await repository.markSkipped(lease, 'RETURNED', AFTER)
      else await repository.markFailed(lease, AFTER)
    }
    expect(await repository.findBySubscription(skippedId)).toMatchObject({
      state: 'SKIPPED',
      skipReason: 'RETURNED',
    })
    expect(await repository.findBySubscription(failedId)).toMatchObject({
      state: 'FAILED',
      attempts: 1,
      messageId: null,
    })
  })
})
