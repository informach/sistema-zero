import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import { AccessDecisionService } from './application/access-rights/access-decision.service'
import { AccessOperationsService } from './application/access-rights/access-operations.service'
import { MembersAccessPolicyAuthority } from './application/access-rights/access-policy.authority'
import { AccessShadowService } from './application/access-rights/access-shadow.service'
import { GuardianCoverageService } from './application/access-rights/guardian-coverage.service'
import { LearnerAccessService } from './application/access-rights/learner-access.service'
import { WorkAccessResolver } from './application/access-rights/work-access.resolver'
import { WorkContinuityService } from './application/access-rights/work-continuity.service'
import { ResolveLearnerExecutionService } from './application/learning/resolve-learner-execution.service'
import { activeKidsCommunityOffer } from './domain/entitlement/community-offer'
import { LearningIdentityUnavailableError } from './domain/learning/learning-identity.errors'
import type { AccessIdentityAuthority } from './domain/ports/access-scope.port'
import type { LearnerStorageAuthority } from './domain/ports/learner-storage-authority.port'
import { createAccessIdentityHttpGateway } from './infrastructure/gateways/access-identity-http.gateway'
import { createGuardianAuthorizationHttpGateway } from './infrastructure/gateways/guardian-authorization-http.gateway'
import { createLearnerStorageHttpGateway } from './infrastructure/gateways/learner-storage-http.gateway'
import { createScholarshipFamilyDirectoryHttpGateway } from './infrastructure/gateways/scholarship-family-directory-http.gateway'
import { createStaffAccessRightsAuthorityHttpGateway } from './infrastructure/gateways/staff-access-rights-authority-http.gateway'
import { DrizzleAccessRightsRepository } from './infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleAccessRightsOperationsRepository } from './infrastructure/persistence/drizzle/access-rights-operations.repository'
import { DrizzleWorkOwnership } from './infrastructure/persistence/drizzle/access-work-ownership.repository'
import type { Database, PgClient } from './infrastructure/persistence/drizzle/db'
import { observeAuditWait } from './infrastructure/persistence/drizzle/decision-audit-wait'
import { readActiveEntitlements } from './infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleLegacyEntitlementMigrationRepository } from './infrastructure/persistence/drizzle/legacy-entitlement-migration.repository'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'

const DAY = 86_400_000
/** Retenção das observações de sombra e da auditoria de decisões. */
export const ACCESS_SHADOW_RETENTION_DAYS = 30
export const ACCESS_DECISION_RETENTION_DAYS = 180
const CONTINUITY_INTERVAL_MS = 60_000
const PRUNE_INTERVAL_MS = 3_600_000
const PRUNE_BATCH = 5_000
/** Teto de lotes por ciclo: o ciclo nunca segura o lock por tempo indefinido. */
const PRUNE_MAX_BATCHES = 40
/** Uma réplica por vez roda a continuidade e a retenção (como os outros ciclos do Members). */
export const ACCESS_RIGHTS_ADVISORY_LOCK_KEY = '30792292938117760'

/**
 * Composição dos direitos positivos (P1-03), separada do `composition-root` para não disputar
 * as regiões das outras frentes. Sem Auth configurado, a identidade responde indisponível:
 * nenhuma decisão é liberada por falta de dependência.
 */
