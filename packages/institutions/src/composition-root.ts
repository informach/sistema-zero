import { createLogger, type Logger } from '@sistemazero/core/logging'
import { InstitutionAdminService } from './application/institution-admin.service'
import { InstitutionEnrollmentService } from './application/institution-enrollment.service'
import { InstitutionPeopleService } from './application/institution-people.service'
import type { Env } from './infrastructure/config/env'
import {
  createInstitutionsGatewayClient,
  createNullInstitutionsGateway,
} from './infrastructure/gateways/gateway.client'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { createDbConnection } from './infrastructure/persistence/drizzle/db'
import {
  DrizzleEnrollmentRepository,
  enrollmentTenantFactory,
} from './infrastructure/persistence/drizzle/enrollment.repository'
import {
  DrizzleInvitationLookupRepository,
  DrizzleStaffInstitutionRepository,
  tenantRepositoryFactory,
} from './infrastructure/persistence/drizzle/institution.repository'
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

  // Lote 11: vínculos no auth e e-mail do convite pela borda (consumidor HMAC `institutions`).
  // Sem GATEWAY_URL ou sem o segredo (só fora de produção), o cliente é nulo.
  const gateway =
    env.GATEWAY_URL && env.INSTITUTIONS_HMAC_SECRET
      ? createInstitutionsGatewayClient({
          baseUrl: env.GATEWAY_URL,
          hmacSecret: env.INSTITUTIONS_HMAC_SECRET,
          timeoutMs: env.S2S_TIMEOUT_MS,
        })
      : createNullInstitutionsGateway()
  if (!env.GATEWAY_URL || !env.INSTITUTIONS_HMAC_SECRET) {
    logger.warn('gateway.unconfigured', {
      effect: 'aceite, retirar e a criança da inscrição respondem 502; convite sem e-mail',
    })
  }
  const people = new InstitutionPeopleService({
    tenant: tenantRepositoryFactory(connection.db),
    lookup: new DrizzleInvitationLookupRepository(connection.db),
    gateway,
    communityUrl: env.COMMUNITY_URL ?? null,
    logger,
  })

  // Lote 14: a inscrição da família pelo código (perfis e vínculo `aluno` no auth pela borda).
  const enrollments = new InstitutionEnrollmentService({
    repo: new DrizzleEnrollmentRepository(connection.db),
    tenant: enrollmentTenantFactory(connection.db),
    gateway,
    logger,
  })

  const app = createServer({
    logger,
    service,
    people,
    enrollments,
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
