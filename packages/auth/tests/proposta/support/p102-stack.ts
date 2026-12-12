/**
 * Montagem da prova de aceite da P1-02: Auth composto no próprio processo do teste (repositórios
 * Drizzle reais, relógio real, banco descartável com as migrations oficiais) e Members e Hub
 * completos em processos separados (`createApplication` real de cada serviço, cada um com seu
 * banco descartável). Os três conversam só por HTTP, com os tokens próprios de cada fronteira.
 *
 * Não há dublê de autoridade: as políticas são publicadas pelos repositórios reais, a guarda nasce
 * da declaração aceita, o segundo responsável aceita um convite real e a admissão passa pela reserva
 * e pela materialização do Members. O relógio é o real porque o Members confere a janela de 2 s das
 * respostas do Auth e o Auth confere a das respostas do Members.
 */
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { ResourceRef } from '@sistemazero/core/access-rights'
import type { AssurancePolicyDocument } from '@sistemazero/core/assurance'
import type { ProfileGuardianPermission, VerifiedActor } from '@sistemazero/core/family-identity'
import type { GuardianshipPolicyDocument } from '@sistemazero/core/guardianship'
import { createLogger } from '@sistemazero/core/logging'
import type { PrepareFamilyProfileCommand } from '@sistemazero/core/profile-admission'
import {
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
  sha256Hex,
} from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { JourneyHistoryReviewService } from '../../../../members/src/application/gamification/journey-history-review.service'
import { createHistoryIdentitySourceHttpGateway } from '../../../../members/src/infrastructure/gateways/history-identity-source-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../../../../members/src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { DrizzleJourneyHistoryReviewRepository } from '../../../../members/src/infrastructure/persistence/drizzle/journey-history-review.repository'
import { schema as membersSchema } from '../../../../members/src/infrastructure/persistence/drizzle/schema'
import { ConsentService } from '../../../src/application/consents/consent.service'
import { FamilyMembershipService } from '../../../src/application/family/family-membership.service'
import { GuardianService } from '../../../src/application/guardians/guardian.service'
import { GuardianGovernanceService } from '../../../src/application/guardians/guardian-governance.service'
import { GuardianInvitationService } from '../../../src/application/guardians/guardian-invitation.service'
import { AdultRemovalOrchestratorService } from '../../../src/application/internal/adult-removal-orchestrator.service'
import { InspectHistoryIdentitiesService } from '../../../src/application/internal/inspect-history-identities.service'
import { ParentReportDeliveryService } from '../../../src/application/internal/parent-report-delivery.service'
import { ParentReportGamesService } from '../../../src/application/internal/parent-report-games.service'
import { ReadAccessIdentityService } from '../../../src/application/internal/read-access-identity.service'
import { ReadAdultRemovalPurposeService } from '../../../src/application/internal/read-adult-removal-purpose.service'
import { ReadConversationDeliveryLifecycleService } from '../../../src/application/internal/read-conversation-delivery-lifecycle.service'
import { ReadGuardianAuthorizationService } from '../../../src/application/internal/read-guardian-authorization.service'
import { ReadLearnerCertificateIdentityService } from '../../../src/application/internal/read-learner-certificate-identity.service'
import { ReadLearnerLegacyAccessOriginService } from '../../../src/application/internal/read-learner-legacy-access-origin.service'
import { ReadLearnerLegacyAccessOriginV2Service } from '../../../src/application/internal/read-learner-legacy-access-origin-v2.service'
import { ReadLearnerStorageService } from '../../../src/application/internal/read-learner-storage.service'
import { ReadLearningEventDeliveryLifecycleService } from '../../../src/application/internal/read-learning-event-delivery-lifecycle.service'
import { ReadOwnParentSessionService } from '../../../src/application/internal/read-own-parent-session.service'
import { ReadOwnRegularSessionService } from '../../../src/application/internal/read-own-regular-session.service'
import { ReadProfileAffiliationsService } from '../../../src/application/internal/read-profile-affiliations.service'
import { ReadProfileAgeBandsService } from '../../../src/application/internal/read-profile-age-bands.service'
import { ReadRankingCohortFactsService } from '../../../src/application/internal/read-ranking-cohort-facts.service'
import { ReadStaffAccessRightsAuthorityService } from '../../../src/application/internal/read-staff-access-rights-authority.service'
import { ReadStaffConversationAuthorityService } from '../../../src/application/internal/read-staff-conversation-authority.service'
import { ReadStaffLearningPreviewService } from '../../../src/application/internal/read-staff-learning-preview.service'
import { ReadStaffRecipientDirectoryService } from '../../../src/application/internal/read-staff-recipient-directory.service'
import { FamilyAdmissionService } from '../../../src/application/profiles/family-admission.service'
import { ProfileAdmissionService } from '../../../src/application/profiles/profile-admission.service'
import { ProfileAggregate } from '../../../src/domain/profile/profile.aggregate'
import { createAdultRemovalPeerHttpGateway } from '../../../src/infrastructure/gateways/adult-removal-peer-http.gateway'
import { createMembersLearnerMaterializationGateway } from '../../../src/infrastructure/gateways/members-learner-materialization.gateway'
import { createMembersProfileCapacityGateway } from '../../../src/infrastructure/gateways/members-profile-capacity.gateway'
import { createMembersProfileJourneyGateway } from '../../../src/infrastructure/gateways/members-profile-journey.gateway'
import { DrizzleAccessIdentityRepository } from '../../../src/infrastructure/persistence/drizzle/access-identity.repository'
import { DrizzleAdultAuthDetachmentRepository } from '../../../src/infrastructure/persistence/drizzle/adult-auth-detachment.repository'
import { DrizzleAdultRemovalCaseRepository } from '../../../src/infrastructure/persistence/drizzle/adult-removal-case.repository'
import { DrizzleAdultRemovalFinalizationRepository } from '../../../src/infrastructure/persistence/drizzle/adult-removal-finalization.repository'
import { DrizzleAdultRemovalOperationRepository } from '../../../src/infrastructure/persistence/drizzle/adult-removal-operation.repository'
import { DrizzleAdultRemovalPreflightRepository } from '../../../src/infrastructure/persistence/drizzle/adult-removal-preflight.repository'
import { DrizzleAdultRemovalPurposeRepository } from '../../../src/infrastructure/persistence/drizzle/adult-removal-purpose.repository'
import { DrizzleAdultRemovalSchedule } from '../../../src/infrastructure/persistence/drizzle/adult-removal-schedule.repository'
import { DrizzleAssurancePolicyRepository } from '../../../src/infrastructure/persistence/drizzle/assurance-policy.repository'
import { DrizzleConsentRepository } from '../../../src/infrastructure/persistence/drizzle/consent.repository'
import { DrizzleConsentPolicyRepository } from '../../../src/infrastructure/persistence/drizzle/consent-policy.repository'
import { DrizzleConversationDeliveryLifecycleRepository } from '../../../src/infrastructure/persistence/drizzle/conversation-delivery-lifecycle.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyAdmissionRepository } from '../../../src/infrastructure/persistence/drizzle/family-admission.repository'
import { DrizzleFamilyAuthorityRepository } from '../../../src/infrastructure/persistence/drizzle/family-authority.repository'
import { attachLegacyProfileGuardian } from '../../../src/infrastructure/persistence/drizzle/family-bootstrap'
import { DrizzleFamilyMembershipRepository } from '../../../src/infrastructure/persistence/drizzle/family-membership.repository'
import { DrizzleFamilyProfileCreationRepository } from '../../../src/infrastructure/persistence/drizzle/family-profile-creation.repository'
import { DrizzleGuardianAuthorizationRepository } from '../../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleGuardianGovernanceRepository } from '../../../src/infrastructure/persistence/drizzle/guardian-governance.repository'
import { DrizzleGuardianInvitationRepository } from '../../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleGuardianshipPolicyRepository } from '../../../src/infrastructure/persistence/drizzle/guardianship-policy.repository'
import { DrizzleHistoryIdentityInspectionRepository } from '../../../src/infrastructure/persistence/drizzle/history-identity-inspection.repository'
import { DrizzleLearnerCertificateIdentityRepository } from '../../../src/infrastructure/persistence/drizzle/learner-certificate-identity.repository'
import { DrizzleLearnerLegacyAccessOriginRepository } from '../../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin.repository'
import { DrizzleLearnerLegacyAccessOriginV2Repository } from '../../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository'
import { DrizzleLearnerStorageRepository } from '../../../src/infrastructure/persistence/drizzle/learner-storage.repository'
import { DrizzleLearningEventDeliveryLifecycleRepository } from '../../../src/infrastructure/persistence/drizzle/learning-event-delivery-lifecycle.repository'
import { DrizzleLegacyFamilyBridgeRepository } from '../../../src/infrastructure/persistence/drizzle/legacy-family-bridge.repository'
import { DrizzleOwnParentSessionRepository } from '../../../src/infrastructure/persistence/drizzle/own-parent-session.repository'
import { DrizzleOwnRegularSessionRepository } from '../../../src/infrastructure/persistence/drizzle/own-regular-session.repository'
import { DrizzleOwnedLearningProfileRepository } from '../../../src/infrastructure/persistence/drizzle/owned-learning-profile.repository'
import { DrizzleParentReportDeliveryRepository } from '../../../src/infrastructure/persistence/drizzle/parent-report-delivery.repository'
import { DrizzleProfileRepository } from '../../../src/infrastructure/persistence/drizzle/profile.repository'
import { DrizzleProfileAdmissionRepository } from '../../../src/infrastructure/persistence/drizzle/profile-admission.repository'
import { DrizzleProfileAffiliationsRepository } from '../../../src/infrastructure/persistence/drizzle/profile-affiliations.repository'
import { DrizzleRankingCohortFactsRepository } from '../../../src/infrastructure/persistence/drizzle/ranking-cohort-facts.repository'
import {
  profileAdmissionAttempts,
  profileAdmissions,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  refreshTokens,
  users,
} from '../../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffAccessRightsAuthorityRepository } from '../../../src/infrastructure/persistence/drizzle/staff-access-rights-authority.repository'
import { DrizzleStaffConversationAuthorityRepository } from '../../../src/infrastructure/persistence/drizzle/staff-conversation-authority.repository'
import { DrizzleStaffLearningPreviewRepository } from '../../../src/infrastructure/persistence/drizzle/staff-learning-preview.repository'
import { DrizzleStaffRecipientDirectoryRepository } from '../../../src/infrastructure/persistence/drizzle/staff-recipient-directory.repository'
import { DrizzleStudyAccessRepository } from '../../../src/infrastructure/persistence/drizzle/study-access.repository'
import { buildErrorResponse } from '../../../src/interfaces/http/error-handler'
import { accessIdentityRoutes } from '../../../src/interfaces/http/routes/access-identity.routes'
import { adultRemovalPurposeRoutes } from '../../../src/interfaces/http/routes/adult-removal-purpose.routes'
import { conversationDeliveryLifecycleRoutes } from '../../../src/interfaces/http/routes/conversation-delivery-lifecycle.routes'
import {
  familyAuthorityRoutes,
  legacyFamilyBridgeRoutes,
} from '../../../src/interfaces/http/routes/family-authority.routes'
import { familyMembershipRoutes } from '../../../src/interfaces/http/routes/family-membership.routes'
import { guardianAuthorizationRoutes } from '../../../src/interfaces/http/routes/guardian-authorization.routes'
import { historyIdentityInspectionRoutes } from '../../../src/interfaces/http/routes/history-identity-inspection.routes'
import { internalProfileAgeBandsRoutes } from '../../../src/interfaces/http/routes/internal-profile-age-bands.routes'
import { internalProfileIdentitiesRoutes } from '../../../src/interfaces/http/routes/internal-profile-identities.routes'
import { learnerCertificateIdentityRoutes } from '../../../src/interfaces/http/routes/learner-certificate-identity.routes'
import { learnerLegacyAccessOriginRoutes } from '../../../src/interfaces/http/routes/learner-legacy-access-origin.routes'
import { learnerLegacyAccessOriginV2Routes } from '../../../src/interfaces/http/routes/learner-legacy-access-origin-v2.routes'
import { learnerStorageRoutes } from '../../../src/interfaces/http/routes/learner-storage.routes'
import { learningEventDeliveryLifecycleRoutes } from '../../../src/interfaces/http/routes/learning-event-delivery-lifecycle.routes'
import { ownParentSessionRoutes } from '../../../src/interfaces/http/routes/own-parent-session.routes'
import { ownRegularSessionRoutes } from '../../../src/interfaces/http/routes/own-regular-session.routes'
import { ownedLearningProfileRoutes } from '../../../src/interfaces/http/routes/owned-learning-profile.routes'
import { parentConsentsRoutes } from '../../../src/interfaces/http/routes/parent-consents.routes'
import { parentReportDeliveryRoutes } from '../../../src/interfaces/http/routes/parent-report-delivery.routes'
import { parentReportGamesRoutes } from '../../../src/interfaces/http/routes/parent-report-games.routes'
import { profileAffiliationsRoutes } from '../../../src/interfaces/http/routes/profile-affiliations.routes'
import { rankingCohortFactsRoutes } from '../../../src/interfaces/http/routes/ranking-cohort-facts.routes'
import { staffAccessRightsAuthorityRoutes } from '../../../src/interfaces/http/routes/staff-access-rights-authority.routes'
import { staffConversationAuthorityRoutes } from '../../../src/interfaces/http/routes/staff-conversation-authority.routes'
import { staffLearningPreviewRoutes } from '../../../src/interfaces/http/routes/staff-learning-preview.routes'
import { staffRecipientDirectoryRoutes } from '../../../src/interfaces/http/routes/staff-recipient-directory.routes'
import { reserveServicePort } from './service-port-reservation'

