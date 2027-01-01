import type { AccessDecision, LearnerAccessDecisionRequest } from '@sistemazero/core/access-rights'
import type { Logger } from '@sistemazero/core/logging'
import type { WorkContinuityService } from './application/access-rights/work-continuity.service'
import { ActivityAssessmentPlanService } from './application/activity-attempts/activity-assessment-plan.service'
import { ActivityAssessmentResultsService } from './application/activity-attempts/activity-assessment-results.service'
import {
  ActivityAttemptService,
  type ActivityObjectiveEvaluator,
  NO_CONFIRMER_IN_F1,
} from './application/activity-attempts/activity-attempt.service'
import { ActivityLearningService } from './application/activity-attempts/activity-learning.service'
import { ActivityMeasurementService } from './application/activity-attempts/activity-measurement.service'
import { activitySkillLabel } from './application/activity-attempts/activity-skill-label'
import type { GuardianCoverageSource } from './application/activity-attempts/guardian-catalogue'
import { RealizadorSummaryService } from './application/activity-attempts/realizador-summary.service'
import { PinnedRevisionActivityRules } from './application/activity-attempts/studio-objective-rules'
import { ActivityDemoService } from './application/activity-guidance/activity-demo.service'
import { ActivityDemoNoticeService } from './application/activity-guidance/activity-demo-notice.service'
import { ActivityGuidanceService } from './application/activity-guidance/activity-guidance.service'
import type { SuggesterNamesSource } from './application/activity-guidance/suggester-names'
import type { ActivityLearnerService } from './application/activity-library/activity-learner.service'
import type { JourneyCourseAuthority } from './application/journey-executions/journey-course-authority'
import { JourneyExecutionService } from './application/journey-executions/journey-execution.service'
import { SharedLearningService } from './application/shared-learning/shared-learning.service'
import { activeKidsCommunityOffer } from './domain/entitlement/community-offer'
import type { ActivityObjectiveMaterials } from './domain/ports/activity-objective-materials.port'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { GuardianAuthorizationAuthority } from './domain/ports/guardian-authorization.port'
import type { LearningRepository } from './domain/ports/learning-repository.port'
import { createActivityDemoNoticeHttpGateway } from './infrastructure/gateways/activity-demo-notice-http.gateway'
import { R2ActivityObjectiveMaterials } from './infrastructure/gateways/r2-activity-objective-materials'
import { DrizzleActivityAssessmentGradesRepository } from './infrastructure/persistence/drizzle/activity-assessment-grades.repository'
import { DrizzleActivityAssessmentPlansRepository } from './infrastructure/persistence/drizzle/activity-assessment-plans.repository'
import { DrizzleActivityAssessmentResultsRepository } from './infrastructure/persistence/drizzle/activity-assessment-results.repository'
import { DrizzleActivityAttemptObjectsRepository } from './infrastructure/persistence/drizzle/activity-attempt-objects.repository'
import { DrizzleActivityAttemptRepository } from './infrastructure/persistence/drizzle/activity-attempts.repository'
import { DrizzleActivityCatalogueReader } from './infrastructure/persistence/drizzle/activity-catalogue.reader'
import { DrizzleActivityDemoNoticeRepository } from './infrastructure/persistence/drizzle/activity-demo-notice.repository'
import { DrizzleActivityDemoPrivateRepository } from './infrastructure/persistence/drizzle/activity-demo-private.repository'
import { DrizzleActivityDemoRepository } from './infrastructure/persistence/drizzle/activity-demos.repository'
import { DrizzleActivityLearningRepository } from './infrastructure/persistence/drizzle/activity-learning.repository'
import { DrizzleActivityLibraryRepository } from './infrastructure/persistence/drizzle/activity-library.repository'
import { DrizzleActivityMeasurementRepository } from './infrastructure/persistence/drizzle/activity-measurements.repository'
import { DrizzleActivitySuggestionRepository } from './infrastructure/persistence/drizzle/activity-suggestions.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { readActiveEntitlements } from './infrastructure/persistence/drizzle/entitlement.repository'
import {
  DrizzleAssessmentShareLinksRepository,
  DrizzleRealizadorPlacementsRepository,
} from './infrastructure/persistence/drizzle/realizador-summary.repository'
import type { LearnerSubjectFactory } from './interfaces/http/learner-subject'
import type { ActivityGuidanceRoutesDeps } from './interfaces/http/routes/activity-guidance.routes'
import type { activityLearningRoutes } from './interfaces/http/routes/activity-learning.routes'
import type { ActivityPlayerRoutesDeps } from './interfaces/http/routes/activity-player.routes'

