/**
 * Members completo para o probe da P1-02 (rodado pelo teste do Auth como processo separado):
 * banco descartável com as migrations oficiais (`openAccessRightsDatabase`), `createApplication`
 * real ligado ao Auth do probe (capacidade, materialização, propósito da remoção adulta) e a porta
 * escolhida aqui. Imprime `P102_MEMBERS_READY {port,databaseUrl}` e, no SIGTERM (ou no fim do
 * stdin), encerra o app e apaga o banco.
 */
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { openAccessRightsDatabase } from '../db/access-rights-database'
import { publishKidsSeedForTest } from '../db/kids-journey-seed-fixture'

function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} ausente.`)
  return value
}
// O helper dos direitos só aceita um caminho identificado; o servidor e a porta são os do probe.
const base = new URL(required('P102_TEST_DATABASE_URL'))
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
  const socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
  const port = socket.port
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
    }),
  )
  await app.start()
  // Prefixo fixo: os logs estruturados do serviço também saem no stdout em JSON.
  console.log(`P102_MEMBERS_READY ${JSON.stringify({ port, databaseUrl: database.url })}`)
} catch (error) {
  await app?.stop().catch(() => {})
  await database.close()
  throw error
}

let stopping = false
async function stop() {
  if (stopping) return
  stopping = true
  try {
    await app?.stop()
  } finally {
    await database.close()
    process.exit(0)
  }
}
process.on('SIGTERM', () => void stop())
process.on('SIGINT', () => void stop())
process.stdin.on('end', () => void stop())
process.stdin.resume()
