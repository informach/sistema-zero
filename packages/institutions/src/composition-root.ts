import { createLogger, type Logger } from '@sistemazero/core/logging'
import { type AssignmentCycleHandle, startAssignmentCycle } from './application/assignment-cycle'
import {
  type IdentitySyncCycleHandle,
  startIdentitySyncCycle,
} from './application/identity-sync-cycle'
import { InstitutionAdminService } from './application/institution-admin.service'
import { InstitutionAssignmentService } from './application/institution-assignment.service'
import { InstitutionEnrollmentService } from './application/institution-enrollment.service'
import { InstitutionIdentityService } from './application/institution-identity.service'
import { InstitutionMuralService } from './application/institution-mural.service'
import { InstitutionPeopleService } from './application/institution-people.service'
import { InstitutionSchoolService } from './application/institution-school.service'
import { InstitutionSchoolAccessService } from './application/institution-school-access.service'
import { InstitutionSchoolActivitiesService } from './application/institution-school-activities.service'
import { InstitutionSchoolAdminService } from './application/institution-school-admin.service'
import { InstitutionSchoolClassRankingService } from './application/institution-school-class-ranking.service'
import { InstitutionSchoolGameRoomsService } from './application/institution-school-game-rooms.service'
import { InstitutionSchoolPeopleService } from './application/institution-school-people.service'
import { InstitutionSchoolStudentsService } from './application/institution-school-students.service'
import { InstitutionSchoolWallService } from './application/institution-school-wall.service'
import { InstitutionSchoolWorkshopsService } from './application/institution-school-workshops.service'
import { type MuralSyncCycleHandle, startMuralSyncCycle } from './application/mural-sync-cycle'
import { ProfileClassBandsService } from './application/profile-class-bands.service'
import { ProfileMergeInstitutionsPeerService } from './application/profile-merge/profile-merge-peer.service'
import { SchoolLicenseSyncService } from './application/school-license-sync.service'
import type { Env } from './infrastructure/config/env'
import {
  createInstitutionsGatewayClient,
  createNullInstitutionsGateway,
} from './infrastructure/gateways/gateway.client'
import { MultiplayerSchoolClient } from './infrastructure/gateways/multiplayer-school.client'
import { withSentryMirror } from './infrastructure/observability/sentry'
import {
  assignmentTenantFactory,
  DrizzleAssignmentSystemRepository,
} from './infrastructure/persistence/drizzle/assignment.repository'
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
import { DrizzleProfileClassBandsRepository } from './infrastructure/persistence/drizzle/profile-class-bands.repository'
import { DrizzleProfileMergeInstitutionsRepository } from './infrastructure/persistence/drizzle/profile-merge.repository'
import {
  DrizzleSchoolStaffRepository,
  schoolTenantFactory,
} from './infrastructure/persistence/drizzle/school.repository'
import {
  DrizzleSchoolActivitiesSystemRepository,
  schoolActivitiesTenantFactory,
} from './infrastructure/persistence/drizzle/school-activities.repository'
import { DrizzleSchoolLicenseReader } from './infrastructure/persistence/drizzle/school-licenses.repository'
import { DrizzleSchoolProfileLinksRepository } from './infrastructure/persistence/drizzle/school-profile-links.repository'
import { schoolWallTenantFactory } from './infrastructure/persistence/drizzle/school-wall.repository'
import {
  ASSIGNMENT_CYCLE_LOCK_KEY,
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
  // E6: as vagas e as licenças da escola no Members (contrato, Biblioteca Escolar, vaga de cada
  // aluno e a Jornada do professor), sempre depois de gravar aqui e fora das transações.
  const licenses = new SchoolLicenseSyncService({
    reader: new DrizzleSchoolLicenseReader(connection.db),
    gateway,
    logger,
  })
  const people = new InstitutionPeopleService({
    identity,
    tenant: tenantRepositoryFactory(connection.db),
    lookup: new DrizzleInvitationLookupRepository(connection.db),
    gateway,
    communityUrl: env.COMMUNITY_URL ?? null,
    escolaUrl: env.ESCOLA_URL ?? null,
    logger,
    licenses,
  })

  // As inscrições que existem (ler, escolher a criança e encerrar). E1: a inscrição pelo código,
  // o funil, a cortesia e a área de clínica e parceira saíram; o serviço é só das escolas.
  const enrollments = new InstitutionEnrollmentService({
    identity,
    repo: enrollmentRepo,
    tenant: enrollmentTenant,
    gateway,
    logger,
    syncMural,
  })

  // Lote 18: a tarefa da escola (o espaço da instituição, o andamento lido das evidências no
  // members e o resultado no fim do prazo pelo ciclo, sob o lock de SESSÃO).
  const assignments = new InstitutionAssignmentService({
    tenant: assignmentTenantFactory(connection.db),
    system: new DrizzleAssignmentSystemRepository(connection.db),
    gateway,
    lock: (work) => withSessionAdvisoryLock(connection.sql, ASSIGNMENT_CYCLE_LOCK_KEY, work),
    logger,
  })

  // E2 (Sistema Zero Escola): o espaço da escola (unidade, ano letivo, turmas e quem dá aula; o
  // contrato, as cobranças e a implantação só para ler) e o que a equipe faz pelo Admin.
  const schools = new InstitutionSchoolService({
    tenant: schoolTenantFactory(connection.db),
    gateway,
    logger,
    licenses,
  })
  const schoolStaff = new DrizzleSchoolStaffRepository(connection.db)
  const schoolAdmin = new InstitutionSchoolAdminService({ repo: schoolStaff, logger, licenses })
  // E3: os alunos, a planilha da secretaria e a matrícula na turma (o mesmo espaço da escola). A
  // porta da equipe serve só para o ciclo descartar as prévias esquecidas de todas as escolas.
  // E5: o acesso do aluno da escola no Auth (perfil provisório, bilhete, crachá e tablet) e o
  // `profile_id` das matrículas acompanhando o perfil de agora do aluno.
  const schoolAccess = new InstitutionSchoolAccessService({
    tenant: schoolTenantFactory(connection.db),
    gateway,
    links: new DrizzleSchoolProfileLinksRepository(connection.db),
    logger,
    licenses,
  })
  // A2: a equipe da escola pelo app Escola (G6): a mesma porta do espaço e o serviço de pessoas.
  const schoolPeople = new InstitutionSchoolPeopleService({
    tenant: schoolTenantFactory(connection.db),
    gateway,
    logger,
    people,
  })
  // Oficinas da escola E-2: a delegação de educador (o mesmo espaço da escola) e a autoridade que o
  // Members confere a cada operação.
  const schoolWorkshops = new InstitutionSchoolWorkshopsService({
    tenant: schoolTenantFactory(connection.db),
    gateway,
    logger,
    content: gateway,
    live: gateway,
  })
  const students = new InstitutionSchoolStudentsService({
    tenant: schoolTenantFactory(connection.db),
    gateway,
    logger,
    staff: schoolStaff,
    profiles: schoolAccess,
    licenses,
  })

  // E4: a atividade da escola, o resultado (as evidências e as tentativas lidas no Members), os
  // recados e a aula em sala (o mesmo espaço da escola); a rota interna do Members e a leitura da
  // família pela porta do sistema.
  const activities = new InstitutionSchoolActivitiesService({
    tenant: schoolActivitiesTenantFactory(connection.db),
    system: new DrizzleSchoolActivitiesSystemRepository(connection.db),
    gateway,
    logger,
    sessionMaxMinutes: env.CLASS_SESSION_MAX_MINUTES,
  })

  // C4: o mural da escola. A autoridade de agora sai do espaço da escola (a matrícula ativa, a
  // turma, a função e as turmas de quem dá aula) e só então vão o hub (o envio e a decisão) e o
  // Members (a fonte do jogo), pela borda.
  const schoolWall = new InstitutionSchoolWallService({
    tenant: schoolWallTenantFactory(connection.db),
    gateway,
    logger,
  })

  // Trilhas por faixa (G1b): o ranking da turma. A turma, quem vê e os alunos ativos saem do espaço
  // da escola (a mesma transação da atividade); o XP do mês e a chave dos pais, do Members.
  const classRanking = new InstitutionSchoolClassRankingService({
    tenant: schoolActivitiesTenantFactory(connection.db),
    gateway,
    logger,
  })

  // Multiplayer na escola (23/12/2026): as salas de jogo da turma. A turma, o combinado e quem age
  // saem do espaço da escola; as salas e o registro, do serviço de salas (rota privada, token do
  // par); a sessão do crachá, do Auth (pela borda).
  const gameRooms = new InstitutionSchoolGameRoomsService({
    school: schoolTenantFactory(connection.db),
    activities: schoolActivitiesTenantFactory(connection.db),
    gateway,
    rooms:
      env.MULTIPLAYER_SCHOOL_URL && env.MULTIPLAYER_SCHOOL_TOKEN
        ? new MultiplayerSchoolClient({
            url: new URL(env.MULTIPLAYER_SCHOOL_URL),
            token: env.MULTIPLAYER_SCHOOL_TOKEN,
            onUnavailable: (detail) =>
              logger.warn('institutions.school.game_rooms_unavailable', { detail }),
          })
        : null,
    logger,
  })

  // Trilhas por faixa (T3): a turma vigente e o piso de cada aluno, lidos pelo members em todas as
  // escolas (porta do sistema).
  const profileClassBands = new ProfileClassBandsService(
    new DrizzleProfileClassBandsRepository(connection.db),
  )

  // Lote M do Sistema Zero Escola: o par da junção do perfil da escola no da família (o Auth chama
  // direto; o propósito volta pela borda). As matrículas abertas mudam pela régua das vagas (E6).
  const profileMergePeer = new ProfileMergeInstitutionsPeerService({
    repository: new DrizzleProfileMergeInstitutionsRepository(connection.db, licenses),
    gateway,
  })

  const app = createServer({
    logger,
    service,
    people,
    enrollments,
    murals,
    assignments,
    schools,
    schoolAdmin,
    students,
    activities,
    schoolAccess,
    schoolPeople,
    schoolWorkshops,
    schoolWall,
    profileClassBands,
    profileMergePeer,
    classRanking,
    gameRooms,
    gameRoomsToken: env.MULTIPLAYER_SCHOOL_TOKEN,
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
  let muralCycle: MuralSyncCycleHandle | null = null
  let assignmentCycle: AssignmentCycleHandle | null = null

  return {
    logger,
    async start() {
      server = app.listen({ hostname: env.HOST, port: env.PORT })
      logger.info('app.started', { port: env.PORT, appEnv: env.APP_ENV ?? 'dev' })
      // Os ciclos não sobem nos testes.
      if (env.NODE_ENV !== 'test') {
        identityCycle = startIdentitySyncCycle({
          run: () =>
            withSessionAdvisoryLock(connection.sql, IDENTITY_SYNC_LOCK_KEY, () =>
              identity.runCycle(),
            ),
          intervalMs: env.IDENTITY_SYNC_INTERVAL_MS,
          logger,
        })
        // Lote 17: o ciclo do mural (`MURAL_SYNC_INTERVAL_MS=0` o desliga).
        muralCycle = startMuralSyncCycle({
          run: () => murals.runCycle(),
          intervalMs: env.MURAL_SYNC_INTERVAL_MS,
          logger,
        })
        // Lote 18: o ciclo da tarefa e do plano (`ASSIGNMENT_CYCLE_INTERVAL_MS=0` o desliga). Revisão
        // da E3: a mesma volta descarta as prévias da planilha com mais de 7 dias, de todas as escolas
        // (cada pedido da planilha de uma escola também descarta as dela; a falha fica no log).
        assignmentCycle = startAssignmentCycle({
          run: async () => {
            try {
              await assignments.runCycle()
            } finally {
              await students.expireStalePreviews()
            }
          },
          intervalMs: env.ASSIGNMENT_CYCLE_INTERVAL_MS,
          logger,
        })
      }
    },
    async stop() {
      // Os ciclos primeiro: nenhuma volta nova começa e a que está em voo termina antes da conexão.
      await Promise.all([identityCycle?.stop(), muralCycle?.stop(), assignmentCycle?.stop()])
      await server?.stop()
      await connection.close()
    },
  }
}
