import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'

export const aiTestDatabaseUrl = process.env.AI_TEST_DATABASE_URL
export function aiBootstrapUrl(raw: string, allocatedPort?: string) {
  const url = new URL(raw)
  const servicePort =
    allocatedPort !== undefined &&
    /^\d{1,5}$/.test(allocatedPort) &&
    Number(allocatedPort) >= 1 &&
    Number(allocatedPort) <= 65535 &&
    url.port === allocatedPort
  const target =
    (url.port === '15480' && url.pathname === '/fase1_auth') ||
    ((url.port === '55432' || servicePort) && url.pathname === '/sistemazero')
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    !target
  )
    throw new Error('Explicit local bootstrap required')
  return url
}
/** Bootstrap connection is used only to create/drop this GUID. Never migrate the named base. */
export async function openAiDatabase() {
  if (!aiTestDatabaseUrl) throw new Error('AI_TEST_DATABASE_URL required')
  const url = aiBootstrapUrl(aiTestDatabaseUrl, process.env.AI_TEST_BOOTSTRAP_PORT)
  const name = `ai_review_${randomUUID().replaceAll('-', '')}`
  if (!/^ai_review_[a-f0-9]{32}$/.test(name)) throw new Error('Invalid owned database name')
  url.pathname = '/postgres'
  const admin = postgres(url.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
  await admin.unsafe(`create database "${name}"`)
  url.pathname = `/${name}`
  const connection = createDbConnection(url.toString(), { max: 8, connectTimeoutSeconds: 3 })
  const close = async () => {
    try {
      await connection.close()
      await admin.unsafe(`drop database "${name}"`)
    } finally {
      await admin.end({ timeout: 2 })
    }
  }
  try {
    const options = {
      migrationsFolder: path.join(
        import.meta.dir,
        '../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'ai_migrations',
    }
    await migrate(connection.db, options)
    await migrate(connection.db, options)
  } catch (error) {
    await close()
    throw error
  }
  return { ...connection, close }
}
