import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import {
  AiAdminAuthorityUnavailableError,
  type AiAdminOperation,
  CurrentAiAdminAuthority,
} from '../src/domain/current-admin-authority'
import { creditPeriod } from '../src/domain/period'
import type { ReserveInput, SettleInput } from '../src/domain/ports'
import { defaultSettings } from '../src/domain/settings'
import { AiSettingsConflictError } from '../src/domain/settings-conflict'
import {
  DrizzleCallLedger,
  DrizzlePauseStore,
  DrizzleSettingsStore,
} from '../src/infrastructure/persistence/drizzle/repositories'
import { calls, settings as settingsTable } from '../src/infrastructure/persistence/drizzle/schema'
import { baseEnv, QA_ADMIN_ID, QA_SID, qaAuthority } from './fakes'
import { aiTestDatabaseUrl, openAiDatabase } from './owned-database'

describe.skipIf(!aiTestDatabaseUrl)('AI durable monetary ledger on an owned PG database', () => {
  let fixture: Awaited<ReturnType<typeof openAiDatabase>>, ledger: DrizzleCallLedger
  beforeAll(async () => {
    fixture = await openAiDatabase()
    ledger = new DrizzleCallLedger(fixture.db)
  }, 30_000)
  afterAll(async () => {
    await fixture?.close()
  }, 15_000)
  beforeEach(async () => {
    await fixture.db.delete(calls)
    await fixture.db.delete(settingsTable)
  })
  const input = (estimateMicroUsd = 10, limitMicroUsd: number | null = 100): ReserveInput => {
    const { start, end } = creditPeriod(new Date(), 1)
    return {
      use: 'marketing',
      consumer: 'qa-owner',
      funding: 'platform',
      provider: 'openai',
      model: 'gpt-4.1',
      estimateMicroUsd,
      limitMicroUsd,
      periodStart: start,
      periodEnd: end,
      expiresAt: new Date(Date.now() + 60_000),
    }
  }
  async function reserved(estimate = 10) {
    const r = await ledger.reserve(input(estimate))
    if (!r.reserved) throw new Error('Missing reservation')
    return r.callId
  }
  const settlement = (callId: string, actualMicroUsd = 60): SettleInput => ({
    callId,
    status: 'confirmed',
    actualMicroUsd,
    estimated: false,
    inputTokens: 1,
    outputTokens: 1,
    generationId: null,
    reason: null,
    durationMs: 1,
  })
  test('concurrent first reservations cannot exceed one provider budget', async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => ledger.reserve(input(10, 50))),
    )
    expect(results.filter((r) => r.reserved)).toHaveLength(5)
    expect(
      (await ledger.totals('openai', input().periodStart, input().periodEnd)).reservedMicroUsd,
    ).toBe(50)
  })
  test('settlement replay is exact and a conflicting rejection cannot erase confirmed spending', async () => {
    const id = await reserved(),
      command = settlement(id)
    await ledger.settle(command)
    await ledger.settle(command)
    await expect(
      ledger.settle({ ...command, status: 'rejected', actualMicroUsd: 0 }),
    ).rejects.toThrow()
    expect(
      (await ledger.totals('openai', input().periodStart, input().periodEnd)).confirmedMicroUsd,
    ).toBe(60)
  })
  test('a fractional or negative reservation is rejected before allocating budget', async () => {
    await expect(ledger.reserve(input(-50))).rejects.toThrow()
    await expect(ledger.reserve(input(0.1))).rejects.toThrow()
    expect(await fixture.db.select().from(calls)).toHaveLength(0)
  })
  test('the ledger stores the reported real cost above1000USD exactly instead of truncating it', async () => {
    const id = await reserved()
    await ledger.settle(settlement(id, 1_000_000_001))
    const [row] = await fixture.db.select().from(calls).where(eq(calls.id, id))
    expect(row?.actualMicroUsd).toBe(1_000_000_001)
  })
  test('an expired reservation is shown as uncertain before another request arrives', async () => {
    const id = await reserved(30)
    await fixture.db
      .update(calls)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(calls.id, id))
    const total = await ledger.totals('openai', input().periodStart, input().periodEnd)
    expect(total.uncertainMicroUsd).toBe(30)
    expect(total.reservedMicroUsd).toBe(0)
  })
  test('an unknown settled cost cannot become confirmed zero', async () => {
    const id = await reserved(30)
    await expect(ledger.settle({ ...settlement(id), actualMicroUsd: null })).rejects.toThrow()
    expect((await fixture.db.select().from(calls).where(eq(calls.id, id)))[0]?.status).toBe(
      'reserved',
    )
  })
  test('a stale provider period cannot create a reservation outside that period', async () => {
    const command = input()
    command.periodEnd = new Date(Date.now() - 1)
    await ledger.reserve(command)
    expect(await fixture.db.select().from(calls)).toHaveLength(0)
  })
  test('rollback of the insert leaves no spending or reservation behind', async () => {
    await fixture.sql.unsafe(
      `create function ai.qa_reject() returns trigger language plpgsql as $$begin raise exception 'QA rollback';end$$;create trigger qa_reject before insert on ai.calls for each row execute function ai.qa_reject()`,
    )
    try {
      await expect(ledger.reserve(input())).rejects.toThrow()
      expect(await fixture.db.select().from(calls)).toHaveLength(0)
    } finally {
      await fixture.sql.unsafe('drop trigger qa_reject on ai.calls;drop function ai.qa_reject()')
    }
  })
  test('one of20 simultaneous admin saves wins the exact settings version', async () => {
    const store = new DrizzleSettingsStore(fixture.db),
      document = defaultSettings(baseEnv())
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, async () =>
        store.write(
          document,
          QA_ADMIN_ID,
          0,
          await qaAuthority('settings_write', { settings: document, expectedVersion: 0 }),
        ),
      ),
    )
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(
      results.filter((r) => r.status === 'rejected' && r.reason instanceof AiSettingsConflictError),
    ).toHaveLength(19)
    expect((await store.read())?.version).toBe(1)
    document.providers.openai.enabled = false
    expect(
      (
        await store.write(
          document,
          QA_ADMIN_ID,
          1,
          await qaAuthority('settings_write', { settings: document, expectedVersion: 1 }),
        )
      ).version,
    ).toBe(2)
    const stale = defaultSettings(baseEnv())
    await expect(
      store.write(
        stale,
        QA_ADMIN_ID,
        1,
        await qaAuthority('settings_write', { settings: stale, expectedVersion: 1 }),
      ),
    ).rejects.toThrow()
    expect((await store.read())?.document.providers?.openai.enabled).toBe(false)
  })
  test('breakdown uses each provider own complete half-open period', async () => {
    const id = await reserved()
    await ledger.settle(settlement(id, 60))
    const stamp = new Date('2026-12-10T03:00:00Z')
    await fixture.db.update(calls).set({ createdAt: stamp }).where(eq(calls.id, id))
    const rows = await ledger.byUse([
      { provider: 'openai', start: stamp, end: new Date('2027-01-10T03:00:00Z') },
      {
        provider: 'anthropic',
        start: new Date('2026-11-28T03:00:00Z'),
        end: new Date('2026-12-28T03:00:00Z'),
      },
    ])
    expect(rows.map((r) => r.spentMicroUsd)).toEqual([60])
    await fixture.db
      .update(calls)
      .set({ createdAt: new Date(stamp.getTime() - 1) })
      .where(eq(calls.id, id))
    expect(
      await ledger.byUse([
        { provider: 'openai', start: stamp, end: new Date('2027-01-10T03:00:00Z') },
        {
          provider: 'anthropic',
          start: new Date('2026-11-28T03:00:00Z'),
          end: new Date('2026-12-28T03:00:00Z'),
        },
      ]),
    ).toHaveLength(0)
  })
  test('settlement shares the provider lock with a waiting new reservation', async () => {
    const id = await reserved(20),
      held = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    const locker = fixture.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext('ai-provider:openai'))`
      const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!row) throw new Error('Missing owner')
      held.resolve(row.pid)
      await release.promise
    })
    void locker.catch(held.reject)
    const pid = await held.promise
    const settling = ledger.settle(settlement(id, 60))
    void settling.catch(() => {})
    let next: Promise<Awaited<ReturnType<DrizzleCallLedger['reserve']>>> | undefined
    try {
      const deadline = performance.now() + 1500
      let witnessed = false
      while (performance.now() < deadline) {
        const [row] = await fixture.sql<
          { blocked: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
        if (row?.blocked) {
          witnessed = true
          break
        }
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      expect(witnessed).toBe(true)
      next = ledger.reserve(input(60, 100))
      void next.catch(() => {})
      release.resolve()
      await locker
      await settling
      expect((await next).reserved).toBe(false)
    } finally {
      release.resolve()
      await Promise.allSettled([locker, settling, ...(next ? [next] : [])])
    }
  })
  test('unpriced historical uncertainty blocks a monthly limit and is counted on the spend page', async () => {
    const legacy = await ledger.reserve(input(0, null))
    if (!legacy.reserved) throw new Error('Missing unlimited historical call')
    await ledger.settle({
      ...settlement(legacy.callId),
      status: 'uncertain',
      actualMicroUsd: null,
      reason: 'timeout',
    })
    expect((await ledger.reserve(input(10, 100))).reserved).toBe(false)
    const total = await ledger.totals('openai', input().periodStart, input().periodEnd)
    expect(total.unknownCostCalls).toBe(1)
    expect(total.uncertainMicroUsd).toBe(0)
    const rows = await ledger.byUse([
      { provider: 'openai', start: input().periodStart, end: input().periodEnd },
    ])
    expect(rows).toHaveLength(1)
  })
  test('a late factual ACK resolves an automatically expired reservation without reopening a terminal outcome', async () => {
    const id = await reserved(30)
    await fixture.db
      .update(calls)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(calls.id, id))
    expect((await ledger.reserve(input(10, 100))).reserved).toBe(true)
    expect((await fixture.db.select().from(calls).where(eq(calls.id, id)))[0]?.status).toBe(
      'uncertain',
    )
    const command = settlement(id, 60)
    await ledger.settle(command)
    await ledger.settle(command)
    expect(
      (await ledger.totals('openai', input().periodStart, input().periodEnd)).confirmedMicroUsd,
    ).toBe(60)
    expect((await ledger.reserve(input(40, 100))).reserved).toBe(false)
  })
  test('a late shorter cooldown cannot undo an already stored longer provider pause', async () => {
    const pauses = new DrizzlePauseStore(fixture.db),
      now = new Date(),
      until = new Date(now.getTime() + 1800000)
    await pauses.pause({ provider: 'openai', reason: 'quota', until })
    await pauses.pause({
      provider: 'openai',
      reason: 'auth',
      until: new Date(now.getTime() + 60000),
    })
    expect((await pauses.active(now)).find((row) => row.provider === 'openai')).toEqual({
      provider: 'openai',
      reason: 'quota',
      until,
    })
  })
  async function hold(lockSql: string) {
    const reached = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    const tx = fixture.sql.begin(async (sql) => {
      await sql.unsafe(lockSql)
      const [row] = await sql<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!row) throw new Error('Lock owner missing')
      reached.resolve(row.pid)
      await release.promise
    })
    void tx.catch(reached.reject)
    return {
      pid: await reached.promise,
      async close() {
        release.resolve()
        await tx
      },
    }
  }
  async function witness(pid: number) {
    const deadline = performance.now() + 650
    while (performance.now() < deadline) {
      const [row] = await fixture.sql<
        { blocked: boolean }[]
      >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
      if (row?.blocked) return true
      await new Promise<void>((resolve) => setImmediate(resolve))
    }
    return false
  }
  function shortAuthority(operation: AiAdminOperation, command: unknown) {
    return CurrentAiAdminAuthority.capture({
      actor: {
        userId: QA_ADMIN_ID,
        sessionId: QA_SID,
        sessionExpiresAt: new Date(Date.now() + 1000).toISOString(),
      },
      operation,
      command,
      read: async (request) => {
        const at = Date.now()
        return {
          state: 'resolved',
          request,
          accountId: QA_ADMIN_ID,
          role: 'admin',
          userVersion: 1,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
        }
      },
    })
  }
  test('a blocked administrative SQL read uses the original current-session deadline', async () => {
    const store = new DrizzleSettingsStore(fixture.db),
      lock = await hold('lock table ai.settings in access exclusive mode')
    try {
      const authority = await shortAuthority('settings_read', {})
      const pending = store.read(authority).then(
        () => null,
        (error: unknown) => error,
      )
      expect(await witness(lock.pid)).toBe(true)
      expect(await pending).toBeInstanceOf(AiAdminAuthorityUnavailableError)
    } finally {
      await lock.close()
    }
  }, 5000)
  test('a deferred constraint after INSERT cannot commit a configuration past the original authority', async () => {
    const store = new DrizzleSettingsStore(fixture.db),
      document = defaultSettings(baseEnv())
    await store.write(
      document,
      QA_ADMIN_ID,
      0,
      await qaAuthority('settings_write', { settings: document, expectedVersion: 0 }),
    )
    await fixture.sql.unsafe(
      `create function ai.qa_admin_deferred() returns trigger language plpgsql as $$begin perform pg_advisory_xact_lock(73251487);return new;end$$;create constraint trigger zz_ai_review_after_guard after update on ai.settings deferrable initially deferred for each row execute function ai.qa_admin_deferred()`,
    )
    const lock = await hold('select pg_advisory_xact_lock(73251487)')
    try {
      const changed = structuredClone(document)
      changed.providers.openai.enabled = false
      const authority = await shortAuthority('settings_write', {
        settings: changed,
        expectedVersion: 1,
      })
      const pending = store.write(changed, QA_ADMIN_ID, 1, authority).then(
        () => null,
        (error: unknown) => error,
      )
      expect(await witness(lock.pid)).toBe(true)
      expect(await pending).toBeInstanceOf(AiAdminAuthorityUnavailableError)
    } finally {
      await lock.close()
      await fixture.sql.unsafe(
        'drop trigger zz_ai_review_after_guard on ai.settings;drop function ai.qa_admin_deferred()',
      )
    }
    const row = await store.read() // Test observation of rollback; no caller response is produced.
    expect(row?.version).toBe(1)
    expect(row?.document.providers?.openai.enabled).toBe(true)
  }, 5000)
})
