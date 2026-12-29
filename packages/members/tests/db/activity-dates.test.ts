import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { prepareTestDatabase } from './test-database'

/**
 * A semana dos dias seguidos do Explorador lê os dias civis de São Paulo com XP. Prova a conversão
 * de fuso no SQL real (o fake usa o formatador do domínio) e que XP zero não conta como dia feito.
 */
const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) console.warn('[tests/db] Postgres indisponível — dias com atividade PULADO.')

describe.skipIf(!testDatabaseUrl)('dias com atividade (SQL real)', () => {
  let conn: DbConnection
  let repo: DrizzleGamificationRepository
  const userId = randomUUID()
  const otherId = randomUUID()

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    await conn.sql.unsafe('create table if not exists members.xp_events (user_id uuid not null)')
    for (const column of [
      'id uuid',
      "audience text not null default 'kids'",
      "source_type text not null default 'lesson_complete'",
      'source_id uuid',
      'amount integer not null default 0',
      'created_at timestamptz not null default now()',
    ]) {
      await conn.sql.unsafe(`alter table members.xp_events add column if not exists ${column}`)
    }
    repo = new DrizzleGamificationRepository(conn.db)
  })

  afterAll(async () => {
    if (conn) {
      await conn.sql`delete from members.xp_events where user_id in (${userId}, ${otherId})`
      await conn.close()
    }
  })

  test('dias de São Paulo, sem repetir, só com XP e só do perfil e do público pedidos', async () => {
    const rows: [string, string, number, string][] = [
      [userId, 'kids', 10, '2026-12-09T01:30:00Z'], // ainda dia 8 em São Paulo
      [userId, 'kids', 10, '2026-12-09T15:00:00Z'],
      [userId, 'kids', 10, '2026-12-09T20:00:00Z'],
      [userId, 'kids', 0, '2026-12-10T15:00:00Z'],
      [userId, 'adult', 10, '2026-12-11T15:00:00Z'],
      [userId, 'kids', 10, '2026-12-06T15:00:00Z'], // semana anterior
      [otherId, 'kids', 10, '2026-12-12T15:00:00Z'],
    ]
    for (const [user, audience, amount, at] of rows)
      await conn.sql`
        insert into members.xp_events (id, user_id, audience, source_type, source_id, amount, created_at)
        values (${randomUUID()}, ${user}, ${audience}, 'lesson_complete', ${randomUUID()}, ${amount}, ${at})`

    expect(await repo.listActivityDates(userId, 'kids', '2026-12-07', '2026-12-13')).toEqual([
      '2026-12-08',
      '2026-12-09',
    ])
    // O XP de hoje (meta do dia do Inventor) usa o mesmo dia civil: a 01:30 UTC fica no dia 8.
    expect(await repo.sumXpOnDate(userId, 'kids', '2026-12-09')).toBe(20)
    expect(await repo.sumXpOnDate(userId, 'kids', '2026-12-08')).toBe(10)
    expect(await repo.sumXpOnDate(userId, 'kids', '2026-12-10')).toBe(0)
    expect(await repo.sumXpOnDate(userId, 'adult', '2026-12-11')).toBe(10)
  })
})
