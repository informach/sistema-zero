import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleParentControlsRepository } from '../../src/infrastructure/persistence/drizzle/parent-controls.repository'
import { prepareTestDatabase } from './test-database'

/**
 * Chaves dos pais (migration 0177). O que só o Postgres prova: a primeira gravação nasce do padrão
 * com o pedido por cima; a segunda muda só as colunas pedidas; a linha de outra conta nunca é
 * tocada (`setWhere` + `returning` vazio); e o CHECK recusa limite fora da régua.
 */
const url = await prepareTestDatabase()
test.skipIf(!url)('parent_controls: grava, preserva o resto e não toca outra conta', async () => {
  if (!url) throw new Error('Test database unavailable')
  const conn = createDbConnection(url)
  const profile = randomUUID()
  const account = randomUUID()
  try {
    const [table] = await conn.sql`select to_regclass('members.parent_controls') as name`
    if (!table?.name) {
      const ddl = await Bun.file(
        new URL(
          '../../src/infrastructure/persistence/drizzle/migrations/0177_parent_controls.sql',
          import.meta.url,
        ),
      ).text()
      await conn.sql.unsafe(ddl.replaceAll('--> statement-breakpoint', ''))
    }
    await conn.sql`
      insert into members.kids_journey_earned (user_id, account_id, level, capabilities, policy_version, updated_at)
      values (${profile}, ${account}, 'noob', '[]'::jsonb, 0, now())`

    const repo = new DrizzleParentControlsRepository(conn.db)
    expect(await repo.isKidsProfileOf(profile, account)).toBe(true)
    expect(await repo.isKidsProfileOf(profile, randomUUID())).toBe(false)
    expect(await repo.get(profile)).toBeNull()

    const now = new Date('2026-11-28T12:00:00Z')
    const first = await repo.save(
      { userId: profile, accountId: account },
      { aiChat: false },
      account,
      now,
    )
    expect(first).toEqual({ ...DEFAULT_PARENT_CONTROLS, aiChat: false })

    const second = await repo.save(
      { userId: profile, accountId: account },
      { dailyLimitMinutes: 90 },
      account,
      now,
    )
    expect(second).toEqual({ ...DEFAULT_PARENT_CONTROLS, aiChat: false, dailyLimitMinutes: 90 })

    const intruder = await repo.save(
      { userId: profile, accountId: randomUUID() },
      { aiChat: true },
      account,
      now,
    )
    expect(intruder).toBeNull()
    expect((await repo.get(profile))?.aiChat).toBe(false)

    let rejected = false
    try {
      await conn.sql`update members.parent_controls set daily_limit_minutes = 61 where user_id = ${profile}`
    } catch {
      rejected = true
    }
    expect(rejected).toBe(true)
  } finally {
    await conn.sql`delete from members.parent_controls where user_id = ${profile}`
    await conn.sql`delete from members.kids_journey_earned where user_id = ${profile}`
    await conn.sql.end()
  }
})
