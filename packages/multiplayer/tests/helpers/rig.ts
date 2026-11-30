import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { migrateMultiplayer } from '../../src/infrastructure/persistence/drizzle/migrate'
import { rooms } from '../../src/infrastructure/persistence/drizzle/schema'

/** SQL capability of the integrated rig. HTTP/rights capabilities are added with their real services. */
export async function createMultiplayerRig() {
  const environment = assertDisposableEnvironment(process.env)
  const client = postgres(environment.databaseUrl, {
    max: 4,
    onnotice() {},
    connection: {
      application_name: environment.namespace,
      statement_timeout: 5000,
      lock_timeout: 1500,
      idle_in_transaction_session_timeout: 10_000,
    },
  })
  try {
    await migrateMultiplayer(client)
  } catch (error) {
    await client.end({ timeout: 5 })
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
      sql: client,
      orm,
      async insertRoom(value: typeof rooms.$inferInsert) {
        await orm.insert(rooms).values(value)
        return value.id
      },
      async insertAuthorSlot(value: { profileId: string; slot: number }) {
        await client`insert into multiplayer.author_room_slots(profile_id,slot) values (${value.profileId},${value.slot})`
      },
      async countAuthorSlots(profileId: string) {
        const rows = await client<
          { count: number }[]
        >`select count(*)::integer as count from multiplayer.author_room_slots where profile_id=${profileId}`
        return rows[0]!.count
      },
      migrate: () => migrateMultiplayer(client),
    },
    async dispose() {
      await client.end({ timeout: 5 })
    },
  }
}
