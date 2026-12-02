/**
 * Hub completo para o probe da P1-02 (rodado pelo teste do Auth como processo separado): banco
 * descartável com as migrations oficiais, `createApplication` real ligado ao Auth do probe (par da
 * remoção adulta V2) e a porta escolhida aqui. Imprime `P102_HUB_READY {port,databaseUrl}` e, no
 * SIGTERM (ou no fim do stdin), encerra o app e apaga o banco.
 */
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'

function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} ausente.`)
  return value
}
const base = new URL(required('P102_TEST_DATABASE_URL'))
if (
  !['postgres:', 'postgresql:'].includes(base.protocol) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)
)
  throw new Error('O probe exige uma conexão PostgreSQL local descartável.')
const internalToken = required('P102_HUB_INTERNAL_TOKEN')
const authBaseUrl = required('P102_AUTH_BASE_URL')
const authInternalToken = required('P102_AUTH_INTERNAL_TOKEN')

const databaseName = `p102_hub_${randomUUID().replaceAll('-', '')}`
base.pathname = '/postgres'
const admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
await admin.unsafe(`create database "${databaseName}"`)
base.pathname = `/${databaseName}`
const databaseUrl = base.toString()
async function dropDatabase() {
  try {
    await admin.unsafe(`drop database if exists "${databaseName}" with (force)`)
  } finally {
    await admin.end({ timeout: 2 })
  }
}

let app: Awaited<ReturnType<typeof createApplication>> | undefined
try {
  const migrator = createDbConnection(databaseUrl, { max: 1 })
  try {
    await migrate(migrator.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  } finally {
    await migrator.close()
  }
  const socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
  const port = socket.port
  await socket.stop(true)
  app = await createApplication(
    loadEnv({
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      HOST: '127.0.0.1',
      PORT: String(port),
      GATEWAY_HMAC_SECRET: 'p102-gateway-secret-0123456789',
      INTERNAL_API_TOKEN: internalToken,
      AUTH_BASE_URL: authBaseUrl,
      AUTH_INTERNAL_TOKEN: authInternalToken,
    }),
  )
  await app.start()
  // Prefixo fixo: os logs estruturados do serviço também saem no stdout em JSON.
  console.log(`P102_HUB_READY ${JSON.stringify({ port, databaseUrl })}`)
} catch (error) {
  await app?.stop().catch(() => {})
  await dropDatabase()
  throw error
}

let stopping = false
async function stop() {
  if (stopping) return
  stopping = true
  try {
    await app?.stop()
  } finally {
    await dropDatabase()
    process.exit(0)
  }
}
process.on('SIGTERM', () => void stop())
process.on('SIGINT', () => void stop())
process.stdin.on('end', () => void stop())
process.stdin.resume()
