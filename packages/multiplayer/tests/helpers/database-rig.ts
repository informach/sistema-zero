import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { migrateMultiplayer } from '../../src/infrastructure/persistence/drizzle/migrate'
import { rooms } from '../../src/infrastructure/persistence/drizzle/schema'

/** Three bounded pool closes plus reconnect/drop deadlines and scheduling margin. A
 * five-second hook cannot safely cover these sequential owned-resource operations. */
export const OWNED_RIG_CLEANUP_TIMEOUT_MS = 30_000

/** Disposable SQL foundation, shared by the configurable real-service rig. */
export async function createMultiplayerDatabaseRig(options: { isolatedDatabase?: boolean } = {}) {
  const environment = assertDisposableEnvironment(process.env)
  const target = new URL(environment.databaseUrl)
  let owned: { admin: ReturnType<typeof postgres>; name: string; dropped: boolean } | undefined
  if (options.isolatedDatabase) {
    // Only the verified disposable local server; never reuse/drop a pre-existing database.
    const name = `mp_isolated_${randomUUID().replaceAll('-', '')}`
    if (!/^mp_isolated_[a-f0-9]{32}$/.test(name)) throw new Error('Invalid owned database name')
    const admin = postgres(environment.databaseUrl, {
      max: 1,
      onnotice() {},
      connect_timeout: 5,
      connection: {
        statement_timeout: 5000,
        lock_timeout: 1500,
        idle_in_transaction_session_timeout: 10_000,
      },
    })
    try {
      await admin.unsafe(`create database "${name}"`)
    } catch (error) {
      try {
        await admin.end({ timeout: 5 })
      } catch (cleanup) {
        throw new AggregateError([error, cleanup], 'Falha ao criar e limpar o banco próprio.')
      }
      throw error
    }
    owned = { admin, name, dropped: false }
    target.pathname = `/${name}`
  }
  const client = postgres(target.toString(), {
    max: 4,
    onnotice() {},
    connection: {
      application_name: environment.namespace,
      statement_timeout: 5000,
      lock_timeout: 1500,
      idle_in_transaction_session_timeout: 10_000,
    },
  })
  async function releaseOwnedDatabase() {
    if (!owned) return
    if (!owned.dropped) {
      await owned.admin.unsafe(`drop database "${owned.name}"`)
      owned.dropped = true
    }
    await owned.admin.end({ timeout: 5 })
    owned = undefined
  }
  let poolClosed = false
  let disposal: Promise<void> | undefined
  function dispose(): Promise<void> {
    if (disposal) return disposal
    disposal = (async () => {
      if (!poolClosed) {
        await client.end({ timeout: 5 })
        poolClosed = true
      }
      // Keep the admin connection and ownership on failure so cleanup can be retried.
      await releaseOwnedDatabase()
    })().catch((error) => {
      disposal = undefined
      throw error
    })
    return disposal
  }
  try {
    await migrateMultiplayer(client)
  } catch (error) {
    try {
      await dispose()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha ao migrar e limpar o banco próprio.')
    }
    throw error
  }
  const authorProfileId = randomUUID()
  const orm = drizzle(client)
  let clockValue = Date.now()
  return {
    authorProfileId,
    clock: {
      now: () => new Date(clockValue),
      set(iso: string) {
        const value = Date.parse(iso)
        if (!Number.isFinite(value)) throw new Error('Instante inválido.')
        clockValue = value
      },
    },
    db: {
      databaseUrl: target.toString(),
      sql: client,
      orm,
      async insertRoom(value: typeof rooms.$inferInsert) {
        await orm.insert(rooms).values(value)
        return value.id
      },
      async insertAuthorSlot(value: {
        profileId: string
        slot: number
        audience?: 'kids' | 'adult'
      }) {
        await client`insert into multiplayer.author_room_slots(author_audience,profile_id,slot) values (${value.audience ?? 'kids'},${value.profileId},${value.slot})`
      },
      async countAuthorSlots(profileId: string) {
        const rows = await client<
          { count: number }[]
        >`select count(*)::integer as count from multiplayer.author_room_slots where profile_id=${profileId}`
        return rows[0]!.count
      },
      migrate: () => migrateMultiplayer(client),
    },
    dispose,
  }
}
