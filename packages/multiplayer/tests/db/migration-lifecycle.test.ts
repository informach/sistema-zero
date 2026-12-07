import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { createDisposableServices } from '../../../../scripts/multiplayer/disposable-services'
import { migrateMultiplayer } from '../../src/infrastructure/persistence/drizzle/migrate'
import { dbTest } from '../helpers/db-test'

dbTest(
  'banco vazio admite migradores concorrentes, cancelamento e reaplicação sem perder dados',
  async () => {
    const services = await createDisposableServices(),
      marker = randomUUID()
    const clients = [0, 1].map(() => postgres(services.databaseUrl, { max: 2, onnotice() {} }))
    const application = `${services.namespace}_cancel`
    const cancellable = postgres(services.databaseUrl, {
      max: 1,
      onnotice() {},
      connection: { application_name: application },
    })
    let blocker: postgres.ReservedSql | undefined
    try {
      const concurrent = await Promise.allSettled(
        clients.map((client) => migrateMultiplayer(client)),
      )
      expect(concurrent.some((result) => result.status === 'fulfilled')).toBe(true)
      for (const result of concurrent) {
        if (result.status === 'rejected')
          expect(result.reason instanceof postgres.PostgresError && result.reason.code).toBe(
            '55P03',
          )
      }
      // A busy migrator fails closed within its lock budget. Reapplication is a new explicit call.
      for (const client of clients) await migrateMultiplayer(client)
      const sql = clients[0]!
      await sql`insert into multiplayer.author_room_slots(profile_id,slot) values (${marker},1)`
      const before = await sql<
        { hash: string; created_at: string }[]
      >`select hash,created_at from drizzle.multiplayer_migrations order by created_at`
      blocker = await sql.reserve()
      await blocker`begin`
      await blocker`select pg_advisory_xact_lock(hashtextextended('multiplayer.schema-migrations.v1',0))`
      await cancellable`select 1`
      const timeoutStarted = performance.now()
      const timeout = await migrateMultiplayer(cancellable).then(
        () => null,
        (error) => error,
      )
      expect(timeout instanceof postgres.PostgresError && timeout.code).toBe('55P03')
      expect(performance.now() - timeoutStarted).toBeLessThan(4000)
      const duringTimeout = await sql<
        { hash: string; created_at: string }[]
      >`select hash,created_at from drizzle.multiplayer_migrations order by created_at`
      expect(duringTimeout).toEqual(before)
      const pending = migrateMultiplayer(cancellable).then(
        () => null,
        (error) => error,
      )
      let pid: number | undefined
      for (let i = 0; i < 100; i++) {
        const rows = await sql<
          { pid: number }[]
        >`select pid from pg_stat_activity where application_name=${application} and wait_event='advisory' and datname=current_database()`
        pid = rows[0]?.pid
        if (pid) break
        await Bun.sleep(10)
      }
      if (!pid) throw new Error('O migrador não chegou à trava de ensaio.')
      // Cancel only the uniquely labelled test connection in this disposable database.
      await sql`select pg_cancel_backend(pid) from pg_stat_activity where pid=${pid} and application_name=${application} and datname=current_database()`
      const error = await pending
      expect(error instanceof postgres.PostgresError && error.code).toBe('57014')
      await blocker`rollback`
      blocker.release()
      blocker = undefined
      await migrateMultiplayer(cancellable)
      const after = await sql<
        { hash: string; created_at: string }[]
      >`select hash,created_at from drizzle.multiplayer_migrations order by created_at`
      expect(after).toEqual(before)
      const rows = await sql<
        { count: number }[]
      >`select count(*)::integer as count from multiplayer.author_room_slots where profile_id=${marker}`
      expect(rows[0]?.count).toBe(1)
      const indexes = await sql<
        { count: number }[]
      >`select count(*)::integer as count from pg_indexes where schemaname='multiplayer'`
      expect(indexes[0]!.count).toBeGreaterThan(40)
    } finally {
      if (blocker) {
        await blocker`rollback`
        blocker.release()
      }
      await Promise.all([...clients, cancellable].map((c) => c.end({ timeout: 5 })))
      await services.dispose()
    }
  },
  45_000,
)
