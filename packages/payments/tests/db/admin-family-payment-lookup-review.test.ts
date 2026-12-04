import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePaymentAdminReadRepository } from '../../src/infrastructure/persistence/drizzle/payment-admin-read.repository'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_admin_family_lookup_review')

describe.skipIf(!url)('cobranças do responsável antes de paginar (revisão Admin)', () => {
  let conn: DbConnection
  let reader: DrizzlePaymentAdminReadRepository
  const consumerId = `admin-review-${randomUUID()}`
  const email = `ana-${randomUUID()}@example.test`
  const ids: string[] = []

  beforeAll(async () => {
    if (!url) throw new Error('Banco da revisão não configurado.')
    conn = createDbConnection(url)
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    reader = new DrizzlePaymentAdminReadRepository(conn.db)
  }, 60_000)

  afterAll(async () => {
    if (!conn) return
    if (ids.length) await conn.sql`delete from payments.payments where id in ${conn.sql(ids)}`
    await conn.close()
  })

  async function seed(customerEmail: string, createdAt: string) {
    const id = randomUUID()
    ids.push(id)
    await conn.sql`insert into payments.payments
      (id, consumer_id, status, method, amount_in_cents, currency, provider, idempotency_key,
       customer, metadata, created_at, updated_at, paid_at)
      values (${id}, ${consumerId}, 'PAID', 'PIX', 29700, 'BRL', 'fake', ${id},
        ${JSON.stringify({ email: customerEmail, name: 'Responsável', document: '12345678909' })}::jsonb, '{}'::jsonb,
        ${createdAt}::timestamptz, ${createdAt}::timestamptz, ${createdAt}::timestamptz)`
    return id
  }

  test('e-mails parecidos não ocupam a página nem entram no total da conta exata', async () => {
    const own = await seed(email.toUpperCase(), '2026-12-01T12:00:00.000Z')
    for (let i = 0; i < 15; i += 1) await seed(`prefixo${i}-${email}`, '2026-12-02T12:00:00.000Z')
    const substring = await reader.list({ consumerId, q: email, limit: 10, offset: 0 })
    expect(substring.total).toBe(16)
    expect(substring.items.some((item) => item.id === own)).toBe(false)
    const result = await reader.list({
      consumerId,
      customerEmail: ` ${email} `,
      limit: 10,
      offset: 0,
    })
    expect(result.total).toBe(1)
    expect(result.items.map((item) => item.id)).toEqual([own])
  })
})
