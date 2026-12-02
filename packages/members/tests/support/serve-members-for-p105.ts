/**
 * Members completo para o probe da P1-05 (rodado pelo teste do Funnel como processo separado):
 * banco descartável com as migrations oficiais, `createApplication` real e a porta pedida.
 * Antes de subir, publica uma biblioteca de atividades pelo fluxo REAL de autoria (P1-10): a
 * entrega da compra recusa biblioteca não publicada, então o funil recebe esse id em vez de um
 * UUID inventado. Imprime uma linha JSON com a porta, a URL do banco e o id da biblioteca;
 * encerra e apaga o banco no SIGTERM.
 */
import { randomUUID } from 'node:crypto'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { openAccessRightsDatabase } from '../db/access-rights-database'
import { activityLibraryFixture } from './activity-library-fixture'

const deliveryToken = process.env.P105_MEMBERS_DELIVERY_TOKEN
if (!deliveryToken) throw new Error('P105_MEMBERS_DELIVERY_TOKEN ausente.')
const database = await openAccessRightsDatabase()
const library = await activityLibraryFixture(
  new DrizzleActivityLibraryRepository(database.connection.db, () => new Date()),
  { author: randomUUID(), reviewer: randomUUID() },
)
  .publishedLibrary()
  .then(
    (published) => published.library,
    async (error: unknown) => {
      await database.close()
      throw error
    },
  )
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
console.log(
  `P105_MEMBERS_READY ${JSON.stringify({ port, databaseUrl: database.url, libraryId: library.id })}`,
)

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
