/**
 * Members completo para o probe da P1-05 (rodado pelo teste do Funnel como processo separado):
 * banco descartável com as migrations oficiais, `createApplication` real e a porta pedida.
 * Imprime uma linha JSON com a porta e a URL do banco; encerra e apaga o banco no SIGTERM.
 */
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { openAccessRightsDatabase } from '../db/access-rights-database'

const deliveryToken = process.env.P105_MEMBERS_DELIVERY_TOKEN
if (!deliveryToken) throw new Error('P105_MEMBERS_DELIVERY_TOKEN ausente.')
const database = await openAccessRightsDatabase()
const socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
const port = socket.port
await socket.stop(true)
const app = await createApplication(
  loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: database.url,
    HOST: '127.0.0.1',
    PORT: String(port),
    GATEWAY_HMAC_SECRET: 'p105-gateway-secret',
    INTERNAL_API_TOKEN: 'p105-members-general-test-token-0123456789',
    MEMBERS_COMMERCE_DELIVERY_TOKEN: deliveryToken,
  }),
)
await app.start()
// Prefixo fixo: os logs estruturados do serviço também saem no stdout em JSON.
console.log(`P105_MEMBERS_READY ${JSON.stringify({ port, databaseUrl: database.url })}`)

let stopping = false
async function stop() {
  if (stopping) return
  stopping = true
  try {
    await app.stop()
  } finally {
    await database.close()
    process.exit(0)
  }
}
process.on('SIGTERM', () => void stop())
process.on('SIGINT', () => void stop())
process.stdin.on('end', () => void stop())
process.stdin.resume()
