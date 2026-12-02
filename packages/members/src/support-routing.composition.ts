import type { Logger } from '@sistemazero/core/logging'
import type { ActivityLearnerService } from './application/activity-library/activity-learner.service'
import type { LearningService } from './application/learning/learning.service'
import { GuardianHelpService } from './application/support-routing/guardian-help.service'
import { HelpRequestService } from './application/support-routing/help-request.service'
import {
  HelpRoutingCycleService,
  HelpRoutingStaffService,
} from './application/support-routing/help-routing-staff.service'
import type { TeacherThreadsService } from './application/teacher-threads/teacher-threads.service'
import type { GuardianAuthorizationAuthority } from './domain/ports/guardian-authorization.port'
import { createProfileAffiliationHttpDirectory } from './infrastructure/gateways/profile-affiliation-http.gateway'
import type { Database, PgClient } from './infrastructure/persistence/drizzle/db'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'
import { DrizzleSupportRoutingRepository } from './infrastructure/persistence/drizzle/support-routing.repository'
import { createHelpConversationWriter } from './infrastructure/support-routing/help-conversation-writer'
import type { LearnerSubjectFactory } from './interfaces/http/learner-subject'

const CYCLE_INTERVAL_MS = 5 * 60_000
/** Uma réplica por vez roda a recuperação das entregas de ajuda. */
export const HELP_ROUTING_CYCLE_ADVISORY_LOCK_KEY = '30792292938117762'

/**
 * Ajuda, recados e roteamento (P1-14), separados do `composition-root`. Consome o núcleo de recados
 * (escrita e leitura), a sessão de estudo e a autorização do responsável já existentes, sem variável
 * nova: sem Auth configurado, os vínculos e a leitura do responsável respondem indisponíveis.
 */
export function createSupportRouting(input: {
  db: Database
  sql?: PgClient
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
    REQUIRE_ADMIN: boolean
  }>
  clock: () => Date
  logger: Logger
  threads: Pick<TeacherThreadsService, 'studentPostByContext' | 'listForStudent' | 'getForStudent'>
  lessons: Pick<LearningService, 'helpOrigin'>
  activities?: Pick<ActivityLearnerService, 'read'>
  guardianAuthority: GuardianAuthorizationAuthority | undefined
  learnerSubject: LearnerSubjectFactory
}) {
  const { env, clock, logger } = input
  const repository = new DrizzleSupportRoutingRepository(input.db)
  const helpRequests = new HelpRequestService({
    repository,
    affiliations: createProfileAffiliationHttpDirectory({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
    }),
    writer: createHelpConversationWriter({ db: input.db, threads: input.threads }),
    lessons: input.lessons,
    activities: input.activities,
    clock,
    logger,
  })
  const guardianHelp = new GuardianHelpService({
    authority: input.guardianAuthority,
    threads: input.threads,
    repository,
    clock,
  })
  const helpRoutingStaff = new HelpRoutingStaffService({ repository, clock })
  const cycleService = new HelpRoutingCycleService({
    repository,
    requests: helpRequests,
    clock,
    logger,
  })
  let timer: ReturnType<typeof setInterval> | null = null
  let cycle: Promise<void> | null = null
  const run = () => {
    if (cycle) return
    const work = () => cycleService.runCycle().then(() => {})
    cycle = (
      input.sql
        ? withSessionAdvisoryLock(input.sql, HELP_ROUTING_CYCLE_ADVISORY_LOCK_KEY, work).then(
            () => {},
          )
        : work()
    )
      .catch((error) =>
        logger.error('help.cycle_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        cycle = null
      })
  }
  return {
    helpRequests,
    cycle: cycleService,
    httpDeps: {
      supportRouting: {
        helpRequests,
        guardianHelp,
        helpRoutingStaff,
        learnerSubject: input.learnerSubject,
        internalToken: env.INTERNAL_API_TOKEN,
        requireAdminEnabled: env.REQUIRE_ADMIN,
      },
    },
    start() {
      if (timer) return
      timer = setInterval(run, CYCLE_INTERVAL_MS)
      timer.unref?.()
    },
    async stop() {
      if (timer) clearInterval(timer)
      timer = null
      await cycle
    },
  }
}