/**
 * Player de atividades, dupla e execução da Jornada (P1-11), separados do `composition-root`.
 * Consome sem editar a leitura da P1-10, a decisão e a continuidade da P1-03, a cobertura do
 * responsável, a checagem de acesso das aulas e o avaliador de objetivos das seções. Sem
 * variável nova: sem Auth configurado, sessão de estudo e responsável respondem indisponíveis.
 */
export function createActivityPlayer(input: {
  db: Database
  env: Readonly<{
    INTERNAL_API_TOKEN?: string
    GATEWAY_URL?: string
    MEMBERS_HMAC_SECRET?: string
    COMMUNITY_URL?: string
    R2_ACCOUNT_ID?: string
    R2_ACCESS_KEY_ID?: string
    R2_SECRET_ACCESS_KEY?: string
    R2_PRIVATE_BUCKET?: string
  }>
  clock: () => Date
  logger: Logger
  studyOrigin?: import('./domain/ports/learner-legacy-access-origin-authority.port').LearnerLegacyAccessOriginAuthority
  access: { decide(input: LearnerAccessDecisionRequest): Promise<AccessDecision> }
  continuity?: Pick<WorkContinuityService, 'prepareStart'>
  coverage: GuardianCoverageSource
  reader: Pick<ActivityLearnerService, 'read'>
  evaluator: ActivityObjectiveEvaluator | null
  objectiveMaterials?: ActivityObjectiveMaterials | null
  courses: Pick<CourseRepository, 'findOutline'>
  structures: Pick<LearningRepository, 'getStructure'>
  journeyAuthority: JourneyCourseAuthority
  guardianAuthority: GuardianAuthorizationAuthority | undefined
  learnerSubject: LearnerSubjectFactory
  /** Nome público dos adultos que sugerem atividades (Mesa da família, lote 3); sem ele, sem nome. */
  adultNames?: SuggesterNamesSource | null
}): {
  attempts: ActivityAttemptService
  noticeEnabled: boolean
  runNoticeCycle: () => Promise<unknown>
  httpDeps: {
    activityLearning: Parameters<typeof activityLearningRoutes>[0]
    activityPlayer: ActivityPlayerRoutesDeps
    activityGuidance: ActivityGuidanceRoutesDeps
  }
} {
  const repository = new DrizzleActivityAttemptRepository(input.db, input.clock)
  const privateObjects = new DrizzleActivityDemoPrivateRepository(input.db, input.clock)
  const noticeHttp =
    input.env.GATEWAY_URL && input.env.MEMBERS_HMAC_SECRET && input.env.COMMUNITY_URL
      ? createActivityDemoNoticeHttpGateway({
          gatewayUrl: input.env.GATEWAY_URL,
          hmacSecret: input.env.MEMBERS_HMAC_SECRET,
          clock: input.clock,
        })
      : null
  const notices =
    noticeHttp && input.env.COMMUNITY_URL
      ? new ActivityDemoNoticeService({
          repository: new DrizzleActivityDemoNoticeRepository(input.db, input.clock),
          recipient: noticeHttp.recipient,
          messaging: noticeHttp.messaging,
          clock: input.clock,
          appUrl: input.env.COMMUNITY_URL,
          retireEligibleDemo: (id) => privateObjects.retireEligibleDemo(id),
        })
      : null
  // A leitura publicada da P1-10 (sem estado): uma instância própria evita editar a composição dela.
  const library = new DrizzleActivityLibraryRepository(input.db, input.clock)
  const catalogue = new DrizzleActivityCatalogueReader(input.db, input.clock)
  const objectiveMaterials =
    input.objectiveMaterials === undefined
      ? input.env.R2_ACCOUNT_ID &&
        input.env.R2_ACCESS_KEY_ID &&
        input.env.R2_SECRET_ACCESS_KEY &&
        input.env.R2_PRIVATE_BUCKET
        ? new R2ActivityObjectiveMaterials({
            accountId: input.env.R2_ACCOUNT_ID,
            accessKeyId: input.env.R2_ACCESS_KEY_ID,
            secretAccessKey: input.env.R2_SECRET_ACCESS_KEY,
            bucket: input.env.R2_PRIVATE_BUCKET,
          })
        : null
      : input.objectiveMaterials
  const attempts = new ActivityAttemptService({
    catalogue,
    repository,
    library,
    access: input.access,
    studyOrigin: input.studyOrigin,
    async communityOffer(accountId, now) {
      const active = await readActiveEntitlements(input.db, accountId, now)
      return activeKidsCommunityOffer(
        active.map((entry) => entry.toSnapshot()),
        now,
      )
    },
    continuity: input.continuity,
    rules: new PinnedRevisionActivityRules(library, objectiveMaterials),
    evaluator: input.evaluator,
    confirmers: NO_CONFIRMER_IN_F1,
    clock: input.clock,
    logger: input.logger,
    // P1-11 F2: licença por arquivo no pedido da chave; o commit só aceita a emitida.
    objects: new DrizzleActivityAttemptObjectsRepository(input.db, input.clock),
  })
  const journeys = new JourneyExecutionService({
    repository,
    courses: input.courses,
    structures: input.structures,
    authority: input.journeyAuthority,
    attempts,
    clock: input.clock,
  })
  const shared = new SharedLearningService({
    catalogue,
    repository,
    library,
    attempts,
    guardian: input.guardianAuthority,
    coverage: input.coverage,
    clock: input.clock,
    logger: input.logger,
  })
  // Bibliotecas no Família (Etapa 3): mesma operação do responsável, catálogo e cobertura da dupla.
  const guidance = new ActivityGuidanceService({
    suggestions: new DrizzleActivitySuggestionRepository(input.db),
    repository,
    library,
    catalogue,
    attempts,
    guardian: input.guardianAuthority,
    coverage: input.coverage,
    clock: input.clock,
    adultNames: input.adultNames ?? null,
  })
  // "Experimentar como adulto": agregado próprio, sem tentativa, evidência nem conclusão.
  const demos = new ActivityDemoService({
    measureOpen: process.env.RAILWAY_ENVIRONMENT_NAME === 'staging',
    logger: input.logger,
    privateObjects,
    continuity: input.continuity,
    demos: new DrizzleActivityDemoRepository(),
    repository,
    library,
    guardian: input.guardianAuthority,
    coverage: input.coverage,
    clock: input.clock,
  })
  // Uma instância para o relatório do responsável e o resumo do Realizador.
  const realizadorLearning = new DrizzleActivityLearningRepository(activitySkillLabel)
  return {
    attempts,
    noticeEnabled: notices !== null,
    runNoticeCycle: () => notices?.runCycle() ?? Promise.resolve(null),
    httpDeps: {
      activityLearning: {
        learning: new ActivityLearningService({
          attempts,
          repository,
          learning: realizadorLearning,
          guardian: input.guardianAuthority,
          // A nota do responsável no item c da 2ª fase da OBMEP (18/12/2026).
          grades: new DrizzleActivityAssessmentGradesRepository(input.db),
          clock: input.clock,
        }),
        learnerSubject: input.learnerSubject,
        internalToken: input.env.INTERNAL_API_TOKEN,
      },
      activityGuidance: {
        guidance,
        demos,
        learnerSubject: input.learnerSubject,
        internalToken: input.env.INTERNAL_API_TOKEN,
      },
      activityPlayer: {
        attempts,
        measurements: new ActivityMeasurementService({
          attempts,
          repository: new DrizzleActivityMeasurementRepository(input.db, library, input.clock),
          clock: input.clock,
        }),
        assessmentResults: new ActivityAssessmentResultsService({
          repository: new DrizzleActivityAssessmentResultsRepository(input.db),
        }),
        // O plano da prova do Arquiteto e a escolha de mostrar o processo (18/12/2026).
        assessmentPlans: new ActivityAssessmentPlanService({
          attempts,
          repository: new DrizzleActivityAssessmentPlansRepository(input.db),
          clock: input.clock,
        }),
        // O Simulado do Realizador: o resumo da pessoa, o link e a sondagem (19/12/2026).
        realizador: new RealizadorSummaryService({
          attempts,
          repository,
          learning: realizadorLearning,
          shareLinks: new DrizzleAssessmentShareLinksRepository(input.db),
          placements: new DrizzleRealizadorPlacementsRepository(input.db),
          clock: input.clock,
        }),
        reader: input.reader,
        journeys,
        shared,
        learnerSubject: input.learnerSubject,
        internalToken: input.env.INTERNAL_API_TOKEN,
      },
    },
  }
}
