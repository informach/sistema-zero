import { createLogger, type Logger } from '@sistemazero/core/logging'
import { type AssignmentCycleHandle, startAssignmentCycle } from './application/assignment-cycle'
import { type CourtesyCycleHandle, startCourtesyCycle } from './application/courtesy-cycle'
import {
  type IdentitySyncCycleHandle,
  startIdentitySyncCycle,
} from './application/identity-sync-cycle'
import { InstitutionAdminService } from './application/institution-admin.service'
import { InstitutionAreaService } from './application/institution-area.service'
import { InstitutionAssignmentService } from './application/institution-assignment.service'
import {
  familyCourtesyOffer,
  InstitutionCourtesyService,
} from './application/institution-courtesy.service'
import { InstitutionEnrollmentService } from './application/institution-enrollment.service'
import { InstitutionIdentityService } from './application/institution-identity.service'
import { InstitutionMuralService } from './application/institution-mural.service'
import { InstitutionPeopleService } from './application/institution-people.service'
import { type MuralSyncCycleHandle, startMuralSyncCycle } from './application/mural-sync-cycle'
import type { Env } from './infrastructure/config/env'
import {
  createInstitutionsGatewayClient,
  createNullInstitutionsGateway,
} from './infrastructure/gateways/gateway.client'
import { withSentryMirror } from './infrastructure/observability/sentry'
import {
  areaTenantFactory,
  DrizzleAreaSystemRepository,
} from './infrastructure/persistence/drizzle/area.repository'
import {
  assignmentTenantFactory,
  DrizzleAssignmentSystemRepository,
} from './infrastructure/persistence/drizzle/assignment.repository'
import {
  courtesyTenantFactory,
  DrizzleCourtesyRepository,
} from './infrastructure/persistence/drizzle/courtesy.repository'
import { createDbConnection } from './infrastructure/persistence/drizzle/db'
import {
  DrizzleEnrollmentRepository,
  enrollmentTenantFactory,
} from './infrastructure/persistence/drizzle/enrollment.repository'
import { DrizzleIdentityIntentRepository } from './infrastructure/persistence/drizzle/identity-intent.repository'
import {
  DrizzleInvitationLookupRepository,
  DrizzleMuralRepository,
  DrizzleStaffInstitutionRepository,
  muralTenantFactory,
  tenantRepositoryFactory,
} from './infrastructure/persistence/drizzle/institution.repository'
import {
  ASSIGNMENT_CYCLE_LOCK_KEY,
  COURTESY_CYCLE_LOCK_KEY,
  IDENTITY_SYNC_LOCK_KEY,
  MURAL_SYNC_LOCK_KEY,
  withSessionAdvisoryLock,
} from './infrastructure/persistence/drizzle/session-advisory-lock'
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
      effect:
        'aceite, retirar e a criança da inscrição respondem 502; convite sem e-mail; mural pendente',
    })
  }

  // Lote 17: o mural de cada instituição (o interruptor, a autorização da família e a
  // sincronização com o hub pela borda). O empurrão depois de cada mudança e o ciclo dividem o
  // lock de SESSÃO entre réplicas só no ciclo (o empurrão é melhor esforço e idempotente).
  const identity = new InstitutionIdentityService({
    repo: new DrizzleIdentityIntentRepository(connection.db),
    gateway,
    logger,
  })
  const enrollmentRepo = new DrizzleEnrollmentRepository(connection.db)
  const enrollmentTenant = enrollmentTenantFactory(connection.db)
  const murals = new InstitutionMuralService({
    repo: new DrizzleMuralRepository(connection.db),
    tenant: muralTenantFactory(connection.db),
    enrollmentRepo,
    enrollmentTenant,
    staff: staffRepo,
    gateway,
    lock: (work) => withSessionAdvisoryLock(connection.sql, MURAL_SYNC_LOCK_KEY, work),
    logger,
  })
  const syncMural = (institutionId: string) => murals.syncNow(institutionId)
  const service = new InstitutionAdminService(staffRepo, { syncMural })
  const people = new InstitutionPeopleService({
    identity,
    tenant: tenantRepositoryFactory(connection.db),
    lookup: new DrizzleInvitationLookupRepository(connection.db),
    gateway,
    communityUrl: env.COMMUNITY_URL ?? null,
    logger,
  })

  // Lote 14: a inscrição da família pelo código (perfis e vínculo `aluno` no auth pela borda).
  // Lote 16: as opções trazem a indicação do plano de cortesia para o e-mail da conta.
  const courtesyRepo = new DrizzleCourtesyRepository(connection.db)
  const enrollments = new InstitutionEnrollmentService({
    identity,
    repo: enrollmentRepo,
    tenant: enrollmentTenant,
    gateway,
    logger,
    courtesyOffer: (institutionId, account) =>
      familyCourtesyOffer(courtesyRepo, institutionId, account),
    syncMural,
  })

  // Lote 16: o plano de cortesia (a contagem do dia, a indicação, o aceite e o ciclo). O ciclo e o
  // "Contar de novo agora" dividem o lock de SESSÃO entre réplicas.
  const courtesies = new InstitutionCourtesyService({
    repo: courtesyRepo,
    tenant: courtesyTenantFactory(connection.db),
    staff: staffRepo,
    enrollmentRepo,
    enrollments,
    gateway,
    kidsCommunityUrl: env.KIDS_COMMUNITY_URL ?? null,
    lock: (work) => withSessionAdvisoryLock(connection.sql, COURTESY_CYCLE_LOCK_KEY, work),
    logger,
  })

  // Lote 18: a tarefa e o plano combinado (o espaço da instituição, o andamento lido das
  // evidências no members e o resultado no fim do prazo pelo ciclo, sob o lock de SESSÃO).
  const assignments = new InstitutionAssignmentService({
    tenant: assignmentTenantFactory(connection.db),
    system: new DrizzleAssignmentSystemRepository(connection.db),
    gateway,
    lock: (work) => withSessionAdvisoryLock(connection.sql, ASSIGNMENT_CYCLE_LOCK_KEY, work),
    logger,
  })

  // Lote 19: a área das instituições (o espaço na comunidade adulta, a visita da equipe, o cartão
  // do plano da criança e o acompanhamento da família). Os convites delegam ao `people` e tirar do
  // espaço ao `enrollments`; a idade, o posto e as evidências vêm pela borda.
  const area = new InstitutionAreaService({
    tenant: areaTenantFactory(connection.db),
    system: new DrizzleAreaSystemRepository(connection.db),
    people,
    enrollments,
    gateway,
    logger,
  })

  const app = createServer({
    logger,
    service,
    people,
    enrollments,
    courtesies,
    murals,
    assignments,
    area,
    requireAdminEnabled: env.REQUIRE_ADMIN,
    internalToken: env.INTERNAL_API_TOKEN,
    metricsToken: env.METRICS_TOKEN,
    countByStatus: () => staffRepo.countByStatus(),
    maxRequestBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    readiness: async () => {
      await connection.sql`select 1`
    },
  })

  let identityCycle: IdentitySyncCycleHandle | null = null
  let server: ReturnType<typeof app.listen> | null = null
  let courtesyCycle: CourtesyCycleHandle | null = null
  let muralCycle: MuralSyncCycleHandle | null = null
  let assignmentCycle: AssignmentCycleHandle | null = null

  return {
    logger,
    async start() {
      server = app.listen({ hostname: env.HOST, port: env.PORT })
      logger.info('app.started', { port: env.PORT, appEnv: env.APP_ENV ?? 'dev' })
      // O ciclo da cortesia não sobe nos testes (e `COURTESY_CYCLE_INTERVAL_MS=0` o desliga).
      if (env.NODE_ENV !== 'test') {
        identityCycle = startIdentitySyncCycle({
          run: () =>
            withSessionAdvisoryLock(connection.sql, IDENTITY_SYNC_LOCK_KEY, () =>
              identity.runCycle(),
            ),
          intervalMs: env.IDENTITY_SYNC_INTERVAL_MS,
          logger,
        })
        courtesyCycle = startCourtesyCycle({
          run: () => courtesies.runCycle(),
          intervalMs: env.COURTESY_CYCLE_INTERVAL_MS,
          logger,
        })
        // Lote 17: o ciclo do mural (`MURAL_SYNC_INTERVAL_MS=0` o desliga).
        muralCycle = startMuralSyncCycle({
          run: () => murals.runCycle(),
          intervalMs: env.MURAL_SYNC_INTERVAL_MS,
          logger,
        })
        // Lote 18: o ciclo da tarefa e do plano (`ASSIGNMENT_CYCLE_INTERVAL_MS=0` o desliga).
        assignmentCycle = startAssignmentCycle({
          run: () => assignments.runCycle(),
          intervalMs: env.ASSIGNMENT_CYCLE_INTERVAL_MS,
          logger,
        })
      }
    },
    async stop() {
      // Os ciclos primeiro: nenhuma volta nova começa e a que está em voo termina antes da conexão.
      await Promise.all([
        identityCycle?.stop(),
        courtesyCycle?.stop(),
        muralCycle?.stop(),
        assignmentCycle?.stop(),
      ])
      await server?.stop()
      await connection.close()
    },
  }
}
