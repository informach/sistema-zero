import { expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleUsageTimeRepository } from '../../src/infrastructure/persistence/drizzle/usage-time.repository'
import { prepareTestDatabase } from './test-database'

/**
 * Tempo de uso (migration 0178). O que só o Postgres prova: o relógio por perfil é a trava (dois
 * batimentos ao mesmo tempo não contam em dobro), a soma por dia cruza a meia-noite de São Paulo,
 * o teto de 86400 por dia e o CHECK de segundos.
 */
const url = await prepareTestDatabase()

// Esta bateria usa apenas o schema do relógio. A primeira gravação com a identidade real
// e duas réplicas é coberta em usage-time-identity.test.ts, com todas as migrations.
async function prepareClock(
  conn: ReturnType<typeof createDbConnection>,
  id: string,
  account: string,
) {
  await conn.sql`insert into members.usage_time_clocks(user_id, account_id, updated_at)
    values (${id}, ${account}, now())`
}

test.skipIf(!url)('usage_time: soma por dia, um relógio por perfil e o teto do dia', async () => {
  if (!url) throw new Error('Test database unavailable')
  const conn = createDbConnection(url)
  const profile = randomUUID()
  const account = randomUUID()
  try {
    const [table] = await conn.sql`select to_regclass('members.usage_time_days') as name`
    if (!table?.name) {
      const ddl = await Bun.file(
        new URL(
          '../../src/infrastructure/persistence/drizzle/migrations/0178_usage_time.sql',
          import.meta.url,
        ),
      ).text()
      await conn.sql.unsafe(ddl.replaceAll('--> statement-breakpoint', ''))
    }
    const repo = new DrizzleUsageTimeRepository(conn.db)
    await prepareClock(conn, profile, account)
    const base = new Date('2026-11-29T02:59:40.000Z') // 23:59:40 do dia 28 em São Paulo

    expect(
      await repo.beat({
        userId: profile,
        accountId: account,
        now: base,
        action: 'beat',
        tabId: 'aba-1',
      }),
    ).toBe(0)
    // 15 s depois (23:59:55, ainda dia 28): conta os 15 s.
    const after = new Date(base.getTime() + 15_000)
    expect(
      await repo.beat({
        userId: profile,
        accountId: account,
        now: after,
        action: 'beat',
        tabId: 'aba-1',
      }),
    ).toBe(15)
    expect(await repo.secondsOn(profile, '2026-11-28')).toBe(15)

    // Cruza a meia-noite: 23:59:55 + 15 s = 00:00:10 do dia 29.
    const cross = new Date(after.getTime() + 15_000)
    expect(
      await repo.beat({
        userId: profile,
        accountId: account,
        now: cross,
        action: 'beat',
        tabId: 'aba-1',
      }),
    ).toBe(10)
    expect(await repo.secondsOn(profile, '2026-11-28')).toBe(20)

    // Dois batimentos simultâneos (duas abas): a trava faz o segundo contar só o que sobrou.
    const replica = new DrizzleUsageTimeRepository(conn.db)
    const both = new Date(cross.getTime() + 15_000)
    await Promise.all([
      replica.beat({
        userId: profile,
        accountId: account,
        now: both,
        action: 'beat',
        tabId: 'aba-1',
      }),
      repo.beat({ userId: profile, accountId: account, now: both, action: 'beat', tabId: 'aba-1' }),
    ])
    expect(await repo.secondsOn(profile, '2026-11-29')).toBe(25)

    expect(await repo.days(profile, '2026-11-22', '2026-11-29')).toEqual([
      { day: '2026-11-28', seconds: 20 },
      { day: '2026-11-29', seconds: 25 },
    ])

    // A pausa de outra aba (a aba-1 bateu por último e está em uso) não para o relógio.
    await repo.beat({
      userId: profile,
      accountId: account,
      now: new Date(both.getTime() + 2_000),
      action: 'pause',
      tabId: 'aba-2',
    })
    const [relogio] = await conn.sql<{ last_beat_at: Date | null; last_tab_id: string | null }[]>`
      select last_beat_at, last_tab_id from members.usage_time_clocks where user_id = ${profile}`
    expect(relogio?.last_tab_id).toBe('aba-1')
    expect(relogio?.last_beat_at === null).toBe(false)

    // O teto do dia: a soma nunca passa de 86400.
    await conn.sql`update members.usage_time_days set seconds = 86395 where user_id = ${profile} and day = '2026-11-29'`
    const more = new Date(both.getTime() + 15_000)
    expect(
      await repo.beat({
        userId: profile,
        accountId: account,
        now: more,
        action: 'beat',
        tabId: 'aba-1',
      }),
    ).toBe(86_400)

    let rejected = false
    try {
      await conn.sql`update members.usage_time_days set seconds = 90000 where user_id = ${profile}`
    } catch {
      rejected = true
    }
    expect(rejected).toBe(true)
  } finally {
    await conn.sql`delete from members.usage_time_days where user_id = ${profile}`
    await conn.sql`delete from members.usage_time_clocks where user_id = ${profile}`
    await conn.sql.end()
  }
})

