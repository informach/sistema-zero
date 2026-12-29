import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'

/** PostgreSQL descartável com migrations oficiais, sem selecionar banco remoto por engano. */
export async function openHubDatabase(baseUrl: string) {
  const url = new URL(baseUrl)
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
    throw new Error('Loopback required')
  const name = `p102_hub_delivery_${randomUUID().replaceAll('-', '')}`
  url.pathname = '/postgres'
  const admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
  await admin.unsafe(`create database "${name}"`)
  url.pathname = `/${name}`
  const connection = createDbConnection(url.toString(), { max: 5 })
  const close = async () => {
    await connection.close()
    await admin.unsafe(`drop database "${name}"`)
    await admin.end({ timeout: 2 })
  }
  try {
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
    return { connection, close }
  } catch (error) {
    await close()
    throw error
  }
}
