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
  !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) ||
  !['/fase1_auth', '/marketing_review_tests'].includes(base.pathname)
)
  throw new Error('O probe exige uma conexão PostgreSQL local descartável identificada.')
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
  // A porta livre é escolhida antes do app subir; se outro processo a pegar nesse intervalo
  // (Members e Hub sobem juntos), tenta outra.
  let port = 0
  const reservedPort = process.env.P102_HUB_PORT
  if (
    reservedPort &&
    (!/^\d+$/.test(reservedPort) || Number(reservedPort) < 1 || Number(reservedPort) > 65535)
  )
    throw new Error('Porta Hub reservada inválida.')
  for (let attempt = 1; ; attempt++) {
    if (reservedPort) port = Number(reservedPort)
    else {
      const socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
      if (socket.port === undefined) throw new Error('Porta livre indisponível.')
      port = socket.port
      await socket.stop(true)
    }
    app = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        DATABASE_URL: databaseUrl,
        HOST: '127.0.0.1',
        PORT: String(port),
        GATEWAY_HMAC_SECRET: 'p102-gateway-secret-0123456789',
        MEMBERS_PARENT_REPORT_HMAC_SECRET: process.env.P102_PARENT_REPORT_HMAC_SECRET,
        INTERNAL_API_TOKEN: internalToken,
        AUTH_BASE_URL: authBaseUrl,
        AUTH_INTERNAL_TOKEN: authInternalToken,
        MEMBERS_BASE_URL: required('P102_MEMBERS_BASE_URL'),
        MEMBERS_INTERNAL_TOKEN: required('P102_MEMBERS_INTERNAL_TOKEN'),
      }),
    )
    try {
      await app.start()
      break
    } catch (error) {
      await app.stop().catch(() => {})
      app = undefined
      if (reservedPort || attempt >= 3 || !String(error).includes('EADDRINUSE')) throw error
    }
  }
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
  let code = 0
  try {
    await app?.stop()
  } catch (error) {
    console.error(error)
    code = 1
  }
  try {
    await dropDatabase()
  } catch (error) {
    console.error(error)
    code = 1
  }
  process.exit(code)
}
process.on('SIGTERM', () => void stop())
process.on('SIGINT', () => void stop())
process.stdin.on('end', () => void stop())
process.stdin.resume()
