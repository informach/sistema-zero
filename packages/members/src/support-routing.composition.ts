import type { Logger } from '@sistemazero/core/logging'
import type { ActivityLearnerService } from './application/activity-library/activity-learner.service'
import { GuardianHelpService } from './application/support-routing/guardian-help.service'
import {
  type HelpLessonOriginReader,
  HelpRequestService,
  type HelpWorkshopOriginReader,
} from './application/support-routing/help-request.service'
import {
  HelpRoutingCycleService,
  HelpRoutingStaffService,
} from './application/support-routing/help-routing-staff.service'
import {
  type SchoolWorkshopHelpScope,
  SchoolWorkshopHelpService,
} from './application/support-routing/school-workshop-help.service'
import { ConversationDeliveryLifecycleUnavailableError } from './domain/conversations/conversation-delivery-lifecycle'
import { StaffConversationAuthorityUnavailableError } from './domain/conversations/staff-conversation-authorization'
import type { GuardianAuthorizationAuthority } from './domain/ports/guardian-authorization.port'
import { createConversationDeliveryLifecycleHttpGateway } from './infrastructure/gateways/conversation-delivery-lifecycle-http.gateway'
import { createProfileAffiliationHttpDirectory } from './infrastructure/gateways/profile-affiliation-http.gateway'
import { createStaffConversationAuthorityHttpGateway } from './infrastructure/gateways/staff-conversation-authority-http.gateway'
import type { Database, PgClient } from './infrastructure/persistence/drizzle/db'
import { DrizzleGuardianConversationReader } from './infrastructure/persistence/drizzle/guardian-conversation.reader'
import { DrizzleSchoolWorkshopHelpConversations } from './infrastructure/persistence/drizzle/school-workshop-help.repository'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'
import { DrizzleSupportRoutingRepository } from './infrastructure/persistence/drizzle/support-routing.repository'
import { DrizzleSystemTeamConversationTargetReader } from './infrastructure/persistence/drizzle/system-team-conversation-target.reader'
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
  lessons: HelpLessonOriginReader
  workshops?: HelpWorkshopOriginReader
  /** E-7: as turmas da escola que a educadora pode ver agora (o serviço das oficinas). */
  schoolWorkshops?: SchoolWorkshopHelpScope
  activities?: Pick<ActivityLearnerService, 'read'>
  guardianAuthority: GuardianAuthorizationAuthority | undefined
  learnerSubject: LearnerSubjectFactory
}) {
  const { env, clock, logger } = input
  const repository = new DrizzleSupportRoutingRepository(input.db, clock)
  const lifecycle =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createConversationDeliveryLifecycleHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        })
      : {
          async read() {
            throw new ConversationDeliveryLifecycleUnavailableError()
          },
        }
  const helpRequests = new HelpRequestService({
    repository,
    lifecycle,
    affiliations: createProfileAffiliationHttpDirectory({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    writer: createHelpConversationWriter({ db: input.db, lifecycle, clock }),
    lessons: input.lessons,
    workshops: input.workshops,
    activities: input.activities,
    clock,
    logger,
  })
  const guardianHelp = new GuardianHelpService({
    authority: input.guardianAuthority,
    reader: new DrizzleGuardianConversationReader(input.db, clock),
    repository,
    clock,
  })
  const helpRoutingStaff = new HelpRoutingStaffService({
    repository,
    clock,
    targets: new DrizzleSystemTeamConversationTargetReader(input.db, clock),
    authority:
      env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
        ? createStaffConversationAuthorityHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            clock,
          })
        : {
            async read() {
              throw new StaffConversationAuthorityUnavailableError()
            },
          },
  })
  const schoolWorkshopHelp = input.schoolWorkshops
    ? new SchoolWorkshopHelpService({
        live: input.schoolWorkshops,
        conversations: new DrizzleSchoolWorkshopHelpConversations(input.db, clock),
      })
    : undefined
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
      ...(schoolWorkshopHelp
        ? {
            schoolWorkshopHelp: {
              help: schoolWorkshopHelp,
              internalToken: env.INTERNAL_API_TOKEN,
            },
          }
        : {}),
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
