import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import {
  CreditNotAvailableError,
  DrizzleCreditApplicationRepository,
} from '../../src/infrastructure/persistence/drizzle/credit-application.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { silentLogger } from '../fakes/in-memory'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_credit_applications_test')
const now = new Date('2026-12-01T12:00:00.000Z')

/**
 * Recusa de uma promessa do banco. No Bun 1.3.11, `expect(promessa).rejects` sobre uma
 * transação do Drizzle/postgres-js deixa a transação parada depois do BEGIN.
 */
async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  )
}

describe.skipIf(!databaseUrl)('P1-05: aplicação de crédito no PostgreSQL real', () => {
  let connection: DbConnection
  let credits: DrizzleCreditApplicationRepository
  const consumer = 'funnel-p105'

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Banco de crédito não configurado.')
    connection = createDbConnection(databaseUrl, { max: 6 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    credits = new DrizzleCreditApplicationRepository(connection.db)
  }, 60_000)

  afterAll(async () => {
    await connection?.close()
  }, 30_000)

  test('reserva idempotente, aplicação grava o razão e o saldo cai uma vez', async () => {
    const accountId = randomUUID()
    await credits.issue(
      { consumerId: consumer, accountId, amountCents: 30000, reference: 'p1-07:origem-1' },
      now,
    )
    // Emissão repetida com a mesma referência não duplica saldo.
    await credits.issue(
      { consumerId: consumer, accountId, amountCents: 30000, reference: 'p1-07:origem-1' },
      now,
    )
    expect(await credits.balance(consumer, accountId)).toBe(30000)
    const command = {
      operationId: randomUUID(),
      accountId,
      orderId: randomUUID(),
      amountCents: 19900,
    }
    const first = await credits.reserve(consumer, command, now)
    expect(first.availableCents).toBe(10100)
    expect(await credits.reserve(consumer, command, now)).toEqual(first)
    expect(await failure(credits.reserve(consumer, { ...command, amountCents: 100 }, now))).toBe(
      'Esta operação já foi usada com outro pedido.',
    )
    const applied = await credits.transition(consumer, first.application.id, 'applied', now)
    expect(applied.application.state).toBe('applied')
    expect(applied.availableCents).toBe(10100)
    expect(
      (await credits.transition(consumer, first.application.id, 'applied', now)).application.state,
    ).toBe('applied')
    expect(await failure(credits.transition(consumer, first.application.id, 'released', now))).toBe(
      'Crédito já aplicado não volta por liberação; o estorno é da P1-07.',
    )
    expect(await credits.balance(consumer, accountId)).toBe(10100)
  }, 30_000)

  test('recusa de reserva permanece negativa após outro crédito ser liberado', async () => {
    const accountId = randomUUID()
    await credits.issue(
      { consumerId: consumer, accountId, amountCents: 5000, reference: 'recusa-duravel' },
      now,
    )
    const other = await credits.reserve(
      consumer,
      {
        operationId: randomUUID(),
        accountId,
        orderId: randomUUID(),
        amountCents: 1000,
      },
      now,
    )
    const command = {
      operationId: randomUUID(),
      accountId,
      orderId: randomUUID(),
      amountCents: 5000,
    }
    // A decisão A já aconteceu, mas sua resposta só será usada depois do retry B.
    const delayedRefusal = await failure(credits.reserve(consumer, command, now))
    expect(delayedRefusal).toBe('Crédito insuficiente para este pedido.')
    const refusalError = await credits.reserve(consumer, command, now).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refusalError).toBeInstanceOf(CreditNotAvailableError)
    expect(
      buildErrorResponse({ code: 'UNKNOWN', error: refusalError, logger: silentLogger }),
    ).toMatchObject({
      status: 422,
      body: { error: { code: 'CREDIT_RESERVATION_REFUSED' } },
    })
    await credits.transition(consumer, other.application.id, 'released', now)
    const restarted = new DrizzleCreditApplicationRepository(connection.db)
    expect(await failure(restarted.reserve(consumer, command, now))).toBe(delayedRefusal)
    expect(
      await failure(restarted.reserve(consumer, command, new Date('2036-12-01T12:00:00Z'))),
    ).toBe(delayedRefusal)
    expect(await credits.balance(consumer, accountId)).toBe(5000)
    const [refusal] = await connection.sql`select id, state from payments.credit_applications
      where consumer_id=${consumer} and operation_id=${command.operationId}`
    expect(refusal?.state).toBe('refused')
    if (!refusal) throw new Error('Decisão negativa não persistida.')
    for (const target of ['applied', 'released'] as const)
      expect(await failure(credits.transition(consumer, refusal.id, target, now))).toBe(
        'Esta reserva foi recusada; crie outro pedido para tentar novamente.',
      )
    for (const changed of [
      { ...command, amountCents: 1 },
      { ...command, orderId: randomUUID() },
      { ...command, accountId: randomUUID() },
    ])
      expect(await failure(credits.reserve(consumer, changed, now))).toBe(
        'Esta operação já foi usada com outro pedido.',
      )
    const anotherOrder = await credits.reserve(
      consumer,
      {
        ...command,
        operationId: randomUUID(),
        orderId: randomUUID(),
      },
      now,
    )
    expect(anotherOrder.application.state).toBe('reserved')
  }, 30000)

  test('mesma operação concorrente com contas diferentes não vira duas reservas', async () => {
    const accounts = [randomUUID(), randomUUID()]
    const operationId = randomUUID()
    const orderId = randomUUID()
    for (const accountId of accounts)
      await credits.issue(
        {
          consumerId: consumer,
          accountId,
          amountCents: 5000,
          reference: 'op-concorrente',
        },
        now,
      )
    const outcomes = await Promise.all(
      accounts.map((accountId) =>
        failure(
          credits.reserve(
            consumer,
            {
              operationId,
              accountId,
              orderId,
              amountCents: 5000,
            },
            now,
          ),
        ),
      ),
    )
    expect(outcomes.filter((value) => value === null)).toHaveLength(1)
    expect(
      outcomes.filter((value) => value === 'Esta operação já foi usada com outro pedido.'),
    ).toHaveLength(1)
    const balances = await Promise.all(
      accounts.map((accountId) => credits.balance(consumer, accountId)),
    )
    expect(balances.sort((a, b) => a - b)).toEqual([0, 5000])
  }, 30000)

  test('mesma referência de emissão com outro valor conflita sem mudar o saldo', async () => {
    const input = {
      consumerId: consumer,
      accountId: randomUUID(),
      amountCents: 5000,
      reference: 'credito-idempotente',
    }
    await credits.issue(input, now)
    expect(await failure(credits.issue({ ...input, amountCents: 6000 }, now))).toBe(
      'Esta referência de crédito já foi usada com outro valor.',
    )
    await credits.issue(input, new Date(now.getTime() + 1000))
    expect(await credits.balance(consumer, input.accountId)).toBe(5000)
  }, 30_000)

  test('saldo não mistura o razão anterior com reservas posteriores a uma aplicação concorrente', async () => {
    const accountId = randomUUID()
    await credits.issue(
      { consumerId: consumer, accountId, amountCents: 5000, reference: 'saldo-coerente' },
      now,
    )
    const reserved = await credits.reserve(
      consumer,
      {
        operationId: randomUUID(),
        accountId,
        orderId: randomUUID(),
        amountCents: 5000,
      },
      now,
    )
    let reading: Promise<number> | undefined
    try {
      await connection.sql.begin(async (blocker) => {
        await blocker`lock table payments.credit_applications in access exclusive mode`
        const [owner] = await blocker`select pg_backend_pid() as pid`
        if (!owner) throw new Error('Conexão bloqueadora não identificada.')
        reading = credits.balance(consumer, accountId)
        const deadline = Date.now() + 3000
        let blocked = false
        while (Date.now() < deadline) {
          const [state] = await connection.sql`select exists (
            select 1 from pg_stat_activity where datname = current_database()
            and ${owner.pid}::int = any(pg_blocking_pids(pid))
            and query like '%credit_applications%'
          ) as blocked`
          if (state?.blocked === true) {
            blocked = true
            break
          }
          await Bun.sleep(10)
        }
        if (!blocked) throw new Error('A consulta não chegou à trava real do PostgreSQL.')
        // A mesma transação financeira troca reserva por débito. Saldo antes e depois = zero.
        await blocker`insert into payments.credit_ledger_entries
          (id, consumer_id, account_id, kind, amount_cents, application_id, reference, created_at)
          values (${randomUUID()}, ${consumer}, ${accountId}, 'applied', 5000,
            ${reserved.application.id}, ${`order:${reserved.application.orderId}`}, ${now.toISOString()})`
        await blocker`update payments.credit_applications set state = 'applied', updated_at = ${now.toISOString()}
          where id = ${reserved.application.id}`
      })
      if (!reading) throw new Error('Leitura concorrente não iniciada.')
      expect(await reading).toBe(0)
      expect(await credits.balance(consumer, accountId)).toBe(0)
    } finally {
      if (reading) await reading.catch(() => undefined)
    }
  }, 30_000)

  test('corrida pela última unidade de saldo: só uma reserva passa', async () => {
    const accountId = randomUUID()
    await credits.issue(
      { consumerId: consumer, accountId, amountCents: 19900, reference: 'p1-07:origem-2' },
      now,
    )
    const attempts = await Promise.all(
      [0, 1, 2].map(() =>
        failure(
          credits.reserve(
            consumer,
            { operationId: randomUUID(), accountId, orderId: randomUUID(), amountCents: 19900 },
            now,
          ),
        ),
      ),
    )
    expect(attempts.filter((result) => result === null)).toHaveLength(1)
    expect(
      attempts.filter((result) => result === 'Crédito insuficiente para este pedido.'),
    ).toHaveLength(2)
  }, 30_000)

  test('liberar devolve o saldo; outro consumidor não enxerga a conta', async () => {
    const accountId = randomUUID()
    await credits.issue(
      { consumerId: consumer, accountId, amountCents: 5000, reference: 'p1-07:origem-3' },
      now,
    )
    const reserved = await credits.reserve(
      consumer,
      { operationId: randomUUID(), accountId, orderId: randomUUID(), amountCents: 5000 },
      now,
    )
    expect(await credits.balance(consumer, accountId)).toBe(0)
    await credits.transition(consumer, reserved.application.id, 'released', now)
    expect(await credits.balance(consumer, accountId)).toBe(5000)
    expect(await credits.balance('outro-consumidor', accountId)).toBe(0)
    expect(
      await failure(
        credits.transition('outro-consumidor', reserved.application.id, 'applied', now),
      ),
    ).toBe('Aplicação de crédito não encontrada.')
  }, 30_000)
})
