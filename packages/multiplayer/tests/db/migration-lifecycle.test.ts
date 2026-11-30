import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { createDisposableServices } from '../../../../scripts/multiplayer/disposable-services'
import { migrateMultiplayer } from '../../src/infrastructure/persistence/drizzle/migrate'

test('banco vazio admite migradores concorrentes, cancelamento e reaplicação sem perder dados', async () => {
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
    await Promise.all(clients.map((client) => migrateMultiplayer(client)))
    const sql = clients[0]!
    await sql`insert into multiplayer.author_room_slots(profile_id,slot) values (${marker},1)`
    const before = await sql<
      { hash: string; created_at: string }[]
    >`select hash,created_at from drizzle.multiplayer_migrations order by created_at`
    blocker = await sql.reserve()
    await blocker`begin`
    await blocker`select pg_advisory_xact_lock(hashtextextended('multiplayer.schema-migrations.v1',0))`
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
}, 45_000)
