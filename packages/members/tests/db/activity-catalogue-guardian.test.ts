import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import type { PgTransactionConfig } from 'drizzle-orm/pg-core'
import { CurrentActivityGuardian } from '../../src/domain/activity-attempts/activity-guardian-context'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import { DrizzleActivityCatalogueReader } from '../../src/infrastructure/persistence/drizzle/activity-catalogue.reader'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Real PG/query/HTTP, with the existing declared Auth fixture. No fabricated child operation. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM-18: catalogue retains guardian purpose and original window',
  () => {
    let h: ActivityPlayerHarness
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      await h.authoring.publishedLibrary()
    }, 120_000)
    afterAll(async () => {
      await h?.close()
    }, 30_000)

    test('real SELECT lock timeout remains PARENT_AUTHORITY_UNAVAILABLE without SQL leakage', async () => {
      const first = h.child(),
        second = h.child(),
        parent = h.parentOf(first, second)
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('Missing lock connection')
        await tx`lock table members.activity_libraries in access exclusive mode`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise
      const pending = h.call(
        {
          ...h.parentHeaders(parent),
          'x-auth-session-expires-at': new Date(h.now().getTime() + 800).toISOString(),
        },
        'GET',
        `/members/parents/shared-learning-options?profileIds=${first.profileId},${second.profileId}`,
      )
      try {
        const deadline = performance.now() + 3000
        let observed = false
        while (performance.now() < deadline) {
          const [row] = await h.database.connection.sql<
            { blocked: boolean }[]
          >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
          if (row?.blocked) {
            observed = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(observed).toBe(true)
        // Keep the harness clock unchanged: PostgreSQL itself expires the bounded SELECT.
        const response = await pending
        expect(response.status).toBe(503)
        expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
        expect(JSON.stringify(response.body).includes('activity_libraries')).toBe(false)
        expect(JSON.stringify(response.body).includes(parent.sessionId)).toBe(false)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
      }
    }, 15_000)

    test('reader refuses a valid row if original guardian window ends after TX before return', async () => {
      const at = h.now(),
        parent = h.parentOf()
      const current = new CurrentActivityGuardian(
        parent,
        new Date(at.getTime() + 60_000).toISOString(),
        h.now,
      )
      const original = h.db.transaction.bind(h.db)
      let committed = false
      const afterTransaction = async <T>(
        work: (tx: Tx) => Promise<T>,
        config?: PgTransactionConfig,
      ): Promise<T> => {
        const result = await original(work, config)
        committed = true
        h.setNow(new Date(at.getTime() + 2001))
        return result
      }
      const observer = spyOn(h.db, 'transaction').mockImplementation(afterTransaction)
      try {
        const reader = new DrizzleActivityCatalogueReader(h.db, h.now)
        const result = await reader.libraries(current, { limit: 1 }).then(
          (value) => ({ kind: 'returned' as const, value }),
          (error) => ({
            kind: 'rejected' as const,
            error: error instanceof ParentAuthorityUnavailableError ? error : null,
          }),
        )
        expect(committed).toBe(true)
        expect(result.kind).toBe('rejected')
        if (result.kind === 'rejected')
          expect(result.error instanceof ParentAuthorityUnavailableError).toBe(true)
      } finally {
        observer.mockRestore()
        h.setNow(at)
      }
    })
  },
)
