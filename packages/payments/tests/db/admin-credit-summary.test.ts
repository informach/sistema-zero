import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { DrizzleCreditApplicationRepository } from '../../src/infrastructure/persistence/drizzle/credit-application.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_admin_credit_summary_test')
const now = new Date('2026-12-01T12:00:00.000Z')

/**
 * Crédito de uma conta na ficha da família (melhoria do admin, Lote 6): o saldo é gerado menos
 * usado (reservar não muda o razão), e os movimentos vêm do mais novo para o mais antigo.
 */
describe.skipIf(!databaseUrl)('crédito da conta para a equipe (SQL)', () => {
  let connection: DbConnection
  let credits: DrizzleCreditApplicationRepository

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Banco de crédito não configurado.')
    connection = createDbConnection(databaseUrl, { max: 4 })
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

  test('saldo, movimentos e aplicações da conta', async () => {
    const accountId = randomUUID()
    expect(await credits.accountSummary(accountId)).toEqual({
      accountId,
      balances: [],
      entries: [],
      applications: [],
    })
    await credits.issue(
      { consumerId: 'funnel', accountId, amountCents: 19700, reference: 'troca:1' },
      now,
    )
    const reserved = await credits.reserve(
      'funnel',
      { operationId: randomUUID(), accountId, orderId: randomUUID(), amountCents: 19700 },
      now,
    )
    await credits.transition(
      'funnel',
      reserved.application.id,
      'applied',
      new Date(now.getTime() + 1000),
    )
    // Uma reserva aberta em outra origem baixa o disponível dela, como no checkout.
    await credits.issue(
      { consumerId: 'outro', accountId, amountCents: 10000, reference: 'troca:2' },
      now,
    )
    await credits.reserve(
      'outro',
      { operationId: randomUUID(), accountId, orderId: randomUUID(), amountCents: 6000 },
      now,
    )
    expect(await credits.balance('outro', accountId)).toBe(4000)
    const summary = await credits.accountSummary(accountId)
    expect(summary.balances).toEqual([
      { consumerId: 'funnel', availableCents: 0, reservedCents: 0 },
      { consumerId: 'outro', availableCents: 4000, reservedCents: 6000 },
    ])
    expect(summary.entries.map((entry) => [entry.kind, entry.amountCents])).toEqual([
      ['applied', 19700],
      ['issued', 19700],
      ['issued', 10000],
    ])
    expect(summary.applications.map((application) => application.state).sort()).toEqual([
      'applied',
      'reserved',
    ])
    // Outra conta não aparece.
    expect((await credits.accountSummary(randomUUID())).entries).toEqual([])
  }, 30_000)
})