/** Servidor local e caminho nomeado: a prova nunca aponta para um banco que não seja descartável. */
/** Criança de 9 anos hoje: data fixa venceria quando ela fizesse 18. */
function childBirthDate() {
  const [year, month, day] = saoPauloDayKey(new Date()).split('-').map(Number) as [
    number,
    number,
    number,
  ]
  const date = new Date(Date.UTC(year - 9, month - 1, day))
  // No ano sem 29/02, o último dia de fevereiro mantém nove anos no dia civil atual.
  if (date.getUTCMonth() !== month - 1) date.setUTCDate(0)
  return date.toISOString().slice(0, 10)
}

export function p102DatabaseUrl() {
  const configured = process.env.P102_TEST_DATABASE_URL
  if (process.env.P102_TEST_REQUIRED === '1' && !configured)
    throw new Error('P102_TEST_DATABASE_URL obrigatória.')
  if (!configured) return null
  const target = new URL(configured)
  if (
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(target.pathname)
  )
    throw new Error('A prova da P1-02 exige PostgreSQL local descartável identificado.')
  return configured
}

const tokens = {
  authInternal: 'p102-auth-internal-token-0123456789abcdef',
  membersInternal: 'p102-members-internal-token-0123456789ab',
  membersAdmission: 'p102-members-admission-token-0123456789a',
  membersAccessRights: 'p102-members-access-rights-token-0123456789',
  hubInternal: 'p102-hub-internal-token-0123456789abcdef',
  parentReportHmac: 'p102-parent-report-members-hmac-0123456789',
} as const