test.skipIf(!url)(
  'aberturas simultâneas não duplicam o tempo, e pausas repetidas não regravam o relógio',
  async () => {
    if (!url) throw new Error('Test database unavailable')
    const conn = createDbConnection(url)
    const userId = randomUUID()
    const accountId = randomUUID()
    const repo = new DrizzleUsageTimeRepository(conn.db)
    const beat = (ms: number, action: 'beat' | 'pause', tabId = 'tab', instance = repo) =>
      instance.beat({
        userId,
        accountId,
        action,
        tabId,
        now: new Date(Date.parse('2026-12-12T16:00:00Z') + ms),
      })
    const revision = async () => {
      const [row] =
        await conn.sql`select xmin::text || '/' || xmax::text as rev from members.usage_time_clocks where user_id = ${userId}`
      return row?.rev
    }
    try {
      await prepareClock(conn, userId, accountId)
      expect(
        await Promise.all([
          beat(0, 'beat'),
          beat(0, 'beat', 'tab', new DrizzleUsageTimeRepository(conn.db)),
        ]),
      ).toEqual([0, 0])
      const first = await revision()
      expect(first).toBeDefined()
      expect(await beat(500, 'beat')).toBe(0)
      expect(await revision()).toBe(first)
      expect(await beat(800, 'beat', 'aba2')).toBe(0)
      expect(await revision()).not.toBe(first)
      expect(await beat(2200, 'pause')).toBe(2)
      expect(await beat(3010, 'pause', 'aba2')).toBe(3)
      const paused = await revision()
      expect(await beat(7000, 'pause', 'aba2')).toBe(3)
      expect(await revision()).toBe(paused)
      expect(await beat(8800, 'beat')).toBe(3)
      // Réplicas independentes disputam a mesma parcela já com o relógio em curso.
      const concurrent = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          beat(12800, 'beat', `aba${i}`, new DrizzleUsageTimeRepository(conn.db)),
        ),
      )
      expect(concurrent).toEqual(Array(8).fill(7))
      expect(await repo.secondsOn(userId, '2026-12-12')).toBe(7)
    } finally {
      await conn.sql`delete from members.usage_time_days where user_id = ${userId}`
      await conn.sql`delete from members.usage_time_clocks where user_id = ${userId}`
      await conn.sql.end()
    }
  },
)

test.skipIf(!url)(
  'abas concorrentes preservam cada saldo e agrupam somente a fila do próprio perfil',
  async () => {
    if (!url) throw new Error('Test database unavailable')
    const conn = createDbConnection(url)
    const accountId = randomUUID()
    const userId = randomUUID()
    const other = randomUUID()
    const repo = new DrizzleUsageTimeRepository(conn.db)
    const transaction = spyOn(conn.db, 'transaction')
    const beat = (s: number, action: 'beat' | 'pause', tabId: string, id = userId) =>
      repo.beat({
        userId: id,
        accountId,
        tabId,
        action,
        now: new Date(Date.parse('2026-11-29T02:59:57Z') + 1000 * s),
      })
    try {
      await prepareClock(conn, userId, accountId)
      await prepareClock(conn, other, accountId)
      const responses = [
        beat(0, 'beat', 'a'),
        beat(1, 'beat', 'b'),
        beat(2, 'pause', 'a'),
        beat(3, 'beat', 'b'),
        beat(5, 'pause', 'b'),
        beat(8, 'beat', 'a'),
        beat(10, 'beat', 'b'),
        beat(10, 'beat', 'b', other),
      ]
      // O primeiro de cada perfil sai na hora, os demais não disputam conexões.
      expect(transaction).toHaveBeenCalledTimes(2)
      expect(await Promise.all(responses)).toEqual([0, 1, 2, 0, 2, 2, 4, 0])
      expect(transaction).toHaveBeenCalledTimes(3)
      expect(await repo.secondsOn(userId, '2026-11-28')).toBe(3)
      expect(await repo.secondsOn(userId, '2026-11-29')).toBe(4)
      expect(await repo.secondsOn(other, '2026-11-29')).toBe(0)
      transaction.mockRejectedValueOnce(new Error('falha no commit'))
      await expect(beat(11, 'pause', 'b')).rejects.toThrow('falha no commit')
      expect(await beat(13, 'beat', 'b')).toBe(7)
      expect(transaction).toHaveBeenCalledTimes(5)
      await conn.sql`update members.usage_time_days set seconds = 86396 where user_id = ${userId} and day = '2026-11-29'`
      expect(
        await Promise.all([
          beat(13, 'beat', 'b'),
          beat(14, 'beat', 'b'),
          beat(15, 'beat', 'b'),
          beat(20, 'beat', 'b'),
        ]),
      ).toEqual([86396, 86397, 86398, 86400])
      expect(await repo.secondsOn(userId, '2026-11-29')).toBe(86400)
    } finally {
      transaction.mockRestore()
      await conn.sql`delete from members.usage_time_days where user_id in (${userId}, ${other})`
      await conn.sql`delete from members.usage_time_clocks where user_id in (${userId}, ${other})`
      await conn.sql.end()
    }
  },
)
