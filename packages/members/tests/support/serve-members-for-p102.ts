/**
 * Members completo para o probe da P1-02 (rodado pelo teste do Auth como processo separado):
 * banco descartável com as migrations oficiais (`openAccessRightsDatabase`), `createApplication`
 * real ligado ao Auth do probe (capacidade, materialização, propósito da remoção adulta) e a porta
 * escolhida aqui. Imprime `P102_MEMBERS_READY {port,databaseUrl}` e, no SIGTERM (ou no fim do
 * stdin), encerra o app e apaga o banco.
 */
import postgres from 'postgres'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { openAccessRightsDatabase } from '../db/access-rights-database'
import { publishKidsSeedForTest } from '../db/kids-journey-seed-fixture'

function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} ausente.`)
  return value
}
// Mesma identificação do probe (servidor local, caminho nomeado) antes de reescrever o caminho:
// o helper dos direitos só aceita `/sistemazero`, mas o servidor e a porta são os do probe.
const base = new URL(required('P102_TEST_DATABASE_URL'))
if (
  !['postgres:', 'postgresql:'].includes(base.protocol) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) ||
  !['/fase1_auth', '/marketing_review_tests'].includes(base.pathname)
)
  throw new Error('O probe exige uma conexão PostgreSQL local descartável identificada.')
base.pathname = '/sistemazero'
const internalToken = required('P102_MEMBERS_INTERNAL_TOKEN')
const admissionToken = required('P102_MEMBERS_ADMISSION_TOKEN')
const accessRightsToken = required('P102_MEMBERS_ACCESS_RIGHTS_TOKEN')
const authBaseUrl = required('P102_AUTH_BASE_URL')
const authInternalToken = required('P102_AUTH_INTERNAL_TOKEN')

const database = await openAccessRightsDatabase(base.toString())
let app: Awaited<ReturnType<typeof createApplication>> | undefined
try {
  // Sem a política Kids publicada, a materialização responde `not_ready` e a admissão não fecha.
  await publishKidsSeedForTest(database.connection.db)
  // A porta livre é escolhida antes do app subir; se outro processo a pegar nesse intervalo
  // (Members e Hub sobem juntos), tenta outra.
  let port = 0
  for (let attempt = 1; ; attempt++) {
    const socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
    if (socket.port === undefined) throw new Error('Porta livre indisponível.')
    port = socket.port
    await socket.stop(true)
    app = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        DATABASE_URL: database.url,
        HOST: '127.0.0.1',
        PORT: String(port),
        GATEWAY_HMAC_SECRET: 'p102-gateway-secret-0123456789',
        INTERNAL_API_TOKEN: internalToken,
        MEMBERS_PROFILE_ADMISSION_TOKEN: admissionToken,
        MEMBERS_ACCESS_RIGHTS_TOKEN: accessRightsToken,
        AUTH_BASE_URL: authBaseUrl,
        AUTH_INTERNAL_TOKEN: authInternalToken,
        KIDS_COMMUNITY_URL: 'https://kids.p102.invalid',
        HUB_BASE_URL: process.env.P102_HUB_BASE_URL,
        HUB_INTERNAL_TOKEN: process.env.P102_HUB_INTERNAL_TOKEN,
        MEMBERS_HMAC_SECRET: process.env.P102_PARENT_REPORT_HMAC_SECRET,
      }),
    )
    try {
      await app.start()
      break
    } catch (error) {
      await app.stop().catch(() => {})
      app = undefined
      if (attempt >= 3 || !String(error).includes('EADDRINUSE')) throw error
    }
  }
  // Prefixo fixo: os logs estruturados do serviço também saem no stdout em JSON.
  console.log(`P102_MEMBERS_READY ${JSON.stringify({ port, databaseUrl: database.url })}`)
} catch (error) {
  await app?.stop().catch(() => {})
  await database.close()
  throw error
}

let stopping = false
/** O DROP do helper não usa `with (force)`: se falhar, força aqui; falha restante sai com 1. */
async function forceDrop() {
  const target = new URL(database.url)
  const name = target.pathname.slice(1)
  target.pathname = '/postgres'
  const admin = postgres(target.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
  try {
    await admin.unsafe(`drop database if exists "${name.replaceAll('"', '')}" with (force)`)
  } finally {
    await admin.end({ timeout: 2 })
  }
}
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
    await database.close()
  } catch (error) {
    console.error(error)
    await forceDrop().catch((cause: unknown) => {
      console.error(cause)
      code = 1
    })
  }
  process.exit(code)
}
process.on('SIGTERM', () => void stop())
process.on('SIGINT', () => void stop())
process.stdin.on('end', () => void stop())
process.stdin.resume()
