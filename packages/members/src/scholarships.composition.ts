import type { Logger } from '@sistemazero/core/logging'
import { ScholarshipService } from './application/scholarships/scholarship.service'
import { ScholarshipCycleService } from './application/scholarships/scholarship-cycle.service'
import type { AuthGateway } from './domain/ports/auth-gateway.port'
import type { MessagingGateway } from './domain/ports/messaging-gateway.port'
import { createFamilyAuthorityHttpGateway } from './infrastructure/gateways/family-authority-http.gateway'
import { createScholarshipFamilyDirectoryHttpGateway } from './infrastructure/gateways/scholarship-family-directory-http.gateway'
import { createStaffAccessRightsAuthorityHttpGateway } from './infrastructure/gateways/staff-access-rights-authority-http.gateway'
import type { Database, PgClient } from './infrastructure/persistence/drizzle/db'
import { DrizzleScholarshipRepository } from './infrastructure/persistence/drizzle/scholarship.repository'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'

const CYCLE_INTERVAL_MS = 15 * 60_000
/** Uma réplica por vez roda o ciclo das bolsas. */
export const SCHOLARSHIP_CYCLE_ADVISORY_LOCK_KEY = '30792292938117761'

/**
 * Bolsas próprias (P1-09), separadas do `composition-root`. Usa só variáveis já existentes:
 * sem Auth configurado, indicar/aprovar e a leitura da família respondem indisponíveis.
 */
export function createScholarships(input: {
  db: Database
  sql?: PgClient
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
    REQUIRE_ADMIN: boolean
    KIDS_COMMUNITY_URL?: string
    COMMUNITY_URL?: string
  }>
  clock: () => Date
  logger: Logger
  auth?: Pick<AuthGateway, 'getAccountIdentities'> | null
  messaging?: MessagingGateway | null
}) {
  const { env, clock, logger } = input
  const authHttp =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN }
      : null
  const repository = new DrizzleScholarshipRepository(input.db, clock)
  const families = authHttp ? createScholarshipFamilyDirectoryHttpGateway(authHttp) : undefined
  const service = new ScholarshipService({
    repository,
    families,
    staff: authHttp
      ? createStaffAccessRightsAuthorityHttpGateway({ ...authHttp, clock })
      : undefined,
    familyAuthority: authHttp
      ? createFamilyAuthorityHttpGateway({ ...authHttp, clock })
      : undefined,
    clock,
    logger,
  })
  const cycleService = new ScholarshipCycleService({
    repository,
    families,
    auth: input.auth ?? undefined,
    messaging: input.messaging ?? undefined,
    clock,
    logger,
    kidsUrl: env.KIDS_COMMUNITY_URL,
    familiaUrl: env.COMMUNITY_URL,
  })
  let timer: ReturnType<typeof setInterval> | null = null
  let cycle: Promise<void> | null = null
  const run = () => {
    if (cycle) return
    const work = () => cycleService.runCycle()
    cycle = (
      input.sql
        ? withSessionAdvisoryLock(input.sql, SCHOLARSHIP_CYCLE_ADVISORY_LOCK_KEY, work).then(
            () => {},
          )
        : work()
    )
      .catch((error) =>
        logger.error('scholarship.cycle_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        cycle = null
      })
  }
  return {
    service,
    cycle: cycleService,
    httpDeps: {
      scholarships: {
        service,
        internalToken: env.INTERNAL_API_TOKEN,
        requireAdminEnabled: env.REQUIRE_ADMIN,
      },
    },
    start() {
      timer = setInterval(run, CYCLE_INTERVAL_MS)
    },
    async stop() {
      if (timer) clearInterval(timer)
      if (cycle) await cycle
    },
  }
}
