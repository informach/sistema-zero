import type {
  AccessDecision,
  GuardianCoverageRequest,
  GuardianCoverageResponse,
  LearnerAccessDecisionRequest,
} from '@sistemazero/core/access-rights'
import type { Logger } from '@sistemazero/core/logging'
import type { CheckAccessService } from './application/access/check-access.service'
import type { WorkContinuityService } from './application/access-rights/work-continuity.service'
import {
  ActivityAttemptService,
  type ActivityObjectiveEvaluator,
  type ActivityRuleSource,
  NO_CONFIRMER_IN_F1,
} from './application/activity-attempts/activity-attempt.service'
import { ActivityDemoService } from './application/activity-guidance/activity-demo.service'
import { ActivityGuidanceService } from './application/activity-guidance/activity-guidance.service'
import type { ActivityLearnerService } from './application/activity-library/activity-learner.service'
import { JourneyExecutionService } from './application/journey-executions/journey-execution.service'
import { SharedLearningService } from './application/shared-learning/shared-learning.service'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { GuardianAuthorizationAuthority } from './domain/ports/guardian-authorization.port'
import type { LearningRepository } from './domain/ports/learning-repository.port'
import { DrizzleActivityAttemptRepository } from './infrastructure/persistence/drizzle/activity-attempts.repository'
import { DrizzleActivityCatalogueReader } from './infrastructure/persistence/drizzle/activity-catalogue.reader'
import { DrizzleActivityDemoRepository } from './infrastructure/persistence/drizzle/activity-demos.repository'
import { DrizzleActivityLibraryRepository } from './infrastructure/persistence/drizzle/activity-library.repository'
import { DrizzleActivitySuggestionRepository } from './infrastructure/persistence/drizzle/activity-suggestions.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import type { LearnerSubjectFactory } from './interfaces/http/learner-subject'
import type { ActivityGuidanceRoutesDeps } from './interfaces/http/routes/activity-guidance.routes'
import type { ActivityPlayerRoutesDeps } from './interfaces/http/routes/activity-player.routes'

/**
 * Regra executável do `native_check` ainda sem convenção (pedido F3 à coordenação, P1-10): toda
 * conferência automática responde "indisponível" e nunca aprova. Os critérios de observação
 * seguem pela declaração da criança.
 */
export const UNRESOLVED_ACTIVITY_RULES: ActivityRuleSource = { resolve: async () => null }

/**
 * Player de atividades, dupla e execução da Jornada (P1-11), separados do `composition-root`.
 * Consome sem editar a leitura da P1-10, a decisão e a continuidade da P1-03, a cobertura do
 * responsável, a checagem de acesso das aulas e o avaliador de objetivos das seções. Sem
 * variável nova: sem Auth configurado, sessão de estudo e responsável respondem indisponíveis.
 */
export function createActivityPlayer(input: {
  db: Database
  env: Readonly<{ INTERNAL_API_TOKEN?: string }>
  clock: () => Date
  logger: Logger
  access: { decide(input: LearnerAccessDecisionRequest): Promise<AccessDecision> }
  continuity?: Pick<WorkContinuityService, 'prepareStart'>
  coverage: { coverage(input: GuardianCoverageRequest): Promise<GuardianCoverageResponse> }
  reader: Pick<ActivityLearnerService, 'read'>
  evaluator: ActivityObjectiveEvaluator | null
  rules?: ActivityRuleSource
  courses: Pick<CourseRepository, 'findOutline'>
  structures: Pick<LearningRepository, 'getStructure'>
  courseAccess: Pick<CheckAccessService, 'requireById'>
  guardianAuthority: GuardianAuthorizationAuthority | undefined
  learnerSubject: LearnerSubjectFactory
}): {
  attempts: ActivityAttemptService
  httpDeps: {
    activityPlayer: ActivityPlayerRoutesDeps
    activityGuidance: ActivityGuidanceRoutesDeps
  }
} {
  const repository = new DrizzleActivityAttemptRepository(input.db, input.clock)
  // A leitura publicada da P1-10 (sem estado): uma instância própria evita editar a composição dela.
  const library = new DrizzleActivityLibraryRepository(input.db, input.clock)
  const catalogue = new DrizzleActivityCatalogueReader(input.db, input.clock)
  const attempts = new ActivityAttemptService({
    catalogue,
    repository,
    library,
    access: input.access,
    continuity: input.continuity,
    rules: input.rules ?? UNRESOLVED_ACTIVITY_RULES,
    evaluator: input.evaluator,
    confirmers: NO_CONFIRMER_IN_F1,
    clock: input.clock,
    logger: input.logger,
  })
  const journeys = new JourneyExecutionService({
    repository,
    courses: input.courses,
    structures: input.structures,
    access: input.courseAccess,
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
  })
  // "Experimentar como adulto": agregado próprio, sem tentativa, evidência nem conclusão.
  const demos = new ActivityDemoService({
    demos: new DrizzleActivityDemoRepository(input.db),
    repository,
    library,
    guardian: input.guardianAuthority,
    coverage: input.coverage,
    clock: input.clock,
  })
  return {
    attempts,
    httpDeps: {
      activityGuidance: {
        guidance,
        demos,
        learnerSubject: input.learnerSubject,
        internalToken: input.env.INTERNAL_API_TOKEN,
      },
      activityPlayer: {
        attempts,
        reader: input.reader,
        journeys,
        shared,
        learnerSubject: input.learnerSubject,
        internalToken: input.env.INTERNAL_API_TOKEN,
      },
    },
  }
}