export function createAccessRights(input: {
  db: Database
  /** Cliente SQL do pool, para o lock de sessão do ciclo; ausente (provas), sem lock. */
  sql?: PgClient
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    MEMBERS_ACCESS_RIGHTS_TOKEN?: string
    ACCESS_SHADOW_SAMPLE_RATE?: number
  }>
  clock: () => Date
  logger: Logger
  parentControls: { forChild(profileId: string): Promise<ParentControls> }
  usage: {
    today(actor: { userId: string; accountId: string; counted: boolean }): Promise<{
      blocked: boolean
    }>
  }
}) {
  const { db, env, clock, logger } = input
  const auth =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN }
      : null
  const identity: AccessIdentityAuthority = auth
    ? createAccessIdentityHttpGateway(auth)
    : { scope: async () => null }
  const learnerStorage: LearnerStorageAuthority = auth
    ? createLearnerStorageHttpGateway({ ...auth, clock })
    : {
        read: async () => {
          throw new LearningIdentityUnavailableError()
        },
      }
  const guardian = auth ? createGuardianAuthorizationHttpGateway(auth) : undefined
  const rights = new DrizzleAccessRightsRepository(
    db,
    logger,
    input.sql,
    input.sql && process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'
      ? observeAuditWait(input.sql, logger)
      : undefined,
  )
  const operations = new DrizzleAccessRightsOperationsRepository(db)
  const ownership = new DrizzleWorkOwnership(db)
  // Apenas a chave técnica de novas linhas de auditoria. A ordem temporal do UUIDv7
  // concentra os INSERTs no índice sem mudar o relógio da decisão nem os ids dos direitos.
  const auditId = () => Bun.randomUUIDv7()
  const decisions = new AccessDecisionService({
    identity,
    policy: new MembersAccessPolicyAuthority({
      parentControls: input.parentControls,
      usage: input.usage,
      ownership,
      clock,
      logger,
    }),
    rights,
    clock,
    id: auditId,
    logger,
  })
  const learner = new LearnerAccessService({
    learner: new ResolveLearnerExecutionService(learnerStorage),
    decisions,
    rights,
    clock,
    id: auditId,
    logger,
  })
  const guardianCoverage = new GuardianCoverageService({
    async communityOffer(accountId, now) {
      const active = await readActiveEntitlements(db, accountId, now)
      return activeKidsCommunityOffer(
        active.map((row) => row.toSnapshot()),
        now,
      )
    },
    guardian,
    rights,
    operations,
    clock,
    logger,
  })
  const continuity = new WorkContinuityService({ rights, operations, ownership, clock, logger })
  // reviews-039/002: a equipe só opera direitos com a sessão regular própria atestada pelo Auth
  // (finalidade access_rights_admin). Sem o produtor implantado, o gateway falha fechado (503).
  const admin = auth
    ? createStaffAccessRightsAuthorityHttpGateway({
        baseUrl: auth.baseUrl,
        internalToken: auth.internalToken,
        clock,
      })
    : undefined
  const operationsService = new AccessOperationsService({
    operations,
    rights,
    clock,
    logger,
    admin,
    legacyMigration: new DrizzleLegacyEntitlementMigrationRepository(db, clock),
    legacyFamilyBridge: auth ? createScholarshipFamilyDirectoryHttpGateway(auth) : undefined,
    familySources: operations,
  })
  const shadow = new AccessShadowService({
    rights,
    operations,
    clock,
    id: () => randomUUID(),
    logger,
    sampleRate: env.ACCESS_SHADOW_SAMPLE_RATE ?? 0.1,
  })
  const works = new WorkAccessResolver({ decisions, ownership })

  let continuityTimer: ReturnType<typeof setInterval> | null = null
  let cycle: Promise<void> | null = null
  let lastPrune = 0
  const runCycle = () => {
    if (cycle) return
    const work = async () => {
      await continuity.runCycle()
      const now = clock().getTime()
      if (now - lastPrune < PRUNE_INTERVAL_MS) return
      lastPrune = now
      const cutoffs = {
        shadow: new Date(now - ACCESS_SHADOW_RETENTION_DAYS * DAY),
        decisions: new Date(now - ACCESS_DECISION_RETENTION_DAYS * DAY),
      }
      const total = { shadow: 0, decisions: 0 }
      // Drena em lotes até esvaziar o atraso (com teto por ciclo): a auditoria cresce com o jogo.
      for (let batch = 0; batch < PRUNE_MAX_BATCHES; batch += 1) {
        const pruned = await operations.prune(cutoffs, PRUNE_BATCH)
        total.shadow += pruned.shadow
        total.decisions += pruned.decisions
        if (pruned.shadow < PRUNE_BATCH && pruned.decisions < PRUNE_BATCH) break
      }
      if (total.shadow || total.decisions) logger.info('access.retention.pruned', total)
    }
    cycle = (
      input.sql
        ? withSessionAdvisoryLock(input.sql, ACCESS_RIGHTS_ADVISORY_LOCK_KEY, work).then(() => {})
        : work()
    )
      .catch((error) =>
        logger.error('access.continuity.cycle_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        cycle = null
      })
  }

  return {
    rights,
    operations,
    decisions,
    learner,
    guardianCoverage,
    continuity,
    operationsService,
    shadow,
    works,
    internalRoutes: {
      learner,
      guardianCoverage,
      continuity,
      rights,
      clock,
      token: env.MEMBERS_ACCESS_RIGHTS_TOKEN,
    },
    arquipelago: { learner, cobertura: guardianCoverage },
    start() {
      continuityTimer = setInterval(runCycle, CONTINUITY_INTERVAL_MS)
    },
    async stop() {
      if (continuityTimer) clearInterval(continuityTimer)
      if (cycle) await cycle
    },
  }
}

/** Rotas HTTP dos direitos para o `createServer` (S2S, equipe e responsável). */
export function accessRightsHttpDeps(
  accessRights: ReturnType<typeof createAccessRights>,
  env: Readonly<{ INTERNAL_API_TOKEN?: string; REQUIRE_ADMIN: boolean }>,
) {
  return {
    accessRightsInternal: accessRights.internalRoutes,
    accessRightsAdmin: {
      service: accessRights.operationsService,
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    familyAccess: {
      service: accessRights.guardianCoverage,
      internalToken: env.INTERNAL_API_TOKEN,
    },
  }
}