type Ready = { port: number; databaseUrl: string }
type Service = { url: string; databaseUrl: string; stop(): Promise<void> }

/** Lê a linha `PREFIXO {json}` e continua drenando o stdout, para o pipe nunca encher. */
async function spawnService(
  name: string,
  script: string,
  env: Record<string, string>,
  prefix: string,
): Promise<Service> {
  const proc = Bun.spawn(['bun', script], {
    cwd: path.resolve(path.dirname(script), '../..'),
    env: { ...process.env, ...env },
    stdin: 'pipe',
    stdout: 'pipe',
    stderr: 'inherit',
  })
  const ready = new Promise<Ready>((resolve, reject) => {
    void (async () => {
      const reader = proc.stdout.getReader(),
        decoder = new TextDecoder()
      let buffer = '',
        found = false
      try {
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          if (found) continue
          buffer += decoder.decode(value, { stream: true })
          for (let index = buffer.indexOf('\n'); index >= 0; index = buffer.indexOf('\n')) {
            const line = buffer.slice(0, index)
            buffer = buffer.slice(index + 1)
            if (line.startsWith(`${prefix} `)) {
              found = true
              buffer = ''
              resolve(JSON.parse(line.slice(prefix.length + 1)) as Ready)
              break
            }
          }
        }
      } catch (cause) {
        if (!found) reject(cause)
      }
      if (!found) reject(new Error(`${name} encerrou antes de ficar pronto.`))
    })()
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = async () => {
    if (proc.exitCode !== null || proc.signalCode !== null) return
    proc.kill('SIGTERM')
    const forced = setTimeout(() => proc.kill('SIGKILL'), 20_000)
    try {
      await proc.exited
    } finally {
      clearTimeout(forced)
    }
  }
  try {
    const result = await Promise.race([
      ready,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${name} não ficou pronto em 120 s.`)), 120_000)
      }),
    ])
    return { url: `http://127.0.0.1:${result.port}`, databaseUrl: result.databaseUrl, stop }
  } catch (cause) {
    await stop()
    throw cause
  } finally {
    clearTimeout(timer)
  }
}

export type P102Stack = Awaited<ReturnType<typeof startP102Stack>>

export async function startP102Stack(configuredUrl: string) {
  const clock = () => new Date()
  const cleanups: (() => Promise<void>)[] = []
  const stop = async () => {
    for (const cleanup of cleanups.splice(0).reverse())
      await cleanup().catch((cause: unknown) => console.error(cause))
  }
  try {
    // Banco do Auth com as migrations oficiais.
    const target = new URL(configuredUrl)
    const databaseName = `p102_auth_${randomUUID().replaceAll('-', '')}`
    target.pathname = '/postgres'
    const admin = postgres(target.toString(), { max: 1, onnotice: () => {} })
    cleanups.push(() => admin.end({ timeout: 2 }))
    await admin.unsafe(`create database "${databaseName}"`)
    cleanups.push(async () => {
      await admin.unsafe(`drop database if exists "${databaseName}" with (force)`)
    })
    target.pathname = `/${databaseName}`
    // Migrador próprio, sem os NOTICE de identificador truncado das migrations oficiais.
    const migrator = postgres(target.toString(), { max: 1, onnotice: () => {} })
    try {
      await migrate(drizzle(migrator), {
        migrationsFolder: path.join(
          import.meta.dir,
          '../../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsSchema: 'drizzle',
        migrationsTable: 'auth_migrations',
      })
    } finally {
      await migrator.end({ timeout: 2 })
    }
    const connection: DbConnection = createDbConnection(target.toString(), { max: 10 })
    cleanups.push(() => connection.close())
    const db = connection.db

    // O Auth escuta antes de existir: Members e Hub precisam da URL dele para subir.
    let handler: (request: Request) => Response | Promise<Response> = () =>
      new Response('Auth ainda subindo.', { status: 503 })
    const server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: (request) => handler(request),
    })
    cleanups.push(() => server.stop(true))
    const authUrl = `http://127.0.0.1:${server.port}`
    const shared = {
      P102_TEST_DATABASE_URL: configuredUrl,
      P102_AUTH_BASE_URL: authUrl,
      P102_AUTH_INTERNAL_TOKEN: tokens.authInternal,
    }
    const packages = path.resolve(import.meta.dir, '../../../..')
    const hubPortReservation = await reserveServicePort()
    const hubReservedPort = hubPortReservation.port
    const releaseHubPort = hubPortReservation.release
    cleanups.push(releaseHubPort)
    // Members fornece acesso privado ao Hub. Cada processo entra na limpeza assim que sobe,
    // inclusive quando o segundo falha no boot; nenhum proxy/dublê substitui essa fronteira.
    const members = await spawnService(
      'Members',
      path.join(packages, 'members/tests/support/serve-members-for-p102.ts'),
      {
        ...shared,
        P102_MEMBERS_INTERNAL_TOKEN: tokens.membersInternal,
        P102_MEMBERS_ADMISSION_TOKEN: tokens.membersAdmission,
        P102_MEMBERS_ACCESS_RIGHTS_TOKEN: tokens.membersAccessRights,
        P102_HUB_BASE_URL: `http://127.0.0.1:${hubReservedPort}`,
        P102_HUB_INTERNAL_TOKEN: tokens.hubInternal,
        P102_PARENT_REPORT_HMAC_SECRET: tokens.parentReportHmac,
      },
      'P102_MEMBERS_READY',
    )
    cleanups.push(members.stop)
    // Soltar a reserva somente imediatamente antes de o processo real tomar a mesma porta.
    await releaseHubPort()
    const hub = await spawnService(
      'Hub',
      path.join(packages, 'hub/tests/support/serve-hub-for-p102.ts'),
      {
        ...shared,
        P102_HUB_INTERNAL_TOKEN: tokens.hubInternal,
        P102_PARENT_REPORT_HMAC_SECRET: tokens.parentReportHmac,
        P102_MEMBERS_BASE_URL: members.url,
        P102_MEMBERS_INTERNAL_TOKEN: tokens.membersInternal,
        P102_HUB_PORT: String(hubReservedPort),
      },
      'P102_HUB_READY',
    )
    cleanups.push(hub.stop)
    if (hub.url !== `http://127.0.0.1:${hubReservedPort}`)
      throw new Error('O Hub não tomou a porta reservada para os consumidores Members.')
    const membersSql = postgres(members.databaseUrl, { max: 2, onnotice: () => {} })
    cleanups.push(() => membersSql.end({ timeout: 2 }))
    const hubSql = postgres(hub.databaseUrl, { max: 2, onnotice: () => {} })
    cleanups.push(() => hubSql.end({ timeout: 2 }))

    // Auth composto como no composition-root, só com o que os cinco cenários usam.
    const logger = createLogger({ level: 'error' })
    const family = new DrizzleFamilyRepository(db, randomUUID, clock)
    const guardians = new GuardianService(family, clock)
    const governance = new GuardianGovernanceService(
      new DrizzleGuardianGovernanceRepository(db, clock),
    )
    const invitations = new GuardianInvitationService(
      new DrizzleGuardianInvitationRepository(db, randomUUID, clock),
      clock,
      randomUUID,
    )
    const creation = new DrizzleFamilyProfileCreationRepository(db, clock, randomUUID)
    const admission = new FamilyAdmissionService(
      new DrizzleFamilyAdmissionRepository(db, clock),
      createMembersProfileCapacityGateway({
        baseUrl: members.url,
        admissionToken: tokens.membersAdmission,
      }),
      createMembersLearnerMaterializationGateway({
        baseUrl: members.url,
        admissionToken: tokens.membersAdmission,
      }),
      clock,
      logger,
    )
    const removal = new AdultRemovalOrchestratorService({
      schedule: new DrizzleAdultRemovalSchedule(db, clock, randomUUID),
      detachment: new DrizzleAdultAuthDetachmentRepository(db, clock),
      peers: [
        createAdultRemovalPeerHttpGateway({
          namespace: 'members',
          baseUrl: members.url,
          internalToken: tokens.membersInternal,
        }),
        createAdultRemovalPeerHttpGateway({
          namespace: 'hub',
          baseUrl: hub.url,
          internalToken: tokens.hubInternal,
        }),
      ],
      finalization: new DrizzleAdultRemovalFinalizationRepository(db, clock),
      logger,
    })
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        parentReportDeliveryRoutes({
          service: new ParentReportDeliveryService(
            new DrizzleParentReportDeliveryRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        rankingCohortFactsRoutes({
          service: new ReadRankingCohortFactsService(
            new DrizzleRankingCohortFactsRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        parentReportGamesRoutes({
          service: new ParentReportGamesService(
            new DrizzleParentReportDeliveryRepository(db, clock),
            clock,
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        guardianAuthorizationRoutes({
          service: new ReadGuardianAuthorizationService(
            new DrizzleGuardianAuthorizationRepository(db),
            clock,
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        accessIdentityRoutes({
          service: new ReadAccessIdentityService(
            new DrizzleAccessIdentityRepository(db, new DrizzleLearnerStorageRepository(db, clock)),
            clock,
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        adultRemovalPurposeRoutes({
          service: new ReadAdultRemovalPurposeService(
            new DrizzleAdultRemovalPurposeRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        new Elysia({ prefix: '/auth/internal' })
          .use(
            internalProfileIdentitiesRoutes({
              profiles: new DrizzleProfileRepository(db),
              internalToken: tokens.authInternal,
            }),
          )
          .use(
            internalProfileAgeBandsRoutes({
              read: new ReadProfileAgeBandsService(new DrizzleProfileRepository(db), clock),
              internalToken: tokens.authInternal,
            }),
          ),
      )
      .use(
        parentConsentsRoutes({
          service: new ConsentService(new DrizzleConsentRepository(db, clock, randomUUID)),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        familyAuthorityRoutes({
          authority: new DrizzleFamilyAuthorityRepository(db),
          clock,
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        legacyFamilyBridgeRoutes({
          bridge: new DrizzleLegacyFamilyBridgeRepository(db),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        learnerStorageRoutes({
          service: new ReadLearnerStorageService(new DrizzleLearnerStorageRepository(db, clock)),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        ownedLearningProfileRoutes({
          reader: new DrizzleOwnedLearningProfileRepository(db, clock),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        historyIdentityInspectionRoutes({
          service: new InspectHistoryIdentitiesService(
            new DrizzleHistoryIdentityInspectionRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        learningEventDeliveryLifecycleRoutes({
          service: new ReadLearningEventDeliveryLifecycleService(
            new DrizzleLearningEventDeliveryLifecycleRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        learnerLegacyAccessOriginRoutes({
          service: new ReadLearnerLegacyAccessOriginService(
            new DrizzleLearnerLegacyAccessOriginRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        learnerLegacyAccessOriginV2Routes({
          service: new ReadLearnerLegacyAccessOriginV2Service(
            new DrizzleLearnerLegacyAccessOriginV2Repository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        profileAffiliationsRoutes({
          service: new ReadProfileAffiliationsService(
            new DrizzleProfileAffiliationsRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        conversationDeliveryLifecycleRoutes({
          service: new ReadConversationDeliveryLifecycleService(
            new DrizzleConversationDeliveryLifecycleRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        staffConversationAuthorityRoutes({
          service: new ReadStaffConversationAuthorityService(
            new DrizzleStaffConversationAuthorityRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        staffRecipientDirectoryRoutes({
          service: new ReadStaffRecipientDirectoryService(
            new DrizzleStaffRecipientDirectoryRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        learnerCertificateIdentityRoutes({
          service: new ReadLearnerCertificateIdentityService(
            new DrizzleLearnerCertificateIdentityRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        ownRegularSessionRoutes({
          service: new ReadOwnRegularSessionService(
            new DrizzleOwnRegularSessionRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        ownParentSessionRoutes({
          service: new ReadOwnParentSessionService(
            new DrizzleOwnParentSessionRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        staffLearningPreviewRoutes({
          service: new ReadStaffLearningPreviewService(
            new DrizzleStaffLearningPreviewRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
      // O apelido adulto (proposta Família): o Hub lê o nome público de quem publica aqui.
      .use(
        familyMembershipRoutes({
          membership: new FamilyMembershipService(
            new DrizzleFamilyMembershipRepository(db, randomUUID),
            { sendEmail: async () => {} },
            { familiaUrl: 'http://familia.invalid', newId: randomUUID },
          ),
          guardians,
          internalToken: tokens.authInternal,
        }),
      )
      .use(
        staffAccessRightsAuthorityRoutes({
          service: new ReadStaffAccessRightsAuthorityService(
            new DrizzleStaffAccessRightsAuthorityRepository(db, clock),
          ),
          internalToken: tokens.authInternal,
        }),
      )
    handler = (request) => app.handle(request)

    // --- Fixtures (todas pelo caminho de produção) ---
    async function user(role: typeof users.$inferInsert.role = 'customer') {
      const id = randomUUID(),
        at = clock()
      await db.insert(users).values({
        id,
        email: `${id}@example.test`,
        passwordHash: 'synthetic',
        firstName: 'Pessoa',
        lastName: 'Sintética',
        role,
        status: 'active',
        passwordSetAt: at,
        createdAt: at,
        updatedAt: at,
      })
      return id
    }
    /** Sessão parental real: a regular própria (família sem contexto, refresh vivo, login de agora). */
    async function parentSession(userId: string) {
      const sessionId = randomUUID(),
        at = clock(),
        authenticatedAt = Math.floor(at.getTime() / 1000)
      await db.insert(refreshTokenFamilies).values({
        id: sessionId,
        userId,
        authenticatedAt: at,
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(refreshTokens).values({
        id: randomUUID(),
        userId,
        familyId: sessionId,
        tokenHash: sha256Hex(randomUUID()),
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
      })
      const actor: VerifiedActor = {
        actorId: userId,
        sessionId,
        familyId: null,
        kind: 'adult',
        effectiveProfileId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      }
      const headers = {
        'x-internal-token': tokens.authInternal,
        'x-auth-user-id': userId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: sessionId,
        [REGULAR_SESSION_AUTH_TIME_HEADER]: String(authenticatedAt),
        'content-type': 'application/json',
      }
      return { sessionId, actor, headers }
    }
    /** Sessão de suporte real: família de refresh do alvo com o operador como impersonador. */
    async function supportSession(targetUserId: string) {
      const operator = await user('admin'),
        at = clock()
      await db.insert(refreshTokenFamilies).values({
        id: randomUUID(),
        userId: targetUserId,
        impersonatorUserId: operator,
        impersonationWritable: true,
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
        updatedAt: at,
      })
      return {
        operator,
        headers: {
          'x-internal-token': tokens.authInternal,
          'x-auth-user-id': targetUserId,
          'x-auth-user-role': 'customer',
          'x-auth-user-status': 'active',
          'x-auth-impersonator-id': operator,
          'content-type': 'application/json',
        },
      }
    }
    /** Conta regular de superadmin com sessão e refresh próprios (a remoção V2 exige). */
    async function superadmin(role: 'superadmin' | 'admin' | 'staff' = 'superadmin') {
      const userId = await user(role),
        sessionId = randomUUID(),
        at = clock()
      await db.insert(refreshTokenFamilies).values({
        id: sessionId,
        userId,
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(refreshTokens).values({
        id: randomUUID(),
        userId,
        familyId: sessionId,
        tokenHash: sha256Hex(randomUUID()),
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
      })
      return { userId, sessionId }
    }

    // Políticas reais, publicadas uma vez pela equipe (revisão humana sintética).
    const policyOperator = await user('admin')
    const guardianshipPolicies = new DrizzleGuardianshipPolicyRepository(db, clock, randomUUID)
    const draftGuardianship = await guardianshipPolicies.createDraft(policyOperator, {
      requestId: randomUUID(),
      policyVersion: randomUUID(),
      textVersion: 'p102-v1',
      textBody:
        'Texto sintético de responsabilidade pelo perfil, só para o banco descartável da prova.',
      rules: {
        declarationResult: 'accept_scoped_declaration',
        permissions: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
        validitySeconds: 3600,
      },
    })
    await guardianshipPolicies.publish(policyOperator, {
      requestId: randomUUID(),
      policyId: draftGuardianship.id,
      reviewedBodySha256: draftGuardianship.bodySha256,
      expectedPublishedPolicyId: (await guardianshipPolicies.current())?.id ?? null,
      confirmation: 'reviewed_guardianship_policy',
    })
    const guardianship: GuardianshipPolicyDocument = (
      await guardianshipPolicies.review(policyOperator, draftGuardianship.id)
    ).document
    const assurance = new DrizzleAssurancePolicyRepository(db, clock, randomUUID)
    const draftAge = await assurance.createDraft(policyOperator, {
      requestId: randomUUID(),
      purpose: 'educational_access',
      subjectKind: 'profile',
      policyVersion: randomUUID(),
      rules: {
        methods: ['declared_age', 'manual_age_review'],
        allowedAgeBands: ['under_13', '13_to_15', '16_to_17'],
        maxValiditySeconds: 3600,
        onInconclusive: 'restricted_education',
        rationale: 'Regra educacional sintética exclusiva do banco descartável da prova.',
      },
    })
    await assurance.publish(policyOperator, {
      requestId: randomUUID(),
      policyId: draftAge.id,
      reviewedBodySha256: draftAge.bodySha256,
      expectedPublishedPolicyId: (await assurance.review(policyOperator, draftAge.id))
        .currentPolicyId,
      confirmation: 'reviewed_policy_rules',
    })
    const age: AssurancePolicyDocument = (await assurance.review(policyOperator, draftAge.id))
      .document
    const declaredAge = age.methods.find((method) => method.kind === 'declared_age')
    if (!declaredAge) throw new Error('Política etária sem declaração.')
    const declaredAgeMethodId = declaredAge.id
    const consentPolicies = new DrizzleConsentPolicyRepository(db, clock, randomUUID)
    const consentId = randomUUID()
    const consentDraft = await consentPolicies.createDraft(policyOperator, {
      requestId: consentId,
      purpose: 'conversational_ai',
      contextKind: 'platform',
      policyVersion: `policy-${consentId}`,
      textVersion: `text-${consentId}`,
      textBody: `Texto sintético de autorização da conversa com o Zappy ${consentId}`,
    })
    await consentPolicies.publish(policyOperator, {
      requestId: randomUUID(),
      policyId: consentId,
      expectedCurrentPolicyId: (await consentPolicies.inspect(policyOperator, consentId))
        .currentPolicyId,
      textSha256: consentDraft.policy.textSha256,
      reviewed: true,
    })
    const voicePolicyId = consentId

    /** Responsável principal: conta, sessão parental e família financeira canônica. */
    async function household() {
      const principalId = await user(),
        session = await parentSession(principalId),
        familyId = randomUUID()
      const created = await family.createForPrincipal(session.actor, familyId)
      if (!created) throw new Error('Família não criada.')
      return { principalId, familyId, familyVersion: created.version, session }
    }

    /** Fonte familiar no Members pela fronteira privada dos direitos (o produtor da P1-05). */
    async function familySource(
      familyId: string,
      resources: ResourceRef[],
      profileCapacity: number,
      kind: 'purchase' | 'scholarship' = 'purchase',
    ) {
      const source = { kind, id: randomUUID(), version: 1 } as const,
        beneficiary = { kind: 'family', familyId } as const,
        now = clock().getTime()
      const response = await fetch(`${members.url}/members/internal/access/sources`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-access-rights-token': tokens.membersAccessRights,
        },
        body: JSON.stringify({
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary,
          profileCapacity,
          state: 'confirmed',
          grants: resources.map((resource) => ({
            id: randomUUID(),
            source,
            beneficiary,
            resource,
            actions: ['start', 'read'],
            startsAt: new Date(now - 86_400_000).toISOString(),
            endsAt: new Date(now + 30 * 86_400_000).toISOString(),
            policyVersion: 'p102-v1',
            status: 'active',
          })),
        }),
      })
      if (!response.ok)
        throw new Error(`Fonte recusada pelo Members: ${response.status} ${await response.text()}`)
      return source
    }

    /** Prepara a criança pela transação local do Auth (declarações reais, perfil pendente). */
    async function prepareChild(
      home: Awaited<ReturnType<typeof household>>,
      source: { kind: 'purchase' | 'scholarship'; id: string; version: number },
      name = 'Criança Sintética',
    ) {
      const command: PrepareFamilyProfileCommand = {
        requestId: randomUUID(),
        familyId: home.familyId,
        expectedFamilyVersion: await familyVersion(home.familyId),
        source,
        child: { name, publicNickname: 'Criador', birthDate: childBirthDate() },
        declaration: {
          policyId: guardianship.id,
          policyVersion: guardianship.policyVersion,
          textVersion: guardianship.textVersion,
          reviewedBodySha256: guardianship.bodySha256,
          confirmation: 'i_accept_responsibility_for_this_child',
        },
        ageDeclaration: {
          policyId: age.id,
          policyVersion: age.policyVersion,
          methodRef: declaredAgeMethodId,
          reviewedBodySha256: age.bodySha256,
          confirmation: 'i_declare_birth_date_for_this_child',
        },
      }
      const prepared = await creation.prepare(home.session.actor, command)
      return prepared.profileId
    }
    /** Historical profile, then the real legacy-to-guardianship bridge. No native creation intent. */
    async function prepareHistoricalChild(
      home: Awaited<ReturnType<typeof household>>,
      name = 'Criança Sintética',
    ) {
      const historical = ProfileAggregate.create({
        id: randomUUID(),
        accountUserId: home.principalId,
        name,
        publicNickname: 'Criador',
        birthDate: childBirthDate(),
        now: new Date('2026-01-01T12:00:00.000Z'),
      })
      const created = await new DrizzleProfileRepository(db).createWithinLimit(historical, 1, {
        requestId: randomUUID(),
        requestHash: sha256Hex(historical.id),
      })
      if (created.outcome !== 'created') throw new Error('Cadastro histórico não criado.')
      await new ProfileAdmissionService(
        new DrizzleProfileAdmissionRepository(db),
        createMembersProfileJourneyGateway({
          baseUrl: members.url,
          admissionToken: tokens.membersAdmission,
          timeoutMs: 5000,
        }),
        clock,
        logger,
      ).tryProfile(historical.id, home.principalId)
      if ((await admissionState(historical.id)).profile !== 'ready')
        throw new Error('A admissão histórica real não terminou.')
      await db.transaction(async (tx) => {
        await attachLegacyProfileGuardian(
          tx,
          historical.id,
          home.principalId,
          home.familyId,
          clock(),
          randomUUID,
        )
      })
      // Classify the genuine legacy admission through current Auth facts and the real review
      // transaction. Never relabel legacy data as a fresh empty domain to bypass its fence.
      const operator = await superadmin(),
        sourceOptions = { baseUrl: authUrl, internalToken: tokens.authInternal, clock },
        review = new JourneyHistoryReviewService({
          identities: createHistoryIdentitySourceHttpGateway(sourceOptions),
          lifecycle: createLearningEventDeliveryLifecycleHttpGateway(sourceOptions),
          repository: new DrizzleJourneyHistoryReviewRepository(
            drizzle(membersSql, { schema: membersSchema, casing: 'snake_case' }),
            clock,
          ),
          clock,
        }),
        selection = {
          operationId: randomUUID(),
          subject: { kind: 'learner_profile', profileId: historical.id },
          domains: ['gamification', 'curriculum', 'persona', 'creations'],
        },
        preview = await review.preview(operator, selection)
      await review.apply(operator, {
        ...selection,
        confirmPreservedHistory: true,
        expectedSnapshots: preview.expectedSnapshots,
      })
      return historical.id
    }

    async function familyVersion(familyId: string) {
      const rows = await connection.sql<{ version: number }[]>`
        select version from auth.family_accounts where id = ${familyId}`
      const version = rows[0]?.version
      if (version === undefined) throw new Error('Família ausente.')
      return version
    }

    /** Roda o worker existente até a admissão do perfil assentar (sem fila paralela). */
    async function settleAdmission(profileId: string) {
      // Prazo em segundos, não em voltas: runner lento não vira falso negativo.
      const deadline = Date.now() + 30_000
      while (Date.now() < deadline) {
        const at = clock()
        await admission.processNext(at, new Date(at.getTime() + 30_000), profileId)
        const state = await admissionState(profileId)
        if (
          state.profile === 'ready' ||
          ['needs_action', 'cancelled'].includes(state.attempt ?? '')
        )
          return state
        await Bun.sleep(100)
      }
      return admissionState(profileId)
    }
    async function admissionState(profileId: string) {
      const [row] = await db
        .select({
          profile: profiles.admissionState,
          status: profileAdmissions.status,
          attempt: profileAdmissionAttempts.state,
          failure: profileAdmissionAttempts.failureCode,
          lastError: profileAdmissions.lastErrorCode,
        })
        .from(profiles)
        .leftJoin(profileAdmissions, eq(profileAdmissions.profileId, profiles.id))
        .leftJoin(
          profileAdmissionAttempts,
          eq(profileAdmissionAttempts.id, profileAdmissions.currentAttemptId),
        )
        .where(eq(profiles.id, profileId))
      if (!row) throw new Error('Perfil ausente.')
      return row
    }

    /** Convite real do principal, aceito pelo segundo responsável na sessão parental dele. */
    async function inviteGuardian(
      home: Awaited<ReturnType<typeof household>>,
      profileId: string,
      permissions: ProfileGuardianPermission[],
    ) {
      const guestId = await user(),
        session = await parentSession(guestId)
      const issued = await invitations.issue(
        home.session.actor,
        {
          profileId,
          recipientEmail: `${guestId}@example.test`,
          permissions,
          requestId: randomUUID(),
          replaces: null,
        },
        true,
      )
      if (!issued.delivery) throw new Error('Convite sem segredo entregue.')
      await invitations.accept(session.actor, issued.delivery.token, randomUUID(), true)
      return { guestId, session }
    }
    async function guardianRow(profileId: string, userId: string) {
      const [row] = await db
        .select()
        .from(profileGuardians)
        .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, userId)))
      return row ?? null
    }

    async function authPost(route: string, body: unknown, headers: Record<string, string> = {}) {
      return fetch(`${authUrl}${route}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': tokens.authInternal,
          ...headers,
        },
        body: JSON.stringify(body),
      })
    }

    async function membersRequest(
      route: string,
      options: {
        method?: 'GET' | 'POST' | 'PUT'
        body?: unknown
        headers?: Record<string, string>
      } = {},
    ) {
      return fetch(`${members.url}${route}`, {
        method: options.method ?? 'GET',
        headers: {
          ...options.headers,
          'content-type': 'application/json',
          ...(route.startsWith('/members/internal/access/')
            ? { 'x-access-rights-token': tokens.membersAccessRights }
            : { 'x-internal-token': tokens.membersInternal }),
        },
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      })
    }

    async function studySession(userId: string, profileId: string) {
      const studies = new DrizzleStudyAccessRepository(db),
        at = clock()
      const deviceHash = sha256Hex(randomUUID())
      const grant = await studies.createGrant({
        accountUserId: userId,
        profileId,
        deviceHash,
        label: 'Tablet da prova integrada',
        expiresAt: new Date(at.getTime() + 86_400_000),
        now: at,
      })
      if (!grant) throw new Error('Autorização real do aparelho recusada.')
      const sessionId = randomUUID()
      const claim = {
        kind: 'student',
        sessionId,
        deviceId: grant.deviceId,
        grantId: grant.id,
      } as const
      if (!(await studies.activate(deviceHash, profileId, sessionId, at)))
        throw new Error('Ativação real da sessão de estudo recusada.')
      await db.insert(refreshTokenFamilies).values({
        id: sessionId,
        userId,
        kidsContext: claim,
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
        updatedAt: at,
      })
      return { userId, profileId, sessionId }
    }

    return {
      db,
      sql: connection.sql,
      membersSql,
      hubSql,
      // Fixture-local capabilities for actual private Gateway integration. Never production secrets.
      testServiceTokens: {
        members: tokens.membersInternal,
        auth: tokens.authInternal,
        parentReportHmac: tokens.parentReportHmac,
      },
      authUrl,
      members,
      hub,
      voicePolicyId,
      services: { guardians, governance, removal },
      removalRepositories: {
        preflight: new DrizzleAdultRemovalPreflightRepository(db, clock),
        cases: new DrizzleAdultRemovalCaseRepository(db, clock),
        operations: new DrizzleAdultRemovalOperationRepository(db, clock),
      },
      user,
      parentSession,
      supportSession,
      superadmin,
      household,
      familySource,
      prepareChild,
      prepareHistoricalChild,
      settleAdmission,
      admissionState,
      inviteGuardian,
      guardianRow,
      authPost,
      membersRequest,
      studySession,
      stopAuthority: () => server.stop(true),
      admission,
      stop,
    }
  } catch (cause) {
    await stop()
    throw cause
  }
}
