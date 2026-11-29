import { createLogger, type Logger } from '@sistemazero/core/logging'
import { InstitutionAdminService } from './application/institution-admin.service'
import type { Env } from './infrastructure/config/env'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { createDbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzleStaffInstitutionRepository } from './infrastructure/persistence/drizzle/institution.repository'
import { createServer } from './interfaces/http/server'

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

export function createApplication(env: Env): Application {
  const logger = withSentryMirror(
    createLogger({ level: env.NODE_ENV === 'production' ? 'info' : 'debug' }),
  )

  const connection = createDbConnection(env.DATABASE_URL, { max: env.DATABASE_POOL_MAX })
  const staffRepo = new DrizzleStaffInstitutionRepository(connection.db)
  const service = new InstitutionAdminService(staffRepo)

  const app = createServer({
    logger,
    service,
    requireAdminEnabled: env.REQUIRE_ADMIN,
    internalToken: env.INTERNAL_API_TOKEN,
    metricsToken: env.METRICS_TOKEN,
    countByStatus: () => staffRepo.countByStatus(),
    maxRequestBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    readiness: async () => {
      await connection.sql`select 1`
    },
  })

  let server: ReturnType<typeof app.listen> | null = null

  return {
    logger,
    async start() {
      server = app.listen({ hostname: env.HOST, port: env.PORT })
      logger.info('app.started', { port: env.PORT, appEnv: env.APP_ENV ?? 'dev' })
    },
    async stop() {
      await server?.stop()
      await connection.close()
    },
  }
}
