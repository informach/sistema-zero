import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { DrizzleConsumerRepository } from '../../src/infrastructure/persistence/drizzle/consumer.repository'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyFundingFactsReader } from '../../src/infrastructure/persistence/drizzle/family-funding-facts.repository'
import { consumers } from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { storeRawBody } from '../../src/interfaces/http/raw-body'
import { familyFundingFactsRoutes } from '../../src/interfaces/http/routes/family-funding-facts.routes'
import { silentLogger } from '../fakes/in-memory'

/** Backend real do teste TCP; credencial financeira distinta do chamador Funnel. */
export async function serveFamilyPauseFundingFixture(
  connection: Awaited<ReturnType<typeof createFamilyPauseFundingTestConnection>>,
  credentials: { consumerId: string; secret: string; internalToken: string },
) {
  await connection.db.insert(consumers).values({
    id: credentials.consumerId,
    name: 'FAM24 disposable financial owner',
    hmacSecret: credentials.secret,
    allowedCidrs: ['127.0.0.1/32', '::1/128'],
  })
  const observed: { consumer: string | null; purpose: string | null; human: string | null }[] = []
  const app = new Elysia()
    .onRequest(({ request }) => {
      if (new URL(request.url).pathname.includes('family-funding-facts'))
        observed.push({
          consumer: request.headers.get('x-consumer-id'),
          purpose: request.headers.get('x-payments-funding-source'),
          human: request.headers.get('authorization') ?? request.headers.get('x-auth-user-id'),
        })
    })
    .onParse(async ({ request, contentType }) => {
      if (contentType === 'application/json') {
        const raw = await request.text()
        storeRawBody(request, raw)
        return JSON.parse(raw)
      }
    })
    .onError(({ code, error, set }) => {
      const failure = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = failure.status
      return failure.body
    })
    .get('/health', () => ({ ok: true }))
    .use(
      familyFundingFactsRoutes({
        internalToken: credentials.internalToken,
        auth: {
          consumers: new DrizzleConsumerRepository(connection.db),
          logger: silentLogger,
          trustProxy: true,
          trustedProxyHops: 1,
          hmacToleranceSeconds: 300,
        },
        rateLimiter: { check: () => ({ allowed: true, retryAfterSeconds: 0 }) },
        reader: new DrizzleFamilyFundingFactsReader(connection.db),
      }),
    )
    .listen({ hostname: '127.0.0.1', port: 0 })
  if (!app.server) throw new Error('Payments fixture did not listen')
  return { url: `http://127.0.0.1:${app.server.port}`, observed, stop: () => app.stop(true) }
}

/** Mantém o migrador/Database no mesmo pacote; nenhum cast entre cópias do ORM. */
export async function createFamilyPauseFundingTestConnection(url: string) {
  const connection = createDbConnection(url, { max: 5 })
  try {
    await migrate(connection.db, {
      migrationsFolder: path.resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    return connection
  } catch (error) {
    await connection.close()
    throw error
  }
}
