import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql as statement } from 'drizzle-orm'
import {
  DrizzleActivityLibraryRepository,
  lockPublishableActivityLibraries,
} from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { activities } from '../../src/infrastructure/persistence/drizzle/schema'
import { publishedScholarshipLibrary } from '../support/published-scholarship-library'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** Locks reais, retirada pelo workflow editorial e banco GUID descartável; sem relógio/sleep de corrida. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-09: disponibilidade da biblioteca durante a entrega',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const clock = () => new Date('2027-01-10T15:00:00.000Z')
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    async function blockedBy(pid: number) {
      const [row] = await database.connection.sql<{ blocked: boolean }[]>`
      select exists(select 1 from pg_stat_activity
        where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
      return row?.blocked === true
    }

    async function until(condition: () => Promise<boolean>) {
      const deadline = performance.now() + 3_000
      while (performance.now() < deadline) {
        if (await condition()) return
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      throw new Error('A operação não alcançou a barreira PostgreSQL esperada.')
    }

    async function fixture() {
      const { db } = database.connection
      const library = await publishedScholarshipLibrary(db, clock)
      const [activity] = await db
        .select()
        .from(activities)
        .where(eq(activities.libraryId, library.id))
      if (!activity?.currentRevisionId) throw new Error('Fixture sem revisão vigente.')
      const command = {
        requestId: randomUUID(),
        revisionId: activity.currentRevisionId,
        expectedCurrentRevisionId: activity.currentRevisionId,
        reason: 'safety' as const,
        impact: 'Retirada da única atividade para correção de segurança.',
        replacementRevisionId: null,
      }
      const repo = new DrizzleActivityLibraryRepository(db, clock)
      return { library, withdraw: () => repo.withdraw(randomUUID(), command) }
    }

    test('retirada em voo termina antes da concessão; nova instrução observa acervo sem atividade', async () => {
      const { db, sql } = database.connection
      const { library, withdraw } = await fixture()
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const gate = sql.begin(async (tx) => {
        const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!session) throw new Error('Conexão da barreira ausente.')
        await tx`lock table members.activity_revision_withdrawals in access exclusive mode`
        held.resolve(session.pid)
        await release.promise
      })
      const gatePid = await held.promise
      const withdrawing = withdraw()
      const withdrawalObserved = withdrawing.then(
        () => {},
        () => {},
      )
      let delivery: Promise<ReadonlySet<string>> | undefined
      try {
        // withdraw já segura SHARE da biblioteca e UPDATE da atividade ao chegar a este SELECT.
        await until(() => blockedBy(gatePid))
        const started = Promise.withResolvers<number>()
        let delivered = false
        delivery = db.transaction(async (tx) => {
          const result = await tx.execute<{ pid: number }>(
            statement`select pg_backend_pid() as pid`,
          )
          const session = result[0]
          if (!session) throw new Error('Conexão da entrega ausente.')
          started.resolve(session.pid)
          const eligible = await lockPublishableActivityLibraries(tx, [library.id])
          delivered = true
          return eligible
        })
        const deliveryObserved = delivery.then(
          () => {},
          () => {
            delivered = true
          },
        )
        const deliveryPid = await started.promise
        await until(async () => {
          if (delivered) return true
          const [row] = await sql<
            { blocked: boolean }[]
          >`select cardinality(pg_blocking_pids(${deliveryPid}))>0 as blocked`
          return row?.blocked === true
        })
        release.resolve()
        await gate
        await withdrawing
        expect((await delivery).has(library.id)).toBe(false)
        await deliveryObserved
      } finally {
        release.resolve()
        await Promise.allSettled([gate, withdrawalObserved, ...(delivery ? [delivery] : [])])
      }
    }, 15_000)

    test('entrega em voo segura a biblioteca até o commit antes da retirada real', async () => {
      const { db } = database.connection
      const { library, withdraw } = await fixture()
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const delivery = db.transaction(async (tx) => {
        const result = await tx.execute<{ pid: number }>(statement`select pg_backend_pid() as pid`)
        if (!result[0]) throw new Error('Conexão da entrega ausente.')
        const eligible = await lockPublishableActivityLibraries(tx, [library.id])
        held.resolve(result[0].pid)
        await release.promise
        return eligible
      })
      const deliveryPid = await held.promise
      let finished = false
      const withdrawing = withdraw()
      const withdrawalObserved = withdrawing.then(
        () => {
          finished = true
        },
        () => {
          finished = true
        },
      )
      try {
        await until(async () => finished || (await blockedBy(deliveryPid)))
        expect(finished).toBe(false)
        release.resolve()
        expect((await delivery).has(library.id)).toBe(true)
        await withdrawing
      } finally {
        release.resolve()
        await Promise.allSettled([delivery, withdrawalObserved])
      }
    }, 15_000)
  },
)
