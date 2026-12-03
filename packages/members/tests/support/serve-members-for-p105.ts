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
let app: Awaited<ReturnType<typeof createApplication>> | undefined
let socket: ReturnType<typeof Bun.serve> | undefined
let failure: { error: unknown } | undefined
try {
  const { library } = await activityLibraryFixture(
    new DrizzleActivityLibraryRepository(database.connection.db, () => new Date()),
    { author: randomUUID(), reviewer: randomUUID() },
  ).publishedLibrary()
  socket = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(null) })
  const port = socket.port
  await socket.stop(true)
  socket = undefined
  app = await createApplication(
    loadEnv({
      NODE_ENV: 'test',
      DATABASE_URL: database.url,
      HOST: '127.0.0.1',
      PORT: String(port),
      GATEWAY_HMAC_SECRET: 'p105-gateway-secret',
      INTERNAL_API_TOKEN: 'p105-members-general-test-token-0123456789',
      MEMBERS_COMMERCE_DELIVERY_TOKEN: deliveryToken,
      AUTH_BASE_URL: process.env.P105_AUTH_BASE_URL,
      AUTH_INTERNAL_TOKEN: process.env.P105_AUTH_INTERNAL_TOKEN,
    }),
  )
  await app.start()
  console.log(
    `P105_MEMBERS_READY ${JSON.stringify({ port, databaseUrl: database.url, libraryId: library.id, librarySlug: library.slug })}`,
  )
  await new Promise<void>((resolve) => {
    process.once('SIGTERM', () => resolve())
    process.once('SIGINT', () => resolve())
    process.stdin.once('end', () => resolve())
    process.stdin.resume()
  })
} catch (error) {
  failure = { error }
}
const errors: unknown[] = []
const attempt = async (work: () => unknown) => {
  try {
    await work()
  } catch (error) {
    errors.push(error)
  }
}
await attempt(() => socket?.stop(true))
await attempt(() => app?.stop())
await attempt(() => database.close())
if (failure || errors.length)
  throw new AggregateError(
    [...(failure ? [failure.error] : []), ...errors],
    'Falha no Members do probe ou na limpeza do banco próprio.',
  )
process.exit(0)
