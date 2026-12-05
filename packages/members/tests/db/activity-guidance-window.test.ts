import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** Real Members HTTP/PG and grants; only the Auth upstream is the explicitly labelled harness double. */
describe.skipIf(!accessRightsDatabaseUrl)('FAM76/77: original guardian suggestion window', () => {
  let h: ActivityPlayerHarness
  let published: Awaited<ReturnType<ActivityPlayerHarness['authoring']['publishedLibrary']>>
  beforeAll(async () => {
    h = await openActivityPlayerHarness()
    published = await h.authoring.publishedLibrary()
  }, 120_000)
  afterAll(async () => h?.close(), 30_000)

  async function family() {
    const kid = h.child()
    const parent = h.parentOf(kid)
    await h.grantLibrary(published.library.id, kid.profileId)
    const path = `/members/parents/children/${kid.profileId}/activity-suggestions`
    return { kid, parent, path }
  }
  async function waitFor(condition: () => Promise<boolean>) {
    const end = Date.now() + 2500
    do {
      if (await condition()) return
      await Bun.sleep(5)
    } while (Date.now() < end)
    throw new Error('Exact PostgreSQL lock witness absent')
  }

  test('list rejects an expired JWT and the revoked guardian; a current guardian still sees progress', async () => {
    const { kid, parent, path } = await family()
    expect(
      (
        await h.call(h.parentHeaders(parent), 'POST', path, {
          operationId: randomUUID(),
          revisionId: published.activity.revision.id,
        })
      ).status,
    ).toBe(200)
    const expired = {
      ...h.parentHeaders(parent),
      'x-auth-session-expires-at': new Date(h.now().getTime() - 1).toISOString(),
    }
    const refused = await h.call(expired, 'GET', path)
    expect(refused.status).toBe(503)
    expect(refused.body.suggestions).toBeUndefined()
    h.state.guardians.get(parent.userId)?.delete(kid.profileId)
    expect((await h.call(h.parentHeaders(parent), 'GET', path)).status).toBe(404)
    h.state.guardians.get(parent.userId)?.add(kid.profileId)
    const fresh = await h.call(h.parentHeaders(parent), 'GET', path)
    expect(fresh.status).toBe(200)
    expect(fresh.body.suggestions).toHaveLength(1)
  })

  test('list guards the same original lease after a witnessed SQL lock wait', async () => {
    const { parent, path } = await family()
    expect(
      (
        await h.call(h.parentHeaders(parent), 'POST', path, {
          operationId: randomUUID(),
          revisionId: published.activity.revision.id,
        })
      ).status,
    ).toBe(200)
    const sql = h.database.connection.sql
    const blocker = await sql.reserve()
    const at = h.now()
    let pending: ReturnType<typeof h.call> | undefined
    try {
      await blocker.unsafe('begin')
      await blocker.unsafe('lock table members.activity_suggestions in access exclusive mode')
      pending = h.call(h.parentHeaders(parent), 'GET', path)
      await waitFor(async () => {
        const [row] =
          await sql`select exists(select 1 from pg_locks where relation='members.activity_suggestions'::regclass and not granted) as waiting`
        return row?.waiting === true
      })
      h.setNow(new Date(at.getTime() + 2500))
      await blocker.unsafe('commit')
      const response = await pending
      expect(response.status).toBe(503)
      expect(response.body.suggestions).toBeUndefined()
    } finally {
      await blocker.unsafe('rollback')
      blocker.release()
      await pending?.catch(() => {})
      h.setNow(at)
    }
  })

  for (const operation of ['create', 'withdraw'] as const) {
    test(`${operation}: a deferred phase after the last write rolls back suggestion and ledger on original expiry`, async () => {
      const { parent, path } = await family()
      const sql = h.database.connection.sql
      let target = path
      if (operation === 'withdraw') {
        const response = await h.call(h.parentHeaders(parent), 'POST', path, {
          operationId: randomUUID(),
          revisionId: published.activity.revision.id,
        })
        expect(response.status).toBe(200)
        if (typeof response.body.suggestionId !== 'string')
          throw new Error('Fixture suggestion absent')
        target = `${path}/${response.body.suggestionId}/withdraw`
      }
      const gate = await sql.reserve()
      const key = Math.floor(Math.random() * 100000000) + 400000000
      const at = h.now()
      const operationId = randomUUID()
      let pending: ReturnType<typeof h.call> | undefined
      try {
        await sql.unsafe(
          `create function members.fam77_after_guard() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(${key}); return new; end $$`,
        )
        await sql.unsafe(
          `create constraint trigger zz_fam77_after_guard after ${operation === 'create' ? 'insert' : 'update'} on members.activity_suggestions deferrable initially deferred for each row execute function members.fam77_after_guard()`,
        )
        await gate.unsafe('begin')
        await gate`select pg_advisory_xact_lock(${key})`
        pending = h.call(h.parentHeaders(parent), 'POST', target, {
          operationId,
          ...(operation === 'create' ? { revisionId: published.activity.revision.id } : {}),
        })
        await waitFor(async () => {
          const [row] =
            await sql`select exists(select 1 from pg_locks where locktype='advisory' and classid=0 and objid=${key} and objsubid=1 and not granted) as waiting`
          return row?.waiting === true
        })
        h.setNow(new Date(at.getTime() + 2500))
        await gate.unsafe('commit')
        expect((await pending).status).toBe(503)
        const [ledger] =
          await sql`select count(*)::int as n from members.activity_attempt_operations where operation_id=${operationId}::uuid`
        expect(ledger?.n).toBe(0)
        if (operation === 'create') {
          const [rows] =
            await sql`select count(*)::int as n from members.activity_suggestions where operation_id=${operationId}::uuid`
          expect(rows?.n).toBe(0)
        } else {
          const [rows] =
            await sql`select state,withdrawn_at,withdrawn_by_account_id from members.activity_suggestions where suggested_by_account_id=${parent.userId}::uuid`
          expect(rows).toMatchObject({
            state: 'open',
            withdrawn_at: null,
            withdrawn_by_account_id: null,
          })
        }
      } finally {
        await gate.unsafe('rollback')
        gate.release()
        await pending?.catch(() => {})
        h.setNow(at)
        await sql.unsafe(
          'drop trigger if exists zz_fam77_after_guard on members.activity_suggestions',
        )
        await sql.unsafe('drop function if exists members.fam77_after_guard()')
      }
    })
  }
})
