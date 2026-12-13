import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  AdultRemovalPreflightRequestSchema,
  AdultRemovalPreflightSchema,
  canonicalAdultRemovalPreflight,
} from '@sistemazero/core/account-removal'
import {
  AdultRemovalAdminPreflightSchema,
  AdultRemovalAdminRecoverySchema,
  AdultRemovalAdminStatusSchema,
} from '@sistemazero/core/account-removal/admin'
import { DetachAdultAuthRequestSchema } from '@sistemazero/core/account-removal/auth-detachment'
import {
  ADULT_REMOVAL_DRAFT_RETENTION_MS,
  AdultRemovalCaseReceiptSchema,
  CaptureAdultRemovalCaseRequestSchema,
} from '@sistemazero/core/account-removal/case'
import { ConfirmAdultRemovalRequestSchema } from '@sistemazero/core/account-removal/confirmation'
import {
  type LearnerRemovalPeerRequest,
  learnerRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/learner'
import {
  ADULT_REMOVAL_RETENTION_POLICIES,
  type AdultRemovalPeerNamespace,
  type AdultRemovalPeerReceipt,
  type AdultRemovalPeerRequest,
  adultRemovalPeerReceiptHash,
  canonicalAdultRemovalPeerRecord,
  canonicalAdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import {
  AdultRemovalPurposeRequestSchema,
  AdultRemovalPurposeSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import {
  canonicalDemoPrivateCleanup,
  type DemoPrivateCleanupReceipt,
} from '@sistemazero/core/activity-demo-private'
import { DeclareExistingProfileAgeCommandSchema } from '@sistemazero/core/assurance/parent-age-declaration'
import type {
  ConsentContext,
  ConsentPurpose,
  ConsentSelection,
  RecordConsentCommand,
} from '@sistemazero/core/consents'
import {
  ConsentDecisionSchema,
  ConsentPolicyDocumentSchema,
  ConsentPolicyPageSchema,
  ConsentPolicyPublicationReceiptSchema,
  ConsentPolicyWithdrawalReceiptSchema,
  CurrentConsentStateSchema,
  ParentConsentReviewSchema,
  type PublishConsentPolicyCommand,
  PublishConsentPolicyCommandSchema,
} from '@sistemazero/core/consents'
import {
  FamilyAccountSchema,
  GuardedProfilePageSchema,
  type ProfileGuardianPermission,
  type VerifiedActor,
} from '@sistemazero/core/family-identity'
import {
  GuardianGovernanceReceiptSchema,
  GuardianGovernanceViewSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import {
  GuardianInvitationIssuedSchema,
  GuardianInvitationPreviewSchema,
  GuardianManagementViewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import {
  GuardianReviewInspectionSchema,
  GuardianReviewReceiptSchema,
  OwnGuardianReviewViewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  INSTITUTION_STAFF_ROLES,
  InstitutionIdentityCommandSchema,
} from '@sistemazero/core/institutions'
import {
  canonicalConversationDeliveryLifecycle,
  canonicalHistoryIdentityRecords,
} from '@sistemazero/core/learning-identity'
import { createLogger } from '@sistemazero/core/logging'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
  sha256Hex,
} from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  StaffAccessRightsRequestSchema,
  StaffLearningPreviewRequestSchema,
} from '@sistemazero/core/staff'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { z } from 'zod'
import { ConsentService } from '../../src/application/consents/consent.service'
import { ConsentPolicyService } from '../../src/application/consents/consent-policy.service'
import { GetOwnProfileService } from '../../src/application/get-me/get-own-profile.service'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianGovernanceService } from '../../src/application/guardians/guardian-governance.service'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { GuardianReviewService } from '../../src/application/guardians/guardian-review.service'
import { ParentAgeDeclarationService } from '../../src/application/guardians/parent-age-declaration.service'
import { ParentLearnerDirectoryService } from '../../src/application/guardians/parent-learner-directory.service'
import { ParentProfileDetailsService } from '../../src/application/guardians/parent-profile-details.service'
import { ImpersonationSessionValidator } from '../../src/application/impersonation/impersonation-session-validator'
import { AdultRemovalCaseService } from '../../src/application/internal/adult-removal-case.service'
import { AdultRemovalOperationService } from '../../src/application/internal/adult-removal-operation.service'
import { AdultRemovalOrchestratorService } from '../../src/application/internal/adult-removal-orchestrator.service'
import { InspectHistoryIdentitiesService } from '../../src/application/internal/inspect-history-identities.service'
import { ReadAccessIdentityService } from '../../src/application/internal/read-access-identity.service'
import { ReadAdultRemovalPreflightService } from '../../src/application/internal/read-adult-removal-preflight.service'
import { ReadAdultRemovalPurposeService } from '../../src/application/internal/read-adult-removal-purpose.service'
import { ReadAdultRemovalRecoveryService } from '../../src/application/internal/read-adult-removal-recovery.service'
import { ReadConversationDeliveryLifecycleService } from '../../src/application/internal/read-conversation-delivery-lifecycle.service'
import { ReadGuardianAuthorizationService } from '../../src/application/internal/read-guardian-authorization.service'
import { ReadLearnerCertificateIdentityService } from '../../src/application/internal/read-learner-certificate-identity.service'
import { ReadLearnerLegacyAccessOriginService } from '../../src/application/internal/read-learner-legacy-access-origin.service'
import { ReadOwnParentSessionService } from '../../src/application/internal/read-own-parent-session.service'
import { ReadOwnRegularSessionService } from '../../src/application/internal/read-own-regular-session.service'
import { ReadStaffAccessRightsAuthorityService } from '../../src/application/internal/read-staff-access-rights-authority.service'
import { ReadStaffConversationAuthorityService } from '../../src/application/internal/read-staff-conversation-authority.service'
import { ReadStaffLearningPreviewService } from '../../src/application/internal/read-staff-learning-preview.service'
import { ReadStaffRecipientDirectoryService } from '../../src/application/internal/read-staff-recipient-directory.service'
import { LearnerRemovalWorker } from '../../src/application/maintenance/learner-removal-worker'
import { ArchiveProfileService } from '../../src/application/profiles/archive-profile.service'
import { LearnerProfileDetailsService } from '../../src/application/profiles/learner-profile-details.service'
import { ListProfilesService } from '../../src/application/profiles/list-profiles.service'
import { ListSiblingsService } from '../../src/application/profiles/list-siblings.service'
import { SelectProfileService } from '../../src/application/profiles/select-profile.service'
import { UpdateProfileDetailsService } from '../../src/application/profiles/update-profile.service'
import { RefreshService } from '../../src/application/refresh/refresh.service'
import { RegisterService } from '../../src/application/register/register.service'
import { StudyAccessService } from '../../src/application/study-access/study-access.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { GuardianVersionConflictError } from '../../src/domain/family/family.errors'
import { FamilyAccountAggregate } from '../../src/domain/family/family-account'
import type { FamilyIdentityBackfillCommand } from '../../src/domain/family/family-identity-backfill'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import { ProfileNotFoundError } from '../../src/domain/profile/profile.errors'
import { StudyAccessRequiredError } from '../../src/domain/study-access/errors'
import { AdultAuthDetachmentUnavailableError } from '../../src/domain/user/adult-auth-detachment.errors'
import {
  AdultRemovalCaseConflictError,
  AdultRemovalCaseReviewRequiredError,
  AdultRemovalCaseUnavailableError,
  AdultRemovalSoleGuardianError,
} from '../../src/domain/user/adult-removal-case.errors'
import { AdultRemovalPreflightUnavailableError } from '../../src/domain/user/adult-removal-preflight.errors'
import { AdultRemovalPurposeUnavailableError } from '../../src/domain/user/adult-removal-purpose.errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { createAdultRemovalPeerHttpGateway } from '../../src/infrastructure/gateways/adult-removal-peer-http.gateway'
import { DrizzleAccessIdentityRepository } from '../../src/infrastructure/persistence/drizzle/access-identity.repository'
import {
  assertAccountNotDeleting,
  lockAccountIdentities,
} from '../../src/infrastructure/persistence/drizzle/account-deletion-state'
import { DrizzleAdultAuthDetachmentRepository } from '../../src/infrastructure/persistence/drizzle/adult-auth-detachment.repository'
import { DrizzleAdultRemovalCaseRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-case.repository'
import { DrizzleAdultRemovalFinalizationRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-finalization.repository'
import { DrizzleAdultRemovalOperationRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-operation.repository'
import { DrizzleAdultRemovalPreflightRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-preflight.repository'
import { DrizzleAdultRemovalPurposeRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-purpose.repository'
import { DrizzleAdultRemovalRecoveryRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-recovery.repository'
import {
  ADULT_REMOVAL_LEASE_MS,
  DrizzleAdultRemovalSchedule,
} from '../../src/infrastructure/persistence/drizzle/adult-removal-schedule.repository'
import { DrizzleAdultRemovalSoleGuardianCheck } from '../../src/infrastructure/persistence/drizzle/adult-removal-sole-guardian'
import { DrizzleAgeAssessmentRepository } from '../../src/infrastructure/persistence/drizzle/age-assessment.repository'
import { DrizzleAssurancePolicyRepository } from '../../src/infrastructure/persistence/drizzle/assurance-policy.repository'
import { DrizzleConsentRepository } from '../../src/infrastructure/persistence/drizzle/consent.repository'
import { DrizzleConsentPolicyRepository } from '../../src/infrastructure/persistence/drizzle/consent-policy.repository'
import { DrizzleConversationDeliveryLifecycleRepository } from '../../src/infrastructure/persistence/drizzle/conversation-delivery-lifecycle.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleDesktopSessionRepository } from '../../src/infrastructure/persistence/drizzle/desktop-session.repository'
import {
  DrizzleFamilyRepository,
  readGuardianAuthorities,
  readGuardianAuthority,
} from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyIdentityBackfillRepository } from '../../src/infrastructure/persistence/drizzle/family-identity-backfill.repository'
import { revokeGuardiansStudyAccess } from '../../src/infrastructure/persistence/drizzle/family-study-revocation'
import { guardianAuthorityDeadline } from '../../src/infrastructure/persistence/drizzle/guardian-authority-state'
import { DrizzleGuardianAuthorizationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleGuardianGovernanceRepository } from '../../src/infrastructure/persistence/drizzle/guardian-governance.repository'
import { DrizzleGuardianInvitationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleGuardianReviewRepository } from '../../src/infrastructure/persistence/drizzle/guardian-review.repository'
import { DrizzleHistoryIdentityInspectionRepository } from '../../src/infrastructure/persistence/drizzle/history-identity-inspection.repository'
import { DrizzleImpersonationTokenRepository } from '../../src/infrastructure/persistence/drizzle/impersonation-token.repository'
import { DrizzleInstitutionLinkRepository } from '../../src/infrastructure/persistence/drizzle/institution-link.repository'
import { DrizzleLearnerCertificateIdentityRepository } from '../../src/infrastructure/persistence/drizzle/learner-certificate-identity.repository'
import { DrizzleLearnerLegacyAccessOriginRepository } from '../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin.repository'
import { DrizzleLearnerProfileRepository } from '../../src/infrastructure/persistence/drizzle/learner-profile.repository'
import { DrizzleLearnerRemovalRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal.repository'
import { DrizzleLearnerStorageRepository } from '../../src/infrastructure/persistence/drizzle/learner-storage.repository'
import { DrizzleOtpCodeRepository } from '../../src/infrastructure/persistence/drizzle/otp-code.repository'
import { DrizzleOwnParentSessionRepository } from '../../src/infrastructure/persistence/drizzle/own-parent-session.repository'
import { DrizzleOwnRegularSessionRepository } from '../../src/infrastructure/persistence/drizzle/own-regular-session.repository'
import { DrizzleParentAgeDeclarationRepository } from '../../src/infrastructure/persistence/drizzle/parent-age-declaration.repository'
import { DrizzleParentLearnerDirectoryRepository } from '../../src/infrastructure/persistence/drizzle/parent-learner-directory.repository'
import { DrizzlePasswordResetTokenRepository } from '../../src/infrastructure/persistence/drizzle/password-reset-token.repository'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { DrizzleProfileAdministrationRepository } from '../../src/infrastructure/persistence/drizzle/profile-administration.repository'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import {
  accountDeletionPreparations,
  adultAuthDetachments,
  adultRemovalCases,
  adultRemovalExecution,
  adultRemovalOperations,
  assuranceDecisionRevocations,
  assuranceDecisions,
  assuranceEvidence,
  assurancePolicies,
  auditLogs,
  schema as authSchema,
  consentPolicies,
  consentPolicyReviews,
  consentPolicyWithdrawals,
  desktopDevices,
  desktopPairings,
  familyAccounts,
  familyIdentityBackfillItems,
  familyIdentityBackfillRuns,
  familyMembers,
  guardianAuthorities,
  guardianChanges,
  guardianInvitations,
  guardianReviewCases,
  impersonationTokens,
  institutionLinkSources,
  institutionLinks,
  learnerRemovalOperations,
  otpCodes,
  passwordResetTokens,
  profileConsentDecisions,
  profileCreationIntents,
  profileDetailsOperations,
  profileGuardians,
  profiles,
  profileVoiceInputEvents,
  refreshTokenFamilies,
  refreshTokens,
  studyCodes,
  studyDevices,
  studyGrantHistory,
  studyGrants,
  userDeletionReceipts,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffAccessRightsAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/staff-access-rights-authority.repository'
import { DrizzleStaffConversationAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/staff-conversation-authority.repository'
import { DrizzleStaffLearningPreviewRepository } from '../../src/infrastructure/persistence/drizzle/staff-learning-preview.repository'
import { DrizzleStaffRecipientDirectoryRepository } from '../../src/infrastructure/persistence/drizzle/staff-recipient-directory.repository'
import { DrizzleStudyAccessRepository } from '../../src/infrastructure/persistence/drizzle/study-access.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createBunPasswordHasher } from '../../src/infrastructure/security/bun-password-hasher'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { accessIdentityRoutes } from '../../src/interfaces/http/routes/access-identity.routes'
import { adultRemovalAdminRoutes } from '../../src/interfaces/http/routes/adult-removal-admin.routes'
import { adultRemovalCaseRoutes } from '../../src/interfaces/http/routes/adult-removal-case.routes'
import { adultRemovalPreflightRoutes } from '../../src/interfaces/http/routes/adult-removal-preflight.routes'
import { adultRemovalPurposeRoutes } from '../../src/interfaces/http/routes/adult-removal-purpose.routes'
import { consentPoliciesRoutes } from '../../src/interfaces/http/routes/consent-policies.routes'
import { consentStateRoutes } from '../../src/interfaces/http/routes/consent-state.routes'
import { conversationDeliveryLifecycleRoutes } from '../../src/interfaces/http/routes/conversation-delivery-lifecycle.routes'
import { guardianAuthorizationRoutes } from '../../src/interfaces/http/routes/guardian-authorization.routes'
import { guardianGovernanceRoutes } from '../../src/interfaces/http/routes/guardian-governance.routes'
import { guardianManagementRoutes } from '../../src/interfaces/http/routes/guardian-management.routes'
import { guardianReviewRoutes } from '../../src/interfaces/http/routes/guardian-review.routes'
import { guardiansRoutes } from '../../src/interfaces/http/routes/guardians.routes'
import { historyIdentityInspectionRoutes } from '../../src/interfaces/http/routes/history-identity-inspection.routes'
import { learnerCertificateIdentityRoutes } from '../../src/interfaces/http/routes/learner-certificate-identity.routes'
import { learnerLegacyAccessOriginRoutes } from '../../src/interfaces/http/routes/learner-legacy-access-origin.routes'
import { learnerProfileDetailsRoutes } from '../../src/interfaces/http/routes/learner-profile-details.routes'
import { ownParentSessionRoutes } from '../../src/interfaces/http/routes/own-parent-session.routes'
import { ownRegularSessionRoutes } from '../../src/interfaces/http/routes/own-regular-session.routes'
import { parentAgeDeclarationRoutes } from '../../src/interfaces/http/routes/parent-age-declaration.routes'
import { parentConsentsRoutes } from '../../src/interfaces/http/routes/parent-consents.routes'
import { parentProfileDetailsRoutes } from '../../src/interfaces/http/routes/parent-profile-details.routes'
import { resolveParentGatewaySession } from '../../src/interfaces/http/routes/parent-session'
import { staffAccessRightsAuthorityRoutes } from '../../src/interfaces/http/routes/staff-access-rights-authority.routes'
import { staffConversationAuthorityRoutes } from '../../src/interfaces/http/routes/staff-conversation-authority.routes'
import { staffLearningPreviewRoutes } from '../../src/interfaces/http/routes/staff-learning-preview.routes'
import { staffRecipientDirectoryRoutes } from '../../src/interfaces/http/routes/staff-recipient-directory.routes'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'
import { removalScheduleSnapshotBarrier } from '../support/removal-schedule-snapshot-barrier'

const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória nesta bateria SQL.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('A prova de família exige PostgreSQL local descartável identificado.')
}

const databaseName = `family_identity_auth_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-11-29T12:00:00.000Z')
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let databaseCreated = false

function current() {
  if (!connection) throw new Error('Banco da prova não foi preparado.')
  return connection
}

async function databaseError(action: () => Promise<unknown>): Promise<string | null> {
  try {
    await action()
    return null
  } catch (error) {
    let item: unknown = error
    const visited = new Set<unknown>()
    while (typeof item === 'object' && item !== null && !visited.has(item)) {
      visited.add(item)
      if ('code' in item && typeof item.code === 'string') return item.code
      item = 'cause' in item ? item.cause : null
    }
    throw error
  }
}

async function rejectionOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action()
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}

describe.skipIf(!configuredUrl)('família durável e guardiões no PostgreSQL real', () => {
  let repository: DrizzleFamilyRepository
  const parentSessions = new Map<string, string>()

  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const base = new URL(configuredUrl)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^family_identity_auth_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    databaseCreated = true
    base.pathname = `/${databaseName}`
    connection = createDbConnection(base.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzleFamilyRepository(connection.db, randomUUID, () => now)
    // Fresh official migrations are setup; the individual authorization windows remain <=2s.
  }, 30_000)

  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (databaseCreated) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })

  async function newUser() {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`family-${randomUUID()}@example.invalid`),
      passwordHash: 'synthetic-test-hash',
      firstName: 'Responsável',
      lastName: 'Teste',
      now,
    })
    await new DrizzleUserRepository(current().db).create(user)
    parentSessions.set(user.id, (await parentSession(user.id)).sessionId)
    return user.id
  }

  async function legacyProfile(userId: string, profileId: string = randomUUID()) {
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: userId,
      name: 'Criança Teste',
      admissionState: 'ready',
      birthDate: '2018-01-10',
      createdAt: now,
      updatedAt: now,
    })
    return profileId
  }

  async function household() {
    const principalId = await newUser()
    const profileId = await legacyProfile(principalId)
    const family = await repository.preserveLegacyOwner(principalId, profileId, now)
    if (!family) throw new Error('Família não preservada.')
    return { principalId, profileId, family }
  }

  async function regularStaffRefresh(actor: { userId: string; sessionId: string }, at: Date) {
    await current()
      .db.insert(refreshTokens)
      .values({
        id: randomUUID(),
        userId: actor.userId,
        familyId: actor.sessionId,
        tokenHash: sha256Hex(randomUUID()),
        expiresAt: new Date(at.getTime() + 3600000),
        createdAt: at,
      })
  }

  async function ageDeclarationFixture() {
    const home = await household(),
      operator = await newUser()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, operator))
    const policies = new DrizzleAssurancePolicyRepository(current().db, () => now, randomUUID)
    const [head] = await current()
      .db.select({ id: assurancePolicies.id })
      .from(assurancePolicies)
      .where(
        and(
          eq(assurancePolicies.purpose, 'educational_access'),
          eq(assurancePolicies.subjectKind, 'profile'),
          eq(assurancePolicies.state, 'published'),
        ),
      )
    const policy = await policies.createDraft(operator, {
      requestId: randomUUID(),
      purpose: 'educational_access',
      subjectKind: 'profile',
      policyVersion: randomUUID(),
      rules: {
        methods: ['declared_age', 'manual_age_review'],
        allowedAgeBands: ['under_13', '13_to_15', '16_to_17'],
        maxValiditySeconds: 3600,
        onInconclusive: 'restricted_education',
        rationale: 'Política sintética de regularização; sem aprovação operacional real.',
      },
    })
    await policies.publish(operator, {
      requestId: randomUUID(),
      policyId: policy.id,
      reviewedBodySha256: policy.bodySha256,
      expectedPublishedPolicyId: head?.id ?? null,
      confirmation: 'reviewed_policy_rules',
    })
    const clock = { value: now },
      service = new ParentAgeDeclarationService(
        new DrizzleParentAgeDeclarationRepository(current().db, randomUUID, () => clock.value),
      )
    const parent = actor(home.principalId),
      view = await service.review(parent, home.profileId)
    if (view.status.state !== 'declaration_available')
      throw new Error('Declaração deveria estar disponível.')
    const terms = view.status.terms
    const command = DeclareExistingProfileAgeCommandSchema.parse({
      requestId: randomUUID(),
      expectedProfileAgeVersion: view.profileAgeVersion,
      expectedGuardianVersion: view.guardianAuthorizationVersion,
      declaration: {
        policyId: terms.policyId,
        policyVersion: terms.policyVersion,
        reviewedBodySha256: terms.bodySha256,
        methodRef: terms.methodRef,
        confirmation: 'i_declare_birth_date_for_this_child',
      },
    })
    return { ...home, parent, operator, policies, policy, clock, service, command, view }
  }

  test('regularização etária parental registra declaração insuficiente, sem admitir perfil nem conceder guarda', async () => {
    const f = await ageDeclarationFixture()
    const legacyName = 'Nome histórico extenso '.repeat(12)
    await current()
      .db.update(profiles)
      .set({ name: legacyName, publicNickname: null })
      .where(eq(profiles.id, f.profileId))
    expect((await f.service.review(f.parent, f.profileId)).label).toBe(legacyName)
    await current()
      .db.update(profiles)
      .set({ admissionState: 'pending' })
      .where(eq(profiles.id, f.profileId))
    const receipt = await f.service.declare(f.parent, f.profileId, f.command)
    expect(receipt.profileAgeVersion).toBe(1)
    const rows = await current()
      .db.select()
      .from(assuranceEvidence)
      .where(eq(assuranceEvidence.profileId, f.profileId))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      methodKind: 'declared_age',
      outcome: 'declared',
      ageBand: 'under_13',
      profileAgeVersion: 1,
    })
    const qualification = await new DrizzleAgeAssessmentRepository(
      current().db,
      () => now,
      randomUUID,
    ).qualify({ kind: 'profile', profileId: f.profileId }, 'educational_access')
    expect(qualification.status).toBe('restricted_education')
    if (qualification.status !== 'restricted_education') throw new Error('Qualificação esperada.')
    expect(qualification.assessment).toMatchObject({
      state: 'inconclusive',
      confidence: 'insufficient',
    })
    expect((await f.service.review(f.parent, f.profileId)).status).toEqual({
      state: 'not_required',
      basis: 'restricted_education',
    })
    const [profile] = await current().db.select().from(profiles).where(eq(profiles.id, f.profileId))
    expect(profile?.admissionState).toBe('pending')
  })

  test('regularização etária parental conserva recibo histórico após nova SID, versão etária e política retirada', async () => {
    const f = await ageDeclarationFixture(),
      first = await f.service.declare(f.parent, f.profileId, f.command)
    await current()
      .db.update(profiles)
      .set({ birthDate: '2017-01-10', ageVersion: 2 })
      .where(eq(profiles.id, f.profileId))
    await f.policies.withdraw(f.operator, {
      requestId: randomUUID(),
      policyId: f.policy.id,
      expectedBodySha256: f.policy.bodySha256,
      reason: 'retired',
    })
    const next = await parentSession(f.principalId)
    expect(
      await f.service.declare({ ...f.parent, sessionId: next.sessionId }, f.profileId, f.command),
    ).toEqual(first)
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(1)
    expect(
      await rejectionOf(() =>
        f.service.declare(f.parent, f.profileId, { ...f.command, expectedProfileAgeVersion: 2 }),
      ),
    ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
  })

  test('regularização etária parental exige permissão, guarda atual e sessão própria recente', async () => {
    const f = await ageDeclarationFixture(),
      guest = await companion(f.profileId, ['read_progress'])
    expect(
      await rejectionOf(() => f.service.review(actor(guest.userId), f.profileId)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await rejectionOf(() => f.service.declare(actor(guest.userId), f.profileId, f.command)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    const stale = await parentSession(f.principalId, Math.floor(now.getTime() / 1000) - 3600)
    expect(
      await rejectionOf(() =>
        f.service.declare({ ...f.parent, sessionId: stale.sessionId }, f.profileId, f.command),
      ),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    await closeParentSession(f.parent)
    expect(
      await rejectionOf(() => f.service.declare(f.parent, f.profileId, f.command)),
    ).toBeInstanceOf(UnauthorizedError)
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(0)
  })

  test('regularização etária permite ao acompanhante organizar o cadastro com a própria prova', async () => {
    const f = await ageDeclarationFixture(),
      guest = await companion(f.profileId, ['organize_activities']),
      parent = actor(guest.userId)
    const view = await f.service.review(parent, f.profileId)
    expect(view.status.state).toBe('declaration_available')
    expect(view.guardianAuthorizationVersion).toBe(1)
    expect(
      await rejectionOf(() =>
        f.service.declare(parent, f.profileId, {
          ...f.command,
          expectedGuardianVersion: 2,
        }),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    const receipt = await f.service.declare(parent, f.profileId, f.command)
    expect(receipt.profileId).toBe(f.profileId)
    expect(await f.service.declare(parent, f.profileId, f.command)).toEqual(receipt)
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.requestId, f.command.requestId)),
    ).toMatchObject([{ recordedBy: guest.userId, profileId: f.profileId }])
    await current()
      .db.update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(eq(guardianAuthorities.id, guest.authorityId))
    expect(await rejectionOf(() => f.service.review(parent, f.profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    expect(
      await rejectionOf(() => f.service.declare(parent, f.profileId, f.command)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
  })

  test('regularização etária parental recusa versões e termos alterados antes de qualquer evidência', async () => {
    const f = await ageDeclarationFixture()
    for (const command of [
      { ...f.command, expectedProfileAgeVersion: 2 },
      {
        ...f.command,
        declaration: { ...f.command.declaration, reviewedBodySha256: '0'.repeat(64) },
      },
      { ...f.command, declaration: { ...f.command.declaration, policyId: randomUUID() } },
    ])
      expect(
        await rejectionOf(() => f.service.declare(f.parent, f.profileId, command)),
      ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    expect(
      await rejectionOf(() =>
        f.service.declare(f.parent, f.profileId, { ...f.command, expectedGuardianVersion: 2 }),
      ),
    ).toBeInstanceOf(GuardianVersionConflictError)
    await current().db.update(profiles).set({ birthDate: null }).where(eq(profiles.id, f.profileId))
    expect((await f.service.review(f.parent, f.profileId)).status).toEqual({
      state: 'birth_date_required',
    })
    expect(
      await rejectionOf(() => f.service.declare(f.parent, f.profileId, f.command)),
    ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(0)
  })

  test('regularização etária parental não rebaixa avaliação humana vigente, vencida ou revogada', async () => {
    const f = await ageDeclarationFixture(),
      ages = new DrizzleAgeAssessmentRepository(current().db, () => f.clock.value, randomUUID)
    const method = f.policy.methods.find((item) => item.kind === 'manual_age_review')
    if (!method) throw new Error('Método humano ausente.')
    const assessment = await ages.recordReviewed(f.operator, {
      requestId: randomUUID(),
      policyId: f.policy.id,
      methodRef: method.id,
      subject: { kind: 'profile', profileId: f.profileId },
      expectedProfileAgeVersion: 1,
      outcome: 'verified',
      ageBand: 'under_13',
      expiresAt: new Date(now.getTime() + 10_000).toISOString(),
      reviewNote: 'Revisão humana sintética.',
    })
    expect((await f.service.review(f.parent, f.profileId)).status).toEqual({
      state: 'not_required',
      basis: 'human_verification',
    })
    expect(
      await rejectionOf(() => f.service.declare(f.parent, f.profileId, f.command)),
    ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    f.clock.value = new Date(now.getTime() + 11_000)
    expect((await f.service.review(f.parent, f.profileId)).status).toEqual({
      state: 'manual_review_required',
      reason: 'prior_human_review',
    })
    await ages.revoke(f.operator, {
      requestId: randomUUID(),
      assessmentId: assessment.id,
      reason: 'policy_review',
    })
    expect((await f.service.review(f.parent, f.profileId)).status).toEqual({
      state: 'manual_review_required',
      reason: 'revoked_evidence',
    })
    expect(
      await rejectionOf(() => f.service.declare(f.parent, f.profileId, f.command)),
    ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(1)
  })

  test('regularização etária parental renova declaração vencida atomicamente e não ressuscita recibo anterior', async () => {
    const f = await ageDeclarationFixture(),
      first = await f.service.declare(f.parent, f.profileId, f.command)
    f.clock.value = new Date(now.getTime() + 3_601_000)
    const session = await parentSession(
        f.principalId,
        Math.floor(f.clock.value.getTime() / 1000),
        f.clock.value,
      ),
      parent = { ...f.parent, sessionId: session.sessionId }
    expect((await f.service.review(parent, f.profileId)).status.state).toBe('declaration_available')
    const next = await f.service.declare(parent, f.profileId, {
      ...f.command,
      requestId: randomUUID(),
    })
    expect(next.assessmentId === first.assessmentId).toBe(false)
    expect(await f.service.declare(parent, f.profileId, f.command)).toEqual(first)
    expect(
      await current()
        .db.select()
        .from(assuranceDecisionRevocations)
        .where(eq(assuranceDecisionRevocations.decisionId, first.assessmentId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(assuranceDecisions)
        .innerJoin(assuranceEvidence, eq(assuranceEvidence.id, assuranceDecisions.evidenceId))
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(2)
  })

  test('regularização etária parental confirma uma única operação concorrente e mantém nonce vinculado ao perfil', async () => {
    const f = await ageDeclarationFixture()
    const results = await Promise.all([
      f.service.declare(f.parent, f.profileId, f.command),
      f.service.declare(f.parent, f.profileId, f.command),
    ])
    expect(results[0]).toEqual(results[1])
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(1)
    const other = await legacyProfile(f.principalId)
    await repository.preserveLegacyOwner(f.principalId, other, now)
    expect(await rejectionOf(() => f.service.declare(f.parent, other, f.command))).toMatchObject({
      code: 'AGE_ASSESSMENT_CONFLICT',
    })
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, other)),
    ).toHaveLength(0)
  })

  test('regularização etária parental desfaz sucessora, revogação e auditoria se a janela vencer durante o INSERT', async () => {
    const f = await ageDeclarationFixture(),
      first = await f.service.declare(f.parent, f.profileId, f.command)
    f.clock.value = new Date(now.getTime() + 3_601_000)
    const start = f.clock.value.getTime(),
      session = await parentSession(f.principalId, Math.floor(start / 1000), f.clock.value)
    let observed = false
    const db = observedDatabase((query) => {
      if (query.startsWith('insert into "auth"."assurance_decisions"')) {
        observed = true
        f.clock.value = new Date(start + 2001)
      }
    })
    const service = new ParentAgeDeclarationService(
        new DrizzleParentAgeDeclarationRepository(db, randomUUID, () => f.clock.value),
      ),
      command = { ...f.command, requestId: randomUUID() }
    expect(
      await rejectionOf(() =>
        service.declare({ ...f.parent, sessionId: session.sessionId }, f.profileId, command),
      ),
    ).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
    expect(observed).toBe(true)
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(assuranceDecisionRevocations)
        .where(eq(assuranceDecisionRevocations.decisionId, first.assessmentId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, command.requestId)),
    ).toHaveLength(0)
  })

  test('regularização etária parental segue o principal atual B sem depender do comprador A', async () => {
    const f = await ageDeclarationFixture(),
      successor = await newUser(),
      authorityId = randomUUID()
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.principalId),
        ),
      )
    await current().db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId: f.profileId,
      userId: successor,
      method: 'manual_review',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      policyVersion: 'manual-test-v1',
      verifiedBy: f.operator,
      evidenceRef: randomUUID(),
      assessedAt: now,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId: f.profileId,
        userId: successor,
        role: 'principal',
        state: 'active',
        permissions: ['organize_activities'],
        authorityDecisionRef: authorityId,
        activationBasis: 'verified_transfer',
        startsAt: now,
      })
    await current().db.update(users).set({ status: 'blocked' }).where(eq(users.id, f.principalId))
    const result = await f.service.declare(actor(successor), f.profileId, f.command)
    expect(result.profileId).toBe(f.profileId)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, f.profileId)))[0]
        ?.accountUserId,
    ).toBe(f.principalId)
    expect(
      (
        await current()
          .db.select()
          .from(assuranceEvidence)
          .where(eq(assuranceEvidence.profileId, f.profileId))
      )[0]?.recordedBy,
    ).toBe(successor)
    expect(await rejectionOf(() => f.service.review(f.parent, f.profileId))).toBeInstanceOf(
      UnauthorizedError,
    )
  })

  test('regularização etária parental HTTP confere origem, contexto e contrato estrito nas rotas reais', async () => {
    const f = await ageDeclarationFixture(),
      parent = await parentSession(f.principalId),
      logger = createLogger({ level: 'error' })
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        parentAgeDeclarationRoutes({
          service: new GuardianService(repository, () => now),
          declarations: f.service,
          internalToken: 'family-http-test-internal-token',
        }),
      )
    const url = `http://test/auth/parents/profiles/${f.profileId}/age-declaration`
    const read = await app.handle(new Request(url, { headers: parent.headers }))
    expect(read.status).toBe(200)
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    expect(await read.json()).toMatchObject({
      profileId: f.profileId,
      status: { state: 'declaration_available' },
    })
    for (const headers of [
      { ...parent.headers, 'x-internal-token': 'wrong' },
      { ...parent.headers, [KIDS_IDENTITY_HEADERS.context]: 'student' },
    ])
      expect((await app.handle(new Request(url, { headers }))).status).toBeOneOf([401, 403])
    const invalid = await app.handle(
      new Request(url, {
        method: 'POST',
        headers: parent.headers,
        body: JSON.stringify({ ...f.command, outcome: 'verified' }),
      }),
    )
    expect(invalid.status).toBe(400)
    const write = await app.handle(
      new Request(url, {
        method: 'POST',
        headers: parent.headers,
        body: JSON.stringify(f.command),
      }),
    )
    expect(write.status).toBe(200)
    expect(await write.json()).toMatchObject({
      profileId: f.profileId,
      requestId: f.command.requestId,
    })
  })

  test('regularização etária parental espera a edição concorrente do nascimento e recusa a versão anterior', async () => {
    const f = await ageDeclarationFixture(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      attempted = Promise.withResolvers<void>()
    const blocker = current().sql.begin(async (tx) => {
      await tx`select id from auth.profiles where id=${f.profileId}::uuid for update`
      locked.resolve()
      await release.promise
      await tx`update auth.profiles set birth_date='2017-01-10', age_version=age_version+1 where id=${f.profileId}::uuid`
    })
    await locked.promise
    let observed = false
    const db = observedDatabase((query) => {
      if (query.includes('from "auth"."profiles"') && query.includes('for update')) {
        observed = true
        attempted.resolve()
      }
    })
    const service = new ParentAgeDeclarationService(
      new DrizzleParentAgeDeclarationRepository(db, randomUUID, () => now),
    )
    const outcome = service.declare(f.parent, f.profileId, f.command).then(
      (value) => ({ value, error: null }),
      (error: unknown) => ({ value: null, error }),
    )
    try {
      await Promise.race([attempted.promise, outcome.then(() => undefined)])
    } finally {
      release.resolve()
      await blocker
    }
    expect(observed).toBe(true)
    expect((await outcome).error).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(0)
  })

  test('regularização etária parental não aceita nonce anterior usado em revisão humana ou revogação', async () => {
    const f = await ageDeclarationFixture()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, f.principalId))
    const ages = new DrizzleAgeAssessmentRepository(current().db, () => now, randomUUID),
      method = f.policy.methods.find((item) => item.kind === 'manual_age_review')
    if (!method) throw new Error('Método humano ausente.')
    const assessment = await ages.recordReviewed(f.principalId, {
      requestId: f.command.requestId,
      policyId: f.policy.id,
      methodRef: method.id,
      subject: { kind: 'profile', profileId: f.profileId },
      expectedProfileAgeVersion: 1,
      outcome: 'verified',
      ageBand: 'under_13',
      expiresAt: new Date(now.getTime() + 10_000).toISOString(),
      reviewNote: 'Revisão humana sintética.',
    })
    expect(
      await rejectionOf(() => f.service.declare(f.parent, f.profileId, f.command)),
    ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    const requestId = randomUUID()
    await ages.revoke(f.principalId, {
      requestId,
      assessmentId: assessment.id,
      reason: 'policy_review',
    })
    expect(
      await rejectionOf(() =>
        f.service.declare(f.parent, f.profileId, { ...f.command, requestId }),
      ),
    ).toMatchObject({ code: 'AGE_ASSESSMENT_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, f.profileId)),
    ).toHaveLength(1)
  })

  async function staffConversationFixture() {
    const userId = await newUser(),
      sessionId = randomUUID()
    await current()
      .db.update(users)
      .set({ role: 'staff', passwordSetAt: now })
      .where(eq(users.id, userId))
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId,
        expiresAt: new Date(now.getTime() + 3600000),
        createdAt: now,
        updatedAt: now,
      })
    await regularStaffRefresh({ userId, sessionId }, now)
    return { actor: { userId, sessionId }, action: 'read' as const }
  }

  async function historicalIdentityInspector() {
    const staff = await staffConversationFixture()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, staff.actor.userId))
    return {
      actor: staff.actor,
      repo: new DrizzleHistoryIdentityInspectionRepository(current().db, () => now),
    }
  }

  async function removalInspector(accountId: string, limit = 100) {
    const operator = await staffConversationFixture()
    await current()
      .db.update(users)
      .set({ role: 'superadmin' })
      .where(eq(users.id, operator.actor.userId))
    return {
      request: AdultRemovalPreflightRequestSchema.parse({
        purpose: 'adult_removal_preflight',
        actor: operator.actor,
        target: { kind: 'adult_account', accountId },
        limit,
      }),
      repo: new DrizzleAdultRemovalPreflightRepository(current().db, () => now),
    }
  }
  async function removalCaseFixture(accountId?: string) {
    const targetId = accountId ?? (await household()).principalId,
      inspector = await removalInspector(targetId),
      account = (await inspector.repo.read(inspector.request)).facts.account
    if (!account) throw new Error('Alvo real obrigatório na captura.')
    return {
      request: CaptureAdultRemovalCaseRequestSchema.parse({
        actor: inspector.request.actor,
        command: {
          id: randomUUID(),
          target: { kind: 'adult_account', accountId: targetId },
          expectedAccountVersion: account.version,
          expectedAccountCreatedAt: account.createdAt,
          reason: 'Análise administrativa solicitada para esta identidade adulta.',
        },
      }),
      repo: new DrizzleAdultRemovalCaseRepository(current().db, () => now),
    }
  }

  test('caso adulto dá ACK para capturas idênticas concorrentes após espera real por lock', async () => {
    const f = await removalCaseFixture(),
      results = await Promise.allSettled([f.repo.capture(f.request), f.repo.capture(f.request)])
    for (const result of results) if (result.status === 'rejected') throw result.reason
    expect(results.every((result) => result.status === 'fulfilled')).toBe(true)
    if (results[0]?.status !== 'fulfilled' || results[1]?.status !== 'fulfilled')
      throw new Error('As duas capturas devem retornar recibo histórico.')
    expect(results[0].value).toEqual(results[1].value)
    expect(
      await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, f.request.command.id)),
    ).toHaveLength(1)
  })

  test('caso adulto captura escopo integral, preserva conta/crianças/guarda e não vaza payload no recibo', async () => {
    const home = await household(),
      b = await companion(home.profileId, ['organize_activities']),
      shared = await legacyProfile(home.principalId, home.principalId)
    await repository.preserveLegacyOwner(home.principalId, shared, now)
    const inspector = await removalInspector(home.principalId),
      before = await inspector.repo.read(inspector.request),
      f = await removalCaseFixture(home.principalId),
      receipt = await f.repo.capture(f.request),
      after = await inspector.repo.read(inspector.request),
      [stored] = await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, receipt.id))
    expect(after.facts).toEqual(before.facts)
    expect(after.snapshotHash).toBe(before.snapshotHash)
    expect(receipt).toMatchObject({
      state: 'draft',
      snapshotState: 'retained',
      counts: {
        profiles: 2,
        guardianships: 2,
        financialFamilies: 1,
        memberships: 1,
        adultInstitutionLinks: 0,
      },
    })
    expect(stored?.scopeSnapshot?.facts.profiles.map((p) => p.profileId)).toEqual(
      [home.profileId, shared].sort(),
    )
    expect(stored?.captureRecord.acceptance.actorId).toBe(f.request.actor.userId)
    expect(stored?.captureRecord.acceptance.sessionSnapshotId).toBe(f.request.actor.sessionId)
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, b.userId),
            ),
          )
      )[0]?.state,
    ).toBe('active')
    for (const secret of [
      f.request.actor.sessionId,
      f.request.command.reason,
      'scopeSnapshot',
      'acceptance',
      'Criança Teste',
      'canonicalBody',
    ])
      expect(JSON.stringify(receipt)).not.toContain(secret)
    expect(await f.repo.read({ actor: f.request.actor, caseId: receipt.id })).toEqual(receipt)
  })

  test('caso adulto inclui mais de200 perfis em uma captura e mantém precisão SQL de microssegundos', async () => {
    const accountId = await newUser(),
      ids = Array.from({ length: 201 }, () => randomUUID()).sort()
    await current()
      .db.insert(profiles)
      .values(
        ids.map(
          (id) =>
            ({
              id,
              accountUserId: accountId,
              name: 'Inventário integral',
              admissionState: 'ready',
              birthDate: '2018-01-10',
              createdAt: now,
              updatedAt: now,
            }) satisfies typeof profiles.$inferInsert,
        ),
      )
    await current()
      .sql`update auth.users set created_at='2026-11-28T12:00:00.123456Z'::timestamptz where id=${accountId}::uuid`
    const f = await removalCaseFixture(accountId),
      receipt = await f.repo.capture(f.request),
      [stored] = await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, receipt.id))
    expect(receipt.counts.profiles).toBe(201)
    expect(stored?.scopeSnapshot?.facts.profiles.map((p) => p.profileId)).toEqual(ids)
    expect(stored?.scopeSnapshot?.facts.profiles.every((p) => p.custody === null)).toBe(true)
    expect(stored?.scopeSnapshot?.facts.account.createdAt).toBe('2026-11-28T12:00:00.123456Z')
    expect(
      await rejectionOf(() =>
        f.repo.capture({
          ...f.request,
          command: {
            ...f.request.command,
            id: randomUUID(),
            expectedAccountCreatedAt: '2026-11-28T12:00:00.123455Z',
          },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
  })

  test('caso adulto vincula nonce ao comando completo e autor, sem alterar captura no conflito', async () => {
    const f = await removalCaseFixture(),
      first = await f.repo.capture(f.request),
      other = await removalCaseFixture(f.request.command.target.accountId)
    for (const input of [
      {
        ...f.request,
        command: {
          ...f.request.command,
          reason: 'Outra justificativa administrativa para este pedido.',
        },
      },
      {
        ...f.request,
        command: {
          ...f.request.command,
          expectedAccountVersion: f.request.command.expectedAccountVersion + 1,
        },
      },
      {
        ...f.request,
        command: {
          ...f.request.command,
          target: { kind: 'adult_account' as const, accountId: await newUser() },
        },
      },
      { ...f.request, actor: other.request.actor },
    ])
      expect(await rejectionOf(() => f.repo.capture(input))).toBeInstanceOf(
        AdultRemovalCaseConflictError,
      )
    expect(await f.repo.capture(f.request)).toEqual(first)
    const variants = await Promise.allSettled([
      f.repo.capture({
        ...f.request,
        command: { ...f.request.command, id: other.request.command.id },
      }),
      f.repo.capture({
        ...f.request,
        command: {
          ...f.request.command,
          id: other.request.command.id,
          reason: 'Motivo alternativo de revisão administrativa desta conta.',
        },
      }),
    ])
    expect(variants.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const rejected = variants.find((r) => r.status === 'rejected')
    expect(
      rejected?.status === 'rejected' && rejected.reason instanceof AdultRemovalCaseConflictError,
    ).toBe(true)
  })

  test('caso adulto recusa self, alvo protegido, versão divergente e sessão/papel reais inválidos', async () => {
    const f = await removalCaseFixture()
    expect(
      await rejectionOf(() =>
        f.repo.capture({
          ...f.request,
          command: {
            ...f.request.command,
            expectedAccountVersion: f.request.command.expectedAccountVersion + 1,
          },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    for (const role of ['admin', 'superadmin'] as const) {
      await current()
        .db.update(users)
        .set({ role })
        .where(eq(users.id, f.request.command.target.accountId))
      expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(ForbiddenError)
    }
    await current()
      .db.update(users)
      .set({ role: 'customer' })
      .where(eq(users.id, f.request.command.target.accountId))
    expect(
      await rejectionOf(() =>
        f.repo.capture({
          ...f.request,
          command: {
            ...f.request.command,
            target: { kind: 'adult_account', accountId: f.request.actor.userId },
          },
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    for (const role of ['admin', 'staff', 'customer'] as const) {
      await current().db.update(users).set({ role }).where(eq(users.id, f.request.actor.userId))
      expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(ForbiddenError)
    }
    await current()
      .db.update(users)
      .set({ role: 'superadmin' })
      .where(eq(users.id, f.request.actor.userId))
    expect(
      await rejectionOf(() =>
        f.repo.capture({ ...f.request, actor: { ...f.request.actor, sessionId: randomUUID() } }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, f.request.actor.sessionId))
    expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(ForbiddenError)
    expect(
      await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, f.request.command.id)),
    ).toHaveLength(0)
  })

  test('caso adulto cancela somente pelo autor e hash observado, repete comando igual sem reabrir', async () => {
    const f = await removalCaseFixture(),
      first = await f.repo.capture(f.request),
      other = await removalCaseFixture(),
      command = {
        caseId: first.id,
        expectedScopeHash: first.scopeHash,
        reason: 'Análise encerrada sem executar remoção desta identidade.',
      }
    expect(
      await rejectionOf(() => f.repo.cancel({ actor: other.request.actor, command })),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        f.repo.cancel({
          actor: f.request.actor,
          command: { ...command, expectedScopeHash: '0'.repeat(64) },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    const cancelled = await f.repo.cancel({ actor: f.request.actor, command })
    expect(cancelled.state).toBe('cancelled')
    expect(cancelled.captureHash).toBe(first.captureHash)
    expect(await f.repo.cancel({ actor: f.request.actor, command })).toEqual(cancelled)
    expect(
      await rejectionOf(() =>
        f.repo.cancel({
          actor: f.request.actor,
          command: { ...command, reason: 'Outro motivo suficiente para cancelar esta análise.' },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    expect(await f.repo.capture(f.request)).toEqual(cancelled)
  })

  test('caso adulto mantém ACK após expiração e expurgo sem renovar payload, inclusive com nova sessão própria', async () => {
    const f = await removalCaseFixture(),
      first = await f.repo.capture(f.request)
    let time = now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS - 1
    const repo = new DrizzleAdultRemovalCaseRepository(current().db, () => new Date(time))
    expect(await repo.purgeExpired({ operationId: randomUUID(), limit: 1 })).toEqual({ purged: 0 })
    time++
    const actor = { ...f.request.actor, sessionId: randomUUID() }
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: actor.sessionId,
        userId: actor.userId,
        createdAt: new Date(time),
        updatedAt: new Date(time),
        expiresAt: new Date(time + 3600000),
      })
    await regularStaffRefresh(actor, new Date(time))
    const expired = await repo.capture({ ...f.request, actor })
    expect(expired).toEqual({ ...first, snapshotState: 'expired' })
    const sweep = await repo.purgeExpired({ operationId: randomUUID(), limit: 200 })
    expect(sweep.purged).toBeGreaterThanOrEqual(1)
    expect(sweep.purged).toBeLessThanOrEqual(200)
    const purged = await repo.capture({ ...f.request, actor })
    expect(purged).toEqual({ ...first, snapshotState: 'purged' })
    expect(await repo.read({ actor, caseId: first.id })).toEqual(purged)
    expect(
      (
        await current()
          .db.select()
          .from(adultRemovalCases)
          .where(eq(adultRemovalCases.id, first.id))
      )[0]?.scopeSnapshot,
    ).toBeNull()
    expect(await repo.purgeExpired({ operationId: randomUUID(), limit: 1 })).toEqual({ purged: 0 })
    expect(
      await repo.cancel({
        actor,
        command: {
          caseId: first.id,
          expectedScopeHash: first.scopeHash,
          reason: 'Rascunho expirado encerrado após revisão administrativa.',
        },
      }),
    ).toMatchObject({ state: 'cancelled', snapshotState: 'purged', captureHash: first.captureHash })
  })

  test('caso adulto replay não consulta nem recria alvo removido fisicamente no banco descartável', async () => {
    const accountId = await newUser(),
      f = await removalCaseFixture(accountId),
      first = await f.repo.capture(f.request)
    await current().db.delete(users).where(eq(users.id, accountId))
    expect(await f.repo.capture(f.request)).toEqual(first)
    expect(await current().db.select().from(users).where(eq(users.id, accountId))).toHaveLength(0)
    expect(first.counts).toEqual({
      profiles: 0,
      guardianships: 0,
      financialFamilies: 0,
      memberships: 0,
      adultInstitutionLinks: 0,
    })
  })

  test('caso adulto reverte gravação quando a janela vence depois do INSERT', async () => {
    const f = await removalCaseFixture()
    let time = now.getTime()
    const db = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."adult_removal_cases"')) time += 2000
      }),
      expired = new DrizzleAdultRemovalCaseRepository(db, () => new Date(time))
    expect(await rejectionOf(() => expired.capture(f.request))).toBeInstanceOf(
      AdultRemovalCaseUnavailableError,
    )
    expect(
      await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, f.request.command.id)),
    ).toHaveLength(0)
    expect((await f.repo.capture(f.request)).state).toBe('draft')
  })

  test('caso adulto detecta corrupção e SQL rejeita JSON null e expurgo com motivo ausente', async () => {
    const f = await removalCaseFixture(),
      first = await f.repo.capture(f.request),
      id = first.id
    expect(
      await databaseError(
        () =>
          current()
            .sql`update auth.adult_removal_cases set scope_snapshot='null'::jsonb where id=${id}::uuid`,
      ),
    ).toBe('23514')
    expect(
      await databaseError(
        () =>
          current()
            .sql`update auth.adult_removal_cases set scope_snapshot=null,payload_purged_at=expires_at,payload_purge_operation_id=${randomUUID()}::uuid,payload_purge_reason=null where id=${id}::uuid`,
      ),
    ).toBe('23514')
    await current()
      .sql`update auth.adult_removal_cases set capture_record=jsonb_set(capture_record,'{counts,profiles}','999'::jsonb) where id=${id}::uuid`
    expect(
      await rejectionOf(() => f.repo.read({ actor: f.request.actor, caseId: id })),
    ).toBeInstanceOf(AdultRemovalCaseUnavailableError)
    expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(
      AdultRemovalCaseUnavailableError,
    )
  })

  test('caso adulto HTTP privado grava/lê/cancela com sessão real e rejeita controles do navegador', async () => {
    const f = await removalCaseFixture(),
      createApp = (internalToken: string | undefined) =>
        new Elysia()
          .onError({ as: 'global' }, ({ code, error, set }) => {
            const result = buildErrorResponse({
              code,
              error,
              logger: createLogger({ level: 'error' }),
            })
            set.status = result.status
            return result.body
          })
          .use(
            adultRemovalCaseRoutes({ service: new AdultRemovalCaseService(f.repo), internalToken }),
          ),
      app = createApp('case-private'),
      headers = { 'content-type': 'application/json', 'x-internal-token': 'case-private' },
      send = (
        action: string,
        body: unknown,
        additional: Record<string, string> = {},
        target = app,
      ) =>
        target.handle(
          new Request(`http://localhost/auth/internal/adult-removal-cases/${action}`, {
            method: 'POST',
            headers: { ...headers, ...additional },
            body: JSON.stringify(body),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      { authorization: 'Bearer browser' },
      { 'x-auth-user-id': f.request.actor.userId },
      { 'x-internal-token': 'wrong' },
    ]
    for (const additional of invalidHeaders)
      expect((await send('capture', f.request, additional)).status).toBe(401)
    expect((await send('capture', f.request, {}, createApp(undefined))).status).toBe(401)
    expect((await send('capture', { ...f.request, allowDeleted: true })).status).toBe(400)
    const captured = await send('capture', f.request)
    expect(captured.status).toBe(200)
    expect(captured.headers.get('cache-control')).toBe('private, no-store')
    const receipt = AdultRemovalCaseReceiptSchema.parse(await captured.json())
    expect((await send('read', { actor: f.request.actor, caseId: receipt.id })).status).toBe(200)
    expect(
      (
        await send('cancel', {
          actor: f.request.actor,
          command: {
            caseId: receipt.id,
            expectedScopeHash: receipt.scopeHash,
            reason: 'Encerramento administrativo sem remover nenhuma identidade.',
          },
        })
      ).status,
    ).toBe(200)
    expect((await send('read', { actor: f.request.actor, caseId: randomUUID() })).status).toBe(404)
  })

  test('caso adulto recusa remoção legada, alvo inexistente e sessões especiais sem gravar', async () => {
    const f = await removalCaseFixture(),
      target = f.request.command.target.accountId
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: target, profileIds: [] })
    expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(
      AdultRemovalCaseReviewRequiredError,
    )
    await current()
      .db.delete(accountDeletionPreparations)
      .where(eq(accountDeletionPreparations.userId, target))
    await current().db.insert(userDeletionReceipts).values({ userId: target, profileIds: [] })
    expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(
      AdultRemovalCaseReviewRequiredError,
    )
    await current().db.delete(userDeletionReceipts).where(eq(userDeletionReceipts.userId, target))
    expect(
      await rejectionOf(() =>
        f.repo.capture({
          ...f.request,
          command: {
            ...f.request.command,
            target: { kind: 'adult_account', accountId: randomUUID() },
          },
        }),
      ),
    ).toHaveProperty('code', 'USER_NOT_FOUND')
    for (const change of [
      { expiresAt: now },
      { impersonatorUserId: randomUUID() },
      {
        kidsContext: {
          kind: 'student' as const,
          sessionId: f.request.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      },
      {
        desktopContext: {
          app: 'marketing' as const,
          deviceId: randomUUID(),
          sessionId: randomUUID(),
        },
      },
    ]) {
      await current()
        .db.update(refreshTokenFamilies)
        .set({
          expiresAt: new Date(now.getTime() + 3600000),
          impersonatorUserId: null,
          kidsContext: null,
          desktopContext: null,
          ...change,
        })
        .where(eq(refreshTokenFamilies.id, f.request.actor.sessionId))
      expect(await rejectionOf(() => f.repo.capture(f.request))).toBeInstanceOf(ForbiddenError)
    }
    expect(
      await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, f.request.command.id)),
    ).toHaveLength(0)
  })

  test('caso adulto trata timeout SQL real sem gravar e pode retomar após desbloqueio', async () => {
    const f = await removalCaseFixture(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = current().sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-case:${f.request.command.id}`},0))`
        entered.resolve()
        await release.promise
      })
    await entered.promise
    let error: unknown
    try {
      error = await rejectionOf(() => f.repo.capture(f.request))
    } finally {
      release.resolve()
      await blocker
    }
    expect(error).toBeInstanceOf(AdultRemovalCaseUnavailableError)
    expect(
      await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.id, f.request.command.id)),
    ).toHaveLength(0)
    expect((await f.repo.capture(f.request)).state).toBe('draft')
  })

  test('caso adulto retenção usa SKIP LOCKED e não retém payload depois da liberação', async () => {
    const f = await removalCaseFixture(),
      first = await f.repo.capture(f.request),
      repo = new DrizzleAdultRemovalCaseRepository(
        current().db,
        () => new Date(now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS),
      ),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = current().sql.begin(async (tx) => {
        await tx`select id from auth.adult_removal_cases where id=${first.id}::uuid for update`
        entered.resolve()
        await release.promise
      })
    await entered.promise
    try {
      await repo.purgeExpired({ operationId: randomUUID(), limit: 200 })
      expect(
        (
          await current()
            .db.select()
            .from(adultRemovalCases)
            .where(eq(adultRemovalCases.id, first.id))
        )[0]?.scopeSnapshot,
      ).not.toBeNull()
    } finally {
      release.resolve()
      await blocker
    }
    expect(await repo.purgeExpired({ operationId: randomUUID(), limit: 1 })).toEqual({ purged: 1 })
    expect(
      (
        await current()
          .db.select()
          .from(adultRemovalCases)
          .where(eq(adultRemovalCases.id, first.id))
      )[0]?.scopeSnapshot,
    ).toBeNull()
  })

  async function removalConfirmationFixture(accountId?: string) {
    const f = await removalCaseFixture(accountId),
      draft = await f.repo.capture(f.request)
    return {
      ...f,
      draft,
      confirmation: ConfirmAdultRemovalRequestSchema.parse({
        actor: f.request.actor,
        command: {
          operationId: randomUUID(),
          caseId: draft.id,
          target: draft.target,
          expectedCaptureHash: draft.captureHash,
          expectedScopeHash: draft.scopeHash,
          reason: 'Confirmo a análise administrativa e a remoção exclusiva da conta adulta.',
        },
      }),
      operations: new DrizzleAdultRemovalOperationRepository(current().db, () => now),
    }
  }

  test('recuperação Admin: consulta própria recupera o caso e a operação sem recriar efeitos', async () => {
    const f = await removalCaseFixture(),
      reader = new DrizzleAdultRemovalRecoveryRepository(current().db, () => now),
      request = {
        actor: f.request.actor,
        target: f.request.command.target,
        cursor: null,
        limit: 20,
      }
    expect(await reader.read(request)).toEqual({
      state: 'cases',
      cases: [],
      page: { limit: 20, nextCursor: null },
    })
    const captured = await f.repo.capture(f.request),
      recovered = await reader.read(request)
    expect(recovered).toMatchObject({
      state: 'cases',
      cases: [{ receipt: captured, canConfirm: true, reason: f.request.command.reason }],
    })
    expect(await reader.read(request)).toEqual(recovered)
    expect(
      await current()
        .db.select()
        .from(adultRemovalCases)
        .where(eq(adultRemovalCases.targetAccountId, request.target.accountId)),
    ).toHaveLength(1)
    const other = await removalInspector(request.target.accountId)
    expect(await reader.read({ ...request, actor: other.request.actor })).toEqual({
      state: 'cases',
      cases: [],
      page: { limit: 20, nextCursor: null },
    })
    const operations = new DrizzleAdultRemovalOperationRepository(current().db, () => now),
      command = {
        operationId: randomUUID(),
        caseId: captured.id,
        target: request.target,
        expectedCaptureHash: captured.captureHash,
        expectedScopeHash: captured.scopeHash,
        reason: f.request.command.reason,
      },
      receipt = await operations.confirm({ actor: request.actor, command })
    expect(await reader.read(request)).toEqual({ state: 'operation', operation: receipt })
    expect(await reader.read({ ...request, actor: other.request.actor })).toEqual({
      state: 'operation',
      operation: receipt,
    })
    expect(
      await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.targetAccountId, request.target.accountId)),
    ).toHaveLength(1)
  })

  test('recuperação Admin: paginação filtra cancelados e outro autor antes do limite', async () => {
    const f = await removalCaseFixture(),
      other = await removalInspector(f.request.command.target.accountId),
      ids: [string, string, string, string] = [
        randomUUID(),
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ]
    ids.sort()
    const [foreignId, cancelledId, firstId, secondId] = ids
    await f.repo.capture({
      ...f.request,
      actor: other.request.actor,
      command: { ...f.request.command, id: foreignId },
    })
    const cancelled = await f.repo.capture({
      ...f.request,
      command: { ...f.request.command, id: cancelledId },
    })
    await f.repo.cancel({
      actor: f.request.actor,
      command: {
        caseId: cancelled.id,
        expectedScopeHash: cancelled.scopeHash,
        reason: 'Cancelamento desta análise duplicada para a conferência.',
      },
    })
    await f.repo.capture({ ...f.request, command: { ...f.request.command, id: firstId } })
    await f.repo.capture({ ...f.request, command: { ...f.request.command, id: secondId } })
    const reader = new DrizzleAdultRemovalRecoveryRepository(current().db, () => now),
      query = { actor: f.request.actor, target: f.request.command.target, cursor: null, limit: 1 },
      first = await reader.read(query)
    expect(first).toMatchObject({
      state: 'cases',
      cases: [{ receipt: { id: firstId } }],
      page: { limit: 1, nextCursor: firstId },
    })
    if (first.state !== 'cases') throw new Error('Página esperada.')
    expect(await reader.read({ ...query, cursor: first.page.nextCursor })).toMatchObject({
      state: 'cases',
      cases: [{ receipt: { id: secondId } }],
      page: { limit: 1, nextCursor: null },
    })
  })

  test('recuperação Admin: vencimento oculta motivo e recusa confirmação; papel e prazo continuam atuais', async () => {
    const f = await removalCaseFixture(),
      captured = await f.repo.capture(f.request),
      request = {
        actor: f.request.actor,
        target: f.request.command.target,
        cursor: null,
        limit: 20,
      },
      expires = new Date(captured.expiresAt)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(expires.getTime() + 86400000) })
      .where(eq(refreshTokenFamilies.id, f.request.actor.sessionId))
    await current()
      .db.update(refreshTokens)
      .set({ expiresAt: new Date(expires.getTime() + 86400000) })
      .where(eq(refreshTokens.familyId, f.request.actor.sessionId))
    const expired = await new DrizzleAdultRemovalRecoveryRepository(
      current().db,
      () => expires,
    ).read(request)
    expect(expired).toMatchObject({
      state: 'cases',
      cases: [
        { receipt: { id: captured.id, snapshotState: 'expired' }, reason: null, canConfirm: false },
      ],
    })
    let ticks = 0
    const late = new DrizzleAdultRemovalRecoveryRepository(
      current().db,
      () => new Date(now.getTime() + (ticks++ < 3 ? 0 : 2000)),
    )
    expect(await rejectionOf(() => late.read(request))).toHaveProperty(
      'code',
      'ADULT_REMOVAL_CASE_UNAVAILABLE',
    )
    await current()
      .db.update(users)
      .set({ role: 'staff' })
      .where(eq(users.id, f.request.actor.userId))
    expect(
      await rejectionOf(() =>
        new DrizzleAdultRemovalRecoveryRepository(current().db, () => now).read(request),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('recuperação Admin: caso que vence depois da projeção não devolve motivo nem confirmação vencidos', async () => {
    const f = await removalCaseFixture(),
      receipt = await f.repo.capture(f.request),
      end = Date.parse(receipt.expiresAt)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(end + 86400000) })
      .where(eq(refreshTokenFamilies.id, f.request.actor.sessionId))
    await current()
      .db.update(refreshTokens)
      .set({ expiresAt: new Date(end + 86400000) })
      .where(eq(refreshTokens.familyId, f.request.actor.sessionId))
    let ticks = 0
    const source = new DrizzleAdultRemovalRecoveryRepository(
      current().db,
      () => new Date(ticks++ < 7 ? end - 100 : end),
    )
    expect(
      await rejectionOf(() =>
        source.read({
          actor: f.request.actor,
          target: f.request.command.target,
          cursor: null,
          limit: 20,
        }),
      ),
    ).toHaveProperty('code', 'ADULT_REMOVAL_CASE_UNAVAILABLE')
  })

  test('recuperação Admin: SID alheio, revogado ou sobreposto não lê drafts, e uma nova sessão própria recupera motivo vigente', async () => {
    const f = await removalCaseFixture(),
      captured = await f.repo.capture(f.request),
      other = await removalInspector(f.request.command.target.accountId),
      source = new DrizzleAdultRemovalRecoveryRepository(current().db, () => now),
      request = {
        actor: f.request.actor,
        target: f.request.command.target,
        cursor: null,
        limit: 20,
      }
    expect(
      await rejectionOf(() =>
        source.read({
          ...request,
          actor: { ...request.actor, sessionId: other.request.actor.sessionId },
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, request.actor.sessionId))
    expect(await rejectionOf(() => source.read(request))).toBeInstanceOf(ForbiddenError)
    const actor = { ...request.actor, sessionId: randomUUID() }
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: actor.sessionId,
        userId: actor.userId,
        createdAt: now,
        updatedAt: now,
        expiresAt: new Date(now.getTime() + 3600000),
      })
    await regularStaffRefresh(actor, now)
    expect(await source.read({ ...request, actor })).toMatchObject({
      state: 'cases',
      cases: [{ receipt: { id: captured.id }, reason: f.request.command.reason, canConfirm: true }],
    })
    const home = await household()
    await current()
      .db.update(refreshTokens)
      .set({ activeProfileId: home.profileId })
      .where(eq(refreshTokens.familyId, actor.sessionId))
    expect(await rejectionOf(() => source.read({ ...request, actor }))).toBeInstanceOf(
      ForbiddenError,
    )
  })

  async function confirmedDetachment(accountId?: string) {
    const f = await removalConfirmationFixture(accountId),
      confirmed = await f.operations.confirm(f.confirmation)
    return {
      ...f,
      command: DetachAdultAuthRequestSchema.parse({
        purpose: 'adult_removal_auth_detachment_v2',
        operationId: confirmed.operationId,
        target: confirmed.target,
        expectedPurposeHash: confirmed.purposeHash,
      }),
      detachment: new DrizzleAdultAuthDetachmentRepository(current().db, () => now),
    }
  }

  // One disposable database is shared by this file. Prior fixtures are not this scheduler cohort.
  async function isolateRemovalSchedule() {
    await current().sql`insert into auth.adult_removal_execution
      (operation_id,state,next_attempt_at,attempt_count,last_attempt_at,last_failure_code,lease_token,lease_until)
      select id,'review',${now.toISOString()}::timestamptz,1,${now.toISOString()}::timestamptz,'TEST_COHORT',null,null
      from auth.adult_removal_operations
      on conflict(operation_id) do update set state='review',next_attempt_at=excluded.next_attempt_at,
        last_attempt_at=excluded.last_attempt_at,last_failure_code='TEST_COHORT',lease_token=null,lease_until=null`
  }

  test('agendamento: cinco casos em revisão não escondem o sexto após reinício do orquestrador', async () => {
    await isolateRemovalSchedule()
    const cases: Awaited<ReturnType<typeof confirmedDetachment>>[] = []
    for (let i = 0; i < 6; i++) cases.push(await confirmedDetachment())
    cases.sort((a, b) => a.command.operationId.localeCompare(b.command.operationId))
    for (const item of cases.slice(0, 5))
      await current()
        .db.update(familyAccounts)
        .set({ state: 'recovery_pending' })
        .where(eq(familyAccounts.principalUserId, item.command.target.accountId))
    const last = cases.at(-1)
    if (!last) throw new Error('Coorte sem caso elegível.')
    const finalization = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now)
    const build = () =>
      new AdultRemovalOrchestratorService({
        schedule: new DrizzleAdultRemovalSchedule(current().db, () => now, randomUUID),
        detachment: new DrizzleAdultAuthDetachmentRepository(current().db, () => now),
        peers: (['members', 'hub'] as const).map((namespace) => ({
          namespace,
          purge: async (request: AdultRemovalPeerRequest) =>
            peerReceipt(
              namespace,
              request.operationId,
              request.target.accountId,
              request.expectedPurposeHash,
            ),
        })),
        finalization,
        logger: createLogger({ level: 'error' }),
      })
    expect(await build().runCycle(() => true)).toEqual({ seen: 5, finalized: 0 })
    expect(await build().runCycle(() => true)).toEqual({ seen: 1, finalized: 1 })
    const rows = await current()
      .db.select()
      .from(adultRemovalExecution)
      .where(
        inArray(
          adultRemovalExecution.operationId,
          cases.map((item) => item.command.operationId),
        ),
      )
    expect(rows.filter((row) => row.state === 'review')).toHaveLength(5)
    expect(rows.every((row) => row.leaseToken === null && row.attemptCount === 1)).toBe(true)
    expect(await finalization.read(last.command.operationId)).not.toBeNull()
    expect(await build().runCycle(() => true)).toEqual({ seen: 0, finalized: 0 })
  })

  test('agendamento: duas réplicas não reivindicam a mesma operação e lease vencido rejeita resposta antiga', async () => {
    await isolateRemovalSchedule()
    await confirmedDetachment()
    await confirmedDetachment()
    let time = now.getTime()
    const first = new DrizzleAdultRemovalSchedule(current().db, () => new Date(time), randomUUID),
      second = new DrizzleAdultRemovalSchedule(current().db, () => new Date(time), randomUUID),
      claims = await Promise.all([first.claim(), second.claim()]),
      old = claims[0],
      other = claims[1]
    if (!old || !other) throw new Error('Duas operações reais precisam de dois claims.')
    expect(old.operationId).not.toBe(other.operationId)
    expect(old.leaseToken).not.toBe(other.leaseToken)
    expect(await first.claim()).toBeNull()
    expect(await first.completed(old)).toBe(false) // Metadata cannot invent finalization.
    time += ADULT_REMOVAL_LEASE_MS
    expect(await first.failed(old, 'UNKNOWN')).toBe(false)
    const resumed = await new DrizzleAdultRemovalSchedule(
      current().db,
      () => new Date(time),
      randomUUID,
    ).claim()
    if (!resumed) throw new Error('Lease expirado não retomou.')
    expect(resumed.attemptCount).toBe(2)
    expect(resumed.leaseToken).not.toBe(old.leaseToken)
    expect(await first.failed(old, 'ADULT_REMOVAL_CASE_CONFLICT')).toBe(false)
    expect(await first.failed(resumed, 'UNKNOWN')).toBe(true)
  })

  test('agendamento: snapshot anterior não sobrescreve o lease publicado por outra réplica', async () => {
    await isolateRemovalSchedule()
    const f = await confirmedDetachment()
    let time = now.getTime()
    const schedule = new DrizzleAdultRemovalSchedule(
        current().db,
        () => new Date(time),
        randomUUID,
      ),
      initial = await schedule.claim()
    if (!initial) throw new Error('Operação inicial ausente.')
    expect(await schedule.failed(initial, 'UNKNOWN')).toBe(true)
    time += 60_000
    const barrier = await removalScheduleSnapshotBarrier(current(), f.command.operationId),
      staleSchedule = new DrizzleAdultRemovalSchedule(
        barrier.database,
        () => new Date(time),
        randomUUID,
      ),
      pending = staleSchedule.claim().then(
        (value) => ({ value, error: null }),
        (error: unknown) => ({ value: null, error }),
      )
    try {
      await barrier.waitUntilBlocked()
      const currentClaim = await schedule.claim()
      if (!currentClaim) throw new Error('A réplica atual não reivindicou a operação.')
      expect(currentClaim.operationId).toBe(f.command.operationId)
      await barrier.release()
      const stale = await pending
      expect(stale.error).toBeNull()
      expect(stale.value).toBeNull()
      const [stored] = await current()
        .db.select()
        .from(adultRemovalExecution)
        .where(eq(adultRemovalExecution.operationId, currentClaim.operationId))
      expect(stored).toMatchObject({
        leaseToken: currentClaim.leaseToken,
        attemptCount: currentClaim.attemptCount,
      })
    } finally {
      await barrier.release()
      await pending
      await barrier.close()
    }
  })

  test('agendamento: resposta aguardando lock não altera tentativa depois do vencimento do lease', async () => {
    await isolateRemovalSchedule()
    await confirmedDetachment()
    let time = now.getTime()
    const schedule = new DrizzleAdultRemovalSchedule(
        current().db,
        () => new Date(time),
        randomUUID,
      ),
      claim = await schedule.claim()
    if (!claim) throw new Error('Claim ausente.')
    const ready = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>(),
      holder = current().sql.begin(async (tx) => {
        await tx`select operation_id from auth.adult_removal_execution where operation_id=${claim.operationId}::uuid for update`
        const [pid] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!pid) throw new Error('PID ausente.')
        ready.resolve(pid.pid)
        await release.promise
      }),
      holderPid = await ready.promise,
      pending = schedule.failed(claim, 'ADULT_REMOVAL_CASE_CONFLICT').then(
        (value) => value,
        (error) => error,
      )
    try {
      let waiting = false
      const deadline = performance.now() + 1000
      while (!waiting && performance.now() < deadline) {
        const [row] = await current().sql<
          { waiting: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${holderPid}::int=any(pg_blocking_pids(pid))) as waiting`
        waiting = row?.waiting === true
        if (!waiting) await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(waiting).toBe(true)
      time += ADULT_REMOVAL_LEASE_MS
    } finally {
      release.resolve()
      await holder
    }
    expect(await pending).toBe(false)
    const row = (
      await current()
        .db.select()
        .from(adultRemovalExecution)
        .where(eq(adultRemovalExecution.operationId, claim.operationId))
    )[0]
    expect(row).toMatchObject({
      state: 'pending',
      leaseToken: claim.leaseToken,
      lastFailureCode: null,
    })
  })

  test('agendamento: vencimento depois do UPDATE desfaz agendamento e liberação do lease juntos', async () => {
    await isolateRemovalSchedule()
    await confirmedDetachment()
    const claim = await new DrizzleAdultRemovalSchedule(current().db, () => now, randomUUID).claim()
    if (!claim) throw new Error('Claim ausente.')
    let reads = 0
    const schedule = new DrizzleAdultRemovalSchedule(
      current().db,
      () => new Date(now.getTime() + (reads++ < 2 ? 0 : ADULT_REMOVAL_LEASE_MS)),
      randomUUID,
    )
    expect(
      await rejectionOf(() => schedule.failed(claim, 'ADULT_REMOVAL_CASE_CONFLICT')),
    ).toHaveProperty('message', 'Janela do resultado vencida.')
    const row = (
      await current()
        .db.select()
        .from(adultRemovalExecution)
        .where(eq(adultRemovalExecution.operationId, claim.operationId))
    )[0]
    expect(row).toMatchObject({
      state: 'pending',
      leaseToken: claim.leaseToken,
      lastFailureCode: null,
    })
  })

  test('agendamento: backoff durável deixa caso nunca tentado passar antes da repetição', async () => {
    await isolateRemovalSchedule()
    const initial = await confirmedDetachment()
    let time = now.getTime()
    const schedule = new DrizzleAdultRemovalSchedule(
        current().db,
        () => new Date(time),
        randomUUID,
      ),
      first = await schedule.claim()
    if (!first) throw new Error('Claim inicial ausente.')
    expect(first.operationId).toBe(initial.command.operationId)
    expect(await schedule.failed(first, 'UNKNOWN')).toBe(true)
    const later = await confirmedDetachment(),
      next = await schedule.claim()
    expect(next?.operationId).toBe(later.command.operationId)
    expect(await schedule.claim()).toBeNull()
    time += 60_000
    const retry = await new DrizzleAdultRemovalSchedule(
      current().db,
      () => new Date(time),
      randomUUID,
    ).claim()
    expect(retry?.operationId).toBe(first.operationId)
    expect(retry?.attemptCount).toBe(2)
    const row = (
      await current()
        .db.select()
        .from(adultRemovalExecution)
        .where(eq(adultRemovalExecution.operationId, first.operationId))
    )[0]
    expect(row?.lastFailureCode).toBe('UNKNOWN')
  })

  test('agendamento: parada não reivindica trabalho, relógio anterior não antecipa confirmação e janela vencida desfaz claim', async () => {
    await isolateRemovalSchedule()
    const f = await confirmedDetachment(),
      schedule = new DrizzleAdultRemovalSchedule(current().db, () => now, randomUUID),
      finalization = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now),
      orchestrator = new AdultRemovalOrchestratorService({
        schedule,
        detachment: f.detachment,
        peers: [],
        finalization,
        logger: createLogger({ level: 'error' }),
      })
    expect(await orchestrator.runCycle(() => false)).toEqual({ seen: 0, finalized: 0 })
    expect(
      await new DrizzleAdultRemovalSchedule(
        current().db,
        () => new Date(now.getTime() - 1),
        randomUUID,
      ).claim(),
    ).toBeNull()
    let calls = 0
    const expired = new DrizzleAdultRemovalSchedule(
      current().db,
      () => new Date(now.getTime() + (calls++ === 0 ? 0 : ADULT_REMOVAL_LEASE_MS)),
      randomUUID,
    )
    expect(await rejectionOf(() => expired.claim())).toBeInstanceOf(Error)
    expect(
      await current()
        .db.select()
        .from(adultRemovalExecution)
        .where(eq(adultRemovalExecution.operationId, f.command.operationId)),
    ).toHaveLength(0)
    expect((await schedule.claim())?.operationId).toBe(f.command.operationId)
  })

  test('desvinculação adulta preserva guarda por convite e estudo real de B no aparelho registrado por A', async () => {
    const home = await household(),
      recipientId = await newUser(),
      [recipient] = await current().db.select().from(users).where(eq(users.id, recipientId)),
      invitations = invitationService()
    if (!recipient) throw new Error('Destinatário real ausente.')
    const issued = await invitations.issue(
      actor(home.principalId),
      {
        profileId: home.profileId,
        recipientEmail: recipient.email,
        permissions: ['read_progress', 'organize_activities'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('Entrega de convite real ausente.')
    await invitations.accept(actor(recipientId), issued.delivery.token, randomUUID(), true)
    const a = await publicStudyServices(home.principalId),
      b = await publicStudyServices(recipientId),
      deviceToken = randomBytes(32).toString('base64url')
    await a.service.create(a.claims, {
      profileId: home.profileId,
      label: 'Tablet original A',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    await b.service.create(b.claims, {
      profileId: home.profileId,
      label: 'Tablet reautorizado B',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    const entered = await b.service.enter({ deviceToken, profileId: home.profileId }),
      [profileBefore] = await current()
        .db.select()
        .from(profiles)
        .where(eq(profiles.id, home.profileId)),
      authorities = await current()
        .db.select()
        .from(guardianAuthorities)
        .where(eq(guardianAuthorities.profileId, home.profileId)),
      [guardB] = await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, recipientId),
          ),
        ),
      [accepted] = await current()
        .db.select()
        .from(guardianInvitations)
        .where(eq(guardianInvitations.profileId, home.profileId)),
      f = await confirmedDetachment(home.principalId),
      receipt = await f.detachment.detach(f.command)
    expect(receipt).toMatchObject({
      state: 'auth_detached',
      counts: { financialFamiliesReleased: 1, membershipsEnded: 1, guardianshipsEnded: 1 },
    })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0],
    ).toEqual(profileBefore)
    expect(
      await current()
        .db.select()
        .from(guardianAuthorities)
        .where(eq(guardianAuthorities.profileId, home.profileId)),
    ).toEqual(authorities)
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, recipientId),
            ),
          )
      )[0],
    ).toEqual(guardB)
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.profileId, home.profileId))
      )[0],
    ).toEqual(accepted)
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0],
    ).toMatchObject({ state: 'recovery_pending', principalUserId: null })
    expect(
      await repository.authorizeMember(home.family.id, recipientId, 'manage_billing', new Date()),
    ).toBeNull()
    expect(
      await current().db.select().from(familyMembers).where(eq(familyMembers.userId, recipientId)),
    ).toEqual([])
    // Owned SQL fixture only: prove the child does not depend on the historical adult row.
    // Operational physical finalization still requires the actual peer protocol.
    await current().db.delete(users).where(eq(users.id, home.principalId))
    const claims = await b.issuer.verifyAccessToken(entered.tokens.accessToken)
    if (claims?.kids?.kind !== 'student') throw new Error('Sessão real de B não preservada.')
    expect(await b.ownProfile.execute(claims)).toMatchObject({ id: home.profileId })
    expect(
      await b.issuer.verifyAccessToken(
        (await b.refresh.execute({ refreshToken: entered.tokens.refreshToken })).accessToken,
      ),
    ).toMatchObject({ sub: home.profileId, pfl: { accountId: recipientId } })
    expect(
      (
        await current()
          .db.select()
          .from(studyDevices)
          .where(eq(studyDevices.id, claims.kids.deviceId))
      )[0]?.accountUserId,
    ).toBe(home.principalId)
    expect(await f.detachment.detach(f.command)).toEqual(receipt)
    expect(await current().db.select().from(users).where(eq(users.id, home.principalId))).toEqual(
      [],
    )
  })

  function peerReceipt(
    namespace: AdultRemovalPeerNamespace,
    operationId: string,
    accountId: string,
    purposeHash: string,
  ) {
    const command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace,
        operationId,
        target: { kind: 'adult_account' as const, accountId },
        expectedPurposeHash: purposeHash,
      },
      record = {
        command,
        requestHash: sha256Hex(canonicalAdultRemovalPeerRequest(command)),
        policy: ADULT_REMOVAL_RETENTION_POLICIES[namespace].policy,
        completedAt: now.toISOString(),
        deleted: { exemplo: 1 },
        retained: Object.fromEntries(
          Object.keys(ADULT_REMOVAL_RETENTION_POLICIES[namespace].dispositions).map((key) => [
            key,
            0,
          ]),
        ),
      }
    return {
      namespace,
      operationId,
      target: command.target,
      state: 'peer_purged' as const,
      purposeHash,
      policy: record.policy,
      receiptHash: sha256Hex(canonicalAdultRemovalPeerRecord(record)),
      completedAt: record.completedAt,
      deleted: record.deleted,
      retained: record.retained,
    }
  }

  test('finalização V2 exige destino qualificado e não toma recibo parcial por limpeza concluída', async () => {
    for (const change of [
      (receipt: AdultRemovalPeerReceipt) => ({ ...receipt, policy: 'politica-desconhecida' }),
      (receipt: AdultRemovalPeerReceipt) => ({ ...receipt, retained: {} }),
      (receipt: AdultRemovalPeerReceipt) => ({
        ...receipt,
        retained: { ...receipt.retained, creations: 1 },
      }),
      (receipt: AdultRemovalPeerReceipt) => ({
        ...receipt,
        retained: { ...receipt.retained, nova_categoria: 0 },
      }),
    ]) {
      const home = await household(),
        f = await confirmedDetachment(home.principalId)
      await f.detachment.detach(f.command)
      const { operationId, expectedPurposeHash } = f.command
      const changed = change(
        peerReceipt('members', operationId, home.principalId, expectedPurposeHash),
      )
      const member = { ...changed, receiptHash: adultRemovalPeerReceiptHash(changed) }
      const hub = peerReceipt('hub', operationId, home.principalId, expectedPurposeHash)
      const sut = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now)
      expect(
        await rejectionOf(() =>
          sut.finalize({
            purpose: 'adult_removal_finalize_v2',
            operationId,
            target: f.command.target,
            expectedPurposeHash,
            peers: [member, hub],
          }),
        ),
      ).toHaveProperty('code', 'ADULT_REMOVAL_DESTINATION_REVIEW_REQUIRED')
      expect(
        await current().db.select().from(users).where(eq(users.id, home.principalId)),
      ).toHaveLength(1)
      expect(await sut.read(operationId)).toBeNull()
    }
  })

  test('finalização V2 só apaga o login com os vínculos encerrados e o recibo íntegro de cada par', async () => {
    const home = await household(),
      f = await confirmedDetachment(home.principalId),
      { operationId, expectedPurposeHash } = f.command,
      finalization = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now),
      base = {
        purpose: 'adult_removal_finalize_v2' as const,
        operationId,
        target: f.command.target,
        expectedPurposeHash,
      },
      members = peerReceipt('members', operationId, home.principalId, expectedPurposeHash),
      hub = peerReceipt('hub', operationId, home.principalId, expectedPurposeHash)
    expect((await finalization.listPending(50)).map((row) => row.operationId)).toContain(
      operationId,
    )
    // Sem o encerramento dos vínculos no Auth, nada acontece.
    expect(
      await rejectionOf(() => finalization.finalize({ ...base, peers: [members, hub] })),
    ).toHaveProperty('code', 'ADULT_REMOVAL_FINALIZATION_PENDING')
    await f.detachment.detach(f.command)
    // Dois recibos do mesmo par não substituem o outro par.
    expect(
      await rejectionOf(() => finalization.finalize({ ...base, peers: [members, members] })),
    ).toHaveProperty('code', 'ADULT_REMOVAL_FINALIZATION_PENDING')
    // Recibo adulterado é recusado.
    expect(
      await rejectionOf(() =>
        finalization.finalize({ ...base, peers: [members, { ...hub, deleted: { exemplo: 9 } }] }),
      ),
    ).toHaveProperty('code', 'ADULT_REMOVAL_CASE_CONFLICT')
    expect(
      await current().db.select().from(users).where(eq(users.id, home.principalId)),
    ).toHaveLength(1)
    const receipt = await finalization.finalize({ ...base, peers: [hub, members] })
    expect(receipt).toMatchObject({ state: 'finalized', deleted: { users: 1 } })
    expect(receipt.peers.map((peer) => peer.namespace)).toEqual(['hub', 'members'])
    expect(await current().db.select().from(users).where(eq(users.id, home.principalId))).toEqual(
      [],
    )
    // A criança fica, com a família em recuperação e sem principal.
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
    ).toHaveLength(1)
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0],
    ).toMatchObject({ state: 'recovery_pending', principalUserId: null })
    expect(await finalization.finalize({ ...base, peers: [members, hub] })).toEqual(receipt)
    expect((await finalization.listPending(50)).map((row) => row.operationId)).not.toContain(
      operationId,
    )
    const recovered = await new DrizzleAdultRemovalRecoveryRepository(current().db, () => now).read(
      {
        actor: f.confirmation.actor,
        target: f.command.target,
        cursor: null,
        limit: 20,
      },
    )
    expect(recovered).toMatchObject({
      state: 'operation',
      operation: { operationId, target: f.command.target },
    })
    expect(await finalization.read(operationId)).toEqual(receipt)
  })

  test('finalização V5 só aceita limpeza privada íntegra da mesma operação e preserva a criança', async () => {
    const home = await household(),
      f = await confirmedDetachment(home.principalId)
    await f.detachment.detach(f.command)
    const { operationId, expectedPurposeHash } = f.command
    const finalization = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now)
    const privateCleanup: DemoPrivateCleanupReceipt = {
      purpose: 'activity_demo_private_retirement_v1',
      state: 'confirmed',
      operationId,
      accountId: home.principalId,
      manifestHash: 'a'.repeat(64),
      objectCount: 2,
      proofHash: 'b'.repeat(64),
      completedAt: now.toISOString(),
      receiptHash: '0'.repeat(64),
    }
    privateCleanup.receiptHash = sha256Hex(canonicalDemoPrivateCleanup(privateCleanup))
    const base = {
      purpose: 'adult_removal_finalize_v2' as const,
      operationId,
      target: f.command.target,
      expectedPurposeHash,
    }
    const original = peerReceipt('members', operationId, home.principalId, expectedPurposeHash)
    const hub = peerReceipt('hub', operationId, home.principalId, expectedPurposeHash)
    const receipt = (cleanup: DemoPrivateCleanupReceipt): AdultRemovalPeerReceipt => {
      const value = { ...original, policy: 'members-adult-namespace-v5', privateCleanup: cleanup }
      return { ...value, receiptHash: adultRemovalPeerReceiptHash(value) }
    }
    for (const changed of [
      { ...privateCleanup, receiptHash: '0'.repeat(64) },
      { ...privateCleanup, operationId: randomUUID() },
      { ...privateCleanup, accountId: randomUUID() },
    ]) {
      expect(
        await rejectionOf(() => finalization.finalize({ ...base, peers: [receipt(changed), hub] })),
      ).toHaveProperty('code', 'ADULT_REMOVAL_CASE_CONFLICT')
      expect(
        await current().db.select().from(users).where(eq(users.id, home.principalId)),
      ).toHaveLength(1)
    }
    const members = receipt(privateCleanup)
    const finalized = await finalization.finalize({ ...base, peers: [members, hub] })
    expect(finalized).toMatchObject({ state: 'finalized', deleted: { users: 1 } })
    expect(finalized.peers.find((peer) => peer.namespace === 'members')?.receiptHash).toBe(
      members.receiptHash,
    )
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
    ).toHaveLength(1)
    expect(await finalization.finalize({ ...base, peers: [hub, members] })).toEqual(finalized)
  })

  test('finalização V2 espera a conta antes da operação e concorre com replay da desvinculação', async () => {
    const home = await household(),
      f = await confirmedDetachment(home.principalId),
      detached = await f.detachment.detach(f.command),
      finalization = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now),
      command = {
        purpose: 'adult_removal_finalize_v2' as const,
        operationId: f.command.operationId,
        target: f.command.target,
        expectedPurposeHash: f.command.expectedPurposeHash,
        peers: (['members', 'hub'] as const).map((namespace) =>
          peerReceipt(
            namespace,
            f.command.operationId,
            home.principalId,
            f.command.expectedPurposeHash,
          ),
        ),
      },
      ready = Promise.withResolvers<number>(),
      inspect = Promise.withResolvers<void>(),
      observed = Promise.withResolvers<boolean>(),
      release = Promise.withResolvers<void>(),
      holder = current().sql.begin(async (tx) => {
        // Mesma ordem real de withAdultAuthDetachmentTransaction.
        await tx`select pg_advisory_xact_lock(hashtextextended(${`profile:${home.principalId}`},0))`
        await tx`select id from auth.users where id=${home.principalId}::uuid for update`
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('PID do bloqueio ausente.')
        ready.resolve(row.pid)
        await inspect.promise
        const [lock] = await tx<
          { available: boolean }[]
        >`select pg_try_advisory_xact_lock(hashtextextended(${`adult-removal-operation:${f.command.operationId}`},0)) as available`
        observed.resolve(lock?.available === true)
        await release.promise
      }),
      holderPid = await ready.promise,
      pending = finalization.finalize(command)
    try {
      let waiting = false
      const deadline = performance.now() + 1000
      while (!waiting && performance.now() < deadline) {
        const [row] = await current().sql<{ waiting: boolean }[]>`select exists(
          select 1 from pg_stat_activity where datname=current_database()
          and ${holderPid}::int=any(pg_blocking_pids(pid))) as waiting`
        waiting = row?.waiting === true
        if (!waiting) await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(waiting).toBe(true)
      inspect.resolve()
      expect(await observed.promise).toBe(true)
    } finally {
      inspect.resolve()
      release.resolve()
      await holder
      await pending
    }
    const [detachmentReplay, finalizationReplay] = await Promise.all([
      f.detachment.detach(f.command),
      finalization.finalize(command),
    ])
    expect(detachmentReplay).toEqual(detached)
    expect(finalizationReplay.state).toBe('finalized')
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
    ).toHaveLength(1)
  })

  test('remoção adulta: o único responsável ativo de uma criança não é removido', async () => {
    const home = await household()
    const check = new DrizzleAdultRemovalSoleGuardianCheck(current().db)
    expect(await rejectionOf(() => check.assertNotSoleGuardian(home.principalId))).toBeInstanceOf(
      AdultRemovalSoleGuardianError,
    )
    // Com outro responsável ativo, a criança segue acompanhada e a remoção pode seguir.
    const b = (await companion(home.profileId, ['organize_activities'])).userId
    await check.assertNotSoleGuardian(home.principalId)
    // Outro responsável com a conta bloqueada não conta.
    await current().db.update(users).set({ status: 'blocked' }).where(eq(users.id, b))
    expect(await rejectionOf(() => check.assertNotSoleGuardian(home.principalId))).toBeInstanceOf(
      AdultRemovalSoleGuardianError,
    )
    // Quem não é responsável de ninguém passa.
    await check.assertNotSoleGuardian(await newUser())
  }, 30_000)

  test('irmãos na sessão de estudo: só os outros perfis prontos da mesma família ativa, pelo apelido', async () => {
    const home = await household()
    const sibling = await legacyProfile(home.principalId)
    await current()
      .db.update(profiles)
      .set({ publicNickname: 'Raio' })
      .where(eq(profiles.id, sibling))
    expect(await repository.preserveLegacyOwner(home.principalId, sibling, now)).toBeTruthy()
    // Um perfil pendente da mesma família e uma criança de outra família não aparecem.
    const pending = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, pending, now)
    await current()
      .db.update(profiles)
      .set({ admissionState: 'pending' })
      .where(eq(profiles.id, pending))
    const other = await household()
    const repo = new DrizzleProfileRepository(current().db)
    expect(await repo.listFamilySiblings(home.profileId)).toEqual([{ id: sibling, name: 'Raio' }])
    expect(await repo.listFamilySiblings(sibling)).toEqual([
      { id: home.profileId, name: 'Criador(a)' },
    ])
    expect(await repo.listFamilySiblings(other.profileId)).toEqual([])
    // O perfil antigo (sem a guarda nova) não lê irmãos por este caminho.
    const legacyOnly = await legacyProfile(await newUser())
    expect(await repo.listFamilySiblings(legacyOnly)).toEqual([])
  }, 30_000)

  test('painel V2 com a execução pausada recusa a confirmação sem bloquear; ligada, confirma sem executar', async () => {
    const f = await removalConfirmationFixture(),
      panel = (executionState: 'paused' | 'enabled') =>
        new Elysia().use(
          adultRemovalAdminRoutes({
            recovery: new ReadAdultRemovalRecoveryService(
              new DrizzleAdultRemovalRecoveryRepository(current().db, () => now),
            ),
            preflight: new ReadAdultRemovalPreflightService(
              new DrizzleAdultRemovalPreflightRepository(current().db, () => now),
            ),
            cases: new AdultRemovalCaseService(f.repo),
            operations: new AdultRemovalOperationService(f.operations),
            finalizations: new DrizzleAdultRemovalFinalizationRepository(current().db, () => now),
            executionState,
            internalToken: 'adult-removal-admin-test-token',
          }),
        ),
      headers = {
        'content-type': 'application/json',
        'x-internal-token': 'adult-removal-admin-test-token',
        'x-auth-user-id': f.confirmation.actor.userId,
        'x-auth-regular-session-id': f.confirmation.actor.sessionId,
      },
      sendTo = (executionState: 'paused' | 'enabled') => (path: string, body?: unknown) =>
        panel(executionState).handle(
          new Request(`http://auth.test/auth/admin/adult-removal${path}`, {
            method: body ? 'POST' : 'GET',
            headers,
            ...(body ? { body: JSON.stringify(body) } : {}),
          }),
        ),
      send = sendTo('paused'),
      target = f.confirmation.command.target.accountId,
      preflight = await send('/preflight', { accountId: target })
    expect(preflight.status).toBe(200)
    const before = AdultRemovalAdminPreflightSchema.parse(await preflight.json())
    expect(before.executionState).toBe('paused')
    expect(before.preflight.facts.account?.accountId).toBe(target)
    const recovery = await send(`/targets/${target}/recovery`)
    expect(recovery.status).toBe(200)
    expect(recovery.headers.get('cache-control')).toBe('private, no-store')
    expect(AdultRemovalAdminRecoverySchema.parse(await recovery.json())).toMatchObject({
      target: { accountId: target },
      executionState: 'paused',
      result: { state: 'cases', cases: [{ receipt: { id: f.draft.id } }] },
    })
    expect((await send(`/targets/${target}/recovery?unexpected=1`)).status).toBe(422)
    const command = f.confirmation.command
    const confirmation = {
      operationId: command.operationId,
      caseId: command.caseId,
      accountId: target,
      expectedCaptureHash: command.expectedCaptureHash,
      expectedScopeHash: command.expectedScopeHash,
      reason: command.reason,
    }
    // Pausada: a confirmação é recusada antes do serviço; a conta segue como estava e o caso,
    // aberto (07/12/2026: antes ela bloqueava a conta sem ninguém para executar).
    const statusBefore = (await current().db.select().from(users).where(eq(users.id, target)))[0]
      ?.status
    const paused = await send('/operations', confirmation)
    // Sem o tratador de erros do servidor (o 409 `ADULT_REMOVAL_PAUSED` é provado no teste HTTP):
    // aqui vale que não confirmou e não mexeu na conta.
    expect(paused.status).not.toBe(200)
    expect((await current().db.select().from(users).where(eq(users.id, target)))[0]?.status).toBe(
      statusBefore,
    )
    expect(
      AdultRemovalAdminRecoverySchema.parse(
        await (await send(`/targets/${target}/recovery`)).json(),
      ),
    ).toMatchObject({
      result: { state: 'cases' },
    })
    // Ligada: a confirmação cerca a conta, e nada é executado nesta rota.
    const enabled = sendTo('enabled')
    const confirmed = await enabled('/operations', confirmation)
    expect(confirmed.status).toBe(200)
    const response = await enabled(`/operations/${command.operationId}`)
    expect(response.status).toBe(200)
    const after = AdultRemovalAdminStatusSchema.parse(await response.json())
    expect(after.executionState).toBe('enabled')
    expect(after.operation.target.accountId).toBe(target)
    expect(after.finalization).toBeNull()
    const recovered = await send(`/targets/${target}/recovery`)
    expect(AdultRemovalAdminRecoverySchema.parse(await recovered.json())).toMatchObject({
      result: { state: 'operation', operation: { operationId: command.operationId } },
    })
    expect((await current().db.select().from(users).where(eq(users.id, target)))[0]?.status).toBe(
      'blocked',
    )
  })

  test('orquestrador da remoção V2 não finaliza com um par fora do ar e completa quando ele volta', async () => {
    const home = await household(),
      f = await confirmedDetachment(home.principalId),
      finalization = new DrizzleAdultRemovalFinalizationRepository(current().db, () => now)
    let hubUp = false
    const answer =
        (namespace: AdultRemovalPeerNamespace) => async (_url: URL, init?: RequestInit) => {
          if (namespace === 'hub' && !hubUp) return new Response('fora', { status: 503 })
          const body = JSON.parse(String(init?.body)) as {
            operationId: string
            target: { accountId: string }
            expectedPurposeHash: string
          }
          return Response.json(
            peerReceipt(
              namespace,
              body.operationId,
              body.target.accountId,
              body.expectedPurposeHash,
            ),
          )
        },
      orchestrator = new AdultRemovalOrchestratorService({
        schedule: new DrizzleAdultRemovalSchedule(current().db, () => now, randomUUID),
        detachment: f.detachment,
        peers: (['members', 'hub'] as const).map((namespace) =>
          createAdultRemovalPeerHttpGateway({
            namespace,
            baseUrl: `http://${namespace}.test`,
            internalToken: 'token-interno-de-teste',
            fetchImpl: answer(namespace),
          }),
        ),
        finalization,
        logger: createLogger({ level: 'error' }),
      }),
      operation = {
        operationId: f.command.operationId,
        accountId: home.principalId,
        purposeHash: f.command.expectedPurposeHash,
      }
    expect(await rejectionOf(() => orchestrator.advance(operation))).toHaveProperty(
      'code',
      'ADULT_REMOVAL_FINALIZATION_PENDING',
    )
    expect(
      await current().db.select().from(users).where(eq(users.id, home.principalId)),
    ).toHaveLength(1)
    hubUp = true
    expect(await orchestrator.advance(operation)).toMatchObject({ state: 'finalized' })
    expect(await current().db.select().from(users).where(eq(users.id, home.principalId))).toEqual(
      [],
    )
  })

  test('desvinculação adulta conserva família fechada e esvazia membership futura sem promover outro adulto', async () => {
    const home = await household(),
      future = new Date(now.getTime() + 86400000)
    await current()
      .db.update(familyAccounts)
      .set({ state: 'closed' })
      .where(eq(familyAccounts.id, home.family.id))
    await current()
      .db.update(familyMembers)
      .set({ startsAt: future })
      .where(eq(familyMembers.userId, home.principalId))
    const f = await confirmedDetachment(home.principalId),
      receipt = await f.detachment.detach(f.command)
    expect(receipt.counts).toMatchObject({ financialFamiliesReleased: 1, membershipsEnded: 1 })
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0],
    ).toMatchObject({ principalUserId: null, state: 'closed', version: home.family.version + 1 })
    expect(
      (
        await current()
          .db.select()
          .from(familyMembers)
          .where(eq(familyMembers.userId, home.principalId))
      )[0],
    ).toMatchObject({ startsAt: future, endsAt: future })
  })

  test('desvinculação adulta pede revisão para família ambígua ou overflow e não deixa efeitos parciais', async () => {
    for (const change of [{ state: 'recovery_pending' as const }, { version: 2147483647 }]) {
      const home = await household()
      await current()
        .db.update(familyAccounts)
        .set(change)
        .where(eq(familyAccounts.id, home.family.id))
      const f = await confirmedDetachment(home.principalId)
      expect(await rejectionOf(() => f.detachment.detach(f.command))).toHaveProperty(
        'code',
        'ADULT_AUTH_DETACHMENT_REVIEW_REQUIRED',
      )
      expect(
        (
          await current()
            .db.select()
            .from(profileGuardians)
            .where(eq(profileGuardians.userId, home.principalId))
        )[0]?.state,
      ).toBe('active')
      expect(
        await current()
          .db.select()
          .from(adultAuthDetachments)
          .where(eq(adultAuthDetachments.operationId, f.command.operationId)),
      ).toEqual([])
    }
  })

  test('desvinculação adulta usa ledger real e verifica alvo, hash e primeira execução sem inferir ausência', async () => {
    const home = await household(),
      draft = await removalConfirmationFixture(home.principalId),
      detach = new DrizzleAdultAuthDetachmentRepository(current().db, () => now),
      command = DetachAdultAuthRequestSchema.parse({
        purpose: 'adult_removal_auth_detachment_v2',
        operationId: draft.confirmation.command.operationId,
        target: draft.draft.target,
        expectedPurposeHash: '1'.repeat(64),
      })
    expect(await rejectionOf(() => detach.detach(command))).toHaveProperty(
      'code',
      'ADULT_REMOVAL_CASE_NOT_FOUND',
    )
    const receipt = await draft.operations.confirm(draft.confirmation),
      valid = { ...command, expectedPurposeHash: receipt.purposeHash }
    for (const bad of [
      { ...valid, target: { kind: 'adult_account' as const, accountId: randomUUID() } },
      command,
    ])
      expect(await rejectionOf(() => detach.detach(bad))).toHaveProperty(
        'code',
        'ADULT_REMOVAL_CASE_CONFLICT',
      )
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, home.principalId))
    expect(await rejectionOf(() => detach.detach(valid))).toHaveProperty(
      'code',
      'ADULT_AUTH_DETACHMENT_REVIEW_REQUIRED',
    )
    const absent = await confirmedDetachment(await newUser())
    await current().db.delete(users).where(eq(users.id, absent.command.target.accountId))
    expect(await rejectionOf(() => absent.detachment.detach(absent.command))).toHaveProperty(
      'code',
      'ADULT_AUTH_DETACHMENT_REVIEW_REQUIRED',
    )
  })

  test('desvinculação adulta concorrente é idempotente e ACK não renova depois do TTL nem empresta SID', async () => {
    const f = await confirmedDetachment(),
      receipts = await Promise.all([f.detachment.detach(f.command), f.detachment.detach(f.command)])
    expect(receipts[1]).toEqual(receipts[0])
    await current()
      .db.delete(users)
      .where(inArray(users.id, [f.command.target.accountId, f.request.actor.userId]))
    const later = new DrizzleAdultAuthDetachmentRepository(
      current().db,
      () => new Date(now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS + 1),
    )
    expect(await later.detach(f.command)).toEqual(receipts[0])
    expect(
      await rejectionOf(() => later.detach({ ...f.command, expectedPurposeHash: '0'.repeat(64) })),
    ).toHaveProperty('code', 'ADULT_REMOVAL_CASE_CONFLICT')
    await current()
      .db.update(adultAuthDetachments)
      .set({ receiptHash: '0'.repeat(64) })
      .where(eq(adultAuthDetachments.operationId, f.command.operationId))
    expect(await rejectionOf(() => later.detach(f.command))).toBeInstanceOf(
      AdultAuthDetachmentUnavailableError,
    )
  })

  test('desvinculação adulta pode começar após TTL e saída do operador porque a aprovação é durável', async () => {
    const f = await confirmedDetachment()
    await current().db.delete(users).where(eq(users.id, f.request.actor.userId))
    const later = new DrizzleAdultAuthDetachmentRepository(
      current().db,
      () => new Date(now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS + 1),
    )
    expect((await later.detach(f.command)).state).toBe('auth_detached')
  })

  test('desvinculação adulta retira somente desafios e credenciais do alvo e preserva o outro adulto', async () => {
    const home = await household(),
      other = await household(),
      expiresAt = new Date(now.getTime() + 86400000),
      studyA = await publicStudyServices(home.principalId)
    await studyA.service.create(studyA.claims, {
      profileId: home.profileId,
      label: 'Tablet A',
      durationDays: 7,
      deviceToken: randomBytes(32).toString('base64url'),
      mode: 'current',
    })
    for (const person of [home, other]) {
      const userId = person.principalId
      await current()
        .db.insert(passwordResetTokens)
        .values({ id: randomUUID(), userId, tokenHash: sha256Hex(randomUUID()), expiresAt })
      await current()
        .db.insert(otpCodes)
        .values({
          id: randomUUID(),
          userId,
          purpose: 'sign_in',
          codeHash: sha256Hex(randomUUID()),
          expiresAt,
        })
      await current()
        .db.insert(studyCodes)
        .values({
          id: randomUUID(),
          accountUserId: userId,
          profileId: person.profileId,
          label: 'Código de estudo',
          durationDays: 7,
          codeHash: sha256Hex(randomUUID()),
          expiresAt,
        })
      await current()
        .db.insert(impersonationTokens)
        .values({
          id: randomUUID(),
          actorId: userId,
          targetUserId: userId,
          tokenHash: sha256Hex(randomUUID()),
          expiresAt,
        })
    }
    await current()
      .db.insert(impersonationTokens)
      .values([
        {
          id: randomUUID(),
          actorId: home.principalId,
          targetUserId: other.principalId,
          tokenHash: sha256Hex(randomUUID()),
          expiresAt,
        },
        {
          id: randomUUID(),
          actorId: other.principalId,
          targetUserId: home.principalId,
          tokenHash: sha256Hex(randomUUID()),
          expiresAt,
        },
      ])
    const pending = await invitationsForRemoval(home, other),
      f = await confirmedDetachment(home.principalId),
      receipt = await f.detachment.detach(f.command)
    expect(receipt.counts).toMatchObject({
      studyGrantsRevoked: 1,
      studyCodesRevoked: 1,
      passwordResetTokensDeleted: 1,
      otpCodesDeleted: 1,
      impersonationTokensDeleted: 3,
      pendingInvitationsWithdrawn: 3,
    })
    for (const table of [passwordResetTokens, otpCodes]) {
      expect(
        await current().db.select().from(table).where(eq(table.userId, home.principalId)),
      ).toEqual([])
      expect(
        await current().db.select().from(table).where(eq(table.userId, other.principalId)),
      ).toHaveLength(1)
    }
    expect(
      (
        await current()
          .db.select()
          .from(studyCodes)
          .where(eq(studyCodes.accountUserId, other.principalId))
      )[0]?.revokedAt,
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(impersonationTokens)
        .where(eq(impersonationTokens.actorId, other.principalId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(guardianInvitations)
        .where(inArray(guardianInvitations.id, pending)),
    ).toHaveLength(3)
    expect(
      await current()
        .db.select()
        .from(guardianInvitations)
        .where(inArray(guardianInvitations.id, pending)),
    ).toMatchObject([{ state: 'withdrawn' }, { state: 'withdrawn' }, { state: 'withdrawn' }])
    expect(
      (
        await current()
          .db.select()
          .from(refreshTokenFamilies)
          .where(eq(refreshTokenFamilies.userId, other.principalId))
      )[0]?.revokedAt,
    ).toBeNull()
  })

  async function invitationsForRemoval(
    home: Awaited<ReturnType<typeof household>>,
    other: Awaited<ReturnType<typeof household>>,
  ) {
    const userId = home.principalId,
      profileId = home.profileId
    const [user] = await current().db.select().from(users).where(eq(users.id, userId))
    if (!user) throw new Error('Conta alvo ausente.')
    const issued = await invitationService().issue(
      actor(userId),
      {
        profileId,
        recipientEmail: `${randomUUID()}@example.test`,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    const direct = await invitationService().issue(
      actor(other.principalId),
      {
        profileId: other.profileId,
        recipientEmail: user.email,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    const [template] = await current()
      .db.select()
      .from(guardianInvitations)
      .where(eq(guardianInvitations.id, direct.invitationId))
    if (!template) throw new Error('Convite real ausente.')
    const email = randomUUID()
    await current()
      .db.insert(guardianInvitations)
      .values({
        ...template,
        id: email,
        recipientUserId: null,
        recipientGuardianVersion: 0,
        requestId: randomUUID(),
        tokenHash: sha256Hex(randomUUID()),
      })
    return [issued.invitationId, direct.invitationId, email]
  }

  test('desvinculação adulta cerca emissão desktop e serializa revogação sem apagar credencial de outro staff', async () => {
    const staff = await staffConversationFixture(),
      other = await staffConversationFixture(),
      repo = new DrizzleDesktopSessionRepository(current().db),
      expiresAt = new Date(now.getTime() + 86400000)
    const createPair = async () => {
      const pairing = {
        id: randomUUID(),
        deviceCodeHash: sha256Hex(randomUUID()),
        userCodeHash: sha256Hex(randomUUID()),
        challenge: sha256Hex(randomUUID()),
        label: 'Desktop de revisão',
        expiresAt,
        approvedBy: null,
        consumedAt: null,
      }
      await repo.createPairing(pairing)
      return pairing
    }
    const pairA = await createPair(),
      pairB = await createPair(),
      late = await createPair(),
      pending = await createPair()
    expect(await repo.approve(pairA.userCodeHash, staff.actor.userId, now)).toBe(true)
    expect(await repo.approve(pairB.userCodeHash, other.actor.userId, now)).toBe(true)
    const a = await repo.consume(
        pairA.deviceCodeHash,
        pairA.challenge,
        sha256Hex(randomUUID()),
        now,
      ),
      b = await repo.consume(pairB.deviceCodeHash, pairB.challenge, sha256Hex(randomUUID()), now)
    if (a?.status !== 'approved' || b?.status !== 'approved')
      throw new Error('Credenciais desktop reais ausentes.')
    expect(await repo.approve(late.userCodeHash, staff.actor.userId, now)).toBe(true)
    const f = await confirmedDetachment(staff.actor.userId)
    await current()
      .db.update(users)
      .set({ status: 'active' })
      .where(eq(users.id, staff.actor.userId))
    expect(await repo.approve(pending.userCodeHash, staff.actor.userId, now)).toBe(false)
    expect(
      await repo.consume(late.deviceCodeHash, late.challenge, sha256Hex(randomUUID()), now),
    ).toBeNull()
    await current()
      .db.update(users)
      .set({ status: 'blocked' })
      .where(eq(users.id, staff.actor.userId))
    const [receipt] = await Promise.all([
      f.detachment.detach(f.command),
      repo.revoke(staff.actor.userId, a.device.id, now),
    ])
    expect(receipt.counts.desktopPairingsDeleted).toBe(2)
    expect(
      (
        await current().db.select().from(desktopDevices).where(eq(desktopDevices.id, a.device.id))
      )[0]?.revokedAt,
    ).toEqual(now)
    expect(
      await repo.findByCredential(
        (
          await current().db.select().from(desktopDevices).where(eq(desktopDevices.id, b.device.id))
        )[0]?.credentialHash ?? '',
        now,
      ),
    ).toMatchObject({ id: b.device.id })
    expect(
      await current().db.select().from(desktopPairings).where(eq(desktopPairings.id, pending.id)),
    ).toHaveLength(1)
  })

  test('desvinculação adulta impede recriar OTP reset e handoff após recibo mesmo com agregado antigo e status restaurado', async () => {
    const target = await newUser(),
      other = await newUser(),
      f = await confirmedDetachment(target),
      otp = new DrizzleOtpCodeRepository(current().db),
      reset = new DrizzlePasswordResetTokenRepository(current().db),
      handoff = new DrizzleImpersonationTokenRepository(current().db),
      expiresAt = new Date(now.getTime() + 86400000),
      code = {
        id: randomUUID(),
        userId: target,
        purpose: 'sign_in' as const,
        codeHash: sha256Hex(randomUUID()),
        expiresAt,
      },
      token = { id: randomUUID(), userId: target, tokenHash: sha256Hex(randomUUID()), expiresAt }
    await f.detachment.detach(f.command)
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, target))
    expect(await otp.createReplacingActive(code, now)).toBe(false)
    expect(await reset.createReplacingActive(token, now)).toBe(false)
    expect(await rejectionOf(() => otp.create(code))).toHaveProperty('code', 'USER_NOT_ACTIVE')
    expect(await rejectionOf(() => reset.create(token))).toHaveProperty('code', 'USER_NOT_ACTIVE')
    for (const pair of [
      { actorId: target, targetUserId: other },
      { actorId: other, targetUserId: target },
    ])
      expect(
        await rejectionOf(() =>
          handoff.create({
            id: randomUUID(),
            tokenHash: sha256Hex(randomUUID()),
            expiresAt,
            ...pair,
          }),
        ),
      ).toHaveProperty('code', 'USER_NOT_ACTIVE')
    expect(await current().db.select().from(otpCodes).where(eq(otpCodes.userId, target))).toEqual(
      [],
    )
    expect(
      await current()
        .db.select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.userId, target)),
    ).toEqual([])
    expect(await otp.createReplacingActive({ ...code, userId: other }, now)).toBe(true)
    expect(await reset.createReplacingActive({ ...token, userId: other }, now)).toBe(true)
  })

  test('desvinculação adulta drena desafios anteriores e nega emissores pendentes sob a mesma trava real', async () => {
    const target = await newUser(),
      otp = new DrizzleOtpCodeRepository(current().db),
      reset = new DrizzlePasswordResetTokenRepository(current().db),
      expiresAt = new Date(now.getTime() + 86400000),
      code = {
        id: randomUUID(),
        userId: target,
        purpose: 'sign_in' as const,
        codeHash: sha256Hex(randomUUID()),
        expiresAt,
      },
      token = { id: randomUUID(), userId: target, tokenHash: sha256Hex(randomUUID()), expiresAt }
    expect(await otp.createReplacingActive(code, now)).toBe(true)
    expect(await reset.createReplacingActive(token, now)).toBe(true)
    const f = await confirmedDetachment(target),
      key = `profile:${target}`,
      ready = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      holder = current().sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
        ready.resolve()
        await release.promise
      })
    await ready.promise
    const pending = f.detachment.detach(f.command)
    let emissions: Promise<boolean[]> | undefined
    try {
      let witnessed = false
      const deadline = performance.now() + 1000
      while (!witnessed && performance.now() < deadline) {
        const [row] = await current().sql<{ waiting: boolean }[]>`select exists(
          select 1 from pg_locks where locktype='advisory' and not granted
          and database=(select oid from pg_database where datname=current_database())
          and classid::bigint=((hashtextextended(${key},0)>>32)&4294967295)
          and objid::bigint=(hashtextextended(${key},0)&4294967295)) as waiting`
        witnessed = row?.waiting === true
        if (!witnessed) await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(witnessed).toBe(true)
      emissions = Promise.all([
        otp.createReplacingActive({ ...code, id: randomUUID() }, now),
        reset.createReplacingActive({ ...token, id: randomUUID() }, now),
      ])
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(await emissions).toEqual([false, false])
    expect(await current().db.select().from(otpCodes).where(eq(otpCodes.userId, target))).toEqual(
      [],
    )
    expect(
      await current()
        .db.select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.userId, target)),
    ).toEqual([])
  })

  test('desvinculação adulta reverte relacionamentos e recibo se a janela vence após INSERT final', async () => {
    const home = await household(),
      f = await confirmedDetachment(home.principalId)
    let time = now.getTime()
    const db = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."adult_auth_detachments"')) time += 2000
      }),
      detachment = new DrizzleAdultAuthDetachmentRepository(db, () => new Date(time))
    expect(await rejectionOf(() => detachment.detach(f.command))).toBeInstanceOf(
      AdultAuthDetachmentUnavailableError,
    )
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0]?.principalUserId,
    ).toBe(home.principalId)
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(eq(profileGuardians.userId, home.principalId))
      )[0]?.state,
    ).toBe('active')
    expect(
      await current()
        .db.select()
        .from(adultAuthDetachments)
        .where(eq(adultAuthDetachments.operationId, f.command.operationId)),
    ).toEqual([])
    expect((await f.detachment.detach(f.command)).state).toBe('auth_detached')
  })

  test('desvinculação adulta trata timeout real de trava e permite retomada atômica', async () => {
    const home = await household(),
      f = await confirmedDetachment(home.principalId),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = current().sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-operation:${f.command.operationId}`},0))`
        entered.resolve()
        await release.promise
      })
    await entered.promise
    let error: unknown
    try {
      error = await rejectionOf(() => f.detachment.detach(f.command))
    } finally {
      release.resolve()
      await blocker
    }
    expect(error).toBeInstanceOf(AdultAuthDetachmentUnavailableError)
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0]?.principalUserId,
    ).toBe(home.principalId)
    expect((await f.detachment.detach(f.command)).state).toBe('auth_detached')
  })

  test('desvinculação adulta separa namespace institucional mesmo quando perfil e adulto têm o mesmo UUID', async () => {
    const home = await household(),
      profileId = await legacyProfile(home.principalId, home.principalId)
    await repository.preserveLegacyOwner(home.principalId, profileId, now)
    const links = new DrizzleInstitutionLinkRepository(current().db),
      institutionId = randomUUID(),
      adult = InstitutionIdentityCommandSchema.parse({
        sourceRef: `invitation:${randomUUID()}:${home.principalId}`,
        version: 1,
        state: 'active',
        scope: {
          subjectKind: 'account',
          subjectId: home.principalId,
          institutionId,
          institutionKind: 'escola',
          role: 'professor',
          grade: null,
        },
      }),
      learner = InstitutionIdentityCommandSchema.parse({
        sourceRef: `enrollment:${randomUUID()}:${profileId}`,
        version: 1,
        state: 'active',
        scope: {
          subjectKind: 'profile',
          subjectId: profileId,
          institutionId,
          institutionKind: 'escola',
          role: 'aluno',
          grade: null,
        },
      })
    await links.applySource(adult, now)
    await links.applySource(learner, now)
    const sources = await current()
        .db.select()
        .from(institutionLinkSources)
        .where(eq(institutionLinkSources.institutionId, institutionId)),
      [profileBefore] = await current()
        .db.select()
        .from(profiles)
        .where(eq(profiles.id, profileId)),
      f = await confirmedDetachment(home.principalId),
      receipt = await f.detachment.detach(f.command)
    expect(receipt.counts.adultInstitutionLinksEnded).toBe(1)
    expect(
      await current()
        .db.select()
        .from(institutionLinkSources)
        .where(eq(institutionLinkSources.institutionId, institutionId)),
    ).toEqual(sources)
    expect((await links.applySource({ ...learner, version: 2 }, now)).active).toBe(true)
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, home.principalId))
    expect(
      await rejectionOf(() => links.applySource({ ...adult, version: 2 }, now)),
    ).toHaveProperty('code', 'VALIDATION_ERROR')
    expect((await links.applySource({ ...adult, version: 2, state: 'ended' }, now)).active).toBe(
      false,
    )
    await current().db.delete(users).where(eq(users.id, home.principalId))
    expect((await links.applySource({ ...learner, version: 3 }, now)).active).toBe(true)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, profileId)))[0],
    ).toEqual(profileBefore)
  })

  test('confirmação adulta é atômica, bloqueia somente adulto e conserva perfil/guarda/família', async () => {
    const home = await household(),
      b = await companion(home.profileId, ['organize_activities']),
      shared = await legacyProfile(home.principalId, home.principalId)
    await repository.preserveLegacyOwner(home.principalId, shared, now)
    const f = await removalConfirmationFixture(home.principalId),
      inspector = await removalInspector(home.principalId),
      before = (await inspector.repo.read(inspector.request)).facts,
      receipt = await f.operations.confirm(f.confirmation),
      after = (await inspector.repo.read(inspector.request)).facts
    expect(receipt).toMatchObject({
      operationId: f.confirmation.command.operationId,
      caseId: f.draft.id,
      target: { kind: 'adult_account', accountId: home.principalId },
      state: 'confirmed',
      counts: f.draft.counts,
    })
    if (!before.account || !after.account)
      throw new Error('A confirmação preserva o registro da conta até a finalização física.')
    expect(after.account).toEqual({
      ...before.account,
      status: 'blocked',
      version: f.request.command.expectedAccountVersion + 1,
    })
    const { account: _beforeAccount, ...beforeRelations } = before,
      { account: _afterAccount, ...afterRelations } = after
    expect(afterRelations).toEqual(beforeRelations)
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(
            and(
              eq(profileGuardians.userId, b.userId),
              eq(profileGuardians.profileId, home.profileId),
            ),
          )
      )[0]?.state,
    ).toBe('active')
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0]?.principalUserId,
    ).toBe(home.principalId)
    expect((await f.repo.capture(f.request)).state).toBe('confirmed')
    expect(
      await f.operations.read({ actor: f.request.actor, operationId: receipt.operationId }),
    ).toEqual(receipt)
    for (const secret of [
      f.request.actor.sessionId,
      f.confirmation.command.reason,
      'acceptance',
      'captureRecord',
      'fencedAccountVersion',
      'scopeSnapshot',
    ])
      expect(JSON.stringify(receipt)).not.toContain(secret)
  })

  test('confirmação adulta cerca permanece após desbloqueio e outro guardião continua estudo público', async () => {
    const home = await household(),
      b = await companion(home.profileId, ['read_progress', 'organize_activities']),
      f = await removalConfirmationFixture(home.principalId),
      studyB = await publicStudyServices(b.userId)
    await f.operations.confirm(f.confirmation)
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, home.principalId))
    expect(
      await rejectionOf(() => assertAccountNotDeleting(current().db, home.principalId)),
    ).toHaveProperty('code', 'ACCOUNT_DELETION_IN_PROGRESS')
    expect(
      await rejectionOf(() =>
        new DrizzleUserRepository(current().db).prepareDeletion(home.principalId),
      ),
    ).toHaveProperty('code', 'ACCOUNT_REMOVAL_REQUIRED')
    const deviceToken = randomBytes(32).toString('base64url'),
      created = await studyB.service.create(studyB.claims, {
        profileId: home.profileId,
        label: 'Tablet autorizado por B após cerca A',
        durationDays: 7,
        deviceToken,
        mode: 'current',
      })
    if (!('grant' in created) || !created.grant) throw new Error('Grant real de B ausente.')
    const entered = await studyB.service.enter({ deviceToken, profileId: home.profileId })
    expect(await studyB.issuer.verifyAccessToken(entered.tokens.accessToken)).toMatchObject({
      sub: home.profileId,
      pfl: { accountId: b.userId },
    })
    expect((await studyB.service.list(studyB.claims, home.profileId)).grants).toHaveLength(1)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.accountUserId,
    ).toBe(home.principalId)
    const source = await removalInspector(home.principalId)
    expect((await source.repo.read(source.request)).facts.legacyDeletion).toEqual({
      prepared: false,
      completed: false,
    })
  })

  test('confirmação adulta exige snapshot integral inalterado e não grava quando guarda muda', async () => {
    const home = await household(),
      f = await removalConfirmationFixture(home.principalId)
    await current()
      .db.update(profileGuardians)
      .set({
        permissions: ['read_progress'],
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    expect(await rejectionOf(() => f.operations.confirm(f.confirmation))).toBeInstanceOf(
      AdultRemovalCaseConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.id, f.confirmation.command.operationId)),
    ).toHaveLength(0)
    expect((await f.repo.read({ actor: f.request.actor, caseId: f.draft.id })).state).toBe('draft')
    expect(
      (await current().db.select().from(users).where(eq(users.id, home.principalId)))[0]?.status,
    ).toBe('active')
    const changed = f.confirmation.command
    expect(
      await rejectionOf(() =>
        f.operations.confirm({
          ...f.confirmation,
          command: { ...changed, expectedScopeHash: '0'.repeat(64) },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
  })

  test('confirmação adulta recusa cancelado, TTL e payload expurgado sem bloquear identidade', async () => {
    const f = await removalConfirmationFixture()
    await f.repo.cancel({
      actor: f.request.actor,
      command: {
        caseId: f.draft.id,
        expectedScopeHash: f.draft.scopeHash,
        reason: 'Rascunho cancelado antes da confirmação administrativa.',
      },
    })
    expect(await rejectionOf(() => f.operations.confirm(f.confirmation))).toBeInstanceOf(
      AdultRemovalCaseConflictError,
    )
    const expired = await removalConfirmationFixture(),
      time = now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS,
      actor = { ...expired.request.actor, sessionId: randomUUID() }
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: actor.sessionId,
        userId: actor.userId,
        createdAt: new Date(time),
        updatedAt: new Date(time),
        expiresAt: new Date(time + 3600000),
      })
    await regularStaffRefresh(actor, new Date(time))
    const operations = new DrizzleAdultRemovalOperationRepository(
      current().db,
      () => new Date(time),
    )
    expect(
      await rejectionOf(() => operations.confirm({ ...expired.confirmation, actor })),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    await new DrizzleAdultRemovalCaseRepository(current().db, () => new Date(time)).purgeExpired({
      operationId: randomUUID(),
      limit: 200,
    })
    expect(
      await rejectionOf(() => operations.confirm({ ...expired.confirmation, actor })),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    expect(
      (
        await current()
          .db.select()
          .from(users)
          .where(eq(users.id, expired.request.command.target.accountId))
      )[0]?.status,
    ).toBe('active')
  })

  test('confirmação adulta serializa mesmo comando e conflitos, inclusive corrida com cancelamento', async () => {
    const f = await removalConfirmationFixture(),
      same = await Promise.all([
        f.operations.confirm(f.confirmation),
        f.operations.confirm(f.confirmation),
      ])
    expect(same[0]).toEqual(same[1])
    expect(
      await rejectionOf(() =>
        f.operations.confirm({
          ...f.confirmation,
          command: {
            ...f.confirmation.command,
            reason: 'Outra razão administrativa suficiente para confirmar a remoção.',
          },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    expect(
      await rejectionOf(() =>
        f.operations.confirm({
          ...f.confirmation,
          command: { ...f.confirmation.command, operationId: randomUUID() },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    expect(
      await rejectionOf(() =>
        f.repo.cancel({
          actor: f.request.actor,
          command: {
            caseId: f.draft.id,
            expectedScopeHash: f.draft.scopeHash,
            reason: 'Tentativa de cancelar um propósito já confirmado.',
          },
        }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    const race = await removalConfirmationFixture(),
      results = await Promise.allSettled([
        race.operations.confirm(race.confirmation),
        race.repo.cancel({
          actor: race.request.actor,
          command: {
            caseId: race.draft.id,
            expectedScopeHash: race.draft.scopeHash,
            reason: 'Encerrar a revisão sem confirmação da remoção adulta.',
          },
        }),
      ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const stored = await race.repo.read({ actor: race.request.actor, caseId: race.draft.id }),
      ops = await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.caseId, race.draft.id)),
      [target] = await current()
        .db.select()
        .from(users)
        .where(eq(users.id, race.request.command.target.accountId))
    expect(['cancelled', 'confirmed']).toContain(stored.state)
    expect(ops.length).toBe(stored.state === 'confirmed' ? 1 : 0)
    expect(target?.status).toBe(stored.state === 'confirmed' ? 'blocked' : 'active')
  })

  test('confirmação adulta reverte ledger/caso/bloqueio se a janela termina após UPDATE', async () => {
    const f = await removalConfirmationFixture()
    let time = now.getTime()
    const db = observedDatabase((query) => {
        if (query.startsWith('update "auth"."users"')) time += 2000
      }),
      repo = new DrizzleAdultRemovalOperationRepository(db, () => new Date(time))
    expect(await rejectionOf(() => repo.confirm(f.confirmation))).toBeInstanceOf(
      AdultRemovalCaseUnavailableError,
    )
    expect(
      await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.id, f.confirmation.command.operationId)),
    ).toHaveLength(0)
    expect((await f.repo.read({ actor: f.request.actor, caseId: f.draft.id })).state).toBe('draft')
    expect(
      (await current().db.select().from(users).where(eq(users.id, f.draft.target.accountId)))[0]
        ?.status,
    ).toBe('active')
  })

  test('confirmação adulta replay após ausência do alvo e expurgo conserva propósito sem restaurar payload', async () => {
    const target = await newUser(),
      f = await removalConfirmationFixture(target),
      receipt = await f.operations.confirm(f.confirmation)
    expect(
      await rejectionOf(() => new DrizzleUserRepository(current().db).prepareDeletion(target)),
    ).toHaveProperty('code', 'ACCOUNT_REMOVAL_REQUIRED')
    await current().db.delete(users).where(eq(users.id, target))
    expect(await f.operations.confirm(f.confirmation)).toEqual(receipt)
    const time = now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS,
      actor = { ...f.request.actor, sessionId: randomUUID() }
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: actor.sessionId,
        userId: actor.userId,
        createdAt: new Date(time),
        updatedAt: new Date(time),
        expiresAt: new Date(time + 3600000),
      })
    await new DrizzleAdultRemovalCaseRepository(current().db, () => new Date(time)).purgeExpired({
      operationId: randomUUID(),
      limit: 200,
    })
    await regularStaffRefresh(actor, new Date(time))
    expect(
      await new DrizzleAdultRemovalOperationRepository(current().db, () => new Date(time)).confirm({
        ...f.confirmation,
        actor,
      }),
    ).toEqual(receipt)
    expect(
      (
        await current()
          .db.select()
          .from(adultRemovalCases)
          .where(eq(adultRemovalCases.id, f.draft.id))
      )[0]?.scopeSnapshot,
    ).toBeNull()
    expect(await current().db.select().from(users).where(eq(users.id, target))).toHaveLength(0)
  })

  test('confirmação adulta exige próprio autor e sessão/papel atuais, nunca prova no comando', async () => {
    const f = await removalConfirmationFixture(),
      other = await removalConfirmationFixture()
    expect(
      await rejectionOf(() =>
        f.operations.confirm({ ...f.confirmation, actor: other.request.actor }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        f.operations.confirm({
          ...f.confirmation,
          actor: { ...f.request.actor, sessionId: other.request.actor.sessionId },
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(users)
      .set({ role: 'admin' })
      .where(eq(users.id, f.request.actor.userId))
    expect(await rejectionOf(() => f.operations.confirm(f.confirmation))).toBeInstanceOf(
      ForbiddenError,
    )
    await current()
      .db.update(users)
      .set({ role: 'superadmin' })
      .where(eq(users.id, f.request.actor.userId))
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, f.request.actor.sessionId))
    expect(await rejectionOf(() => f.operations.confirm(f.confirmation))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(
      await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.id, f.confirmation.command.operationId)),
    ).toHaveLength(0)
  })

  test('confirmação adulta nega alvo operacional/ausente, protocolo legado novo e overflow de versão', async () => {
    const protectedCase = await removalConfirmationFixture()
    await current()
      .db.update(users)
      .set({ role: 'admin' })
      .where(eq(users.id, protectedCase.draft.target.accountId))
    expect(
      await rejectionOf(() => protectedCase.operations.confirm(protectedCase.confirmation)),
    ).toBeInstanceOf(ForbiddenError)
    const empty = await newUser(),
      absent = await removalConfirmationFixture(empty)
    await current().db.delete(users).where(eq(users.id, empty))
    expect(await rejectionOf(() => absent.operations.confirm(absent.confirmation))).toBeInstanceOf(
      AdultRemovalCaseConflictError,
    )
    const legacy = await removalConfirmationFixture()
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: legacy.draft.target.accountId, profileIds: [] })
    expect(await rejectionOf(() => legacy.operations.confirm(legacy.confirmation))).toBeInstanceOf(
      AdultRemovalCaseConflictError,
    )
    const max = await newUser()
    await current().db.update(users).set({ version: 2_147_483_647 }).where(eq(users.id, max))
    const overflow = await removalConfirmationFixture(max)
    expect(
      await rejectionOf(() => overflow.operations.confirm(overflow.confirmation)),
    ).toBeInstanceOf(AdultRemovalCaseConflictError)
    for (const f of [protectedCase, absent, legacy, overflow])
      expect(
        await current()
          .db.select()
          .from(adultRemovalOperations)
          .where(eq(adultRemovalOperations.id, f.confirmation.command.operationId)),
      ).toHaveLength(0)
  })

  test('confirmação adulta detecta record corrompido e caso confirmado sem operação', async () => {
    const f = await removalConfirmationFixture(),
      receipt = await f.operations.confirm(f.confirmation)
    await current()
      .sql`update auth.adult_removal_operations set confirmation_record=jsonb_set(confirmation_record,'{fencedAccountVersion}','999'::jsonb) where id=${receipt.operationId}::uuid`
    expect(
      await rejectionOf(() =>
        f.operations.read({ actor: f.request.actor, operationId: receipt.operationId }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseUnavailableError)
    expect(await rejectionOf(() => f.operations.confirm(f.confirmation))).toBeInstanceOf(
      AdultRemovalCaseUnavailableError,
    )
    const orphan = await removalConfirmationFixture()
    await current()
      .db.update(adultRemovalCases)
      .set({ state: 'confirmed' })
      .where(eq(adultRemovalCases.id, orphan.draft.id))
    expect(
      await rejectionOf(() =>
        orphan.repo.read({ actor: orphan.request.actor, caseId: orphan.draft.id }),
      ),
    ).toBeInstanceOf(AdultRemovalCaseUnavailableError)
  })

  test('confirmação adulta preserva estudo B quando adulto e perfil compartilham UUID', async () => {
    const home = await household(),
      shared = await legacyProfile(home.principalId, home.principalId)
    await repository.preserveLegacyOwner(home.principalId, shared, now)
    const b = await companion(shared, ['read_progress', 'organize_activities']),
      flow = await publicStudyServices(b.userId),
      aFlow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await aFlow.service.create(aFlow.claims, {
      profileId: shared,
      label: 'Aparelho registrado pelo adulto A',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    const aSession = await aFlow.service.enter({ deviceToken, profileId: shared })
    expect(await aFlow.issuer.verifyAccessToken(aSession.tokens.accessToken)).not.toBeNull()
    const f = await removalConfirmationFixture(home.principalId)
    await f.operations.confirm(f.confirmation)
    expect(await aFlow.issuer.verifyAccessToken(aSession.tokens.accessToken)).toBeNull()
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, home.principalId))
    expect(await aFlow.issuer.verifyAccessToken(aSession.tokens.accessToken)).toBeNull()
    await flow.service.create(flow.claims, {
      profileId: shared,
      label: 'Mesmo aparelho autorizado por B',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    const entered = await flow.service.enter({ deviceToken, profileId: shared }),
      claims = await flow.issuer.verifyAccessToken(entered.tokens.accessToken)
    expect(claims).toMatchObject({
      sub: shared,
      pfl: { accountId: b.userId },
      kids: { kind: 'student' },
    })
    if (!claims) throw new Error('Sessão real de B ausente.')
    expect(await flow.ownProfile.execute(claims)).toMatchObject({ id: shared })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, shared)))[0]?.accountUserId,
    ).toBe(shared)
    expect(
      (
        await current()
          .db.select()
          .from(studyDevices)
          .where(eq(studyDevices.familyId, home.family.id))
      )[0]?.accountUserId,
    ).toBe(home.principalId)
  })

  test('confirmação adulta trata timeout real no nonce e permite retomada sem bloqueio parcial', async () => {
    const f = await removalConfirmationFixture(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = current().sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-operation:${f.confirmation.command.operationId}`},0))`
        entered.resolve()
        await release.promise
      })
    await entered.promise
    let error: unknown
    try {
      error = await rejectionOf(() => f.operations.confirm(f.confirmation))
    } finally {
      release.resolve()
      await blocker
    }
    expect(error).toBeInstanceOf(AdultRemovalCaseUnavailableError)
    expect(
      (await current().db.select().from(users).where(eq(users.id, f.draft.target.accountId)))[0]
        ?.status,
    ).toBe('active')
    expect((await f.operations.confirm(f.confirmation)).state).toBe('confirmed')
  })

  test('confirmação adulta reverte tudo se TTL vence após UPDATE mesmo dentro da janela Auth', async () => {
    const f = await removalConfirmationFixture(),
      expiry = now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS,
      actor = { ...f.request.actor, sessionId: randomUUID() }
    let time = expiry - 100
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: actor.sessionId,
        userId: actor.userId,
        createdAt: new Date(time),
        updatedAt: new Date(time),
        expiresAt: new Date(time + 3600000),
      })
    await regularStaffRefresh(actor, new Date(time))
    const db = observedDatabase((query) => {
        if (query.startsWith('update "auth"."users"')) time = expiry
      }),
      operations = new DrizzleAdultRemovalOperationRepository(db, () => new Date(time))
    expect(
      await rejectionOf(() => operations.confirm({ ...f.confirmation, actor })),
    ).toBeInstanceOf(AdultRemovalCaseUnavailableError)
    expect(
      await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.id, f.confirmation.command.operationId)),
    ).toHaveLength(0)
    expect((await f.repo.read({ actor: f.request.actor, caseId: f.draft.id })).state).toBe('draft')
    expect(
      (await current().db.select().from(users).where(eq(users.id, f.draft.target.accountId)))[0]
        ?.status,
    ).toBe('active')
  })

  test('confirmação adulta impede emissão de tokens usando usuário lido antes do bloqueio', async () => {
    const f = await removalConfirmationFixture(),
      target = f.draft.target.accountId,
      stale = await new DrizzleUserRepository(current().db).findById(target)
    if (!stale) throw new Error('Usuário real ausente.')
    const tokens = new AuthTokenService(
      createJoseTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
        accessTtlSeconds: 900,
      }),
      new DrizzleRefreshTokenRepository(current().db),
      { refreshTtlDays: 30, impersonationRefreshTtlSeconds: 7200 },
    )
    expect((await tokens.issueForUser(stale)).accessToken).toBeString()
    await f.operations.confirm(f.confirmation)
    const before = await current()
      .db.select({ id: refreshTokenFamilies.id })
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.userId, target))
      .orderBy(refreshTokenFamilies.id)
    expect(await rejectionOf(() => tokens.issueForUser(stale))).toHaveProperty(
      'code',
      'INVALID_REFRESH_TOKEN',
    )
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, target))
    expect(await rejectionOf(() => tokens.issueForUser(stale))).toHaveProperty(
      'code',
      'INVALID_REFRESH_TOKEN',
    )
    expect(
      await current()
        .db.select({ id: refreshTokenFamilies.id })
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.userId, target))
        .orderBy(refreshTokenFamilies.id),
    ).toEqual(before)
  })

  function removalPurposeRequest(operationId: string, accountId: string) {
    return AdultRemovalPurposeRequestSchema.parse({
      purpose: 'adult_removal_purpose_v2',
      operationId,
      target: { kind: 'adult_account', accountId },
    })
  }

  test('fonte de propósito adulto lê confirmação real mínima sem alterar conta/caso/ledger', async () => {
    const f = await removalConfirmationFixture(),
      receipt = await f.operations.confirm(f.confirmation),
      request = removalPurposeRequest(receipt.operationId, receipt.target.accountId),
      source = new DrizzleAdultRemovalPurposeRepository(current().db, () => now),
      before = await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.id, receipt.operationId)),
      facts = await source.read(request)
    expect(facts.confirmation).toEqual({
      ...receipt,
      captureHash: f.draft.captureHash,
      scopeHash: f.draft.scopeHash,
      fencedAccountVersion: f.request.command.expectedAccountVersion + 1,
    })
    expect(facts.snapshotHash).toBe(sha256Hex(canonicalAdultRemovalPurpose(facts)))
    expect(facts.checkedAt).toBe(now.toISOString())
    expect(Date.parse(facts.validUntil) - Date.parse(facts.checkedAt)).toBe(2000)
    expect(
      await current()
        .db.select()
        .from(adultRemovalOperations)
        .where(eq(adultRemovalOperations.id, receipt.operationId)),
    ).toEqual(before)
    for (const hidden of [
      f.request.actor.sessionId,
      f.request.actor.userId,
      f.confirmation.command.reason,
      'captureRecord',
      'acceptance',
      'scopeSnapshot',
      'familyId',
      'creatorAccountSnapshotId',
    ])
      expect(JSON.stringify(facts)).not.toContain(hidden)
  })

  test('fonte de propósito adulto não adota rascunho, outra operação ou alvo trocado', async () => {
    const f = await removalConfirmationFixture(),
      source = new DrizzleAdultRemovalPurposeRepository(current().db, () => now),
      request = removalPurposeRequest(f.confirmation.command.operationId, f.draft.target.accountId)
    expect((await source.read(request)).confirmation).toBeNull()
    const receipt = await f.operations.confirm(f.confirmation)
    expect((await source.read({ ...request, operationId: randomUUID() })).confirmation).toBeNull()
    expect(
      (
        await source.read({
          ...request,
          target: { kind: 'adult_account', accountId: randomUUID() },
        })
      ).confirmation,
    ).toBeNull()
    expect((await source.read(request)).confirmation?.purposeHash).toBe(receipt.purposeHash)
  })

  test('fonte de propósito adulto conserva aceitação durável após perda das contas e expurgo do payload', async () => {
    const accountId = await newUser(),
      f = await removalConfirmationFixture(accountId),
      receipt = await f.operations.confirm(f.confirmation),
      request = removalPurposeRequest(receipt.operationId, accountId),
      initial = await new DrizzleAdultRemovalPurposeRepository(current().db, () => now).read(
        request,
      )
    await current()
      .db.delete(users)
      .where(inArray(users.id, [accountId, f.request.actor.userId]))
    const time = now.getTime() + ADULT_REMOVAL_DRAFT_RETENTION_MS
    await new DrizzleAdultRemovalCaseRepository(current().db, () => new Date(time)).purgeExpired({
      operationId: randomUUID(),
      limit: 200,
    })
    const after = await new DrizzleAdultRemovalPurposeRepository(
      current().db,
      () => new Date(time),
    ).read(request)
    expect(after.confirmation).toEqual(initial.confirmation)
    expect(after.snapshotHash).toBe(initial.snapshotHash)
    expect(after.confirmation?.confirmedAt).toBe(receipt.confirmedAt)
    expect(
      (
        await current()
          .db.select()
          .from(adultRemovalCases)
          .where(eq(adultRemovalCases.id, f.draft.id))
      )[0]?.scopeSnapshot,
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(users)
        .where(inArray(users.id, [accountId, f.request.actor.userId])),
    ).toHaveLength(0)
  })

  test('fonte de propósito adulto trata corrupção como indisponível, nunca como ausência', async () => {
    const f = await removalConfirmationFixture(),
      receipt = await f.operations.confirm(f.confirmation),
      request = removalPurposeRequest(receipt.operationId, receipt.target.accountId)
    await current()
      .sql`update auth.adult_removal_operations set confirmation_record=jsonb_set(confirmation_record,'{fencedAccountVersion}','999'::jsonb) where id=${receipt.operationId}::uuid`
    expect(
      await rejectionOf(() =>
        new DrizzleAdultRemovalPurposeRepository(current().db, () => now).read(request),
      ),
    ).toBeInstanceOf(AdultRemovalPurposeUnavailableError)
  })

  test('fonte de propósito adulto limita janela desde antes daTX até depois da projeção', async () => {
    const f = await removalConfirmationFixture(),
      receipt = await f.operations.confirm(f.confirmation),
      request = removalPurposeRequest(receipt.operationId, receipt.target.accountId)
    let time = now.getTime(),
      delta = 100
    const db = observedDatabase((query) => {
        if (query.startsWith('select') && query.includes('"confirmation_record"'))
          time = now.getTime() + delta
      }),
      source = new DrizzleAdultRemovalPurposeRepository(db, () => new Date(time)),
      facts = await source.read(request)
    expect(facts.checkedAt).toBe(new Date(now.getTime() + 100).toISOString())
    expect(facts.validUntil).toBe(new Date(now.getTime() + 2000).toISOString())
    time = now.getTime()
    delta = 2000
    expect(await rejectionOf(() => source.read(request))).toBeInstanceOf(
      AdultRemovalPurposeUnavailableError,
    )
    expect(
      await rejectionOf(() =>
        new DrizzleAdultRemovalPurposeRepository(current().db, () => new Date(Number.NaN)).read(
          request,
        ),
      ),
    ).toBeInstanceOf(AdultRemovalPurposeUnavailableError)
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = current().sql.begin(async (tx) => {
        await tx`lock table auth.adult_removal_operations in access exclusive mode`
        entered.resolve()
        await release.promise
      })
    await entered.promise
    let error: unknown
    try {
      error = await rejectionOf(() =>
        new DrizzleAdultRemovalPurposeRepository(current().db, () => now).read(request),
      )
    } finally {
      release.resolve()
      await blocker
    }
    expect(error).toBeInstanceOf(AdultRemovalPurposeUnavailableError)
    expect(
      (await new DrizzleAdultRemovalPurposeRepository(current().db, () => now).read(request))
        .confirmation?.purposeHash,
    ).toBe(receipt.purposeHash)
  })

  test('fonte de propósito adulto HTTP é privada e retorna apenas confirmação persistida real', async () => {
    const f = await removalConfirmationFixture(),
      receipt = await f.operations.confirm(f.confirmation),
      request = removalPurposeRequest(receipt.operationId, receipt.target.accountId),
      makeApp = (internalToken: string | undefined) =>
        new Elysia()
          .onError({ as: 'global' }, ({ code, error, set }) => {
            const result = buildErrorResponse({
              code,
              error,
              logger: createLogger({ level: 'error' }),
            })
            set.status = result.status
            return result.body
          })
          .use(
            adultRemovalPurposeRoutes({
              internalToken,
              service: new ReadAdultRemovalPurposeService(
                new DrizzleAdultRemovalPurposeRepository(current().db, () => now),
              ),
            }),
          ),
      app = makeApp('purpose-private'),
      headers = { 'content-type': 'application/json', 'x-internal-token': 'purpose-private' },
      send = (body: unknown, additional: Record<string, string> = {}, target = app) =>
        target.handle(
          new Request('http://localhost/auth/internal/adult-removal-purpose', {
            method: 'POST',
            headers: { ...headers, ...additional },
            body: JSON.stringify(body),
          }),
        )
    const response = await send(request)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(AdultRemovalPurposeSchema.parse(await response.json()).confirmation?.purposeHash).toBe(
      receipt.purposeHash,
    )
    const invalid: Record<string, string>[] = [
      { authorization: 'Bearer browser' },
      { 'x-auth-user-id': f.request.actor.userId },
      { 'x-internal-token': 'wrong' },
    ]
    for (const extra of invalid) expect((await send(request, extra)).status).toBe(401)
    expect((await send(request, {}, makeApp(undefined))).status).toBe(401)
    expect((await send({ ...request, accepted: true })).status).toBe(400)
    expect((await send({ ...request, profileIds: [randomUUID()] })).status).toBe(400)
    await current()
      .sql`update auth.adult_removal_operations set purpose_hash=${'0'.repeat(64)} where id=${receipt.operationId}::uuid`
    expect((await send(request)).status).toBe(503)
  })

  test('inventário V2 separa adulto, perfis preservados, guarda, financeiro e vínculos mesmo com UUID igual', async () => {
    const home = await household(),
      other = await household(),
      b = await companion(home.profileId, ['organize_activities']),
      shared = await legacyProfile(home.principalId, home.principalId)
    await repository.preserveLegacyOwner(home.principalId, shared, now)
    await companion(other.profileId, ['read_progress'], home.principalId)
    const closedFamily = randomUUID()
    await current().db.insert(familyAccounts).values({
      id: closedFamily,
      principalUserId: home.principalId,
      state: 'closed',
      version: 1,
      createdAt: now,
      updatedAt: now,
    })
    const institutionId = randomUUID(),
      accountLink = randomUUID(),
      profileLink = randomUUID()
    await current()
      .db.insert(institutionLinks)
      .values([
        {
          id: accountLink,
          subjectId: home.principalId,
          subjectKind: 'account',
          institutionId,
          institutionKind: 'escola',
          role: INSTITUTION_STAFF_ROLES[0],
          status: 'active',
          startsAt: now,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: profileLink,
          subjectId: shared,
          subjectKind: 'profile',
          institutionId,
          institutionKind: 'escola',
          role: 'aluno',
          status: 'active',
          startsAt: now,
          createdAt: now,
          updatedAt: now,
        },
      ])
    await current()
      .sql`update auth.profiles set created_at='2026-11-28T12:00:00.123456Z'::timestamptz where id=${home.profileId}::uuid`
    const f = await removalInspector(home.principalId),
      before = await current()
        .db.select()
        .from(profiles)
        .where(inArray(profiles.id, [home.profileId, shared, other.profileId]))
        .orderBy(profiles.id),
      result = await f.repo.read(f.request)
    expect(result.facts.account).toMatchObject({
      accountId: home.principalId,
      role: 'customer',
      status: 'active',
    })
    expect(result.facts.profiles.items.map((p) => p.profileId)).toEqual(
      [home.profileId, shared, other.profileId].sort(),
    )
    expect(result.facts.profiles.items.find((p) => p.profileId === other.profileId)).toMatchObject({
      creatorAccountSnapshotId: other.principalId,
      relations: { historicalCreator: false, guardianshipHistory: true },
    })
    expect(result.facts.profiles.items.find((p) => p.profileId === home.profileId)?.createdAt).toBe(
      '2026-11-28T12:00:00.123456Z',
    )
    expect(result.facts.financialFamilies.items.map((item) => item.familyId)).toEqual(
      [home.family.id, closedFamily].sort(),
    )
    expect(result.facts.memberships.items.map((item) => item.familyId)).toEqual([home.family.id])
    expect(result.facts.guardianships.total).toBe(3)
    expect(result.facts.adultInstitutionLinks.items.map((item) => item.id)).toEqual([accountLink])
    expect(result.facts.adultInstitutionLinks.items[0]?.subject).toEqual({
      kind: 'adult_account',
      accountId: home.principalId,
    })
    expect(result.snapshotHash).toBe(sha256Hex(canonicalAdultRemovalPreflight(result)))
    for (const excluded of [
      'Criança Teste',
      'email',
      'phone',
      'birthDate',
      'canonicalBody',
      'canDelete',
      'approvedPurpose',
    ])
      expect(JSON.stringify(result)).not.toContain(excluded)
    expect(
      await current()
        .db.select()
        .from(profiles)
        .where(inArray(profiles.id, [home.profileId, shared, other.profileId]))
        .orderBy(profiles.id),
    ).toEqual(before)
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, b.userId),
            ),
          )
      )[0]?.state,
    ).toBe('active')
    expect(
      (
        await current()
          .db.select()
          .from(institutionLinks)
          .where(eq(institutionLinks.id, profileLink))
      )[0]?.status,
    ).toBe('active')
  })
  test('inventário V2 limita página a200, preserva ausência do criador e estados sem materializar custódia', async () => {
    const accountId = randomUUID(),
      ids = Array.from({ length: 201 }, () => randomUUID()).sort()
    await current()
      .db.insert(profiles)
      .values(
        ids.map(
          (id) =>
            ({
              id,
              accountUserId: accountId,
              name: 'Nome privado do inventário',
              admissionState: 'ready',
              birthDate: '2018-01-10',
              createdAt: now,
              updatedAt: now,
            }) satisfies typeof profiles.$inferInsert,
        ),
      )
    const first = ids[0],
      last = ids.at(-1)
    if (!first || !last) throw new Error('IDs ausentes.')
    await current().db.update(profiles).set({ status: 'archived' }).where(eq(profiles.id, first))
    await current()
      .db.update(profiles)
      .set({ admissionState: 'pending' })
      .where(eq(profiles.id, last))
    const f = await removalInspector(accountId, 200),
      page = await f.repo.read(f.request)
    expect(page.facts.account).toBeNull()
    expect(page.facts.profiles.items).toHaveLength(200)
    expect(page.facts.profiles).toMatchObject({ total: 201, nextCursor: ids[199] })
    expect(page.facts.profiles.items[0]).toMatchObject({
      profileId: first,
      status: 'archived',
      custody: null,
    })
    const tail = await f.repo.read({
      ...f.request,
      cursors: { ...f.request.cursors, profiles: page.facts.profiles.nextCursor },
    })
    expect(tail.facts.profiles).toMatchObject({
      total: 201,
      nextCursor: null,
      items: [{ profileId: last, admissionState: 'pending' }],
    })
    expect(tail.facts.legacyDeletion).toEqual({ prepared: false, completed: false })
    expect(
      (
        await current()
          .db.select({ custody: profiles.custodyKind })
          .from(profiles)
          .where(inArray(profiles.id, ids))
      ).every((p) => p.custody === null),
    ).toBe(true)
    expect(await current().db.select().from(users).where(eq(users.id, accountId))).toHaveLength(0)
  })
  test('inventário V2 pagina coleções independentemente e mantém total antes de cursor', async () => {
    const home = await household(),
      extra = [await legacyProfile(home.principalId), await legacyProfile(home.principalId)]
    for (const id of extra) await repository.preserveLegacyOwner(home.principalId, id, now)
    const f = await removalInspector(home.principalId, 1),
      a = await f.repo.read(f.request)
    expect(a.facts.profiles).toMatchObject({ total: 3 })
    expect(a.facts.profiles.items).toHaveLength(1)
    expect(a.facts.guardianships.items).toHaveLength(1)
    if (!a.facts.profiles.nextCursor) throw new Error('Cursor ausente.')
    const b = await f.repo.read({
      ...f.request,
      cursors: { ...f.request.cursors, profiles: a.facts.profiles.nextCursor },
    })
    expect(b.facts.profiles.items[0]?.profileId).not.toBe(a.facts.profiles.items[0]?.profileId)
    expect(b.facts.profiles.total).toBe(3)
    expect(b.facts.guardianships).toEqual(a.facts.guardianships)
    const empty = await f.repo.read({
      ...f.request,
      cursors: { ...f.request.cursors, profiles: 'ffffffff-ffff-ffff-ffff-ffffffffffff' },
    })
    expect(empty.facts.profiles).toEqual({ items: [], total: 3, nextCursor: null })
    expect(b.snapshotHash).not.toBe(a.snapshotHash)
  })
  test('inventário V2 exige próprio superadmin regular atual e não aceita papel alegado ou sessão trocada', async () => {
    const home = await household(),
      f = await removalInspector(home.principalId)
    for (const role of ['admin', 'staff', 'customer'] as const) {
      await current().db.update(users).set({ role }).where(eq(users.id, f.request.actor.userId))
      expect(await rejectionOf(() => f.repo.read(f.request))).toBeInstanceOf(ForbiddenError)
    }
    await current()
      .db.update(users)
      .set({ role: 'superadmin' })
      .where(eq(users.id, f.request.actor.userId))
    expect(
      await rejectionOf(() =>
        f.repo.read({ ...f.request, actor: { ...f.request.actor, sessionId: randomUUID() } }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, f.request.actor.sessionId))
    expect(await rejectionOf(() => f.repo.read(f.request))).toBeInstanceOf(ForbiddenError)
  })
  test('inventário V2 mantém prazo até a projeção e timeout SQL real não vira conta ausente', async () => {
    const home = await household(),
      f = await removalInspector(home.principalId)
    let time = now.getTime()
    const observed = observedDatabase((query) => {
        if (query.includes(' as facts')) time = now.getTime() + 2000
      }),
      expired = new DrizzleAdultRemovalPreflightRepository(observed, () => new Date(time))
    expect(await rejectionOf(() => expired.read(f.request))).toBeInstanceOf(
      AdultRemovalPreflightUnavailableError,
    )
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = current().sql.begin(async (tx) => {
        await tx`lock table auth.profiles in access exclusive mode`
        entered.resolve()
        await release.promise
      })
    await entered.promise
    let error: unknown
    try {
      error = await rejectionOf(() => f.repo.read(f.request))
    } finally {
      release.resolve()
      await blocker
    }
    expect(error).toBeInstanceOf(AdultRemovalPreflightUnavailableError)
    expect((await f.repo.read(f.request)).facts.account?.accountId).toBe(home.principalId)
  })
  test('inventário V2 HTTP é privado, exige token configurado e própria sessão, sem efeitos', async () => {
    const home = await household(),
      f = await removalInspector(home.principalId),
      createApp = (internalToken: string | undefined) =>
        new Elysia()
          .onError({ as: 'global' }, ({ code, error, set }) => {
            const result = buildErrorResponse({
              code,
              error,
              logger: createLogger({ level: 'error' }),
            })
            set.status = result.status
            return result.body
          })
          .use(
            adultRemovalPreflightRoutes({
              service: new ReadAdultRemovalPreflightService(f.repo),
              internalToken,
            }),
          ),
      app = createApp('removal-private-test'),
      path = 'http://localhost/auth/internal/adult-removal-preflight',
      headers = { 'content-type': 'application/json', 'x-internal-token': 'removal-private-test' }
    const ok = await app.handle(
      new Request(path, { method: 'POST', headers, body: JSON.stringify(f.request) }),
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(AdultRemovalPreflightSchema.parse(await ok.json()).facts.account?.accountId).toBe(
      home.principalId,
    )
    const rejectedHeaders: Record<string, string>[] = [
      { authorization: 'Bearer browser' },
      { 'x-auth-user-id': f.request.actor.userId },
      { 'x-internal-token': 'wrong' },
    ]
    for (const additional of rejectedHeaders) {
      const rejected = await app.handle(
        new Request(path, {
          method: 'POST',
          headers: { ...headers, ...additional },
          body: JSON.stringify(f.request),
        }),
      )
      expect(rejected.status).toBe(401)
    }
    const noConfig = createApp(undefined)
    expect(
      (
        await noConfig.handle(
          new Request(path, { method: 'POST', headers, body: JSON.stringify(f.request) }),
        )
      ).status,
    ).toBe(401)
    const invalid = await app.handle(
      new Request(path, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...f.request, allowDeleted: true }),
      }),
    )
    expect(invalid.status).toBe(400)
    expect(
      (await current().db.select().from(users).where(eq(users.id, home.principalId)))[0]?.status,
    ).toBe('active')
  })
  test('diretório atual da equipe conserva criança com criador bloqueado e guardião B, sem assumir origem ou mostrar nome privado', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      staff = await staffConversationFixture(),
      repo = new DrizzleStaffRecipientDirectoryRepository(current().db, () => now)
    await current()
      .db.update(users)
      .set({ status: 'blocked' })
      .where(eq(users.id, home.principalId))
    await current()
      .db.update(profiles)
      .set({ name: 'Nome privado que nunca vira apelido', publicNickname: null })
      .where(eq(profiles.id, home.profileId))
    const result = await repo.read({
      actor: staff.actor,
      query: { kind: 'select', profileIds: [home.profileId] },
    })
    expect(result).toMatchObject({
      operator: { request: staff, role: 'staff' },
      records: [
        {
          profileId: home.profileId,
          profile: {
            creatorAccountSnapshotId: home.principalId,
            displayName: 'Criador(a)',
            status: 'active',
            admissionState: 'ready',
            custody: { kind: 'family_account', familyId: home.family.id },
            familyState: 'active',
          },
        },
      ],
      page: { total: 1, nextCursor: null },
    })
    expect(result.records[0]?.profile?.creatorAccountSnapshotId).not.toBe(guest.userId)
    for (const secret of [
      'Nome privado',
      'birthDate',
      'email',
      'phone',
      'principalUserId',
      'guardians',
    ])
      expect(JSON.stringify(result.records).includes(secret)).toBe(false)
    expect(result.snapshotHash).toBe(sha256Hex(canonicalStaffRecipientDirectorySnapshot(result)))
  })

  test('diretório atual da equipe preserva criador histórico ausente, perfil e conta UUIDigual, ordem e ausência explícita', async () => {
    const staff = await staffConversationFixture(),
      parent = await newUser(),
      shared = await newUser(),
      absentCreator = randomUUID(),
      missing = randomUUID(),
      repo = new DrizzleStaffRecipientDirectoryRepository(current().db, () => now)
    await legacyProfile(absentCreator, shared)
    const other = await legacyProfile(parent),
      exact = '2026-11-29T12:00:00.123456Z'
    await current()
      .sql`update auth.profiles set created_at=${exact},public_nickname='Inventor(a)' where id=${shared}`
    const result = await repo.read({
      actor: staff.actor,
      query: { kind: 'select', profileIds: [missing, shared, other] },
    })
    expect(result.records.map((row) => row.profileId)).toEqual([missing, shared, other])
    expect(result.records[0]).toEqual({ profileId: missing, profile: null })
    expect(result.records[1]?.profile).toMatchObject({
      profileId: shared,
      creatorAccountSnapshotId: absentCreator,
      createdAt: exact,
      displayName: 'Inventor(a)',
      custody: null,
      familyState: null,
    })
    expect(result.page).toEqual({ total: 2, nextCursor: null })
    expect(JSON.stringify(result.records).includes('accountEmail')).toBe(false)
  })

  test('diretório atual da equipe busca literal por nome com cursorUUID e totais antes da página sem listar arquivados', async () => {
    const staff = await staffConversationFixture(),
      parent = await newUser(),
      needle = `directory-${randomUUID()}`,
      ids: string[] = [],
      repo = new DrizzleStaffRecipientDirectoryRepository(current().db, () => now)
    for (let i = 0; i < 4; i++) {
      const id = await legacyProfile(parent)
      ids.push(id)
      await current()
        .db.update(profiles)
        .set({
          name: i < 2 ? `${needle}%_ ${i}` : i === 2 ? `${needle}ab` : `${needle}%_ arquivado`,
          status: i === 3 ? 'archived' : 'active',
          admissionState: i === 1 ? 'pending' : 'ready',
        })
        .where(eq(profiles.id, id))
    }
    const first = await repo.read({
        actor: staff.actor,
        query: { kind: 'search', q: `${needle}%_`, after: null, limit: 1 },
      }),
      ordered = ids.slice(0, 2).sort()
    const expectedCursor = ordered[0]
    if (!expectedCursor) throw new Error('Primeiro perfil da fixture ausente.')
    expect(first.records.map((row) => row.profileId)).toEqual(ordered.slice(0, 1))
    expect(first.page).toEqual({ total: 2, nextCursor: expectedCursor })
    const second = await repo.read({
      actor: staff.actor,
      query: {
        kind: 'search',
        q: `${needle}%_`.toUpperCase(),
        after: first.page.nextCursor,
        limit: 1,
      },
    })
    expect(second.records.map((row) => row.profileId)).toEqual(ordered.slice(1))
    expect(second.page).toEqual({ total: 2, nextCursor: null })
    const pending = await repo.read({
      actor: staff.actor,
      query: { kind: 'select', profileIds: ids },
    })
    expect(pending.records[1]?.profile?.admissionState).toBe('pending')
    expect(pending.records[3]?.profile?.status).toBe('archived')
    expect(pending.records.every((row) => row.profile?.displayName === 'Criador(a)')).toBe(true)
  })

  test('diretório atual da equipe conserva custódias explícitas e não regulariza cadastroNULL no GET', async () => {
    const staff = await staffConversationFixture(),
      parent = await newUser(),
      legacy = await legacyProfile(parent),
      provisional = await legacyProfile(parent),
      recovery = await legacyProfile(parent),
      institutionId = randomUUID(),
      registrationId = randomUUID(),
      caseId = randomUUID(),
      repo = new DrizzleStaffRecipientDirectoryRepository(current().db, () => now)
    await current()
      .db.update(profiles)
      .set({
        custodyKind: 'institutional_provisional',
        custodyInstitutionId: institutionId,
        custodyRegistrationId: registrationId,
      })
      .where(eq(profiles.id, provisional))
    await current()
      .db.update(profiles)
      .set({ custodyKind: 'recovery_pending', recoveryCaseId: caseId })
      .where(eq(profiles.id, recovery))
    const before = await current().db.select().from(profiles).where(eq(profiles.id, legacy)),
      result = await repo.read({
        actor: staff.actor,
        query: { kind: 'select', profileIds: [legacy, provisional, recovery] },
      })
    expect(result.records[0]?.profile).toMatchObject({ custody: null, familyState: null })
    expect(result.records[1]?.profile?.custody).toEqual({
      kind: 'institutional_provisional',
      institutionId,
      registrationId,
    })
    expect(result.records[2]?.profile?.custody).toEqual({
      kind: 'recovery_pending',
      recoveryCaseId: caseId,
    })
    expect(await current().db.select().from(profiles).where(eq(profiles.id, legacy))).toEqual(
      before,
    )
  })

  test('diretório atual da equipe exige SID próprio regular, papel atual, conta ativa e ausência de remoção', async () => {
    const staff = await staffConversationFixture(),
      other = await staffConversationFixture(),
      request = {
        actor: staff.actor,
        query: { kind: 'select' as const, profileIds: [randomUUID()] },
      },
      repo = new DrizzleStaffRecipientDirectoryRepository(current().db, () => now)
    expect(
      await rejectionOf(() =>
        repo.read({ ...request, actor: { ...staff.actor, sessionId: other.actor.sessionId } }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    for (const change of [
      { role: 'customer' },
      { status: 'suspended' },
      { passwordSetAt: null },
    ] satisfies Array<Partial<typeof users.$inferInsert>>) {
      await current()
        .db.update(users)
        .set({ role: 'staff', status: 'active', passwordSetAt: now, ...change })
        .where(eq(users.id, staff.actor.userId))
      expect(await rejectionOf(() => repo.read(request))).toBeInstanceOf(ForbiddenError)
    }
    await current()
      .db.update(users)
      .set({ role: 'staff', status: 'active', passwordSetAt: now, version: 7 })
      .where(eq(users.id, staff.actor.userId))
    expect((await repo.read(request)).operator.userVersion).toBe(7)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ impersonatorUserId: other.actor.userId })
      .where(eq(refreshTokenFamilies.id, staff.actor.sessionId))
    expect(await rejectionOf(() => repo.read(request))).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({
        impersonatorUserId: null,
        kidsContext: {
          kind: 'student',
          sessionId: staff.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      })
      .where(eq(refreshTokenFamilies.id, staff.actor.sessionId))
    expect(await rejectionOf(() => repo.read(request))).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ kidsContext: null })
      .where(eq(refreshTokenFamilies.id, staff.actor.sessionId))
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: staff.actor.userId, profileIds: [] })
    expect(await rejectionOf(() => repo.read(request))).toBeInstanceOf(ForbiddenError)
  })

  test('diretório atual da equipe mantém prazo até projeção e timeout reduzido ao vencimento real da sessão', async () => {
    const staff = await staffConversationFixture(),
      request = {
        actor: staff.actor,
        query: { kind: 'select' as const, profileIds: [randomUUID()] },
      }
    for (const end of [now.getTime() + 2000, now.getTime() - 1, Number.NaN]) {
      let calls = 0
      const repo = new DrizzleStaffRecipientDirectoryRepository(
        current().db,
        () => new Date(++calls < 4 ? now.getTime() : end),
      )
      expect(await rejectionOf(() => repo.read(request))).toMatchObject({
        code: 'STAFF_AUTHORITY_UNAVAILABLE',
      })
    }
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(now.getTime() + 250) })
      .where(eq(refreshTokenFamilies.id, staff.actor.sessionId))
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
        entered.resolve()
        await release.promise
      })
    await entered.promise
    try {
      expect(
        await rejectionOf(() =>
          new DrizzleStaffRecipientDirectoryRepository(current().db, () => now).read(request),
        ),
      ).toMatchObject({ code: 'STAFF_AUTHORITY_UNAVAILABLE' })
    } finally {
      release.resolve()
      await holder
    }
  })

  test('diretório atual da equipe usa rota privada real, token obrigatório e nenhum Bearer ou header de usuário', async () => {
    const staff = await staffConversationFixture(),
      request = { actor: staff.actor, query: { kind: 'select', profileIds: [randomUUID()] } },
      service = new ReadStaffRecipientDirectoryService(
        new DrizzleStaffRecipientDirectoryRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(
          staffRecipientDirectoryRoutes({
            service,
            internalToken: 'recipient-directory-test-token',
          }),
        ),
      url = 'http://localhost/auth/internal/staff-recipient-directory',
      headers = {
        'content-type': 'application/json',
        'x-internal-token': 'recipient-directory-test-token',
      }
    for (const supplied of [
      { 'content-type': 'application/json' },
      { ...headers, authorization: 'Bearer browser' },
      { ...headers, 'x-auth-user-id': staff.actor.userId },
    ])
      expect(
        (
          await app.handle(
            new Request(url, { method: 'POST', headers: supplied, body: JSON.stringify(request) }),
          )
        ).status,
      ).toBe(401)
    const accepted = await app.handle(
      new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
    )
    expect(accepted.status).toBe(200)
    expect(accepted.headers.get('cache-control')).toBe('private, no-store')
    expect(await accepted.json()).toMatchObject({
      records: [{ profileId: request.query.profileIds[0], profile: null }],
      page: { total: 0, nextCursor: null },
    })
    expect(
      (
        await app.handle(
          new Request(url, {
            method: 'POST',
            headers,
            body: JSON.stringify({ ...request, privileged: true }),
          }),
        )
      ).status,
    ).toBe(400)
    const unconfigured = new Elysia()
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(staffRecipientDirectoryRoutes({ service, internalToken: undefined }))
    expect(
      (
        await unconfigured.handle(
          new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
        )
      ).status,
    ).toBe(401)
  })

  test('estado de destinatários para entregas conserva criança com criador bloqueado e só fatos mínimos sem sessão de pessoa', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      repo = new DrizzleConversationDeliveryLifecycleRepository(current().db, () => now),
      request = {
        purpose: 'conversation_delivery' as const,
        operationId: randomUUID(),
        profileIds: [home.profileId],
      }
    await current()
      .db.update(users)
      .set({ status: 'blocked' })
      .where(eq(users.id, home.principalId))
    await current()
      .db.update(profiles)
      .set({
        name: 'Nome privado da criança',
        publicNickname: 'Apelido privado para este propósito',
      })
      .where(eq(profiles.id, home.profileId))
    const result = await repo.read(request)
    expect(result).toMatchObject({
      request,
      records: [
        {
          profileId: home.profileId,
          profile: {
            creatorAccountSnapshotId: home.principalId,
            status: 'active',
            admissionState: 'ready',
            custody: { kind: 'family_account', familyId: home.family.id },
          },
        },
      ],
      checkedAt: now.toISOString(),
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    })
    expect(result.records[0]?.profile?.creatorAccountSnapshotId).not.toBe(guest.userId)
    for (const secret of [
      'Nome privado',
      'Apelido privado',
      'displayName',
      'birthDate',
      'email',
      'sessionId',
      'actorId',
      'payer',
    ])
      expect(JSON.stringify(result).includes(secret)).toBe(false)
    expect(result.snapshotHash).toBe(sha256Hex(canonicalConversationDeliveryLifecycle(result)))
  })

  test('estado de destinatários para entregas mantém ordem, ausência, archived, pending e µs sem adotar conta UUIDigual', async () => {
    const creator = randomUUID(),
      shared = await newUser(),
      parent = await newUser(),
      other = await legacyProfile(parent),
      missing = randomUUID(),
      repo = new DrizzleConversationDeliveryLifecycleRepository(current().db, () => now),
      exact = '2026-11-29T12:00:00.123456Z'
    await legacyProfile(creator, shared)
    await current()
      .sql`update auth.profiles set status='archived',admission_state='pending',created_at=${exact} where id=${shared}`
    const result = await repo.read({
      purpose: 'conversation_delivery',
      operationId: randomUUID(),
      profileIds: [missing, shared, other],
    })
    expect(result.records.map((row) => row.profileId)).toEqual([missing, shared, other])
    expect(result.records[0]).toEqual({ profileId: missing, profile: null })
    expect(result.records[1]?.profile).toMatchObject({
      profileId: shared,
      creatorAccountSnapshotId: creator,
      status: 'archived',
      admissionState: 'pending',
      createdAt: exact,
      custody: null,
    })
    expect(result.records[2]?.profile?.creatorAccountSnapshotId).toBe(parent)
  })

  test('estado de destinatários para entregas aceita cinquenta IDs, distingue operação e não escreve perfil', async () => {
    const home = await household(),
      ids = [home.profileId, ...Array.from({ length: 49 }, () => randomUUID())],
      request = {
        purpose: 'conversation_delivery' as const,
        operationId: randomUUID(),
        profileIds: ids,
      },
      repo = new DrizzleConversationDeliveryLifecycleRepository(current().db, () => now),
      before = await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
      first = await repo.read(request),
      second = await repo.read({ ...request, operationId: randomUUID() })
    expect(first.records).toHaveLength(50)
    expect(first.records.filter((row) => row.profile === null)).toHaveLength(49)
    expect(first.snapshotHash).not.toBe(second.snapshotHash)
    expect(second.records).toEqual(first.records)
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
    ).toEqual(before)
  })

  test('estado de destinatários para entregas compartilha custódia sem mudar fatos ou hash do diretório da equipe', async () => {
    const home = await household(),
      staff = await staffConversationFixture(),
      legacy = await legacyProfile(home.principalId),
      provisional = await legacyProfile(home.principalId),
      recovery = await legacyProfile(home.principalId),
      institutionId = randomUUID(),
      registrationId = randomUUID(),
      caseId = randomUUID(),
      profileIds = [home.profileId, legacy, provisional, recovery],
      staffRepo = new DrizzleStaffRecipientDirectoryRepository(current().db, () => now),
      staffRequest = { actor: staff.actor, query: { kind: 'select' as const, profileIds } }
    await current()
      .db.update(profiles)
      .set({
        custodyKind: 'institutional_provisional',
        custodyInstitutionId: institutionId,
        custodyRegistrationId: registrationId,
      })
      .where(eq(profiles.id, provisional))
    await current()
      .db.update(profiles)
      .set({ custodyKind: 'recovery_pending', recoveryCaseId: caseId })
      .where(eq(profiles.id, recovery))
    const before = await staffRepo.read(staffRequest),
      facts = await new DrizzleConversationDeliveryLifecycleRepository(
        current().db,
        () => now,
      ).read({ purpose: 'conversation_delivery', operationId: randomUUID(), profileIds }),
      after = await staffRepo.read(staffRequest)
    expect(facts.records.map((row) => row.profile?.custody)).toEqual([
      { kind: 'family_account', familyId: home.family.id },
      null,
      { kind: 'institutional_provisional', institutionId, registrationId },
      { kind: 'recovery_pending', recoveryCaseId: caseId },
    ])
    expect(after).toEqual(before)
  })

  test('estado de destinatários para entregas não retorna consulta vencida e traduz timeout SQL real em indisponibilidade', async () => {
    const request = {
      purpose: 'conversation_delivery' as const,
      operationId: randomUUID(),
      profileIds: [randomUUID()],
    }
    for (const end of [now.getTime() + 2000, now.getTime() - 1, Number.NaN]) {
      let calls = 0
      const repo = new DrizzleConversationDeliveryLifecycleRepository(
        current().db,
        () => new Date(++calls < 4 ? now.getTime() : end),
      )
      expect(await rejectionOf(() => repo.read(request))).toMatchObject({
        code: 'CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE',
      })
    }
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
        entered.resolve()
        await release.promise
      })
    await entered.promise
    let calls = 0
    try {
      const repo = new DrizzleConversationDeliveryLifecycleRepository(
        current().db,
        () => new Date(now.getTime() + (++calls < 3 ? 0 : 1900)),
      )
      expect(await rejectionOf(() => repo.read(request))).toMatchObject({
        code: 'CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE',
      })
    } finally {
      release.resolve()
      await holder
    }
  })

  test('estado de destinatários para entregas tem rota privada com propósito fechado sem ator ou flags de exceção', async () => {
    const request = {
        purpose: 'conversation_delivery',
        operationId: randomUUID(),
        profileIds: [randomUUID()],
      },
      service = new ReadConversationDeliveryLifecycleService(
        new DrizzleConversationDeliveryLifecycleRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(
          conversationDeliveryLifecycleRoutes({
            service,
            internalToken: 'delivery-lifecycle-test-token',
          }),
        ),
      url = 'http://localhost/auth/internal/conversation-delivery-lifecycle',
      headers = {
        'content-type': 'application/json',
        'x-internal-token': 'delivery-lifecycle-test-token',
      }
    for (const supplied of [
      { 'content-type': 'application/json' },
      { ...headers, authorization: 'Bearer browser' },
      { ...headers, 'x-auth-user-id': randomUUID() },
    ])
      expect(
        (
          await app.handle(
            new Request(url, { method: 'POST', headers: supplied, body: JSON.stringify(request) }),
          )
        ).status,
      ).toBe(401)
    const accepted = await app.handle(
      new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
    )
    expect(accepted.status).toBe(200)
    expect(accepted.headers.get('cache-control')).toBe('private, no-store')
    expect(await accepted.json()).toMatchObject({
      request,
      records: [{ profileId: request.profileIds[0], profile: null }],
    })
    for (const change of [
      { purpose: 'study' },
      { actor: { userId: randomUUID(), sessionId: randomUUID() } },
      { allowDeleted: true },
    ])
      expect(
        (
          await app.handle(
            new Request(url, {
              method: 'POST',
              headers,
              body: JSON.stringify({ ...request, ...change }),
            }),
          )
        ).status,
      ).toBe(400)
    const unconfigured = new Elysia()
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(conversationDeliveryLifecycleRoutes({ service, internalToken: undefined }))
    expect(
      (
        await unconfigured.handle(
          new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
        )
      ).status,
    ).toBe(401)
  })

  test('fontes históricas conservam conta e perfil com UUID igual, origem A apesar do guardião B, ausência e microssegundos', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      shared = await newUser(),
      missing = randomUUID(),
      inspector = await historicalIdentityInspector()
    await legacyProfile(home.principalId, shared)
    await current()
      .sql`update auth.profiles set created_at='2026-11-29T12:00:00.123456Z' where id=${shared}`
    const request = { actor: inspector.actor, ids: [shared, home.profileId, missing] },
      result = await inspector.repo.inspect(request),
      [both, child, absent] = result.records
    expect(result.request).toEqual(request)
    expect(both).toMatchObject({
      id: shared,
      account: { id: shared },
      profile: {
        id: shared,
        recordCreatorAccountId: home.principalId,
        createdAt: '2026-11-29T12:00:00.123456Z',
      },
      creation: null,
    })
    expect(child).toMatchObject({
      id: home.profileId,
      account: null,
      profile: { recordCreatorAccountId: home.principalId },
    })
    expect(absent).toEqual({ id: missing, account: null, profile: null, creation: null })
    expect(result.snapshotHash).toBe(sha256Hex(canonicalHistoryIdentityRecords(result.records)))
    expect(JSON.stringify(result.records)).not.toContain(guest.userId)
    for (const privateField of ['email', 'birthDate', 'passwordHash', 'name', 'phone'])
      expect(JSON.stringify(result)).not.toContain(`"${privateField}"`)
    await current()
      .sql`update auth.profiles set created_at='2026-11-29T12:00:00.123457Z' where id=${shared}`
    expect((await inspector.repo.inspect(request)).snapshotHash).not.toBe(result.snapshotHash)
  })

  test('fontes históricas mostram pedido original e divergência do cadastro sem escolher criador ou guardião atual', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      inspector = await historicalIdentityInspector(),
      [guardian] = await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, home.principalId),
          ),
        )
    if (!guardian) throw new Error('Guarda histórica da fixture ausente.')
    const requestId = randomUUID()
    await current()
      .db.insert(profileCreationIntents)
      .values({
        profileId: home.profileId,
        userId: home.principalId,
        requestId,
        requestHash: 'a'.repeat(64),
        familyId: home.family.id,
        familyVersion: home.family.version,
        authorityRef: guardian.authorityDecisionRef,
        sourceKind: 'legacy',
        sourceId: randomUUID(),
        sourceVersion: 1,
        allocationId: randomUUID(),
        reservationOperationId: randomUUID(),
        createdAt: now,
      })
    const request = { actor: inspector.actor, ids: [home.profileId] },
      first = await inspector.repo.inspect(request)
    expect(first.records[0]?.creation).toMatchObject({
      profileId: home.profileId,
      creatorAccountId: home.principalId,
      requestId,
    })
    await current()
      .db.update(profiles)
      .set({ accountUserId: guest.userId })
      .where(eq(profiles.id, home.profileId))
    const changed = await inspector.repo.inspect(request)
    expect(changed.records[0]).toMatchObject({
      profile: { recordCreatorAccountId: guest.userId },
      creation: { creatorAccountId: home.principalId },
    })
    expect(changed.snapshotHash).not.toBe(first.snapshotHash)
    const [original] = await current()
      .db.select()
      .from(profileCreationIntents)
      .where(eq(profileCreationIntents.profileId, home.profileId))
    expect(original?.userId).toBe(home.principalId)
  })

  test('fontes históricas mostram marca de remoção no alvo e exigem sessão administrativa atual no operador', async () => {
    const inspector = await historicalIdentityInspector(),
      target = await newUser(),
      request = { actor: inspector.actor, ids: [target] }
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: target, profileIds: [] })
    expect((await inspector.repo.inspect(request)).records[0]?.account?.removalMarked).toBe(true)
    for (const role of ['staff', 'customer'] as const) {
      await current().db.update(users).set({ role }).where(eq(users.id, inspector.actor.userId))
      expect(await rejectionOf(() => inspector.repo.inspect(request))).toBeInstanceOf(
        ForbiddenError,
      )
    }
    await current()
      .db.update(users)
      .set({ role: 'superadmin' })
      .where(eq(users.id, inspector.actor.userId))
    expect((await inspector.repo.inspect(request)).operator.role).toBe('superadmin')
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, inspector.actor.sessionId))
    expect(await rejectionOf(() => inspector.repo.inspect(request))).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({
        revokedAt: null,
        kidsContext: {
          kind: 'student',
          sessionId: inspector.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      })
      .where(eq(refreshTokenFamilies.id, inspector.actor.sessionId))
    expect(await rejectionOf(() => inspector.repo.inspect(request))).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ kidsContext: null, impersonatorUserId: target })
      .where(eq(refreshTokenFamilies.id, inspector.actor.sessionId))
    expect(await rejectionOf(() => inspector.repo.inspect(request))).toBeInstanceOf(ForbiddenError)
  })

  test('fontes históricas têm rota privada real, sem Bearer, headers de usuário ou dados privados', async () => {
    const inspector = await historicalIdentityInspector(),
      request = { actor: inspector.actor, ids: [randomUUID()] },
      service = new InspectHistoryIdentitiesService(inspector.repo),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(
          historyIdentityInspectionRoutes({
            service,
            internalToken: 'history-inspection-test-token',
          }),
        ),
      url = 'http://localhost/auth/internal/learning-history-identities',
      headers = {
        'content-type': 'application/json',
        'x-internal-token': 'history-inspection-test-token',
      }
    for (const supplied of [
      { 'content-type': 'application/json' },
      { ...headers, authorization: 'Bearer browser' },
      { ...headers, 'x-auth-user-id': inspector.actor.userId },
    ])
      expect(
        (
          await app.handle(
            new Request(url, { method: 'POST', headers: supplied, body: JSON.stringify(request) }),
          )
        ).status,
      ).toBe(401)
    const accepted = await app.handle(
      new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
    )
    expect(accepted.status).toBe(200)
    expect(accepted.headers.get('cache-control')).toBe('private, no-store')
    expect(await accepted.json()).toMatchObject({
      request,
      records: [{ id: request.ids[0], account: null, profile: null, creation: null }],
    })
    const invalid = await app.handle(
      new Request(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...request, privileged: true }),
      }),
    )
    expect(invalid.status).toBe(400)
  })

  test('fontes históricas não devolvem consulta após prazo, relógio inválido ou espera SQL maior que a sessão real', async () => {
    const inspector = await historicalIdentityInspector(),
      request = { actor: inspector.actor, ids: [randomUUID()] }
    for (const end of [now.getTime() + 2000, now.getTime() - 1, Number.NaN]) {
      let calls = 0
      const delayed = new DrizzleHistoryIdentityInspectionRepository(
        current().db,
        () => new Date(++calls < 5 ? now.getTime() : end),
      )
      expect(await rejectionOf(() => delayed.inspect(request))).toMatchObject({
        code: 'STAFF_AUTHORITY_UNAVAILABLE',
      })
    }
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(now.getTime() + 250) })
      .where(eq(refreshTokenFamilies.id, inspector.actor.sessionId))
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      holder = current().sql.begin(async (tx) => {
        await tx`lock table auth.profiles in access exclusive mode`
        locked.resolve()
        await release.promise
      })
    await locked.promise
    const pending = rejectionOf(() => inspector.repo.inspect(request))
    try {
      expect(await pending).toMatchObject({ code: 'STAFF_AUTHORITY_UNAVAILABLE' })
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  test('sessão parental própria permite conteúdo antes do primeiro perfil', async () => {
    const userId = await newUser(),
      sessionId = parentSessions.get(userId)
    if (!sessionId) throw new Error('Sessão parental factual ausente.')
    const request = { purpose: 'own_parent_session' as const, actor: { userId, sessionId } },
      repository = new DrizzleOwnParentSessionRepository(current().db, () => now)
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      request,
      accountId: userId,
      authorizationVersion: 1,
    })
    const other = await parentSession(await newUser())
    expect(
      (
        await repository.read({
          ...request,
          actor: { ...request.actor, sessionId: other.sessionId },
        })
      ).state,
    ).toBe('denied')
  })

  test('sessão parental própria respeita vencimento, suporte, autenticação futura e cerca terminal', async () => {
    const userId = await newUser(),
      sessionId = parentSessions.get(userId)
    if (!sessionId) throw new Error('Sessão parental factual ausente.')
    const request = { purpose: 'own_parent_session' as const, actor: { userId, sessionId } },
      repository = new DrizzleOwnParentSessionRepository(current().db, () => now)
    for (const change of [
      { revokedAt: now },
      { expiresAt: now },
      { impersonatorUserId: randomUUID() },
      { authenticatedAt: new Date(now.getTime() + 1_000) },
    ]) {
      await current()
        .db.update(refreshTokenFamilies)
        .set({
          revokedAt: null,
          expiresAt: new Date(now.getTime() + 3600_000),
          impersonatorUserId: null,
          authenticatedAt: now,
          ...change,
        })
        .where(eq(refreshTokenFamilies.id, sessionId))
      expect((await repository.read(request)).state).toBe('denied')
    }
    const until = new Date(now.getTime() + 250)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ authenticatedAt: now, expiresAt: until })
      .where(eq(refreshTokenFamilies.id, sessionId))
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      validUntil: until.toISOString(),
    })
    let calls = 0
    const late = new DrizzleOwnParentSessionRepository(
      current().db,
      () => new Date(now.getTime() + (++calls >= 3 ? 250 : 0)),
    )
    expect(await rejectionOf(() => late.read(request))).toMatchObject({
      code: 'OWN_PARENT_SESSION_UNAVAILABLE',
    })
    await current().db.insert(accountDeletionPreparations).values({ userId, profileIds: [] })
    expect((await repository.read(request)).state).toBe('denied')
  })

  test('sessão parental própria tem fonte HTTP privada sem perfil ou guarda inventada', async () => {
    const userId = await newUser(),
      sessionId = parentSessions.get(userId)
    if (!sessionId) throw new Error('Sessão parental factual ausente.')
    const secret = 'synthetic-own-parent-token',
      request = { purpose: 'own_parent_session' as const, actor: { userId, sessionId } },
      service = new ReadOwnParentSessionService(
        new DrizzleOwnParentSessionRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(ownParentSessionRoutes({ service, internalToken: secret })),
      send = (headers: Record<string, string>, body: unknown = request) =>
        app.handle(
          new Request('http://local/auth/internal/own-parent-session', {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(body),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'wrong' },
      { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
      { 'x-internal-token': secret, 'x-auth-user-id': userId },
    ]
    for (const headers of invalidHeaders) expect((await send(headers)).status).toBe(401)
    const response = await send({ 'x-internal-token': secret })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const body = await response.json()
    expect(body).toMatchObject({ state: 'resolved', request, accountId: userId })
    for (const key of ['profileId', 'verifiedActor', 'familyId', 'role', 'email'])
      expect(JSON.stringify(body)).not.toContain(key)
    expect(
      (await send({ 'x-internal-token': secret }, { ...request, purpose: 'own_regular_session' }))
        .status,
    ).toBe(400)
  })

  test('os dois adultos têm vínculo financeiro factual sem guarda, convite pendente ou licença implícita', async () => {
    const f = await staffConversationFixture(),
      companion = await staffConversationFixture(),
      outsider = await staffConversationFixture(),
      db = current().db,
      repository = new DrizzleOwnRegularSessionRepository(db, () => now),
      familyId = randomUUID(),
      startsAt = new Date(now.getTime() - 86400000)
    await db.insert(familyAccounts).values({
      id: familyId,
      version: 2,
      state: 'active',
      principalUserId: f.actor.userId,
      createdAt: startsAt,
      updatedAt: now,
    })
    await db.insert(familyMembers).values(
      [f, companion].map((member): typeof familyMembers.$inferInsert => ({
        familyId,
        userId: member.actor.userId,
        permissions: ['manage_family'],
        startsAt,
        version: 3,
      })),
    )
    for (const member of [f, companion]) {
      const request = { purpose: 'own_regular_session' as const, actor: member.actor }
      expect(await repository.read(request)).not.toHaveProperty('familyMembership')
      expect(await repository.read({ ...request, includeFamilyMembership: true })).toMatchObject({
        state: 'resolved',
        familyMembership: {
          source: 'auth-family-adult-membership-v1',
          accountId: member.actor.userId,
          memberships: [
            {
              familyId,
              familyVersion: 2,
              membershipVersion: 3,
              startsAt: startsAt.toISOString(),
              endsAt: null,
            },
          ],
        },
      })
    }
    expect(
      await repository.read({
        purpose: 'own_regular_session',
        actor: outsider.actor,
        includeFamilyMembership: true,
      }),
    ).toMatchObject({ state: 'resolved', familyMembership: { memberships: [] } })
    await db
      .update(familyMembers)
      .set({ startsAt: new Date(now.getTime() + 86400000) })
      .where(
        and(eq(familyMembers.familyId, familyId), eq(familyMembers.userId, companion.actor.userId)),
      )
    expect(
      await repository.read({
        purpose: 'own_regular_session',
        actor: companion.actor,
        includeFamilyMembership: true,
      }),
    ).toMatchObject({ state: 'resolved', familyMembership: { memberships: [] } })
    await db
      .update(familyMembers)
      .set({ startsAt, endsAt: now, version: 4 })
      .where(
        and(eq(familyMembers.familyId, familyId), eq(familyMembers.userId, companion.actor.userId)),
      )
    expect(
      await repository.read({
        purpose: 'own_regular_session',
        actor: companion.actor,
        includeFamilyMembership: true,
      }),
    ).toMatchObject({ state: 'resolved', familyMembership: { memberships: [] } })
    await db
      .update(familyAccounts)
      .set({ state: 'closed', principalUserId: null, version: 3 })
      .where(eq(familyAccounts.id, familyId))
    expect(
      await repository.read({
        purpose: 'own_regular_session',
        actor: f.actor,
        includeFamilyMembership: true,
      }),
    ).toMatchObject({ state: 'resolved', familyMembership: { memberships: [] } })
  })

  test('fim financeiro é factual sem encurtar identidade; três adultos não viram duas vagas arbitrárias', async () => {
    const f = await staffConversationFixture(),
      db = current().db,
      familyId = randomUUID(),
      other = await newUser(),
      third = await newUser(),
      startsAt = new Date(now.getTime() - 10000),
      endsAt = new Date(now.getTime() + 1500),
      repository = new DrizzleOwnRegularSessionRepository(db, () => now),
      request = {
        purpose: 'own_regular_session' as const,
        actor: f.actor,
        includeFamilyMembership: true as const,
      }
    await db.insert(familyAccounts).values({
      id: familyId,
      state: 'active',
      principalUserId: f.actor.userId,
      createdAt: startsAt,
      updatedAt: now,
    })
    await db.insert(familyMembers).values({
      familyId,
      userId: f.actor.userId,
      permissions: ['manage_family'],
      startsAt,
      endsAt,
    })
    const proof = await repository.read(request)
    if (proof.state !== 'resolved') throw new Error('Sessão factual ausente.')
    expect(Date.parse(proof.validUntil)).toBeGreaterThan(endsAt.getTime())
    expect(proof.familyMembership?.memberships[0]?.endsAt).toBe(endsAt.toISOString())
    await db.insert(familyMembers).values(
      [other, third].map((userId): typeof familyMembers.$inferInsert => ({
        familyId,
        userId,
        permissions: ['manage_family'],
        startsAt,
      })),
    )
    expect(await rejectionOf(() => repository.read(request))).toMatchObject({
      code: 'OWN_REGULAR_SESSION_UNAVAILABLE',
    })
    // A inconsistência comercial não impede a fonte de identidade quando o fato não foi pedido.
    expect(await repository.read({ purpose: 'own_regular_session', actor: f.actor })).toMatchObject(
      { state: 'resolved' },
    )
  })

  test('sessão regular própria atesta cliente atual sem promover identidade a equipe ou licença', async () => {
    const f = await staffConversationFixture(),
      other = await staffConversationFixture(),
      request = { purpose: 'own_regular_session' as const, actor: f.actor },
      repository = new DrizzleOwnRegularSessionRepository(current().db, () => now)
    await current()
      .db.update(users)
      .set({ role: 'customer', passwordSetAt: null, version: 9 })
      .where(eq(users.id, f.actor.userId))
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      request,
      accountId: f.actor.userId,
      role: 'customer',
      userVersion: 9,
    })
    expect(
      (
        await repository.read({
          ...request,
          actor: { ...f.actor, sessionId: other.actor.sessionId },
        })
      ).state,
    ).toBe('denied')
    expect(
      (
        await new DrizzleStaffLearningPreviewRepository(current().db, () => now).read({
          purpose: 'learning_preview',
          actor: f.actor,
          target: { kind: 'course', courseId: randomUUID() },
        })
      ).state,
    ).toBe('denied')
    await current()
      .db.update(users)
      .set({ role: 'admin', version: 10 })
      .where(eq(users.id, f.actor.userId))
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      role: 'admin',
      userVersion: 10,
    })
    // A finalidade de equipe conserva a exigência de senha preparada.
    expect(
      (
        await new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => now).read({
          purpose: 'access_rights_admin',
          actor: f.actor,
          action: 'read',
        })
      ).state,
    ).toBe('denied')
  })

  test('sessão regular própria recusa Kids, desktop, suporte, refresh de perfil e conta cercada', async () => {
    const f = await staffConversationFixture(),
      request = { purpose: 'own_regular_session' as const, actor: f.actor },
      repository = new DrizzleOwnRegularSessionRepository(current().db, () => now)
    for (const change of [
      { revokedAt: now },
      { expiresAt: now },
      { impersonatorUserId: randomUUID() },
      {
        kidsContext: {
          kind: 'student' as const,
          sessionId: f.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      },
      {
        desktopContext: {
          app: 'marketing' as const,
          deviceId: randomUUID(),
          sessionId: f.actor.sessionId,
        },
      },
    ]) {
      await current()
        .db.update(refreshTokenFamilies)
        .set({
          revokedAt: null,
          expiresAt: new Date(now.getTime() + 3600_000),
          impersonatorUserId: null,
          kidsContext: null,
          desktopContext: null,
          ...change,
        })
        .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
      expect((await repository.read(request)).state).toBe('denied')
    }
    await current()
      .db.update(refreshTokenFamilies)
      .set({ desktopContext: null })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    const profileId = await legacyProfile(f.actor.userId)
    await current()
      .db.update(refreshTokens)
      .set({ activeProfileId: profileId })
      .where(eq(refreshTokens.familyId, f.actor.sessionId))
    expect((await repository.read(request)).state).toBe('denied')
    await current()
      .db.update(refreshTokens)
      .set({ activeProfileId: null })
      .where(eq(refreshTokens.familyId, f.actor.sessionId))
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: f.actor.userId, profileIds: [] })
    expect((await repository.read(request)).state).toBe('denied')
  })

  test('sessão regular expõe autenticação factual somente no pedido explícito, inclusive desconhecida', async () => {
    const f = await staffConversationFixture(),
      request = { purpose: 'own_regular_session' as const, actor: f.actor },
      inspected = { ...request, includeAuthentication: true as const },
      repository = new DrizzleOwnRegularSessionRepository(current().db, () => now),
      authenticatedAt = new Date(now.getTime() - 120000)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ authenticatedAt })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    expect(Object.keys(await repository.read(request)).includes('authentication')).toBe(false)
    expect(await repository.read(inspected)).toMatchObject({
      state: 'resolved',
      request: inspected,
      authentication: { authenticatedAt: authenticatedAt.toISOString(), passwordSet: true },
    })
    await current()
      .db.update(refreshTokenFamilies)
      .set({ authenticatedAt: null })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    await current()
      .db.update(users)
      .set({ passwordSetAt: null })
      .where(eq(users.id, f.actor.userId))
    expect(await repository.read(inspected)).toMatchObject({
      state: 'resolved',
      authentication: { authenticatedAt: null, passwordSet: false },
    })
  })

  test('sessão regular de conta recusa portador Escola e autenticação situada no futuro', async () => {
    const f = await staffConversationFixture(),
      request = { purpose: 'own_regular_session' as const, actor: f.actor },
      repository = new DrizzleOwnRegularSessionRepository(current().db, () => now)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ app: 'escola' })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    expect((await repository.read(request)).state).toBe('denied')
    await current()
      .db.update(refreshTokenFamilies)
      .set({ app: 'familia', authenticatedAt: new Date(now.getTime() + 1000) })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    expect((await repository.read(request)).state).toBe('denied')
  })

  test('sessão regular própria conserva o menor prazo do refresh e recusa resultado tardio', async () => {
    const f = await staffConversationFixture(),
      request = { purpose: 'own_regular_session' as const, actor: f.actor },
      until = new Date(now.getTime() + 250)
    await current()
      .db.update(refreshTokens)
      .set({ expiresAt: until })
      .where(eq(refreshTokens.familyId, f.actor.sessionId))
    expect(
      await new DrizzleOwnRegularSessionRepository(current().db, () => now).read(request),
    ).toMatchObject({ state: 'resolved', validUntil: until.toISOString() })
    let ticks = 0
    const delayed = new DrizzleOwnRegularSessionRepository(
      current().db,
      () => new Date(now.getTime() + (++ticks >= 3 ? 250 : 0)),
    )
    expect(await rejectionOf(() => delayed.read(request))).toMatchObject({
      code: 'OWN_REGULAR_SESSION_UNAVAILABLE',
    })
  })

  test('sessão regular própria tem fonte HTTP privada sem licença ou identidade de navegador', async () => {
    const f = await staffConversationFixture(),
      secret = 'synthetic-regular-source-secret',
      request = { purpose: 'own_regular_session' as const, actor: f.actor },
      service = new ReadOwnRegularSessionService(
        new DrizzleOwnRegularSessionRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const mapped = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = mapped.status
          return mapped.body
        })
        .use(ownRegularSessionRoutes({ service, internalToken: secret })),
      send = (headers: Record<string, string>, body: unknown = request) =>
        app.handle(
          new Request('http://local/auth/internal/own-regular-session', {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(body),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'wrong' },
      { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
      { 'x-internal-token': secret, 'x-auth-user-id': f.actor.userId },
    ]
    for (const headers of invalidHeaders) expect((await send(headers)).status).toBe(401)
    const response = await send({ 'x-internal-token': secret })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const body = await response.json()
    expect(body).toMatchObject({ state: 'resolved', request, accountId: f.actor.userId })
    for (const key of ['license', 'verifiedActor', 'profileId', 'refreshToken', 'email'])
      expect(JSON.stringify(body)).not.toContain(key)
    expect(
      (await send({ 'x-internal-token': secret }, { ...request, purpose: 'learning_preview' }))
        .status,
    ).toBe(400)
    expect(
      (await send({ 'x-internal-token': secret }, { ...request, privileged: true })).status,
    ).toBe(400)
  })

  test('prévia da equipe atesta papel atual e SID próprio com propósito e aula explícitos', async () => {
    const f = await staffConversationFixture(),
      other = await staffConversationFixture(),
      repository = new DrizzleStaffLearningPreviewRepository(current().db, () => now),
      request = {
        purpose: 'learning_preview' as const,
        actor: f.actor,
        target: { kind: 'lesson' as const, lessonId: randomUUID() },
      }
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      request,
      role: 'staff',
    })
    expect(
      (
        await repository.read({
          ...request,
          actor: { ...f.actor, sessionId: other.actor.sessionId },
        })
      ).state,
    ).toBe('denied')
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.actor.userId))
    expect((await repository.read(request)).state).toBe('denied')
    expect(
      StaffLearningPreviewRequestSchema.safeParse({ ...request, purpose: 'conversation' }).success,
    ).toBe(false)
    expect(
      StaffLearningPreviewRequestSchema.safeParse({ ...request, privileged: true }).success,
    ).toBe(false)
  })

  test('prévia da equipe limita a prova ao refresh vivo e não só à família de sessão', async () => {
    const f = await staffConversationFixture(),
      until = new Date(now.getTime() + 250),
      repository = new DrizzleStaffLearningPreviewRepository(current().db, () => now),
      request = {
        purpose: 'learning_preview' as const,
        actor: f.actor,
        target: { kind: 'lesson' as const, lessonId: randomUUID() },
      }
    await current()
      .db.update(refreshTokens)
      .set({ expiresAt: until })
      .where(eq(refreshTokens.familyId, f.actor.sessionId))
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      validUntil: until.toISOString(),
    })
  })

  test('prévia da equipe nega Kids, suporte, sessão revogada e prova que vence durante a leitura', async () => {
    const f = await staffConversationFixture(),
      request = {
        purpose: 'learning_preview' as const,
        actor: f.actor,
        target: { kind: 'lesson' as const, lessonId: randomUUID() },
      },
      repository = new DrizzleStaffLearningPreviewRepository(current().db, () => now)
    for (const change of [
      { revokedAt: now },
      { impersonatorUserId: randomUUID() },
      {
        kidsContext: {
          kind: 'student' as const,
          sessionId: f.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      },
      { expiresAt: now },
    ]) {
      await current()
        .db.update(refreshTokenFamilies)
        .set({
          revokedAt: null,
          impersonatorUserId: null,
          kidsContext: null,
          expiresAt: new Date(now.getTime() + 3600_000),
          ...change,
        })
        .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
      expect((await repository.read(request)).state).toBe('denied')
    }
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(now.getTime() + 250) })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    let calls = 0
    const late = new DrizzleStaffLearningPreviewRepository(
      current().db,
      () => new Date(now.getTime() + (++calls >= 3 ? 250 : 0)),
    )
    expect(await rejectionOf(() => late.read(request))).toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  })

  test('prévia da equipe só aceita fonte privada e não recebe identidade ou autoridade do navegador', async () => {
    const f = await staffConversationFixture(),
      secret = 'synthetic-preview-source-secret',
      service = new ReadStaffLearningPreviewService(
        new DrizzleStaffLearningPreviewRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const mapped = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = mapped.status
          return mapped.body
        })
        .use(staffLearningPreviewRoutes({ service, internalToken: secret })),
      request = {
        purpose: 'learning_preview' as const,
        actor: f.actor,
        target: { kind: 'lesson' as const, lessonId: randomUUID() },
      },
      send = (headers: Record<string, string>, body: unknown = request) =>
        app.handle(
          new Request('http://local/auth/internal/staff-learning-preview', {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(body),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'wrong' },
      { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
      { 'x-internal-token': secret, 'x-auth-user-id': f.actor.userId },
    ]
    for (const headers of invalidHeaders) expect((await send(headers)).status).toBe(401)
    const response = await send({ 'x-internal-token': secret })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({ state: 'resolved', request })
    expect(
      (await send({ 'x-internal-token': secret }, { ...request, purpose: 'access_rights_admin' }))
        .status,
    ).toBe(400)
    expect(
      (await send({ 'x-internal-token': secret }, { ...request, privileged: true })).status,
    ).toBe(400)
  })

  test('direitos administrativos usam papel atual e SID próprio, com finalidade independente', async () => {
    const f = await staffConversationFixture(),
      repo = new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => now),
      request = { purpose: 'access_rights_admin' as const, actor: f.actor, action: 'read' as const }
    for (const role of ['staff', 'admin', 'superadmin'] as const) {
      await current()
        .db.update(users)
        .set({ role, version: 11 })
        .where(eq(users.id, f.actor.userId))
      expect(await repo.read(request)).toMatchObject({
        state: 'resolved',
        request,
        role,
        userVersion: 11,
      })
      for (const action of ['grant_manual', 'revoke_manual'] as const)
        expect((await repo.read({ ...request, action })).state).toBe(
          role === 'staff' ? 'denied' : 'resolved',
        )
    }
    const other = await staffConversationFixture()
    expect(
      (await repo.read({ ...request, actor: { ...f.actor, sessionId: other.actor.sessionId } }))
        .state,
    ).toBe('denied')
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.actor.userId))
    expect((await repo.read(request)).state).toBe('denied')
    expect(
      StaffAccessRightsRequestSchema.safeParse({ ...request, purpose: 'conversation' }).success,
    ).toBe(false)
  })

  test('direitos administrativos negam sessão encerrada, expirada, suporte, Kids, desktop e conta cercada', async () => {
    const f = await staffConversationFixture(),
      repo = new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => now),
      request = { purpose: 'access_rights_admin' as const, actor: f.actor, action: 'read' as const }
    for (const change of [
      { revokedAt: now },
      { expiresAt: now },
      { impersonatorUserId: randomUUID() },
      {
        kidsContext: {
          kind: 'student' as const,
          sessionId: f.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      },
      {
        desktopContext: {
          app: 'marketing' as const,
          deviceId: randomUUID(),
          sessionId: f.actor.sessionId,
        },
      },
    ]) {
      await current()
        .db.update(refreshTokenFamilies)
        .set({
          revokedAt: null,
          expiresAt: new Date(now.getTime() + 3600000),
          kidsContext: null,
          desktopContext: null,
          impersonatorUserId: null,
          ...change,
        })
        .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
      expect((await repo.read(request)).state).toBe('denied')
    }
    await current()
      .db.update(refreshTokenFamilies)
      .set({ desktopContext: null })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: f.actor.userId, profileIds: [] })
    expect((await repo.read(request)).state).toBe('denied')
  })

  test('direitos administrativos recusam família com refresh de perfil ainda atual', async () => {
    const f = await staffConversationFixture(),
      profileId = await legacyProfile(f.actor.userId),
      user = await new DrizzleUserRepository(current().db).findById(f.actor.userId)
    if (!user) throw new Error('Conta esperada')
    const refresh = new DrizzleRefreshTokenRepository(current().db),
      issuer = createJoseTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
        accessTtlSeconds: 900,
      }),
      tokens = new AuthTokenService(issuer, refresh, {
        refreshTtlDays: 30,
        impersonationRefreshTtlSeconds: 7200,
      }),
      issued = await tokens.issueForUser(user, {
        profile: { profileId, claim: { accountId: user.id } },
      }),
      claims = await issuer.verifyAccessToken(issued.accessToken),
      persisted = await refresh.findByHash(sha256Hex(issued.refreshToken))
    if (!persisted) throw new Error('Refresh real ausente')
    expect(claims?.sid).toBeUndefined()
    expect(claims?.pfl?.accountId).toBe(user.id)
    expect(persisted.activeProfileId).toBe(profileId)
    const repo = new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => new Date()),
      request = {
        purpose: 'access_rights_admin' as const,
        actor: { userId: user.id, sessionId: persisted.familyId },
        action: 'read' as const,
      }
    expect((await repo.read(request)).state).toBe('denied')
    await current()
      .sql`update auth.refresh_tokens set rotated_at=${new Date().toISOString()} where id=${persisted.id}`
    expect((await repo.read(request)).state).toBe('denied')
    await tokens.rotate(user, persisted.familyId)
    expect((await repo.read(request)).state).toBe('resolved')
  })

  test('direitos administrativos limitam lease ao SID e recusam atraso no final da leitura', async () => {
    const f = await staffConversationFixture(),
      until = new Date(now.getTime() + 250),
      request = { purpose: 'access_rights_admin' as const, actor: f.actor, action: 'read' as const }
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: until })
      .where(eq(refreshTokenFamilies.id, f.actor.sessionId))
    expect(
      await new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => now).read(request),
    ).toMatchObject({ state: 'resolved', validUntil: until.toISOString() })
    let ticks = 0
    const late = new DrizzleStaffAccessRightsAuthorityRepository(
      current().db,
      () => new Date(now.getTime() + (++ticks >= 3 ? 250 : 0)),
    )
    expect(await rejectionOf(() => late.read(request))).toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  })

  test('JWT regular real aponta ao refresh persistido e papel ou revogação atuais invalidam autoridade', async () => {
    const userId = await newUser(),
      at = new Date()
    await current()
      .db.update(users)
      .set({ role: 'admin', passwordSetAt: at })
      .where(eq(users.id, userId))
    const user = await new DrizzleUserRepository(current().db).findById(userId)
    if (!user) throw new Error('Conta esperada')
    const refresh = new DrizzleRefreshTokenRepository(current().db),
      issuer = createJoseTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
        accessTtlSeconds: 900,
      }),
      tokens = new AuthTokenService(issuer, refresh, {
        refreshTtlDays: 30,
        impersonationRefreshTtlSeconds: 7200,
      }),
      issued = await tokens.issueForUser(user),
      claims = await issuer.verifyAccessToken(issued.accessToken),
      persisted = await refresh.findByHash(sha256Hex(issued.refreshToken))
    if (!claims?.sid || !persisted) throw new Error('SID real ausente')
    expect(claims.sid).toBe(persisted.familyId)
    const repo = new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => new Date()),
      request = {
        purpose: 'access_rights_admin' as const,
        actor: { userId, sessionId: claims.sid },
        action: 'grant_manual' as const,
      }
    expect((await repo.read(request)).state).toBe('resolved')
    await current().db.update(users).set({ role: 'staff' }).where(eq(users.id, userId))
    expect((await issuer.verifyAccessToken(issued.accessToken))?.role).toBe('admin')
    expect((await repo.read(request)).state).toBe('denied')
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, userId))
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, claims.sid))
    expect((await repo.read(request)).state).toBe('denied')
  })

  test('fonte privada de direitos exige token interno sem identidade de browser', async () => {
    const f = await staffConversationFixture(),
      secret = 'synthetic-private-rights-token',
      repo = new DrizzleStaffAccessRightsAuthorityRepository(current().db, () => now),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const mapped = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = mapped.status
          return mapped.body
        })
        .use(
          staffAccessRightsAuthorityRoutes({
            service: new ReadStaffAccessRightsAuthorityService(repo),
            internalToken: secret,
          }),
        ),
      body = { purpose: 'access_rights_admin', actor: f.actor, action: 'read' },
      send = (headers: Record<string, string>, payload = body) =>
        app.handle(
          new Request('http://local/auth/internal/staff-access-rights-authority', {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(payload),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'wrong' },
      { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
      { 'x-internal-token': secret, 'x-auth-user-id': f.actor.userId },
    ]
    for (const headers of invalidHeaders) expect((await send(headers)).status).toBe(401)
    const valid = await send({ 'x-internal-token': secret })
    expect(valid.status).toBe(200)
    expect(valid.headers.get('cache-control')).toBe('private, no-store')
    expect(await valid.json()).toMatchObject({ state: 'resolved', request: body })
  })

  test('autoridade de equipe lê papel e sessão atuais, sem promover cliente ou aceitar SID alheio', async () => {
    const request = await staffConversationFixture(),
      repo = new DrizzleStaffConversationAuthorityRepository(current().db, () => now)
    for (const role of ['staff', 'admin', 'superadmin'] as const) {
      await current()
        .db.update(users)
        .set({ role, version: 7 })
        .where(eq(users.id, request.actor.userId))
      expect(await repo.read(request)).toMatchObject({
        state: 'resolved',
        request,
        role,
        userVersion: 7,
        checkedAt: now.toISOString(),
        validUntil: new Date(now.getTime() + 2000).toISOString(),
      })
    }
    const other = await staffConversationFixture()
    expect(
      await repo.read({
        ...request,
        actor: { ...request.actor, sessionId: other.actor.sessionId },
      }),
    ).toEqual({
      state: 'denied',
      request: { ...request, actor: { ...request.actor, sessionId: other.actor.sessionId } },
    })
    for (const change of [
      { role: 'customer' },
      { status: 'suspended' },
      { passwordSetAt: null },
    ] satisfies Array<Partial<typeof users.$inferInsert>>) {
      await current()
        .db.update(users)
        .set({ role: 'staff', status: 'active', passwordSetAt: now, ...change })
        .where(eq(users.id, request.actor.userId))
      expect((await repo.read(request)).state).toBe('denied')
    }
    await current()
      .db.update(users)
      .set({ role: 'staff', status: 'active', passwordSetAt: now })
      .where(eq(users.id, request.actor.userId))
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: request.actor.userId, profileIds: [] })
    expect((await repo.read(request)).state).toBe('denied')
    await current()
      .db.delete(accountDeletionPreparations)
      .where(eq(accountDeletionPreparations.userId, request.actor.userId))
    await current()
      .db.insert(userDeletionReceipts)
      .values({ userId: request.actor.userId, profileIds: [] })
    expect((await repo.read(request)).state).toBe('denied')
  })

  test('autoridade de equipe recusa sessão Kids, desktop, suporte, expirada ou revogada', async () => {
    const request = await staffConversationFixture(),
      repo = new DrizzleStaffConversationAuthorityRepository(current().db, () => now)
    for (const change of [
      { revokedAt: now },
      { expiresAt: now },
      { impersonatorUserId: randomUUID() },
      {
        kidsContext: {
          kind: 'student',
          sessionId: request.actor.sessionId,
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      },
    ] satisfies Array<Partial<typeof refreshTokenFamilies.$inferInsert>>) {
      await current()
        .db.update(refreshTokenFamilies)
        .set({
          revokedAt: null,
          expiresAt: new Date(now.getTime() + 3600000),
          impersonatorUserId: null,
          kidsContext: null,
          ...change,
        })
        .where(eq(refreshTokenFamilies.id, request.actor.sessionId))
      expect((await repo.read(request)).state).toBe('denied')
    }
    // Even malformed persisted desktop/Kids context is not a regular own staff browser session.
    await current()
      .sql`update auth.refresh_token_families set kids_context=null, desktop_context='{}'::jsonb where id=${request.actor.sessionId}`
    expect((await repo.read(request)).state).toBe('denied')
    await current()
      .sql`update auth.refresh_token_families set desktop_context=null, kids_context='{}'::jsonb where id=${request.actor.sessionId}`
    expect((await repo.read(request)).state).toBe('denied')
  })

  test('autoridade de equipe limita janela à sessão real e recusa relógio inválido ou consulta vencida', async () => {
    const request = await staffConversationFixture(),
      shortExpiry = new Date(now.getTime() + 500)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: shortExpiry })
      .where(eq(refreshTokenFamilies.id, request.actor.sessionId))
    const repo = new DrizzleStaffConversationAuthorityRepository(current().db, () => now)
    expect(await repo.read({ ...request, action: 'reply' })).toMatchObject({
      state: 'resolved',
      validUntil: shortExpiry.toISOString(),
      request: { ...request, action: 'reply' },
    })
    for (const end of [now.getTime() - 1, now.getTime() + 500, Number.NaN]) {
      let calls = 0
      const delayed = new DrizzleStaffConversationAuthorityRepository(
        current().db,
        () => new Date(++calls < 3 ? now : end),
      )
      expect(await rejectionOf(() => delayed.read(request))).toMatchObject({
        code: 'STAFF_AUTHORITY_UNAVAILABLE',
      })
    }
    const invalid = new DrizzleStaffConversationAuthorityRepository(
      current().db,
      () => new Date(Number.NaN),
    )
    expect(await rejectionOf(() => invalid.read(request))).toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  })

  test('autoridade de equipe tem endpoint apenas interno e decisão real sem cache ou identidade de estudo', async () => {
    const request = await staffConversationFixture(),
      repo = new DrizzleStaffConversationAuthorityRepository(current().db, () => now),
      service = new ReadStaffConversationAuthorityService(repo),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(
          staffConversationAuthorityRoutes({ service, internalToken: 'staff-authority-sql-token' }),
        ),
      url = 'http://localhost/auth/internal/staff-conversation-authority',
      headers = {
        'content-type': 'application/json',
        'x-internal-token': 'staff-authority-sql-token',
      }
    for (const values of [
      { 'content-type': 'application/json' },
      { ...headers, authorization: 'Bearer supplied-by-browser' },
      { ...headers, 'x-auth-user-id': request.actor.userId },
    ])
      expect(
        (
          await app.handle(
            new Request(url, { method: 'POST', headers: values, body: JSON.stringify(request) }),
          )
        ).status,
      ).toBe(401)
    const accepted = await app.handle(
      new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
    )
    expect(accepted.status).toBe(200)
    expect(accepted.headers.get('cache-control')).toBe('private, no-store')
    expect(await accepted.json()).toMatchObject({ state: 'resolved', request, role: 'staff' })
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, request.actor.sessionId))
    const revoked = await app.handle(
      new Request(url, { method: 'POST', headers, body: JSON.stringify(request) }),
    )
    expect(await revoked.json()).toEqual({ state: 'denied', request })
    const invalid = await app.handle(
      new Request(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...request, privileged: true }),
      }),
    )
    expect(invalid.status).toBe(400)
  })

  test('autoridade de equipe transforma timeout SQL real em indisponibilidade sem devolver permissão', async () => {
    const request = await staffConversationFixture()
    let release!: () => void, ready!: () => void
    const held = new Promise<void>((resolve) => {
        ready = resolve
      }),
      released = new Promise<void>((resolve) => {
        release = resolve
      }),
      holder = current().sql.begin(async (tx) => {
        await tx`lock table auth.refresh_token_families in access exclusive mode`
        ready()
        await released
      })
    await held
    try {
      let calls = 0
      const repo = new DrizzleStaffConversationAuthorityRepository(
        current().db,
        () => new Date(now.getTime() + (++calls === 1 ? 0 : 1800)),
      )
      expect(await rejectionOf(() => repo.read(request))).toMatchObject({
        code: 'STAFF_AUTHORITY_UNAVAILABLE',
      })
    } finally {
      release()
      await holder
    }
  })

  test('ponte legada de cadastro não permite ao comprador editar perfil com guarda explícita', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      service = new UpdateProfileDetailsService(
        new DrizzleProfileRepository(current().db),
        () => now,
      )
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    expect(
      await rejectionOf(() =>
        service.execute({
          accountUserId: home.principalId,
          profileId: home.profileId,
          name: 'Nome modificado',
        }),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]?.name,
    ).toBe('Criança Teste')
    expect(
      await repository.authorizeGuardian(guest.userId, home.profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('ponte legada de cadastro não permite ao comprador arquivar perfil com guarda explícita', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      service = new ArchiveProfileService(new DrizzleProfileRepository(current().db), () => now)
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    expect(
      await rejectionOf(() =>
        service.execute({ accountUserId: home.principalId, profileId: home.profileId }),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.status,
    ).toBe('active')
    expect(
      await repository.authorizeGuardian(guest.userId, home.profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('ponte legada de cadastro não devolve dados privados nem irmãos de perfis canônicos', async () => {
    const home = await household(),
      ownLegacy = await legacyProfile(home.principalId),
      children = new DrizzleProfileRepository(current().db),
      directory = new ListProfilesService(children),
      siblings = new ListSiblingsService(children)
    expect(
      (await directory.execute(home.principalId, { includePending: true })).profiles.map(
        (p) => p.id,
      ),
    ).toEqual([ownLegacy])
    expect(await siblings.execute(home.principalId, home.profileId)).toEqual({ siblings: [] })
    expect(await siblings.execute(home.principalId, ownLegacy)).toEqual({ siblings: [] })
    // Nem zerar a custódia faz uma guarda anterior voltar ao proprietário financeiro.
    await current()
      .db.update(profiles)
      .set({ custodyKind: null, familyId: null })
      .where(eq(profiles.id, home.profileId))
    expect(
      (await directory.execute(home.principalId, { includePending: true })).profiles.map(
        (p) => p.id,
      ),
    ).toEqual([ownLegacy])
    expect(
      await rejectionOf(() =>
        new UpdateProfileDetailsService(children, () => now).execute({
          accountUserId: home.principalId,
          profileId: home.profileId,
          name: 'Nome divergente',
        }),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await rejectionOf(() =>
        new ArchiveProfileService(children, () => now).execute({
          accountUserId: home.principalId,
          profileId: home.profileId,
        }),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
  })

  test('cadastro parental preserva os quatro leitores internos do repositório após extrair o mapper', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId),
      children = new DrizzleProfileRepository(current().db)
    expect((await children.listForParent(userId)).map((p) => p.id)).toEqual([profileId])
    expect((await children.listActiveByAccount(userId)).map((p) => p.id)).toEqual([profileId])
    expect((await children.listByIds([profileId])).map((p) => p.id)).toEqual([profileId])
    expect((await children.listActiveByIds([profileId])).map((p) => p.id)).toEqual([profileId])
  })

  function detailsService(db = current().db, clock: () => Date = () => now) {
    return new ParentProfileDetailsService(
      new DrizzleProfileAdministrationRepository(db, randomUUID, clock),
    )
  }

  function parentDirectory(clock: () => Date = () => now) {
    return new ParentLearnerDirectoryService(
      new DrizzleParentLearnerDirectoryRepository(current().db, clock),
    )
  }

  test('diretório parental combina legado próprio e guarda, sem exigir compra ou expor cadastro privado canônico', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['read_progress']),
      legacyId = await legacyProfile(guest.userId),
      service = parentDirectory()
    const page = await service.list(actor(guest.userId), { limit: 25, after: null })
    expect(page.profiles).toHaveLength(2)
    expect(page.nextCursor).toBe(null)
    const guarded = page.profiles.find((entry) => entry.kind === 'guarded_profile')
    expect(guarded?.kind === 'guarded_profile' ? guarded.profile : null).toMatchObject({
      profileId: home.profileId,
      guardian: { role: 'companion', permissions: ['read_progress'] },
    })
    expect(guarded?.kind === 'guarded_profile' && 'birthDate' in guarded.profile).toBe(false)
    expect(guarded?.kind === 'guarded_profile' && 'whatsapp' in guarded.profile).toBe(false)
    const legacy = await service.read(actor(guest.userId), legacyId)
    expect(legacy.kind === 'legacy_profile' ? legacy.profile : null).toMatchObject({
      id: legacyId,
      birthDate: '2018-01-10',
    })
    expect(await rejectionOf(() => service.read(actor(home.principalId), legacyId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    // Existing financial/legacy directory remains fenced and excludes the canonical child.
    expect(
      await new DrizzleProfileRepository(current().db).listLegacyForSession(home.principalId, true),
    ).toHaveLength(0)
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(
        and(
          eq(profileGuardians.userId, guest.userId),
          eq(profileGuardians.profileId, home.profileId),
        ),
      )
    expect(
      await rejectionOf(() => service.read(actor(guest.userId), home.profileId)),
    ).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
  })

  test('diretório parental conserva a criança com B quando o login cadastrador A não existe', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['read_progress']),
      service = parentDirectory()
    // Coherent owned fixture only: no remote removal/orchestration is claimed by this read test.
    await current()
      .db.update(familyAccounts)
      .set({ principalUserId: null, state: 'recovery_pending' })
      .where(eq(familyAccounts.id, home.family.id))
    await current().db.delete(users).where(eq(users.id, home.principalId))
    const entry = await service.read(actor(guest.userId), home.profileId)
    expect(entry.kind).toBe('guarded_profile')
    const [preserved] = await current()
      .db.select({ id: profiles.id, creator: profiles.accountUserId })
      .from(profiles)
      .where(eq(profiles.id, home.profileId))
    expect(preserved).toEqual({ id: home.profileId, creator: home.principalId })
    expect(
      (await service.list(actor(guest.userId), { limit: 25, after: null })).profiles,
    ).toHaveLength(1)
  })

  test('diretório parental pagina mais de100 perfis sem perder, duplicar ou fingir capacidade financeira', async () => {
    const userId = await newUser(),
      ids = Array.from({ length: 105 }, () => randomUUID()).sort(),
      service = parentDirectory()
    await current()
      .db.insert(profiles)
      .values(
        ids.map((id) => ({
          id,
          accountUserId: userId,
          name: 'Perfil legado',
          admissionState: 'pending' as const,
          birthDate: null,
          createdAt: now,
          updatedAt: now,
        })),
      )
    const found: string[] = []
    let after: string | null = null
    do {
      const page = await service.list(actor(userId), { limit: 17, after })
      for (const entry of page.profiles) {
        if (entry.kind !== 'legacy_profile') throw new Error('Namespace inesperado.')
        found.push(entry.profile.id)
        expect(entry.profile.admissionState).toBe('pending')
      }
      after = page.nextCursor
    } while (after !== null)
    expect(found).toEqual(ids)
    expect(new Set(found).size).toBe(105)
  })

  test('diretório parental nega suporte/SID revogado e não publica após vencer a janela', async () => {
    const home = await household(),
      service = parentDirectory()
    expect(
      await rejectionOf(() =>
        service.list(
          { ...actor(home.principalId), supportCaseId: randomUUID() },
          { limit: 25, after: null },
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        service.list(
          { ...actor(home.principalId), sessionId: randomUUID() },
          { limit: 25, after: null },
        ),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    let reads = 0
    const expired = parentDirectory(() => (++reads === 1 ? now : new Date(now.getTime() + 2001)))
    expect(
      await rejectionOf(() => expired.read(actor(home.principalId), home.profileId)),
    ).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
  })

  test('diretório combinado conserva o prazo do lookahead canônico mesmo quando a página só exibe legado', async () => {
    const userId = await newUser(),
      ids = [randomUUID(), randomUUID()].sort(),
      legacyId = ids[0],
      canonicalId = ids[1]
    if (!legacyId || !canonicalId) throw new Error('IDs da prova ausentes.')
    await legacyProfile(userId, legacyId)
    await legacyProfile(userId, canonicalId)
    expect(await repository.preserveLegacyOwner(userId, canonicalId, now)).not.toBeNull()
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(
        and(eq(guardianAuthorities.profileId, canonicalId), eq(guardianAuthorities.userId, userId)),
      )
    const first = await parentDirectory().list(actor(userId), { limit: 1, after: null })
    expect(first.profiles[0]?.kind).toBe('legacy_profile')
    expect(first.nextCursor).toBe(legacyId)
    let calls = 0
    const expired = parentDirectory(() => (++calls === 1 ? now : new Date(now.getTime() + 600)))
    expect(
      await rejectionOf(() => expired.list(actor(userId), { limit: 1, after: null })),
    ).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
  })

  function editCommand(name = 'Nome atualizado') {
    return {
      requestId: randomUUID(),
      expectedDetailsVersion: 1,
      expectedGuardianVersion: 1,
      changes: { name },
    }
  }

  test('cadastro parental só comprova legado próprio ativo sem custódia ou qualquer guarda', async () => {
    const userId = await newUser(),
      outsider = await newUser(),
      profileId = await legacyProfile(userId),
      service = detailsService()
    expect(await service.read(actor(userId), profileId)).toEqual({
      kind: 'legacy_profile',
      profileId,
    })
    expect(await rejectionOf(() => service.read(actor(outsider), profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    await current()
      .db.update(profiles)
      .set({ status: 'archived' })
      .where(eq(profiles.id, profileId))
    expect(await rejectionOf(() => service.read(actor(userId), profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    await current().db.update(profiles).set({ status: 'active' }).where(eq(profiles.id, profileId))
    expect(await repository.preserveLegacyOwner(userId, profileId, now)).not.toBeNull()
    const canonical = await service.read(actor(userId), profileId)
    expect('kind' in canonical).toBe(false)
    const guest = await companion(profileId, ['read_progress'])
    expect(await rejectionOf(() => service.read(actor(guest.userId), profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, userId)))
    expect(await rejectionOf(() => service.read(actor(userId), profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    await current()
      .db.update(profiles)
      .set({ custodyKind: null, familyId: null })
      .where(eq(profiles.id, profileId))
    expect(await rejectionOf(() => service.read(actor(userId), profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
  })

  test('cadastro parental usa o principal atual do perfil, sem exigir que seja o comprador', async () => {
    const home = await household(),
      successor = await newUser(),
      assessor = await newUser(),
      authorityId = randomUUID()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, assessor))
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    await current().db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId: home.profileId,
      userId: successor,
      method: 'manual_review',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      policyVersion: 'manual-test-v1',
      verifiedBy: assessor,
      evidenceRef: randomUUID(),
      assessedAt: now,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId: home.profileId,
        userId: successor,
        role: 'principal',
        state: 'active',
        permissions: ['organize_activities', 'read_progress'],
        authorityDecisionRef: authorityId,
        activationBasis: 'verified_transfer',
        startsAt: now,
      })
    const service = detailsService(),
      before = await service.read(actor(successor), home.profileId)
    expect(before).toMatchObject({
      fullName: 'Criança Teste',
      detailsVersion: 1,
      guardianAuthorizationVersion: 1,
    })
    const legacyName = 'Nome histórico extenso '.repeat(6)
    await current()
      .db.update(profiles)
      .set({ name: legacyName })
      .where(eq(profiles.id, home.profileId))
    expect(await service.read(actor(successor), home.profileId)).toMatchObject({
      fullName: legacyName,
    })
    const command = {
      ...editCommand(),
      changes: { name: 'Cadastro corrigido', birthDate: '2017-02-12' },
    }
    expect(await service.edit(actor(successor), home.profileId, command)).toEqual({
      requestId: command.requestId,
      profileId: home.profileId,
      detailsVersion: 2,
    })
    const after = await service.read(actor(successor), home.profileId)
    expect(after).toMatchObject({
      fullName: 'Cadastro corrigido',
      birthDate: '2017-02-12',
      detailsVersion: 2,
    })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.accountUserId,
    ).toBe(home.principalId)
    expect(
      await rejectionOf(() => service.read(actor(home.principalId), home.profileId)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await rejectionOf(() => service.edit(actor(home.principalId), home.profileId, editCommand())),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
  })

  test('cadastro parental não expõe nome e nascimento sem organização nem aceita suporte', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['manage_consents', 'read_progress']),
      service = detailsService()
    expect(
      await rejectionOf(() => service.read(actor(guest.userId), home.profileId)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await rejectionOf(() => service.edit(actor(guest.userId), home.profileId, editCommand())),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await rejectionOf(() =>
        service.edit(
          { ...actor(home.principalId), supportCaseId: randomUUID() },
          home.profileId,
          editCommand(),
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const forbiddenCommand = {
      ...editCommand(),
      changes: { name: 'Nome seguro', voiceInputEnabled: true },
    }
    expect(
      await rejectionOf(() =>
        service.edit(actor(home.principalId), home.profileId, forbiddenCommand),
      ),
    ).toBeInstanceOf(z.ZodError)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.voiceInputEnabled,
    ).toBe(false)
  })

  test('cadastro parental permite a mesma edição ao acompanhante com prova atual e organização', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['organize_activities']),
      parent = actor(guest.userId),
      service = detailsService(),
      command = {
        ...editCommand(),
        changes: { name: 'Cadastro compartilhado', birthDate: '2017-02-12' },
      }
    expect(await service.read(parent, home.profileId)).toMatchObject({
      fullName: 'Criança Teste',
      guardianAuthorizationVersion: 1,
    })
    const receipt = await service.edit(parent, home.profileId, command)
    expect(receipt.detailsVersion).toBe(2)
    expect(await service.edit(parent, home.profileId, command)).toEqual(receipt)
    expect(await service.read(actor(home.principalId), home.profileId)).toMatchObject({
      fullName: 'Cadastro compartilhado',
      birthDate: '2017-02-12',
      detailsVersion: 2,
    })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.accountUserId,
    ).toBe(home.principalId)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, command.requestId)),
    ).toMatchObject([{ actorId: guest.userId, targetId: home.profileId }])
    await current()
      .db.update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(eq(guardianAuthorities.id, guest.authorityId))
    expect(await rejectionOf(() => service.read(parent, home.profileId))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    expect(await rejectionOf(() => service.edit(parent, home.profileId, command))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
  })

  test('cadastro parental repete recibo sem duplicar efeito e conflita ao reutilizar pedido', async () => {
    const home = await household(),
      service = detailsService(),
      command = editCommand()
    const first = await service.edit(actor(home.principalId), home.profileId, command)
    expect(await service.edit(actor(home.principalId), home.profileId, command)).toEqual(first)
    expect(
      await rejectionOf(() =>
        service.edit(actor(home.principalId), home.profileId, {
          ...command,
          changes: { name: 'Outro cadastro' },
        }),
      ),
    ).toMatchObject({ code: 'PROFILE_DETAILS_REQUEST_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(profileDetailsOperations)
        .where(eq(profileDetailsOperations.requestId, command.requestId)),
    ).toHaveLength(1)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, command.requestId)),
    ).toHaveLength(1)
    expect(await service.read(actor(home.principalId), home.profileId)).toMatchObject({
      detailsVersion: 2,
    })
  })

  test('cadastro parental serializa duas edições e exige versão atual da autorização', async () => {
    const home = await household(),
      service = detailsService(),
      a = editCommand('Primeiro cadastro'),
      b = editCommand('Segundo cadastro')
    const results = await Promise.allSettled([
      service.edit(actor(home.principalId), home.profileId, a),
      service.edit(actor(home.principalId), home.profileId, b),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const failed = results.find((result) => result.status === 'rejected')
    expect(failed?.status === 'rejected' ? failed.reason : null).toMatchObject({
      code: 'PROFILE_DETAILS_VERSION_CONFLICT',
    })
    expect(
      await current()
        .db.select()
        .from(profileDetailsOperations)
        .where(eq(profileDetailsOperations.profileId, home.profileId)),
    ).toHaveLength(1)
    expect(
      await rejectionOf(() =>
        service.edit(actor(home.principalId), home.profileId, {
          ...editCommand(),
          expectedDetailsVersion: 2,
          expectedGuardianVersion: 2,
        }),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
  })

  test('cadastro parental revalida SID e recência, inclusive no retry', async () => {
    const home = await household(),
      service = detailsService(),
      command = editCommand(),
      parent = actor(home.principalId)
    await service.edit(parent, home.profileId, command)
    await closeParentSession(parent)
    expect(await rejectionOf(() => service.read(parent, home.profileId))).toBeInstanceOf(
      UnauthorizedError,
    )
    expect(await rejectionOf(() => service.edit(parent, home.profileId, command))).toBeInstanceOf(
      UnauthorizedError,
    )
    const stale = await parentSession(home.principalId, Math.floor(now.getTime() / 1000) - 901)
    expect(
      await rejectionOf(() =>
        service.edit({ ...parent, sessionId: stale.sessionId }, home.profileId, command),
      ),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    const fresh = await parentSession(home.principalId)
    expect(
      await service.edit({ ...parent, sessionId: fresh.sessionId }, home.profileId, command),
    ).toMatchObject({ detailsVersion: 2 })
  })

  test.each([
    'proof',
    'guardian',
    'session',
    'window',
  ] as const)('cadastro parental faz rollback da versão, recibo e auditoria por expiração de %s', async (kind) => {
    const home = await household(),
      parent = actor(home.principalId),
      deadline = new Date(now.getTime() + 500),
      command = editCommand()
    if (kind === 'proof') {
      const [guard] = await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, home.principalId),
          ),
        )
      if (!guard) throw new Error('Guarda ausente.')
      await current()
        .db.update(guardianAuthorities)
        .set({ expiresAt: deadline })
        .where(eq(guardianAuthorities.id, guard.authorityDecisionRef))
    }
    if (kind === 'guardian')
      await current()
        .db.update(profileGuardians)
        .set({ endsAt: deadline })
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, home.principalId),
          ),
        )
    if (kind === 'session')
      await current()
        .db.update(refreshTokenFamilies)
        .set({ expiresAt: deadline })
        .where(eq(refreshTokenFamilies.id, parent.sessionId))
    let completed = false
    const observedDb = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."audit_logs"')) completed = true
      }),
      service = detailsService(observedDb, () =>
        completed ? new Date(now.getTime() + (kind === 'window' ? 2001 : 700)) : now,
      )
    expect(await rejectionOf(() => service.edit(parent, home.profileId, command))).toMatchObject({
      code: 'FAMILY_AUTHORITY_UNAVAILABLE',
    })
    expect(completed).toBe(true)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0],
    ).toMatchObject({ name: 'Criança Teste', detailsVersion: 1 })
    expect(
      await current()
        .db.select()
        .from(profileDetailsOperations)
        .where(eq(profileDetailsOperations.requestId, command.requestId)),
    ).toEqual([])
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, command.requestId)),
    ).toEqual([])
  })

  test('cadastro parental aplica validação real do agregado sem deixar recibo parcial', async () => {
    const home = await household(),
      service = detailsService()
    for (const changes of [{ birthDate: '2030-01-01' }, { avatarUrl: 'javascript:alert(1)' }]) {
      const command = { ...editCommand(), changes }
      expect(
        await rejectionOf(() => service.edit(actor(home.principalId), home.profileId, command)),
      ).toMatchObject({ code: 'VALIDATION_ERROR' })
      expect(
        await current()
          .db.select()
          .from(profileDetailsOperations)
          .where(eq(profileDetailsOperations.requestId, command.requestId)),
      ).toEqual([])
    }
    expect(await service.read(actor(home.principalId), home.profileId)).toMatchObject({
      detailsVersion: 1,
    })
  })

  test('API de cadastro parental exige sessão atual e só grava campos do cadastro', async () => {
    const home = await household(),
      parent = await parentSession(home.principalId),
      logger = createLogger({ level: 'error' }),
      app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger })
          set.status = result.status
          return result.body
        })
        .use(
          parentProfileDetailsRoutes({
            service: new GuardianService(repository, () => now),
            details: detailsService(),
            internalToken: 'family-http-test-internal-token',
          }),
        ),
      path = `http://localhost/auth/parents/profiles/${home.profileId}/details`
    expect((await app.handle(new Request(path))).status).toBe(401)
    expect(
      await rejectionOf(() =>
        resolveParentGatewaySession(parent.headers, {
          service: new GuardianService(repository, () => now),
          internalToken: undefined,
        }),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    const read = await app.handle(new Request(path, { headers: parent.headers }))
    expect(read.status).toBe(200)
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    expect(await read.json()).toMatchObject({ fullName: 'Criança Teste', detailsVersion: 1 })
    const command = editCommand()
    for (const changes of [
      {},
      { name: '   ' },
      { birthDate: '2020-02-31' },
      { name: 'Nome seguro', voiceInputEnabled: true },
      { name: 'Nome seguro', publicProfileEnabled: true },
    ]) {
      const invalid = await app.handle(
        new Request(path, {
          method: 'PATCH',
          headers: parent.headers,
          body: JSON.stringify({ ...command, changes }),
        }),
      )
      expect(invalid.status).toBe(400)
    }
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.detailsVersion,
    ).toBe(1)
    expect(
      await current()
        .db.select()
        .from(profileDetailsOperations)
        .where(eq(profileDetailsOperations.requestId, command.requestId)),
    ).toEqual([])
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, command.requestId)),
    ).toEqual([])
    const saved = await app.handle(
      new Request(path, {
        method: 'PATCH',
        headers: parent.headers,
        body: JSON.stringify({
          ...command,
          changes: command.changes,
        }),
      }),
    )
    expect(saved.status).toBe(200)
    expect(await saved.json()).toMatchObject({ detailsVersion: 2 })
    const [profile] = await current()
      .db.select()
      .from(profiles)
      .where(eq(profiles.id, home.profileId))
    expect(profile).toMatchObject({ voiceInputEnabled: false, publicProfileEnabled: false })
    await closeParentSession({ ...actor(home.principalId), sessionId: parent.sessionId })
    expect((await app.handle(new Request(path, { headers: parent.headers }))).status).toBe(401)
  })

  async function publicStudyServices(userId: string) {
    const studies = new DrizzleStudyAccessRepository(current().db)
    const people = new DrizzleUserRepository(current().db)
    const profiles = new DrizzleProfileRepository(current().db)
    const refresh = new DrizzleRefreshTokenRepository(current().db)
    const issuer = createJoseTokenIssuer({
      signing: hs256Signing(),
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 900,
      validateKidsSession: (claims) =>
        claims.kids
          ? studies.validateSession(
              claims.kids,
              claims.pfl?.accountId ?? claims.sub,
              claims.pfl ? claims.sub : null,
              new Date(),
            )
          : Promise.resolve(false),
    })
    const tokens = new AuthTokenService(issuer, refresh, {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
    })
    const user = await people.findById(userId)
    if (!user) throw new Error('Adulto de teste ausente.')
    const parent = await tokens.issueForUser(user, { authenticatedAt: new Date() })
    const claims = await issuer.verifyAccessToken(parent.accessToken)
    if (!claims) throw new Error('Sessão parental real não foi emitida.')
    return {
      claims,
      issuer,
      ownProfile: new GetOwnProfileService(profiles, studies),
      legacySelect: new SelectProfileService(
        profiles,
        people,
        tokens,
        new ImpersonationSessionValidator(people),
        refresh,
      ),
      service: new StudyAccessService(
        studies,
        profiles,
        people,
        tokens,
        new DrizzleGuardianAuthorizationRepository(current().db),
      ),
      refresh: new RefreshService(
        people,
        refresh,
        tokens,
        profiles,
        new ImpersonationSessionValidator(people),
        createLogger({ level: 'error' }),
        studies,
      ),
    }
  }

  function observedDatabase(logQuery: (query: string, params: unknown[]) => void) {
    return drizzle(current().sql, {
      schema: authSchema,
      casing: 'snake_case',
      logger: { logQuery },
    })
  }

  test('estudo público do acompanhante cria, reconhece, entra e renova sem ser comprador', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['read_progress', 'organize_activities'])
    const publicFlow = await publicStudyServices(delegate.userId)
    const deviceToken = randomBytes(32).toString('base64url')
    const created = await publicFlow.service.create(publicFlow.claims, {
      profileId: home.profileId,
      label: 'Tablet da família',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    expect('grant' in created).toBe(true)
    expect(
      (await publicFlow.service.list(publicFlow.claims, home.profileId, deviceToken)).grants,
    ).toHaveLength(1)
    expect(
      (await publicFlow.service.recognize(deviceToken)).profiles.map((profile) => profile.id),
    ).toEqual([home.profileId])
    const entered = await publicFlow.service.enter({ deviceToken, profileId: home.profileId })
    const claims = await publicFlow.issuer.verifyAccessToken(entered.tokens.accessToken)
    expect(claims).toMatchObject({
      sub: home.profileId,
      pfl: { accountId: delegate.userId },
      kids: { kind: 'student' },
    })
    if (!claims) throw new Error('Sessão da criança ausente.')
    expect(await publicFlow.ownProfile.execute(claims)).toMatchObject({ id: home.profileId })
    const renewed = await publicFlow.refresh.execute({ refreshToken: entered.tokens.refreshToken })
    expect(await publicFlow.issuer.verifyAccessToken(renewed.accessToken)).toMatchObject({
      sub: home.profileId,
      pfl: { accountId: delegate.userId },
      kids: { kind: 'student' },
    })
    const [profile] = await current()
      .db.select()
      .from(profiles)
      .where(eq(profiles.id, home.profileId))
    expect(profile?.accountUserId).toBe(home.principalId)
    expect(profile?.familyId).toBe(home.family.id)
  })

  test('recuperação financeira sem principal preserva estudo real de B após remoção física de A no banco isolado', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['read_progress', 'organize_activities']),
      flow = await publicStudyServices(delegate.userId),
      principalFlow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await principalFlow.service.create(principalFlow.claims, {
      profileId: home.profileId,
      label: 'Tablet cadastrado por A',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    const created = await flow.service.create(flow.claims, {
      profileId: home.profileId,
      label: 'Tablet de B',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    if (!('grant' in created) || !created.grant) throw new Error('Grant real ausente.')
    const entered = await flow.service.enter({ deviceToken, profileId: home.profileId }),
      before = await flow.issuer.verifyAccessToken(entered.tokens.accessToken)
    expect(before).not.toBeNull()
    const aggregate = FamilyAccountAggregate.restore(home.family)
    aggregate.losePrincipal(home.principalId, new Date())
    const recovered = aggregate.toSnapshot()
    // Fixture-only setup of a legitimate financial loss. This is not the remote removal V2 protocol.
    await current().db.transaction(async (tx) => {
      await tx
        .update(familyAccounts)
        .set({
          state: recovered.state,
          principalUserId: recovered.principalUserId,
          version: recovered.version,
          updatedAt: new Date(recovered.updatedAt),
        })
        .where(eq(familyAccounts.id, home.family.id))
      await tx.delete(users).where(eq(users.id, home.principalId))
    })
    expect(
      await current().db.select().from(users).where(eq(users.id, home.principalId)),
    ).toHaveLength(0)
    expect(
      (await flow.service.recognize(deviceToken)).profiles.map((profile) => profile.id),
    ).toEqual([home.profileId])
    const claims = await flow.issuer.verifyAccessToken(entered.tokens.accessToken)
    expect(claims).not.toBeNull()
    if (claims?.kids?.kind !== 'student') throw new Error('Sessão real de B não preservada.')
    expect(await flow.ownProfile.execute(claims)).toMatchObject({ id: home.profileId })
    const scope = await new DrizzleLearnerStorageRepository(current().db, () => new Date()).read({
      userId: delegate.userId,
      profileId: home.profileId,
      sessionId: claims.kids.sessionId,
    })
    expect(scope).toMatchObject({
      state: 'resolved',
      identity: {
        kind: 'learner_profile',
        profileId: home.profileId,
        creatorAccountSnapshotId: home.principalId,
      },
      verifiedActor: { actorId: delegate.userId, familyId: home.family.id },
    })
    const refresh = await flow.refresh.execute({ refreshToken: entered.tokens.refreshToken })
    expect(await flow.issuer.verifyAccessToken(refresh.accessToken)).not.toBeNull()
    const [profile] = await current()
        .db.select()
        .from(profiles)
        .where(eq(profiles.id, home.profileId)),
      [family] = await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.id, home.family.id)),
      [guardian] = await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, delegate.userId),
          ),
        )
    expect(profile).toMatchObject({
      accountUserId: home.principalId,
      custodyKind: 'family_account',
      familyId: home.family.id,
      status: 'active',
    })
    expect(family).toMatchObject({ state: 'recovery_pending', principalUserId: null })
    expect(guardian).toMatchObject({
      role: 'companion',
      state: 'active',
      permissions: ['organize_activities', 'read_progress'],
    })
    expect(
      await repository.authorizeMember(
        home.family.id,
        delegate.userId,
        'manage_billing',
        new Date(),
      ),
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(familyMembers)
        .where(
          and(
            eq(familyMembers.familyId, home.family.id),
            eq(familyMembers.userId, delegate.userId),
          ),
        ),
    ).toHaveLength(0)
    const [device] = await current()
      .db.select()
      .from(studyDevices)
      .where(eq(studyDevices.id, claims.kids.deviceId))
    expect(device).toMatchObject({ accountUserId: home.principalId, familyId: home.family.id })
    expect((await flow.service.list(flow.claims, home.profileId, deviceToken)).grants).toHaveLength(
      1,
    )
    await flow.service.update(flow.claims, created.grant.id, {
      action: 'rename',
      label: 'Aparelho familiar preservado',
    })
    await flow.service.update(flow.claims, created.grant.id, { action: 'renew', durationDays: 7 })
    const nextDevice = randomBytes(32).toString('base64url'),
      next = await flow.service.create(flow.claims, {
        profileId: home.profileId,
        label: 'Novo aparelho de B',
        durationDays: 7,
        deviceToken: nextDevice,
        mode: 'current',
      })
    expect('grant' in next).toBe(true)
    expect(
      (await flow.service.recognize(nextDevice)).profiles.map((profile) => profile.id),
    ).toEqual([home.profileId])
  })
  test('recuperação financeira preserva criança com UUID igual ao adulto A fisicamente removido', async () => {
    const principalId = await newUser(),
      profileId = await legacyProfile(principalId, principalId),
      family = await repository.preserveLegacyOwner(principalId, profileId, now)
    if (!family) throw new Error('Família real ausente.')
    const delegate = await companion(profileId, ['organize_activities']),
      flow = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    await flow.service.create(flow.claims, {
      profileId,
      label: 'Perfil com UUID legado',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    const entered = await flow.service.enter({ deviceToken, profileId }),
      aggregate = FamilyAccountAggregate.restore(family)
    aggregate.losePrincipal(principalId, new Date())
    const snapshot = aggregate.toSnapshot()
    await current().db.transaction(async (tx) => {
      await tx
        .update(familyAccounts)
        .set({
          state: snapshot.state,
          principalUserId: null,
          version: snapshot.version,
          updatedAt: new Date(snapshot.updatedAt),
        })
        .where(eq(familyAccounts.id, family.id))
      await tx.delete(users).where(eq(users.id, principalId))
    })
    const claims = await flow.issuer.verifyAccessToken(entered.tokens.accessToken)
    expect(claims).toMatchObject({ sub: profileId, pfl: { accountId: delegate.userId } })
    if (claims?.kids?.kind !== 'student') throw new Error('Sessão real ausente.')
    expect(
      await new DrizzleLearnerStorageRepository(current().db, () => new Date()).read({
        userId: delegate.userId,
        profileId,
        sessionId: claims.kids.sessionId,
      }),
    ).toMatchObject({
      state: 'resolved',
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: principalId },
    })
    expect(await current().db.select().from(users).where(eq(users.id, profileId))).toHaveLength(0)
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, profileId)),
    ).toHaveLength(1)
  })
  test('recuperação financeira permite código/aparelho por guarda atual, sem novo principal ou licença', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['organize_activities']),
      flow = await publicStudyServices(delegate.userId),
      aggregate = FamilyAccountAggregate.restore(home.family)
    aggregate.losePrincipal(home.principalId, new Date())
    const family = aggregate.toSnapshot()
    await current()
      .db.update(familyAccounts)
      .set({
        state: family.state,
        principalUserId: null,
        version: family.version,
        updatedAt: new Date(family.updatedAt),
      })
      .where(eq(familyAccounts.id, home.family.id))
    const issued = await flow.service.create(flow.claims, {
      profileId: home.profileId,
      label: 'Código para aparelho',
      durationDays: 7,
      mode: 'code',
    })
    if (!('code' in issued) || !issued.code) throw new Error('Código real ausente.')
    const deviceToken = randomBytes(32).toString('base64url')
    await flow.service.redeem({ code: issued.code, deviceToken, ip: '127.0.0.1' })
    const entered = await flow.service.enter({ deviceToken, profileId: home.profileId })
    expect(await flow.issuer.verifyAccessToken(entered.tokens.accessToken)).toMatchObject({
      sub: home.profileId,
      pfl: { accountId: delegate.userId },
    })
    expect(
      (
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.id, home.family.id))
      )[0]?.principalUserId,
    ).toBeNull()
  })
  test('recuperação financeira não supera família fechada, pendência não financeira, guarda revogada, arquivo ou custódia pendente', async () => {
    for (const blocked of [
      'closed',
      'non_financial_recovery',
      'revoked_guardian',
      'archived_profile',
      'custody_pending',
    ]) {
      const home = await household(),
        delegate = await companion(home.profileId, ['organize_activities']),
        flow = await publicStudyServices(delegate.userId),
        deviceToken = randomBytes(32).toString('base64url')
      await flow.service.create(flow.claims, {
        profileId: home.profileId,
        label: 'Aparelho antes do bloqueio',
        durationDays: 7,
        deviceToken,
        mode: 'current',
      })
      const entered = await flow.service.enter({ deviceToken, profileId: home.profileId }),
        aggregate = FamilyAccountAggregate.restore(home.family)
      aggregate.losePrincipal(home.principalId, new Date())
      const family = aggregate.toSnapshot()
      await current()
        .db.update(familyAccounts)
        .set({
          state: blocked === 'closed' ? 'closed' : family.state,
          principalUserId: blocked === 'non_financial_recovery' ? home.principalId : null,
          version: family.version,
          updatedAt: new Date(family.updatedAt),
        })
        .where(eq(familyAccounts.id, home.family.id))
      if (blocked === 'revoked_guardian')
        await current()
          .db.update(profileGuardians)
          .set({ state: 'revoked', endsAt: new Date(), authorizationVersion: 2 })
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, delegate.userId),
            ),
          )
      if (blocked === 'archived_profile')
        await current()
          .db.update(profiles)
          .set({ status: 'archived' })
          .where(eq(profiles.id, home.profileId))
      if (blocked === 'custody_pending')
        await current()
          .db.update(profiles)
          .set({ custodyKind: 'recovery_pending', familyId: null, recoveryCaseId: randomUUID() })
          .where(eq(profiles.id, home.profileId))
      expect(await flow.issuer.verifyAccessToken(entered.tokens.accessToken)).toBeNull()
      expect((await flow.service.recognize(deviceToken)).profiles).toEqual([])
      expect(
        await rejectionOf(() =>
          flow.service.create(flow.claims, {
            profileId: home.profileId,
            label: 'Não pode autorizar',
            durationDays: 7,
            deviceToken: randomBytes(32).toString('base64url'),
            mode: 'current',
          }),
        ),
      ).toBeInstanceOf(StudyAccessRequiredError)
    }
  })
  test('estudo público não reconhece nem lista nomes depois de expirar a prova da guarda', async () => {
    const home = await household(),
      publicFlow = await publicStudyServices(home.principalId)
    const deviceToken = randomBytes(32).toString('base64url')
    const created = await publicFlow.service.create(publicFlow.claims, {
      profileId: home.profileId,
      label: 'Tablet de teste',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    expect('grant' in created).toBe(true)
    const [guardian] = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    if (!guardian) throw new Error('Guarda principal ausente.')
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(guardianAuthorities.id, guardian.authorityDecisionRef))
    expect((await publicFlow.service.recognize(deviceToken)).profiles).toEqual([])
    expect(
      await rejectionOf(() =>
        publicFlow.service.list(publicFlow.claims, home.profileId, deviceToken),
      ),
    ).toBeInstanceOf(StudyAccessRequiredError)
  })

  test.each([
    'authority',
    'guardian',
  ] as const)('estudo público não entrega nome quando %s expira durante a consulta', async (kind) => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      label: 'Tablet sem nome após expiração',
      durationDays: 7,
    })
    const readAt = new Date(),
      expiresAt = new Date(readAt.getTime() + 500)
    const [guardian] = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    if (!guardian) throw new Error('Guarda ausente.')
    if (kind === 'authority')
      await current()
        .db.update(guardianAuthorities)
        .set({ expiresAt })
        .where(eq(guardianAuthorities.id, guardian.authorityDecisionRef))
    else
      await current()
        .db.update(profileGuardians)
        .set({ endsAt: expiresAt })
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, home.principalId),
          ),
        )
    let reads = 0
    const studies = new DrizzleStudyAccessRepository(current().db, {
      clock: () => new Date(readAt.getTime() + (reads++ === 0 ? 0 : 1000)),
    })
    expect(await studies.recognizedProfiles(sha256Hex(deviceToken), readAt)).toEqual([])
  })

  test('estudo público do acompanhante gerencia código, nome e prazo sem mudar a guarda', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['organize_activities']),
      flow = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    const issued = await flow.service.create(flow.claims, {
      profileId: home.profileId,
      label: 'Tablet de estudo',
      durationDays: 7,
      mode: 'code',
    })
    if (!('code' in issued) || !issued.code) throw new Error('Código não emitido.')
    expect(
      await flow.service.redeem({ code: issued.code, deviceToken, ip: '127.0.0.1' }),
    ).toMatchObject({ profileId: home.profileId })
    const [grant] = (await flow.service.list(flow.claims, home.profileId)).grants
    if (!grant) throw new Error('Autorização não listada.')
    await flow.service.update(flow.claims, grant.id, { action: 'rename', label: 'Tablet da sala' })
    await flow.service.update(flow.claims, grant.id, { action: 'renew', durationDays: 30 })
    expect((await flow.service.list(flow.claims, home.profileId)).grants[0]).toMatchObject({
      id: grant.id,
      label: 'Tablet da sala',
      revokedAt: null,
    })
    const entered = await flow.service.enter({ deviceToken, profileId: home.profileId })
    const claims = await flow.issuer.verifyAccessToken(entered.tokens.accessToken)
    if (!claims) throw new Error('Sessão infantil ausente.')
    await flow.service.update(flow.claims, grant.id, { action: 'revoke' })
    expect(await flow.ownProfile.execute(claims)).toBeNull()
    expect(await flow.issuer.verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect(
      await rejectionOf(() => flow.refresh.execute({ refreshToken: entered.tokens.refreshToken })),
    ).toMatchObject({ code: 'INVALID_REFRESH_TOKEN' })
  })

  test.each([
    'current',
    'code',
  ] as const)('estudo público normaliza o UUID do perfil no modo %s', async (mode) => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId)
    const created = await flow.service.create(flow.claims, {
      profileId: home.profileId.toUpperCase(),
      mode,
      label: 'Tablet com UUID canônico',
      durationDays: 7,
      deviceToken: randomBytes(32).toString('base64url'),
    })
    if (mode === 'current') {
      expect(created).toMatchObject({ grant: { profileId: home.profileId } })
    } else {
      expect(created).toHaveProperty('code')
      const [code] = await current()
        .db.select()
        .from(studyCodes)
        .where(eq(studyCodes.profileId, home.profileId))
      expect(code?.profileId).toBe(home.profileId)
    }
  })

  test('estudo público revalida a sessão parental no efeito depois da decisão inicial', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId)
    if (!flow.claims.sid) throw new Error('Sessão parental ausente.')
    const readAt = new Date(),
      authority = await new DrizzleGuardianAuthorizationRepository(current().db).authorize(
        {
          actor: { userId: home.principalId, sessionId: flow.claims.sid },
          profileId: home.profileId,
          permission: 'organize_activities',
        },
        readAt,
      ),
      codeId = randomUUID()
    expect(authority.allowed).toBe(true)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: readAt })
      .where(eq(refreshTokenFamilies.id, flow.claims.sid))
    expect(
      await rejectionOf(() =>
        new DrizzleStudyAccessRepository(current().db).createAsParent(authority, {
          kind: 'code',
          code: {
            id: codeId,
            codeHash: randomUUID(),
            accountUserId: home.principalId,
            profileId: home.profileId,
            label: 'Tablet bloqueado',
            durationDays: 7,
            expiresAt: new Date(readAt.getTime() + 600_000),
          },
        }),
      ),
    ).toBeInstanceOf(StudyAccessRequiredError)
    expect(
      await current().db.select().from(studyCodes).where(eq(studyCodes.id, codeId)),
    ).toHaveLength(0)
  })

  test('estudo público cancela toda a gravação se a janela expira dentro do INSERT', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId)
    if (!flow.claims.sid) throw new Error('Sessão parental ausente.')
    const readAt = new Date(),
      authority = await new DrizzleGuardianAuthorizationRepository(current().db).authorize(
        {
          actor: { userId: home.principalId, sessionId: flow.claims.sid },
          profileId: home.profileId,
          permission: 'organize_activities',
        },
        readAt,
      ),
      deviceHash = sha256Hex(randomBytes(32).toString('base64url')),
      tag = `study_write_${randomUUID().replaceAll('-', '')}`
    let observedAt = readAt
    const studies = new DrizzleStudyAccessRepository(current().db, { clock: () => observedAt }),
      ready = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await current().sql.unsafe(
      `create function auth.${tag}() returns trigger language plpgsql as $$ begin if NEW.profile_id = '${home.profileId}'::uuid then perform pg_advisory_xact_lock(9427310, 1); end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      `create trigger ${tag} before insert on auth.study_grants for each row execute function auth.${tag}()`,
    )
    const holder = current().sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(9427310, 1)`
      ready.resolve()
      await release.promise
    })
    await ready.promise
    const pending = studies
      .createAsParent(authority, {
        kind: 'current',
        accountUserId: home.principalId,
        profileId: home.profileId,
        deviceHash,
        label: 'Tablet expirado no commit',
        expiresAt: new Date(readAt.getTime() + 86400000),
        now: readAt,
      })
      .then(
        () => ({ kind: 'saved' }),
        (error: unknown) => ({ kind: 'rejected', error }),
      )
    try {
      let witnessed = false
      const waitUntil = performance.now() + 1000
      while (!witnessed && performance.now() < waitUntil) {
        const [row] = await current().sql<{ waiting: boolean }[]>`
          select exists (select 1 from pg_locks where locktype = 'advisory'
            and database = (select oid from pg_database where datname = current_database())
            and classid = 9427310 and objid = 1 and not granted) as waiting`
        witnessed = row?.waiting === true
        if (!witnessed) await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(witnessed).toBe(true)
      observedAt = new Date(Date.parse(authority.validUntil) + 1)
      release.resolve()
      await holder
      expect(await pending).toMatchObject({
        kind: 'rejected',
        error: { code: 'STUDY_AUTHORITY_UNAVAILABLE' },
      })
      const [row] = await current().sql<{ count: number }[]>`
        select count(*)::int as count from auth.study_devices where token_hash = ${deviceHash}`
      expect(row?.count).toBe(0)
      expect(
        await current()
          .db.select()
          .from(studyGrants)
          .where(eq(studyGrants.profileId, home.profileId)),
      ).toHaveLength(0)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().sql.unsafe(`drop trigger ${tag} on auth.study_grants`)
      await current().sql.unsafe(`drop function auth.${tag}()`)
    }
  })

  test('estudo familiar compartilha o aparelho entre guardiões sem retirar o acesso do outro filho', async () => {
    const home = await household(),
      siblingId = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, siblingId, now)
    const delegate = await companion(siblingId, ['organize_activities']),
      principal = await publicStudyServices(home.principalId),
      second = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    const first = await principal.service.create(principal.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Tablet compartilhado',
    })
    const next = await second.service.create(second.claims, {
      profileId: siblingId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Mesmo tablet',
    })
    if (!('grant' in first) || !first.grant || !('grant' in next) || !next.grant)
      throw new Error('Grants ausentes.')
    const grants = await current()
      .db.select()
      .from(studyGrants)
      .where(eq(studyGrants.profileId, siblingId))
    const [original] = await current()
      .db.select()
      .from(studyGrants)
      .where(eq(studyGrants.id, first.grant.id))
    expect(grants[0]?.deviceId).toBe(original?.deviceId)
    expect(original?.accountUserId).toBe(home.principalId)
    const entered = await second.service.enter({ deviceToken, profileId: siblingId })
    expect(
      await removeGuardianWithBothTestSessions({
        actorUserId: home.principalId,
        actorSessionId: actor(home.principalId).sessionId,
        guardianUserId: delegate.userId,
        profileId: siblingId,
        expectedVersion: 1,
        requestId: randomUUID(),
      }),
    ).toMatchObject({ outcome: 'revoked' })
    expect(await second.issuer.verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect((await principal.service.recognize(deviceToken)).profiles.map((p) => p.id)).toEqual([
      home.profileId,
    ])
    expect(
      await principal.service.enter({ deviceToken, profileId: home.profileId }),
    ).toHaveProperty('tokens')
  })

  test('estudo familiar troca o autorizador preservando a autorização encerrada e a criança', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['organize_activities']),
      principal = await publicStudyServices(home.principalId),
      second = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    const first = await principal.service.create(principal.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Tablet de casa',
    })
    if (!('grant' in first) || !first.grant) throw new Error('Grant ausente.')
    const old = await principal.service.enter({ deviceToken, profileId: home.profileId })
    const next = await second.service.create(second.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Autorizado pelo acompanhante',
    })
    if (!('grant' in next) || !next.grant) throw new Error('Grant novo ausente.')
    expect(next.grant.id).not.toBe(first.grant.id)
    const [ended] = await current()
      .db.select()
      .from(studyGrantHistory)
      .where(eq(studyGrantHistory.id, first.grant.id))
    expect(ended?.revokedAt).toBeInstanceOf(Date)
    expect(ended?.accountUserId).toBe(home.principalId)
    expect(await principal.issuer.verifyAccessToken(old.tokens.accessToken)).toBeNull()
    const entered = await second.service.enter({ deviceToken, profileId: home.profileId })
    expect(await second.issuer.verifyAccessToken(entered.tokens.accessToken)).toMatchObject({
      sub: home.profileId,
      pfl: { accountId: delegate.userId },
    })
  })

  test('estudo familiar permite gerenciar a autorização de outro guardião sem assumir sua autoria', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['organize_activities']),
      principal = await publicStudyServices(home.principalId),
      second = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    const first = await second.service.create(second.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Tablet do acompanhante',
    })
    if (!('grant' in first) || !first.grant) throw new Error('Grant ausente.')
    expect((await principal.service.list(principal.claims, home.profileId)).grants).toHaveLength(1)
    await principal.service.update(principal.claims, first.grant.id, {
      action: 'rename',
      label: 'Tablet da família',
    })
    await principal.service.update(principal.claims, first.grant.id, { action: 'revoke' })
    const [ended] = await current()
      .db.select()
      .from(studyGrants)
      .where(eq(studyGrants.id, first.grant.id))
    expect(ended?.revokedAt).toBeInstanceOf(Date)
    expect(ended?.accountUserId).toBe(delegate.userId)
  })

  test('estudo familiar preserva a exclusão legada de aparelho sem custódia canônica', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId),
      studies = new DrizzleStudyAccessRepository(current().db),
      createdAt = new Date(),
      deviceHash = sha256Hex(randomBytes(32).toString('base64url'))
    expect(
      await studies.createGrant({
        accountUserId: userId,
        profileId,
        deviceHash,
        label: 'Aparelho legado descartável',
        expiresAt: new Date(createdAt.getTime() + 86400000),
        now: createdAt,
      }),
    ).not.toBeNull()
    await new DrizzleUserRepository(current().db).deleteById(userId)
    expect(await studies.getDevice(deviceHash, new Date())).toBeNull()
  })

  test('estudo familiar só esquece o aparelho com autoridade sobre todos os filhos e registra o ator real', async () => {
    const home = await household(),
      siblingId = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, siblingId, now)
    const delegate = await companion(siblingId, ['organize_activities']),
      principal = await publicStudyServices(home.principalId),
      second = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    await principal.service.create(principal.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Tablet de todos',
    })
    await second.service.create(second.claims, {
      profileId: siblingId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Mesmo aparelho',
    })
    const entered = await second.service.enter({ deviceToken, profileId: siblingId }),
      studies = new DrizzleStudyAccessRepository(current().db),
      device = await studies.getDevice(sha256Hex(deviceToken), new Date())
    if (!device) throw new Error('Aparelho ausente.')
    expect(device.familyId).toBe(home.family.id)
    expect(
      await rejectionOf(() => second.service.forgetDevice(second.claims, deviceToken)),
    ).toBeInstanceOf(StudyAccessRequiredError)
    expect(await second.issuer.verifyAccessToken(entered.tokens.accessToken)).not.toBeNull()
    await principal.service.forgetDevice(principal.claims, deviceToken)
    expect(await second.issuer.verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect(await studies.getDevice(sha256Hex(deviceToken), new Date())).toBeNull()
    const [audit] = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(eq(auditLogs.targetId, device.id), eq(auditLogs.action, 'auth.study.device_forgotten')),
      )
    expect(audit?.actorId).toBe(home.principalId)
  })

  test('estudo familiar não confunde o mesmo guardião em duas famílias e não consome o código recusado', async () => {
    const home = await household(),
      other = await household(),
      flow = await publicStudyServices(home.principalId),
      otherFlow = await publicStudyServices(other.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await companion(other.profileId, ['organize_activities'], home.principalId)
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Família original',
    })
    const issued = await flow.service.create(flow.claims, {
      profileId: other.profileId,
      mode: 'code',
      durationDays: 7,
      label: 'Outra família do mesmo responsável',
    })
    if (!('code' in issued) || !issued.code) throw new Error('Código ausente.')
    expect(
      await rejectionOf(() =>
        flow.service.redeem({ code: issued.code, deviceToken, ip: '127.0.0.1' }),
      ),
    ).toMatchObject({ code: 'DEVICE_OTHER_FAMILY' })
    const [code] = await current()
      .db.select()
      .from(studyCodes)
      .where(eq(studyCodes.profileId, other.profileId))
    expect(code?.consumedAt).toBeNull()
    expect(await flow.service.enter({ deviceToken, profileId: home.profileId })).toHaveProperty(
      'tokens',
    )
    expect(
      await otherFlow.service.redeem({
        code: issued.code,
        deviceToken: randomBytes(32).toString('base64url'),
        ip: '127.0.0.1',
      }),
    ).toMatchObject({ profileId: other.profileId })
  })

  test('estudo familiar não aceita aparelhos de uma família encerrada', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Família encerrada',
    })
    const entered = await flow.service.enter({ deviceToken, profileId: home.profileId })
    await current()
      .db.update(familyAccounts)
      .set({ state: 'closed' })
      .where(eq(familyAccounts.id, home.family.id))
    expect(await flow.issuer.verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect((await flow.service.recognize(deviceToken)).profiles).toEqual([])
    expect(
      await rejectionOf(() => flow.service.enter({ deviceToken, profileId: home.profileId })),
    ).toBeInstanceOf(StudyAccessRequiredError)
  })

  test('estudo familiar não efetiva alteração sem sua auditoria', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    const created = await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Nome antes da falha',
    })
    if (!('grant' in created) || !created.grant) throw new Error('Grant ausente.')
    const id = created.grant.id,
      tag = `study_audit_${randomUUID().replaceAll('-', '')}`
    await current().sql.unsafe(
      `create function auth.${tag}() returns trigger language plpgsql as $$ begin if NEW.action = 'auth.study.rename' then raise exception 'owned study audit failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      `create trigger ${tag} before insert on auth.audit_logs for each row execute function auth.${tag}()`,
    )
    try {
      expect(
        await databaseError(() =>
          flow.service.update(flow.claims, id, { action: 'rename', label: 'Nome sem auditoria' }),
        ),
      ).toBe('P0001')
      const [grant] = await current().db.select().from(studyGrants).where(eq(studyGrants.id, id))
      expect(grant?.label).toBe('Nome antes da falha')
    } finally {
      await current().sql.unsafe(`drop trigger ${tag} on auth.audit_logs`)
      await current().sql.unsafe(`drop function auth.${tag}()`)
    }
  })

  test('estudo familiar desfaz o esquecimento quando a primeira prova vence durante a validação do segundo filho', async () => {
    const home = await household(),
      siblingId = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, siblingId, now)
    const flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    for (const profileId of [home.profileId, siblingId])
      await flow.service.create(flow.claims, {
        profileId,
        mode: 'current',
        deviceToken,
        durationDays: 7,
        label: 'Tablet da prova curta',
      })
    if (!flow.claims.sid) throw new Error('Sessão parental ausente.')
    const ordered = [home.profileId, siblingId].sort(),
      readAt = new Date()
    const [firstGuardian] = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, ordered[0] ?? ''),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    if (!firstGuardian) throw new Error('Guarda ausente.')
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(readAt.getTime() + 500) })
      .where(eq(guardianAuthorities.id, firstGuardian.authorityDecisionRef))
    let observedAt = readAt,
      audited = false,
      advanced = false
    // Observe real SQL boundaries. No authorization decision or persistence is replaced.
    const observedDb = observedDatabase((query, params) => {
      if (query.startsWith('insert into "auth"."audit_logs"')) audited = true
      if (
        audited &&
        query.includes('left join "auth"."profile_guardians"') &&
        params.includes(ordered[1])
      ) {
        observedAt = new Date(readAt.getTime() + 1000)
        advanced = true
      }
    })
    const studies = new DrizzleStudyAccessRepository(observedDb, { clock: () => observedAt })
    const error = await rejectionOf(() =>
      studies.forgetAsParent(
        { userId: home.principalId, sessionId: flow.claims.sid ?? '' },
        sha256Hex(deviceToken),
      ),
    )
    expect(advanced).toBe(true)
    expect(error).toMatchObject({ code: 'STUDY_AUTHORITY_UNAVAILABLE' })
    expect(
      await new DrizzleStudyAccessRepository(current().db).getDevice(
        sha256Hex(deviceToken),
        readAt,
      ),
    ).not.toBeNull()
    expect(
      await current()
        .db.select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.actorId, home.principalId),
            eq(auditLogs.action, 'auth.study.device_forgotten'),
          ),
        ),
    ).toHaveLength(0)
  })

  test('estudo histórico mantém o SQL do escritor anterior válido sem oferecer credencial arquivada', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId),
      flow = await publicStudyServices(userId),
      deviceToken = randomBytes(32).toString('base64url')
    const issued = await flow.service.create(flow.claims, {
      profileId,
      mode: 'code',
      durationDays: 7,
      label: 'Código anterior',
    })
    if (!('code' in issued) || !issued.code) throw new Error('Código ausente.')
    await flow.service.redeem({ code: issued.code, deviceToken, ip: '127.0.0.1' })
    const [original] = (await flow.service.list(flow.claims, profileId)).grants
    if (!original) throw new Error('Autorização original ausente.')
    const oldSession = await flow.service.enter({ deviceToken, profileId })
    await flow.service.update(flow.claims, original.id, { action: 'revoke' })
    const next = await flow.service.create(flow.claims, {
      profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Nova autorização',
    })
    if (!('grant' in next) || !next.grant) throw new Error('Autorização nova ausente.')
    const [active] = await current()
      .db.select()
      .from(studyGrants)
      .where(eq(studyGrants.id, next.grant.id))
    if (!active) throw new Error('Slot atual ausente.')
    // Frozen SQL contract of a62d79e8b saveGrant, exercised against the real expanded schema.
    const [legacyWrite] = await current()
      .db.insert(studyGrants)
      .values({
        id: randomUUID(),
        accountUserId: userId,
        profileId,
        deviceId: active.deviceId,
        label: 'Escritor anterior',
        expiresAt: active.expiresAt,
        createdAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [studyGrants.deviceId, studyGrants.profileId],
        set: {
          label: 'Escritor anterior',
          expiresAt: active.expiresAt,
          revokedAt: null,
          lastUsedAt: null,
        },
      })
      .returning()
    expect(legacyWrite?.id).toBe(next.grant.id)
    expect(
      await current().db.select().from(studyGrants).where(eq(studyGrants.profileId, profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(studyGrantHistory)
        .where(eq(studyGrantHistory.id, original.id)),
    ).toHaveLength(1)
    expect(await flow.issuer.verifyAccessToken(oldSession.tokens.accessToken)).toBeNull()
    expect(
      await rejectionOf(() =>
        flow.service.redeem({ code: issued.code ?? '', deviceToken, ip: '127.0.0.1' }),
      ),
    ).toBeInstanceOf(StudyAccessRequiredError)
    expect(
      await rejectionOf(() =>
        flow.service.update(flow.claims, original.id, { action: 'renew', durationDays: 7 }),
      ),
    ).toMatchObject({ code: 'STUDY_GRANT_CLOSED' })
    expect(await flow.service.enter({ deviceToken, profileId })).toHaveProperty('tokens')
  })

  test('estudo histórico faz rollback do arquivo e da sessão se a nova autorização falha', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['organize_activities']),
      principal = await publicStudyServices(home.principalId),
      second = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    const first = await principal.service.create(principal.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Autorização a preservar',
    })
    if (!('grant' in first) || !first.grant) throw new Error('Grant ausente.')
    const originalId = first.grant.id,
      session = await principal.service.enter({ deviceToken, profileId: home.profileId }),
      tag = `study_replace_${randomUUID().replaceAll('-', '')}`
    await current().sql.unsafe(
      `create function auth.${tag}() returns trigger language plpgsql as $$ begin if NEW.profile_id = '${home.profileId}'::uuid and NEW.id <> '${originalId}'::uuid then raise exception 'owned replacement failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      `create trigger ${tag} before insert on auth.study_grants for each row execute function auth.${tag}()`,
    )
    try {
      expect(
        await databaseError(() =>
          second.service.create(second.claims, {
            profileId: home.profileId,
            mode: 'current',
            deviceToken,
            durationDays: 7,
            label: 'Substituição que deve falhar',
          }),
        ),
      ).toBe('P0001')
      expect(await principal.issuer.verifyAccessToken(session.tokens.accessToken)).not.toBeNull()
      const [original] = await current()
        .db.select()
        .from(studyGrants)
        .where(eq(studyGrants.id, originalId))
      expect(original).toMatchObject({
        revokedAt: null,
        accountUserId: home.principalId,
        label: 'Autorização a preservar',
      })
      expect(
        await current()
          .db.select()
          .from(studyGrantHistory)
          .where(eq(studyGrantHistory.id, originalId)),
      ).toHaveLength(0)
    } finally {
      await current().sql.unsafe(`drop trigger ${tag} on auth.study_grants`)
      await current().sql.unsafe(`drop function auth.${tag}()`)
    }
  })

  test('estudo histórico conta retenção do vencimento original e não da data do arquivo', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    const first = await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Autorização já vencida',
    })
    if (!('grant' in first) || !first.grant) throw new Error('Grant ausente.')
    const originalId = first.grant.id,
      readAt = new Date(),
      endedAt = new Date(readAt.getTime() - 100 * 86400000)
    await current()
      .db.update(studyGrants)
      .set({ expiresAt: endedAt })
      .where(eq(studyGrants.id, originalId))
    await flow.service.update(flow.claims, originalId, { action: 'revoke' })
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Nova autorização vigente',
    })
    const [archived] = await current()
      .db.select()
      .from(studyGrantHistory)
      .where(eq(studyGrantHistory.id, originalId))
    expect(archived?.endedAt).toEqual(endedAt)
    expect(archived?.archivedAt.getTime()).toBeGreaterThanOrEqual(readAt.getTime())
    await new DrizzleStudyAccessRepository(current().db).deleteExpired(
      new Date(readAt.getTime() - 366 * 86400000),
      new Date(readAt.getTime() - 90 * 86400000),
    )
    expect(
      await current()
        .db.select()
        .from(studyGrantHistory)
        .where(eq(studyGrantHistory.id, originalId)),
    ).toHaveLength(0)
    expect(await flow.service.enter({ deviceToken, profileId: home.profileId })).toHaveProperty(
      'tokens',
    )
  })

  test('estudo familiar desfaz esquecimento de aparelho vazio se a sessão vence durante a validação final', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Aparelho vazio',
    })
    if (!flow.claims.sid) throw new Error('Sessão ausente.')
    const sessionId = flow.claims.sid,
      readAt = new Date()
    await current().db.delete(studyGrants).where(eq(studyGrants.profileId, home.profileId))
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(readAt.getTime() + 500) })
      .where(eq(refreshTokenFamilies.id, sessionId))
    let observedAt = readAt,
      audited = false,
      advanced = false
    const observedDb = observedDatabase((query) => {
      if (query.startsWith('insert into "auth"."audit_logs"')) audited = true
      if (audited && query.includes('from "auth"."refresh_token_families"')) {
        observedAt = new Date(readAt.getTime() + 1000)
        advanced = true
      }
    })
    const studies = new DrizzleStudyAccessRepository(observedDb, { clock: () => observedAt })
    expect(
      await rejectionOf(() =>
        studies.forgetAsParent({ userId: home.principalId, sessionId }, sha256Hex(deviceToken)),
      ),
    ).toMatchObject({ code: 'STUDY_AUTHORITY_UNAVAILABLE' })
    expect(advanced).toBe(true)
    expect(
      await new DrizzleStudyAccessRepository(current().db).getDevice(
        sha256Hex(deviceToken),
        readAt,
      ),
    ).not.toBeNull()
    expect(
      await current()
        .db.select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.actorId, home.principalId),
            eq(auditLogs.action, 'auth.study.device_forgotten'),
          ),
        ),
    ).toHaveLength(0)
  })

  test('estudo histórico permite a ordem SQL de exclusão do escritor anterior e recusa a credencial órfã', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId),
      studies = new DrizzleStudyAccessRepository(current().db),
      readAt = new Date(),
      deviceHash = sha256Hex(randomBytes(32).toString('base64url'))
    await studies.createGrant({
      accountUserId: userId,
      profileId,
      deviceHash,
      label: 'Escritor anterior',
      expiresAt: new Date(readAt.getTime() + 86400000),
      now: readAt,
    })
    await current().db.transaction(async (tx) => {
      // Frozen ordering of the pre-expansion user repository: adult before profile cleanup.
      await tx.delete(users).where(eq(users.id, userId))
      await tx.delete(profiles).where(eq(profiles.id, profileId))
    })
    expect(await studies.getDevice(deviceHash, new Date())).toBeNull()
    expect(await studies.recognizedProfiles(deviceHash, new Date())).toEqual([])
    expect(
      await current().db.select().from(studyGrants).where(eq(studyGrants.profileId, profileId)),
    ).toHaveLength(0)
  })

  test('estudo familiar suspende o estudo na recuperação sem retirar a autoridade parental de regularização', async () => {
    const home = await household(),
      flow = await publicStudyServices(home.principalId),
      deviceToken = randomBytes(32).toString('base64url')
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Antes da recuperação',
    })
    const entered = await flow.service.enter({ deviceToken, profileId: home.profileId })
    await current()
      .db.update(profiles)
      .set({ familyId: null, custodyKind: 'recovery_pending', recoveryCaseId: randomUUID() })
      .where(eq(profiles.id, home.profileId))
    expect(
      await repository.authorizeGuardian(
        home.principalId,
        home.profileId,
        'manage_consents',
        new Date(),
        false,
      ),
    ).not.toBeNull()
    expect(await flow.issuer.verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect((await flow.service.recognize(deviceToken)).profiles).toEqual([])
    for (const mode of ['code', 'current'] as const)
      expect(
        await rejectionOf(() =>
          flow.service.create(flow.claims, {
            profileId: home.profileId,
            mode,
            deviceToken,
            durationDays: 7,
            label: 'Estudo que deve aguardar',
          }),
        ),
      ).toBeInstanceOf(StudyAccessRequiredError)
    expect(
      await rejectionOf(() => flow.service.enter({ deviceToken, profileId: home.profileId })),
    ).toBeInstanceOf(StudyAccessRequiredError)
  })

  test.each([
    'me',
    'refresh',
    'select',
  ] as const)('sessão legada não mantém acesso por propriedade financeira após retirada da guarda: %s', async (action) => {
    const principalId = await newUser(),
      profileId = await legacyProfile(principalId),
      flow = await publicStudyServices(principalId)
    const selected = await flow.legacySelect.execute({ accountUserId: principalId, profileId })
    const claims = await flow.issuer.verifyAccessToken(selected.tokens.accessToken)
    if (!claims) throw new Error('Sessão legada ausente.')
    expect(await flow.ownProfile.execute(claims)).toMatchObject({ id: profileId })
    const family = await repository.preserveLegacyOwner(principalId, profileId, now)
    if (!family) throw new Error('Família ausente.')
    const delegate = await companion(profileId, ['organize_activities'])
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: new Date(), authorizationVersion: 2 })
      .where(
        and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, principalId)),
      )
    if (action === 'me') expect(await flow.ownProfile.execute(claims)).toBeNull()
    if (action === 'refresh')
      expect(
        await rejectionOf(() =>
          flow.refresh.execute({ refreshToken: selected.tokens.refreshToken }),
        ),
      ).toMatchObject({ code: 'INVALID_REFRESH_TOKEN' })
    if (action === 'select')
      expect(
        await rejectionOf(() =>
          flow.legacySelect.execute({ accountUserId: principalId, profileId }),
        ),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    const second = await publicStudyServices(delegate.userId),
      deviceToken = randomBytes(32).toString('base64url')
    await second.service.create(second.claims, {
      profileId,
      mode: 'current',
      deviceToken,
      durationDays: 7,
      label: 'Acesso pelo responsável que continua',
    })
    expect(await second.service.enter({ deviceToken, profileId })).toHaveProperty('tokens')
    const [profile] = await current().db.select().from(profiles).where(eq(profiles.id, profileId))
    expect(profile?.accountUserId).toBe(principalId)
    expect(profile?.familyId).toBe(family.id)
  })

  test('diretório parental não reutiliza o ator depois de revogar sua sessão', async () => {
    const home = await household(),
      delegate = await companion(home.profileId, ['read_progress']),
      parent = await parentSession(delegate.userId),
      service = new GuardianService(repository, () => now)
    const resolved = await service.resolveParentSession(delegate.userId, parent.sessionId)
    expect((await service.listGuardedProfiles(resolved.actor)).profiles).toHaveLength(1)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, parent.sessionId))
    expect(await rejectionOf(() => service.listGuardedProfiles(resolved.actor))).toBeInstanceOf(
      UnauthorizedError,
    )
  })

  async function directoryActor(userId: string): Promise<VerifiedActor> {
    const parent = await parentSession(userId)
    return { ...actor(userId), sessionId: parent.sessionId }
  }

  test.each([
    'proof',
    'guardian',
    'session',
    'window',
  ] as const)('diretório parental conserva o prazo %s até devolver nomes e cursor', async (kind) => {
    const home = await household(),
      parent = await parentSession(home.principalId),
      deadline = new Date(now.getTime() + 500)
    if (kind === 'proof') {
      const [guardian] = await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, home.principalId),
          ),
        )
      if (!guardian) throw new Error('Guarda ausente.')
      await current()
        .db.update(guardianAuthorities)
        .set({ expiresAt: deadline })
        .where(eq(guardianAuthorities.id, guardian.authorityDecisionRef))
    }
    if (kind === 'guardian')
      await current()
        .db.update(profileGuardians)
        .set({ endsAt: deadline })
        .where(
          and(
            eq(profileGuardians.profileId, home.profileId),
            eq(profileGuardians.userId, home.principalId),
          ),
        )
    if (kind === 'session')
      await current()
        .db.update(refreshTokenFamilies)
        .set({ expiresAt: deadline })
        .where(eq(refreshTokenFamilies.id, parent.sessionId))
    let observed = false
    const observedDb = observedDatabase((query) => {
        if (query.includes('from "auth"."profile_guardians"')) observed = true
      }),
      finish = new Date(now.getTime() + (kind === 'window' ? 2001 : 1000))
    const bounded = new DrizzleFamilyRepository(observedDb, randomUUID, () => finish),
      service = new GuardianService(bounded, () => now),
      resolved = await service.resolveParentSession(home.principalId, parent.sessionId)
    expect(await rejectionOf(() => service.listGuardedProfiles(resolved.actor))).toMatchObject({
      code: 'FAMILY_AUTHORITY_UNAVAILABLE',
    })
    expect(observed).toBe(true)
  })

  test('diretório parental aceita leitura concluída antes de todos os prazos', async () => {
    const home = await household(),
      parent = await parentSession(home.principalId),
      bounded = new DrizzleFamilyRepository(
        current().db,
        randomUUID,
        () => new Date(now.getTime() + 1000),
      ),
      service = new GuardianService(bounded, () => now),
      resolved = await service.resolveParentSession(home.principalId, parent.sessionId)
    expect((await service.listGuardedProfiles(resolved.actor)).profiles).toEqual([
      expect.objectContaining({ profileId: home.profileId }),
    ])
  })

  async function companion(
    profileId: string,
    permissions: ProfileGuardianPermission[] = ['read_progress'],
    existingUserId?: string,
  ) {
    const userId = existingUserId ?? (await newUser())
    const [principal] = await current()
      .db.select()
      .from(profileGuardians)
      .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.role, 'principal')))
    if (!principal) throw new Error('Principal ausente na fixture.')
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
    if (!recipient) throw new Error('Destinatário ausente na fixture.')
    const service = invitationService()
    const issued = await service.issue(
      actor(principal.userId),
      {
        profileId,
        recipientEmail: recipient.email,
        permissions,
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('A fixture exige a primeira emissão do convite.')
    await service.accept(actor(userId), issued.delivery.token, randomUUID(), true)
    const authorityId = issued.invitationId
    return { userId, authorityId }
  }

  function actor(userId: string): VerifiedActor {
    return {
      actorId: userId,
      sessionId: parentSessions.get(userId) ?? randomUUID(),
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    }
  }

  async function parentSession(
    userId: string,
    authenticatedAt = Math.floor(now.getTime() / 1000),
    at = now,
  ) {
    // Sessão regular própria do responsável: família sem contexto, refresh vivo e a hora do login.
    const sessionId = randomUUID()
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId,
        authenticatedAt: new Date(authenticatedAt * 1000),
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
        updatedAt: at,
      })
    await current()
      .db.insert(refreshTokens)
      .values({
        id: randomUUID(),
        userId,
        familyId: sessionId,
        tokenHash: sha256Hex(randomUUID()),
        expiresAt: new Date(at.getTime() + 3_600_000),
        createdAt: at,
      })
    return {
      sessionId,
      headers: {
        'x-internal-token': 'family-http-test-internal-token',
        'x-auth-user-id': userId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: sessionId,
        [REGULAR_SESSION_AUTH_TIME_HEADER]: String(authenticatedAt),
        'content-type': 'application/json',
      },
    }
  }

  function httpApp() {
    const logger = createLogger({ level: 'error' })
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        guardiansRoutes({
          service: new GuardianService(repository, () => now),
          internalToken: 'family-http-test-internal-token',
        }),
      )
  }

  function invitationService(at = now) {
    return new GuardianInvitationService(
      new DrizzleGuardianInvitationRepository(current().db, randomUUID, () => at),
      () => at,
      randomUUID,
    )
  }

  async function invitationFixture() {
    const home = await household()
    const recipientId = await newUser()
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, recipientId))
    if (!recipient) throw new Error('Destinatário ausente.')
    const permissions: ('read_progress' | 'manage_consents')[] = [
      'read_progress',
      'manage_consents',
    ]
    const command = {
      profileId: home.profileId,
      recipientEmail: ` ${recipient.email.toUpperCase()} `,
      permissions,
      requestId: randomUUID(),
      replaces: null,
    }
    const service = invitationService()
    const issued = await service.issue(actor(home.principalId), command, true)
    if (!issued.delivery) throw new Error('Primeira emissão deveria entregar o segredo uma vez.')
    return { ...home, recipientId, command, service, issued, token: issued.delivery.token }
  }

  async function invitationChainFixture() {
    const f = await invitationFixture()
    await f.service.accept(actor(f.recipientId), f.token, randomUUID(), true)
    const [root] = await current()
      .db.select({ authorityId: profileGuardians.authorityDecisionRef })
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.principalId),
        ),
      )
    if (!root) throw new Error('Prova de origem ausente na fixture.')
    // Estado sintético de transferência já concluída: exercita a leitura nominal em profundidade.
    // Não simula o consentimento ou a operação pública de saída dos responsáveis.
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.principalId),
        ),
      )
    await current()
      .db.update(profileGuardians)
      .set({ role: 'principal' })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.recipientId),
        ),
      )
    const successorId = await newUser()
    const [successor] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, successorId))
    if (!successor) throw new Error('Destinatário seguinte ausente.')
    const invitation = await f.service.issue(
      actor(f.recipientId),
      {
        ...f.command,
        recipientEmail: successor.email,
        requestId: randomUUID(),
      },
      true,
    )
    if (!invitation.delivery) throw new Error('Segredo de teste ausente.')
    await f.service.accept(actor(successorId), invitation.delivery.token, randomUUID(), true)
    return {
      ...f,
      successorId,
      rootAuthorityId: root.authorityId,
      successorAuthorityId: invitation.invitationId,
    }
  }

  test('cadeia nominal: saída do vínculo preserva o sucessor, mas revogar a prova de origem o impede', async () => {
    const f = await invitationChainFixture()
    expect(
      await repository.authorizeGuardian(f.successorId, f.profileId, 'manage_consents', now, false),
    ).not.toBeNull()
    await current()
      .db.update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(eq(guardianAuthorities.id, f.rootAuthorityId))
    expect(
      await repository.authorizeGuardian(f.successorId, f.profileId, 'manage_consents', now, false),
    ).toBeNull()
    expect(
      await repository.authorizeGuardian(f.recipientId, f.profileId, 'manage_consents', now, false),
    ).toBeNull()
  })

  test('cadeia nominal: origem vencida não sobrevive no segundo convite', async () => {
    const f = await invitationChainFixture()
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 1) })
      .where(eq(guardianAuthorities.id, f.rootAuthorityId))
    expect(
      await repository.authorizeGuardian(
        f.successorId,
        f.profileId,
        'read_progress',
        new Date(now.getTime() + 2),
        false,
      ),
    ).toBeNull()
  })

  test('cadeia nominal: a validade da resposta termina no primeiro vencimento da origem', async () => {
    const f = await invitationChainFixture(),
      until = new Date(now.getTime() + 500)
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: until })
      .where(eq(guardianAuthorities.id, f.rootAuthorityId))
    const answer = await readGuardianAuthority(
      current().db,
      f.successorId,
      f.profileId,
      'read_progress',
      now,
      false,
    )
    expect(answer?.guardian.userId).toBe(f.successorId)
    expect(answer?.validUntil).toEqual(until)
    const batch = await readGuardianAuthorities(
      current().db,
      f.successorId,
      [f.profileId, randomUUID()],
      'read_progress',
      now,
      false,
    )
    expect(batch.size).toBe(1)
    expect(batch.get(f.profileId) ?? null).toEqual(answer)
    const unrelated = await household()
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 1) })
      .where(eq(guardianAuthorities.profileId, unrelated.profileId))
    const [singleTable] = await current()
      .db.select({ deadline: guardianAuthorityDeadline() })
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.id, f.successorAuthorityId))
    expect(singleTable?.deadline).toEqual(until)
  })

  test('cadeia nominal: permissão fora do aceite é recusada sem alterar a prova', async () => {
    const f = await invitationChainFixture()
    await current()
      .db.update(profileGuardians)
      .set({ permissions: ['read_progress', 'manage_consents', 'organize_activities'] })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.successorId),
        ),
      )
    expect(
      await repository.authorizeGuardian(
        f.successorId,
        f.profileId,
        'organize_activities',
        now,
        false,
      ),
    ).toBeNull()
  })

  test('cadeia nominal: ciclo é recusado sem percorrer consultas ilimitadas', async () => {
    const f = await invitationChainFixture()
    expect(
      await repository.authorizeGuardian(f.successorId, f.profileId, 'read_progress', now, false),
    ).not.toBeNull()
    await current()
      .db.update(guardianAuthorities)
      .set({ parentAuthorityId: f.successorAuthorityId })
      .where(eq(guardianAuthorities.id, f.issued.invitationId))
    expect(
      await repository.authorizeGuardian(f.successorId, f.profileId, 'read_progress', now, false),
    ).toBeNull()
  })

  test('cadeia nominal: o oitavo convite vale, mas não pode criar uma nona geração', async () => {
    const f = await invitationChainFixture()
    let principalId = f.recipientId,
      leafId = f.successorId
    for (let depth = 3; depth <= 9; depth++) {
      // Transferência técnica sintética; esta prova é da cadeia, não da operação de saída.
      await current()
        .db.update(profileGuardians)
        .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
        .where(
          and(
            eq(profileGuardians.profileId, f.profileId),
            eq(profileGuardians.userId, principalId),
          ),
        )
      await current()
        .db.update(profileGuardians)
        .set({ role: 'principal' })
        .where(
          and(eq(profileGuardians.profileId, f.profileId), eq(profileGuardians.userId, leafId)),
        )
      const nextId = await newUser()
      const [next] = await current()
        .db.select({ email: users.email })
        .from(users)
        .where(eq(users.id, nextId))
      if (!next) throw new Error('Próxima pessoa ausente.')
      const command = { ...f.command, recipientEmail: next.email, requestId: randomUUID() }
      expect(
        await repository.authorizeGuardian(leafId, f.profileId, 'read_progress', now, false),
      ).not.toBeNull()
      if (depth === 9) {
        expect(
          await rejectionOf(() => f.service.issue(actor(leafId), command, true)),
        ).toBeInstanceOf(ForbiddenError)
        break
      }
      const issued = await f.service.issue(actor(leafId), command, true)
      if (!issued.delivery) throw new Error('Segredo seguinte ausente.')
      await f.service.accept(actor(nextId), issued.delivery.token, randomUUID(), true)
      principalId = leafId
      leafId = nextId
    }
  })

  test('caso excepcional exige prova da mesma pessoa e separa preparação, revisão e aceite no SQL', async () => {
    const f = await governanceFixture(),
      staffId = await newUser(),
      target = await governanceGuardian(f.profileId, f.recipientId),
      other = await governanceGuardian(f.profileId, f.principalId)
    const pending: typeof guardianReviewCases.$inferInsert = {
      id: randomUUID(),
      profileId: f.profileId,
      profileLabel: 'Perfil de teste de DDL',
      targetUserId: f.recipientId,
      reason: 'dispute',
      operation: 'end_guardianship',
      origin: 'guardian_dispute',
      openedByUserId: f.principalId,
      openedBySessionId: actor(f.principalId).sessionId,
      requesterAuthorityRef: other.authorityDecisionRef,
      requesterGuardianVersion: other.authorizationVersion,
      requestHash: sha256Hex(randomUUID()),
      subjectHash: sha256Hex(randomUUID()),
      targetGuardianVersion: target.authorizationVersion,
      targetAuthorityRef: target.authorityDecisionRef,
      proposedPermissions: [],
      state: 'pending_review',
      createdAt: now,
      expiresAt: new Date(now.getTime() + 7 * 86_400_000),
    }
    await current().db.insert(guardianReviewCases).values(pending)
    const review = {
      reviewedByUserId: staffId,
      reviewedBySessionId: actor(staffId).sessionId,
      reviewedAt: now,
      inspectionHash: sha256Hex(randomUUID()),
      reviewRequestId: randomUUID(),
      reviewHash: sha256Hex(randomUUID()),
      reviewDecision: 'decline' as const,
    }
    const invalid: Partial<typeof guardianReviewCases.$inferInsert>[] = [
      { profileLabel: ' ' },
      { profileLabel: 'x'.repeat(241) },
      {
        state: 'approved',
        completedAt: now,
        resultGuardianVersion: 2,
        resultAuthorityRef: target.authorityDecisionRef,
      },
      { state: 'declined', ...review, reviewDecision: null, completedAt: now },
      { state: 'declined', ...review, reviewedBySessionId: null, completedAt: now },
      { state: 'declined', ...review, reviewedByUserId: f.recipientId, completedAt: now },
      { state: 'awaiting_acceptance', ...review, reviewDecision: 'approve' },
      { origin: 'self_recovery' },
      { proposedPermissions: ['manage_consents'] },
      { expiresAt: new Date(now.getTime() + 8 * 86_400_000) },
      {
        effects: [
          {
            userId: f.recipientId,
            authorityRef: target.authorityDecisionRef,
            guardianVersion: 2,
            endedAt: now.toISOString(),
          },
        ],
      },
      {
        state: 'approved',
        ...review,
        reviewDecision: 'approve',
        operation: 'recognize_guardianship',
        origin: 'staff',
        openedByUserId: staffId,
        proposedPermissions: ['read_progress'],
        completedAt: now,
        resultGuardianVersion: 2,
        resultAuthorityRef: target.authorityDecisionRef,
      },
    ]
    for (const change of invalid)
      expect(
        await databaseError(() =>
          current()
            .db.update(guardianReviewCases)
            .set(change)
            .where(eq(guardianReviewCases.id, pending.id)),
        ),
      ).toBe('23514')
    expect(
      await databaseError(() =>
        current()
          .db.update(guardianReviewCases)
          .set({ targetAuthorityRef: other.authorityDecisionRef })
          .where(eq(guardianReviewCases.id, pending.id)),
      ),
    ).toBe('23503')
    const [unchanged] = await current()
      .db.select()
      .from(guardianReviewCases)
      .where(eq(guardianReviewCases.id, pending.id))
    expect(unchanged?.state).toBe('pending_review')
    await current()
      .db.update(guardianReviewCases)
      .set({ ...review, state: 'declined', completedAt: now })
      .where(eq(guardianReviewCases.id, pending.id))
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    expect((await governanceGuardian(f.profileId, f.principalId)).state).toBe('active')
  })

  function governanceService(db = current().db, clock: () => Date = () => now) {
    return new GuardianGovernanceService(new DrizzleGuardianGovernanceRepository(db, clock))
  }

  function reviewService(db = current().db, clock: () => Date = () => now) {
    return new GuardianReviewService(new DrizzleGuardianReviewRepository(db, clock))
  }
  async function reviewFixture() {
    const home = await governanceFixture(),
      staffId = await newUser()
    await current()
      .db.update(users)
      .set({ role: 'admin', passwordSetAt: now })
      .where(eq(users.id, staffId))
    return { ...home, staffId, reviews: reviewService() }
  }
  async function reviewDecision(f: Awaited<ReturnType<typeof reviewFixture>>, caseId: string) {
    const inspection = await f.reviews.inspect(actor(f.staffId), caseId, true)
    return {
      caseId,
      expectedVersion: inspection.receipt.version,
      inspectionHash: inspection.inspectionHash,
      decision: 'approve' as const,
      reviewConfirmed: true as const,
      requestId: randomUUID(),
    }
  }

  test('busca nominal da revisão é literal, paginada e exclusiva da equipe atual, sem perfil com conflito pessoal', async () => {
    const f = await reviewFixture(),
      unrelated = await household(),
      suffix = randomUUID().slice(0, 8),
      name = `Revisão %_${suffix}`,
      candidateId = await newUser()
    await current().db.update(profiles).set({ name }).where(eq(profiles.id, f.profileId))
    await current()
      .db.update(profiles)
      .set({ name: `Revisão XX${suffix}` })
      .where(eq(profiles.id, unrelated.profileId))
    await current()
      .db.update(users)
      .set({ firstName: `Pessoa ${suffix}`, lastName: 'Revisão' })
      .where(eq(users.id, candidateId))
    const profilePage = await f.reviews.lookup(actor(f.staffId), {
      kind: 'profile',
      q: `%_${suffix}`,
      limit: 1,
    })
    expect(profilePage.items.map((row) => row.id)).toEqual([f.profileId])
    expect(profilePage.nextCursor).toBeNull()
    const people = await f.reviews.lookup(actor(f.staffId), {
      kind: 'person',
      q: `Pessoa ${suffix}`,
    })
    expect(people.items.map((row) => row.id)).toEqual([candidateId])
    expect(
      await rejectionOf(() =>
        f.reviews.lookup(actor(f.principalId), { kind: 'profile', q: suffix }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(users)
      .set({ role: 'admin', passwordSetAt: now })
      .where(eq(users.id, f.principalId))
    const personal = await f.reviews.lookup(actor(f.principalId), { kind: 'profile', q: suffix })
    expect(personal.items.map((row) => row.id)).toEqual([unrelated.profileId])
    await current().db.update(profiles).set({ name: 'Lu' }).where(eq(profiles.id, f.profileId))
    await current()
      .db.update(profiles)
      .set({ name: 'Luz' })
      .where(eq(profiles.id, unrelated.profileId))
    const short = await f.reviews.lookup(actor(f.staffId), { kind: 'profile', q: 'Lu' })
    expect(short.items.map((row) => row.id)).toEqual([f.profileId])
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.staffId))
    expect(
      await rejectionOf(() => f.reviews.lookup(actor(f.staffId), { kind: 'person', q: suffix })),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('prévia factual entrega a versão do vínculo sem criar caso, guarda ou capacidade e repete as cercas da sessão', async () => {
    const f = await reviewFixture(),
      candidateId = await newUser(),
      query = { profileId: f.profileId, targetUserId: candidateId },
      before = await current().db.select().from(guardianReviewCases)
    expect(await f.reviews.preview(actor(f.staffId), query, true)).toMatchObject({
      ...query,
      expectedGuardianVersion: null,
      targetActive: true,
      currentGuardian: false,
      hasConfirmedAuthority: false,
      permissions: [],
    })
    expect(
      await f.reviews.preview(actor(f.staffId), { ...query, targetUserId: f.recipientId }, true),
    ).toMatchObject({
      expectedGuardianVersion: 1,
      targetActive: true,
      currentGuardian: true,
      hasConfirmedAuthority: true,
    })
    expect(await current().db.select().from(guardianReviewCases)).toEqual(before)
    await current()
      .db.update(users)
      .set({ firstName: '', lastName: '' })
      .where(eq(users.id, candidateId))
    const [candidate] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, candidateId))
    if (!candidate) throw new Error('Conta da prova ausente')
    expect(await f.reviews.preview(actor(f.staffId), query, true)).toMatchObject({
      targetLabel: 'Conta sem nome informado',
    })
    expect(
      (await f.reviews.lookup(actor(f.staffId), { kind: 'person', q: candidate.email })).items,
    ).toMatchObject([{ id: candidateId, label: 'Conta sem nome informado', hint: candidate.email }])
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, f.profileId),
            eq(profileGuardians.userId, candidateId),
          ),
        ),
    ).toHaveLength(0)
    expect(
      await rejectionOf(() => f.reviews.preview(actor(f.staffId), query, false)),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    expect(
      await rejectionOf(() =>
        f.reviews.preview(actor(f.staffId), { ...query, targetUserId: f.staffId }, true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(users)
      .set({ role: 'admin', passwordSetAt: now })
      .where(eq(users.id, f.principalId))
    expect(
      await rejectionOf(() => f.reviews.preview(actor(f.principalId), query, true)),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, actor(f.staffId).sessionId))
    expect(
      await rejectionOf(() => f.reviews.preview(actor(f.staffId), query, true)),
    ).toBeInstanceOf(UnauthorizedError)
  })

  test('disputa real: preparar não retira guarda; só equipe atual sem conflito decide e o replay não troca a decisão', async () => {
    const f = await reviewFixture(),
      study = await openStudySession(f.recipientId, f.profileId)
    const command = {
      profileId: f.profileId,
      targetUserId: f.recipientId,
      operation: 'end_guardianship',
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    }
    const pending = await f.reviews.dispute(actor(f.principalId), command, true)
    expect(pending.state).toBe('pending_review')
    expect(await f.reviews.dispute(actor(f.principalId), command, true)).toEqual(pending)
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    expect(
      await rejectionOf(() => f.reviews.inspect(actor(f.principalId), pending.caseId, true)),
    ).toBeInstanceOf(ForbiddenError)
    expect(await rejectionOf(() => f.reviews.queue(actor(f.principalId), {}))).toBeInstanceOf(
      ForbiddenError,
    )
    const outsider = await newUser()
    expect(await rejectionOf(() => f.reviews.own(actor(outsider), pending.caseId))).toBeInstanceOf(
      ProfileNotFoundError,
    )
    const page = await f.reviews.queue(actor(f.staffId), {})
    expect(page.cases.some(({ receipt }) => receipt.caseId === pending.caseId)).toBe(true)
    const decision = await reviewDecision(f, pending.caseId)
    const result = await f.reviews.decide(actor(f.staffId), decision, true)
    expect(result).toMatchObject({ state: 'approved', resultGuardianVersion: 2 })
    expect(await f.reviews.decide(actor(f.staffId), decision, true)).toEqual(result)
    expect(
      await rejectionOf(() =>
        f.reviews.decide(actor(f.staffId), { ...decision, decision: 'decline' }, true),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect(await governanceGuardian(f.profileId, f.recipientId)).toMatchObject({
      state: 'revoked',
      authorizationVersion: 2,
    })
    expect((await governanceGuardian(f.profileId, f.principalId)).state).toBe('active')
    const [session] = await current()
      .db.select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, study.claim.sessionId))
    expect(session?.revokedAt?.toISOString() === result.completedAt).toBe(true)
    const own = await f.reviews.own(actor(f.recipientId), pending.caseId)
    for (const secret of [
      'openedBySessionId',
      'reviewedByUserId',
      'inspectionHash',
      'subjectHash',
      'requesterAuthorityRef',
    ])
      expect(JSON.stringify(own)).not.toContain(secret)
    expect(own.canAccept).toBe(false)
  })

  test('reconhecimento exige aceite nominal e prova durável da revisão, sem veto por desligamento posterior do operador', async () => {
    const f = await reviewFixture(),
      candidateId = await newUser()
    const pending = await f.reviews.prepare(
      actor(f.staffId),
      {
        profileId: f.profileId,
        targetUserId: candidateId,
        reason: 'recovery',
        operation: 'recognize_guardianship',
        expectedGuardianVersion: null,
        permissions: ['read_progress', 'manage_consents', 'organize_activities'],
        requestId: randomUUID(),
      },
      true,
    )
    expect((await f.reviews.own(actor(candidateId), pending.caseId)).receipt.profileLabel).toBe(
      'Responsabilidade em análise',
    )
    expect(await rejectionOf(() => f.reviews.own(actor(f.staffId), pending.caseId))).toBeInstanceOf(
      ProfileNotFoundError,
    )
    expect(
      (await f.reviews.ownPage(actor(f.staffId), {})).cases.some(
        ({ receipt }) => receipt.caseId === pending.caseId,
      ),
    ).toBe(false)
    const inbox = await f.reviews.ownPage(actor(candidateId), {})
    expect(
      inbox.cases.find(({ receipt }) => receipt.caseId === pending.caseId)?.receipt.profileLabel,
    ).toBe('Responsabilidade em análise')
    expect(
      (await f.reviews.ownPage(actor(f.principalId), {})).cases.some(
        ({ receipt }) => receipt.caseId === pending.caseId,
      ),
    ).toBe(false)
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, f.profileId),
            eq(profileGuardians.userId, candidateId),
          ),
        ),
    ).toHaveLength(0)
    const decision = await reviewDecision(f, pending.caseId)
    const reviewed = await f.reviews.decide(actor(f.staffId), decision, true)
    expect(reviewed.state).toBe('awaiting_acceptance')
    expect(reviewed.profileLabel).toBe('Criança Teste')
    await current()
      .db.update(profiles)
      .set({ name: 'Nome alterado depois da revisão' })
      .where(eq(profiles.id, f.profileId))
    expect((await f.reviews.own(actor(candidateId), pending.caseId)).receipt.profileLabel).toBe(
      'Criança Teste',
    )
    expect(
      await repository.authorizeGuardian(candidateId, f.profileId, 'read_progress', now, false),
    ).toBeNull()
    const accept = {
      caseId: pending.caseId,
      expectedVersion: reviewed.version,
      requestId: randomUUID(),
    }
    expect(
      await rejectionOf(() => f.reviews.accept(actor(f.principalId), accept, true)),
    ).toBeInstanceOf(ProfileNotFoundError)
    expect((await f.reviews.own(actor(candidateId), pending.caseId)).canAccept).toBe(true)
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.staffId))
    const accepted = await f.reviews.accept(actor(candidateId), accept, true)
    expect(accepted).toMatchObject({ state: 'approved', version: 3, resultGuardianVersion: 1 })
    expect(await f.reviews.accept(actor(candidateId), accept, true)).toEqual(accepted)
    const guardian = await governanceGuardian(f.profileId, candidateId)
    expect(guardian).toMatchObject({ activationBasis: 'verified_transfer', role: 'companion' })
    const directory = await new GuardianService(repository, () => now).listGuardedProfiles(
      actor(candidateId),
    )
    expect(directory.profiles.some((profile) => profile.profileId === f.profileId)).toBe(true)
    expect(
      await current().db.select().from(familyMembers).where(eq(familyMembers.userId, candidateId)),
    ).toHaveLength(0)
    const [proof] = await current()
      .db.select()
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.id, guardian.authorityDecisionRef))
    expect(proof).toMatchObject({
      method: 'manual_review',
      policyVersion: 'guardian-review-v1',
      evidenceRef: pending.caseId,
      verifiedBy: f.staffId,
    })
    const nextId = await newUser()
    const [next] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, nextId))
    if (!next) throw new Error('Conta sintética seguinte ausente.')
    const invitation = await invitationService().issue(
      actor(candidateId),
      {
        profileId: f.profileId,
        recipientEmail: next.email,
        permissions: ['read_progress'],
        replaces: null,
        requestId: randomUUID(),
      },
      true,
    )
    if (!invitation.delivery) throw new Error('Convite nominal de teste ausente.')
    await invitationService().accept(actor(nextId), invitation.delivery.token, randomUUID(), true)
    expect(
      await repository.authorizeGuardian(nextId, f.profileId, 'read_progress', now, false),
    ).not.toBeNull()
    await current()
      .db.update(guardianAuthorities)
      .set({ evidenceRef: randomUUID() })
      .where(eq(guardianAuthorities.id, guardian.authorityDecisionRef))
    for (const userId of [candidateId, nextId])
      expect(
        await repository.authorizeGuardian(userId, f.profileId, 'read_progress', now, false),
      ).toBeNull()
    await current()
      .db.update(guardianAuthorities)
      .set({ evidenceRef: pending.caseId })
      .where(eq(guardianAuthorities.id, guardian.authorityDecisionRef))
    expect(
      await repository.authorizeGuardian(candidateId, f.profileId, 'read_progress', now, false),
    ).not.toBeNull()
    const later = new Date(now.getTime() + 8 * 86_400_000)
    expect(
      await new DrizzleFamilyRepository(current().db, randomUUID, () => later).authorizeGuardian(
        candidateId,
        f.profileId,
        'read_progress',
        later,
        false,
      ),
    ).not.toBeNull()
    await f.governance.leave(
      actor(candidateId),
      { profileId: f.profileId, expectedGuardianVersion: 1, requestId: randomUUID() },
      true,
    )
    expect(
      await rejectionOf(() => f.reviews.accept(actor(candidateId), accept, true)),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect((await governanceGuardian(f.profileId, candidateId)).state).toBe('revoked')
  })

  test('invalidação excepcional alcança descendentes depois da saída da origem, conserva o término histórico e não muda financeiro', async () => {
    const f = await reviewFixture(),
      thirdId = await newUser()
    const [third] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, thirdId))
    if (!third) throw new Error('Terceira conta de teste ausente.')
    const invitation = await invitationService().issue(
      actor(f.recipientId),
      {
        profileId: f.profileId,
        recipientEmail: third.email,
        permissions: ['organize_activities'],
        replaces: null,
        requestId: randomUUID(),
      },
      true,
    )
    if (!invitation.delivery) throw new Error('Convite de teste ausente.')
    await invitationService().accept(actor(thirdId), invitation.delivery.token, randomUUID(), true)
    const opened = [
      await openStudySession(f.recipientId, f.profileId),
      await openStudySession(thirdId, f.profileId),
    ]
    await f.governance.leave(
      actor(f.principalId),
      { profileId: f.profileId, expectedGuardianVersion: 1, requestId: randomUUID() },
      true,
    )
    const before = await governanceGuardian(f.profileId, f.principalId)
    const [profileBefore] = await current()
      .db.select()
      .from(profiles)
      .where(eq(profiles.id, f.profileId))
    const [familyBefore] = await current()
      .db.select()
      .from(familyAccounts)
      .where(eq(familyAccounts.id, f.family.id))
    const later = new Date(now.getTime() + 1000),
      service = reviewService(current().db, () => later)
    const pending = await service.prepare(
      actor(f.staffId),
      {
        profileId: f.profileId,
        targetUserId: f.principalId,
        reason: 'dispute',
        operation: 'invalidate_authority',
        expectedGuardianVersion: 2,
        permissions: [],
        requestId: randomUUID(),
      },
      true,
    )
    const inspection = await service.inspect(actor(f.staffId), pending.caseId, true)
    const command = {
      caseId: pending.caseId,
      expectedVersion: 1,
      inspectionHash: inspection.inspectionHash,
      decision: 'approve',
      reviewConfirmed: true,
      requestId: randomUUID(),
    }
    const completed = await service.decide(actor(f.staffId), command, true)
    expect(completed).toMatchObject({ state: 'approved', resultGuardianVersion: 3 })
    expect(await service.decide(actor(f.staffId), command, true)).toEqual(completed)
    expect((await governanceGuardian(f.profileId, f.principalId)).endsAt).toEqual(before.endsAt)
    for (const userId of [f.principalId, f.recipientId, thirdId]) {
      expect((await governanceGuardian(f.profileId, userId)).state).toBe('revoked')
      expect(
        await repository.authorizeGuardian(userId, f.profileId, 'organize_activities', now, false),
      ).toBeNull()
    }
    for (const study of opened) {
      const [session] = await current()
        .db.select()
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.id, study.claim.sessionId))
      expect(session?.revokedAt).toEqual(later)
    }
    const [profileAfter] = await current()
      .db.select()
      .from(profiles)
      .where(eq(profiles.id, f.profileId))
    const [familyAfter] = await current()
      .db.select()
      .from(familyAccounts)
      .where(eq(familyAccounts.id, f.family.id))
    expect(profileAfter).toEqual(profileBefore)
    expect(familyAfter).toEqual(familyBefore)
  })

  test('recuperação própria conserva as permissões históricas e não aceita outro destinatário', async () => {
    const f = await reviewFixture()
    await f.governance.leave(
      actor(f.recipientId),
      { profileId: f.profileId, expectedGuardianVersion: 1, requestId: randomUUID() },
      true,
    )
    const command = { profileId: f.profileId, expectedGuardianVersion: 2, requestId: randomUUID() }
    expect(
      await rejectionOf(() =>
        f.reviews.recover(actor(f.recipientId), { ...command, targetUserId: f.principalId }, true),
      ),
    ).toBeInstanceOf(z.ZodError)
    const pending = await f.reviews.recover(actor(f.recipientId), command, true)
    expect([...pending.permissions].sort()).toEqual([...f.permissions].sort())
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('revoked')
    const reviewed = await f.reviews.decide(
      actor(f.staffId),
      await reviewDecision(f, pending.caseId),
      true,
    )
    await f.reviews.accept(
      actor(f.recipientId),
      { caseId: pending.caseId, expectedVersion: reviewed.version, requestId: randomUUID() },
      true,
    )
    expect(await governanceGuardian(f.profileId, f.recipientId)).toMatchObject({
      state: 'active',
      authorizationVersion: 3,
    })
  })

  test('revisão excepcional reconfere papel, SID, conflito e fatos exibidos, sem aceitar maioridade ou nascimento desconhecido', async () => {
    const f = await reviewFixture()
    const pending = await f.reviews.dispute(
      actor(f.principalId),
      {
        profileId: f.profileId,
        targetUserId: f.recipientId,
        operation: 'end_guardianship',
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    const decision = await reviewDecision(f, pending.caseId)
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.staffId))
    expect(
      await rejectionOf(() => f.reviews.decide(actor(f.staffId), decision, true)),
    ).toBeInstanceOf(ForbiddenError)
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, f.staffId))
    await current()
      .db.update(users)
      .set({ role: 'admin', passwordSetAt: now })
      .where(eq(users.id, f.principalId))
    expect(
      await rejectionOf(() => f.reviews.inspect(actor(f.principalId), pending.caseId, true)),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      (await f.reviews.queue(actor(f.principalId), {})).cases.some(
        ({ receipt }) => receipt.caseId === pending.caseId,
      ),
    ).toBe(false)
    expect(
      await rejectionOf(() =>
        f.reviews.decide(actor(f.staffId), { ...decision, inspectionHash: 'f'.repeat(64) }, true),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    await closeParentSession(actor(f.staffId))
    expect(
      await rejectionOf(() => f.reviews.decide(actor(f.staffId), decision, true)),
    ).toBeInstanceOf(UnauthorizedError)
    const fresh = await parentSession(f.staffId)
    parentSessions.set(f.staffId, fresh.sessionId)
    for (const birthDate of [null, '2008-11-29']) {
      await current()
        .db.update(profiles)
        .set({ birthDate, ageVersion: 2 })
        .where(eq(profiles.id, f.profileId))
      const next = await reviewDecision(f, pending.caseId)
      expect(await rejectionOf(() => f.reviews.decide(actor(f.staffId), next, true))).toMatchObject(
        { code: 'GUARDIAN_VERSION_CONFLICT' },
      )
    }
    const decline = { ...(await reviewDecision(f, pending.caseId)), decision: 'decline' }
    expect((await f.reviews.decide(actor(f.staffId), decline, true)).state).toBe('declined')
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
  })

  test('duas decisões concorrentes do caso aplicam o efeito uma vez', async () => {
    const f = await reviewFixture()
    const pending = await f.reviews.dispute(
      actor(f.principalId),
      {
        profileId: f.profileId,
        targetUserId: f.recipientId,
        operation: 'end_guardianship',
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    const decision = await reviewDecision(f, pending.caseId)
    const results = await Promise.allSettled([
      f.reviews.decide(actor(f.staffId), decision, true),
      f.reviews.decide(actor(f.staffId), { ...decision, requestId: randomUUID() }, true),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect((await governanceGuardian(f.profileId, f.recipientId)).authorizationVersion).toBe(2)
    const audit = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, pending.caseId),
          eq(auditLogs.action, 'auth.guardian.review.approve'),
        ),
      )
    expect(audit).toHaveLength(1)
  })

  test('caso excepcional vencido permanece histórico e não recebe decisão ou aceite tardio', async () => {
    const f = await reviewFixture()
    const pending = await f.reviews.dispute(
      actor(f.principalId),
      {
        profileId: f.profileId,
        targetUserId: f.recipientId,
        operation: 'end_guardianship',
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    const decision = await reviewDecision(f, pending.caseId)
    const later = new Date(now.getTime() + 7 * 86_400_000 + 1)
    const fresh = await parentSession(f.staffId, Math.floor(later.getTime() / 1000), later)
    const service = reviewService(current().db, () => later)
    expect(
      await rejectionOf(() =>
        service.decide({ ...actor(f.staffId), sessionId: fresh.sessionId }, decision, true),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect(
      await rejectionOf(() =>
        service.own({ ...actor(f.staffId), sessionId: fresh.sessionId }, pending.caseId),
      ),
    ).toBeInstanceOf(ProfileNotFoundError)
    const inspection = await service.inspect(
      { ...actor(f.staffId), sessionId: fresh.sessionId },
      pending.caseId,
      true,
    )
    expect(inspection.receipt.state).toBe('expired')
    expect(inspection.canDecide).toBe(false)
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    const candidateId = await newUser()
    const recognition = await f.reviews.prepare(
      actor(f.staffId),
      {
        profileId: f.profileId,
        targetUserId: candidateId,
        reason: 'recovery',
        operation: 'recognize_guardianship',
        expectedGuardianVersion: null,
        permissions: ['read_progress'],
        requestId: randomUUID(),
      },
      true,
    )
    const reviewed = await f.reviews.decide(
      actor(f.staffId),
      await reviewDecision(f, recognition.caseId),
      true,
    )
    const candidateSession = await parentSession(
      candidateId,
      Math.floor(later.getTime() / 1000),
      later,
    )
    const candidateActor = { ...actor(candidateId), sessionId: candidateSession.sessionId }
    expect(
      await rejectionOf(() =>
        service.accept(
          candidateActor,
          {
            caseId: recognition.caseId,
            expectedVersion: reviewed.version,
            requestId: randomUUID(),
          },
          true,
        ),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect(await service.own(candidateActor, recognition.caseId)).toMatchObject({
      receipt: { state: 'expired' },
      canAccept: false,
    })
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, f.profileId),
            eq(profileGuardians.userId, candidateId),
          ),
        ),
    ).toHaveLength(0)
  })

  test('falha real de auditoria desfaz decisão excepcional, vínculos e sessões na mesma transação', async () => {
    const f = await reviewFixture(),
      study = await openStudySession(f.recipientId, f.profileId)
    const pending = await f.reviews.dispute(
      actor(f.principalId),
      {
        profileId: f.profileId,
        targetUserId: f.recipientId,
        operation: 'end_guardianship',
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    const decision = await reviewDecision(f, pending.caseId)
    await current().sql.unsafe(
      `create function auth.guardian_case_audit_failure() returns trigger language plpgsql as $$ begin if NEW.action='auth.guardian.review.approve' then raise exception 'synthetic guardian case audit failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      'create trigger guardian_case_audit_failure before insert on auth.audit_logs for each row execute function auth.guardian_case_audit_failure()',
    )
    try {
      expect(await databaseError(() => f.reviews.decide(actor(f.staffId), decision, true))).toBe(
        'P0001',
      )
      expect(await governanceGuardian(f.profileId, f.recipientId)).toMatchObject({
        state: 'active',
        authorizationVersion: 1,
      })
      const [row] = await current()
        .db.select()
        .from(guardianReviewCases)
        .where(eq(guardianReviewCases.id, pending.caseId))
      expect(row).toMatchObject({ state: 'pending_review', reviewHash: null, version: 1 })
      const [session] = await current()
        .db.select()
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.id, study.claim.sessionId))
      expect(session?.revokedAt).toBeNull()
    } finally {
      await current().sql.unsafe('drop trigger guardian_case_audit_failure on auth.audit_logs')
      await current().sql.unsafe('drop function auth.guardian_case_audit_failure()')
    }
    expect((await f.reviews.decide(actor(f.staffId), decision, true)).state).toBe('approved')
  })

  test('revogação em lote encerra só os estudos selecionados e usa cinco SQL com sessão própria preservada', async () => {
    const home = await household(),
      second = await companion(home.profileId, ['organize_activities']),
      untouched = await companion(home.profileId, ['organize_activities']),
      siblingId = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, siblingId, now)
    const opened = []
    for (const [userId, profileId] of [
      [home.principalId, home.profileId],
      [second.userId, home.profileId],
      [untouched.userId, home.profileId],
      [home.principalId, siblingId],
    ]) {
      if (!userId || !profileId) throw new Error('Escopo de teste ausente.')
      const study = await openStudySession(userId, profileId)
      const codeId = randomUUID()
      await current()
        .db.insert(studyCodes)
        .values({
          id: codeId,
          accountUserId: userId,
          profileId,
          label: 'Código sintético do lote',
          durationDays: 7,
          codeHash: sha256Hex(randomUUID()),
          expiresAt: new Date(now.getTime() + 86_400_000),
        })
      opened.push({ ...study, userId, codeId })
    }
    const queries: string[] = [],
      db = observedDatabase((query) => queries.push(query))
    let budgets = 0
    const run = (at: Date) =>
      db.transaction(async (tx) => {
        await lockAccountIdentities(tx, [second.userId, home.principalId], async () => {})
        await tx
          .select({ id: profiles.id })
          .from(profiles)
          .where(eq(profiles.id, home.profileId))
          .for('update')
        queries.length = 0
        await revokeGuardiansStudyAccess(
          tx,
          [second.userId, home.principalId, second.userId],
          home.profileId,
          at,
          async () => {
            budgets += 1
          },
        )
        expect(queries).toHaveLength(5)
      })
    await run(now)
    await run(new Date(now.getTime() + 1000))
    expect(budgets).toBe(10)
    for (const [index, item] of opened.entries()) {
      const revoked = index < 2
      const [grant] = await current()
        .db.select()
        .from(studyGrants)
        .where(eq(studyGrants.id, item.grant.id))
      const [session] = await current()
        .db.select()
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.id, item.claim.sessionId))
      const [device] = await current()
        .db.select()
        .from(studyDevices)
        .where(eq(studyDevices.id, item.grant.deviceId))
      const [code] = await current()
        .db.select()
        .from(studyCodes)
        .where(eq(studyCodes.id, item.codeId))
      expect(grant?.revokedAt?.toISOString() ?? null).toBe(revoked ? now.toISOString() : null)
      expect(session?.revokedAt?.toISOString() ?? null).toBe(revoked ? now.toISOString() : null)
      expect(code?.revokedAt?.toISOString() ?? null).toBe(revoked ? now.toISOString() : null)
      expect(device?.activeSessionId).toBe(revoked ? null : item.claim.sessionId)
      expect(device?.activeGrantId).toBe(revoked ? null : item.grant.id)
      expect((await governanceGuardian(home.profileId, item.userId)).state).toBe('active')
      const [regular] = await current()
        .db.select()
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.id, actor(item.userId).sessionId))
      expect(regular?.revokedAt).toBeNull()
    }
  })

  test('revogação em lote vazio não consulta SQL e falha intermediária desfaz todos os efeitos', async () => {
    const home = await household(),
      opened = await openStudySession(home.principalId, home.profileId)
    let calls = 0
    await current().db.transaction(async (tx) => {
      await revokeGuardiansStudyAccess(tx, [], home.profileId, now, async () => {
        calls += 1
      })
    })
    expect(calls).toBe(0)
    const failure = new Error('Janela sintética encerrada depois de revogar a sessão.')
    const result = await rejectionOf(() =>
      current().db.transaction(async (tx) => {
        await lockAccountIdentities(tx, [home.principalId], async () => {})
        await tx
          .select({ id: profiles.id })
          .from(profiles)
          .where(eq(profiles.id, home.profileId))
          .for('update')
        await revokeGuardiansStudyAccess(tx, [home.principalId], home.profileId, now, async () => {
          calls += 1
          if (calls === 3) throw failure
        })
      }),
    )
    expect(result).toBe(failure)
    const [session] = await current()
      .db.select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, opened.claim.sessionId))
    const [grant] = await current()
      .db.select()
      .from(studyGrants)
      .where(eq(studyGrants.id, opened.grant.id))
    const [device] = await current()
      .db.select()
      .from(studyDevices)
      .where(eq(studyDevices.id, opened.grant.deviceId))
    expect(session?.revokedAt).toBeNull()
    expect(grant?.revokedAt).toBeNull()
    expect(device?.activeSessionId).toBe(opened.claim.sessionId)
  })

  /** Fixture explícita: cada pessoa de teste concorda na própria sessão regular real. */
  async function removeGuardianWithBothTestSessions(input: {
    actorUserId: string
    actorSessionId: string
    profileId: string
    guardianUserId: string
    expectedVersion: number
    requestId: string
  }) {
    const receipt = await removeGuardianWithBothTestActors(
      governanceService(),
      { ...actor(input.actorUserId), sessionId: input.actorSessionId },
      input,
      true,
    )
    return { outcome: 'revoked' as const, authorizationVersion: receipt.authorizationVersion }
  }

  async function removeGuardianWithBothTestActors(
    service: GuardianGovernanceService,
    initiator: VerifiedActor,
    command: {
      profileId: string
      guardianUserId: string
      expectedVersion: number
      requestId: string
    },
    recentAuthentication: boolean,
  ) {
    const pending = await service.request(
      initiator,
      {
        profileId: command.profileId,
        targetUserId: command.guardianUserId,
        expectedGuardianVersion: command.expectedVersion,
        requestId: command.requestId,
      },
      recentAuthentication,
    )
    const receipt = await service.respond(
      actor(command.guardianUserId),
      {
        changeId: pending.changeId,
        expectedVersion: 1,
        decision: 'approve',
        requestId: command.requestId,
      },
      true,
    )
    return { authorizationVersion: receipt.guardianAuthorizationVersion }
  }

  async function governanceFixture() {
    const home = await household()
    const permissions: ProfileGuardianPermission[] = [
      'manage_consents',
      'read_progress',
      'organize_activities',
    ]
    const other = await companion(home.profileId, permissions)
    return { ...home, recipientId: other.userId, permissions, governance: governanceService() }
  }

  test('gestão equivalente: responsável convidado com permissão administra a mesma criança', async () => {
    const f = await governanceFixture()
    const service = new GuardianService(repository, () => now)
    const view = await service.readManagement(actor(f.recipientId), { profileId: f.profileId })
    expect(view.guardians.map((guardian) => guardian.userId).sort()).toEqual(
      [f.principalId, f.recipientId].sort(),
    )
    expect(view.authorizationVersion).toBe(1)
  })

  test('gestão equivalente: responsável convidado emite, permite conferir e retira seu próprio convite', async () => {
    const f = await governanceFixture()
    const nextId = await newUser()
    const [next] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, nextId))
    if (!next) throw new Error('Destinatário de teste ausente.')
    const service = invitationService()
    const issued = await service.issue(
      actor(f.recipientId),
      {
        profileId: f.profileId,
        recipientEmail: next.email,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('Convite de teste sem segredo.')
    expect(await service.preview(actor(nextId), issued.delivery.token)).toMatchObject({
      state: 'pending',
    })
    await service.withdraw(
      actor(f.recipientId),
      {
        invitationId: issued.invitationId,
        expectedVersion: issued.version,
        requestId: randomUUID(),
      },
      true,
    )
    const token = issued.delivery.token
    expect(
      await rejectionOf(() => service.accept(actor(nextId), token, randomUUID(), true)),
    ).toBeInstanceOf(ForbiddenError)
    expect((await governanceGuardian(f.profileId, f.recipientId)).role).toBe('companion')
  })

  test('gestão equivalente: convite emitido pelo responsável convidado confirma a próxima prova nominal', async () => {
    const f = await governanceFixture()
    const nextId = await newUser()
    const [user] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, nextId))
    if (!user) throw new Error('Destinatário de teste ausente.')
    const service = invitationService()
    const issued = await service.issue(
      actor(f.recipientId),
      {
        profileId: f.profileId,
        recipientEmail: user.email,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('Convite de teste sem segredo.')
    expect(
      await service.accept(actor(nextId), issued.delivery.token, randomUUID(), true),
    ).toMatchObject({ profileId: f.profileId, authorizationVersion: 1 })
    expect(
      await repository.authorizeGuardian(nextId, f.profileId, 'read_progress', now, false),
    ).not.toBeNull()
    expect(
      await repository.authorizeGuardian(nextId, f.profileId, 'manage_consents', now, false),
    ).toBeNull()
    expect((await governanceGuardian(f.profileId, f.recipientId)).role).toBe('companion')
  })

  test.each([
    'withdraw',
    'replace',
  ] as const)('gestão equivalente: %s de convite pendente não depende de quem o emitiu', async (action) => {
    const f = await governanceFixture(),
      recipientId = await newUser()
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, recipientId))
    if (!recipient) throw new Error('Destinatário de teste ausente.')
    const service = invitationService(),
      command: Parameters<GuardianInvitationService['issue']>[1] = {
        profileId: f.profileId,
        recipientEmail: recipient.email,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      }
    const initial = await service.issue(actor(f.principalId), command, true)
    if (!initial.delivery) throw new Error('Convite inicial sem segredo.')
    const previousToken = initial.delivery.token
    if (action === 'withdraw') {
      expect(
        await service.withdraw(
          actor(f.recipientId),
          {
            invitationId: initial.invitationId,
            expectedVersion: initial.version,
            requestId: randomUUID(),
          },
          true,
        ),
      ).toEqual({ version: 2 })
    } else {
      const replacement = await service.issue(
        actor(f.recipientId),
        {
          ...command,
          requestId: randomUUID(),
          replaces: { invitationId: initial.invitationId, expectedVersion: initial.version },
        },
        true,
      )
      if (!replacement.delivery) throw new Error('Reemissão sem segredo.')
      expect(
        await service.accept(actor(recipientId), replacement.delivery.token, randomUUID(), true),
      ).toMatchObject({ profileId: f.profileId, authorizationVersion: 1 })
    }
    expect(
      await rejectionOf(() =>
        service.accept(actor(recipientId), previousToken, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const [old] = await current()
      .db.select()
      .from(guardianInvitations)
      .where(eq(guardianInvitations.id, initial.invitationId))
    expect(old).toMatchObject({ state: 'withdrawn', version: 2 })
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
  })

  async function governanceGuardian(profileId: string, userId: string) {
    const [row] = await current()
      .db.select()
      .from(profileGuardians)
      .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, userId)))
    if (!row) throw new Error('Responsável ausente na fixture.')
    return row
  }

  test.each([
    'principal',
    'companion',
  ] as const)('permissões bilaterais: %s propõe sem alterar e só o afetado confirma uma vez', async (role) => {
    const f = await governanceFixture()
    const requesterId = role === 'principal' ? f.principalId : f.recipientId
    const targetId = role === 'principal' ? f.recipientId : f.principalId
    const before = await governanceGuardian(f.profileId, targetId)
    const command = {
      profileId: f.profileId,
      guardianUserId: targetId,
      permissions: ['read_progress'],
      expectedVersion: before.authorizationVersion,
      requestId: randomUUID(),
    }
    const pending = await f.governance.requestPermissions(actor(requesterId), command, true)
    expect(pending).toMatchObject({
      kind: 'permissions',
      state: 'pending',
      permissions: ['read_progress'],
    })
    expect(await governanceGuardian(f.profileId, targetId)).toEqual(before)
    const response = {
      changeId: pending.changeId,
      expectedVersion: pending.version,
      decision: 'approve' as const,
      requestId: randomUUID(),
    }
    expect(
      await rejectionOf(() => f.governance.respond(actor(requesterId), response, true)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    const approved = await f.governance.respond(actor(targetId), response, true)
    expect(approved).toMatchObject({
      kind: 'permissions',
      state: 'approved',
      guardianAuthorizationVersion: before.authorizationVersion + 1,
    })
    expect(await governanceGuardian(f.profileId, targetId)).toMatchObject({
      state: 'active',
      endsAt: before.endsAt,
      authorityDecisionRef: before.authorityDecisionRef,
      permissions: ['read_progress'],
      authorizationVersion: before.authorizationVersion + 1,
    })
    expect(await f.governance.respond(actor(targetId), response, true)).toEqual(approved)
    expect(await f.governance.requestPermissions(actor(requesterId), command, true)).toEqual(
      approved,
    )
    expect((await governanceGuardian(f.profileId, targetId)).authorizationVersion).toBe(
      before.authorizationVersion + 1,
    )
  })

  test('recusar a mudança conserva permissões, e uma concordância não amplia a prova original', async () => {
    const f = await governanceFixture()
    const before = await governanceGuardian(f.profileId, f.recipientId)
    const pending = await f.governance.requestPermissions(
      actor(f.principalId),
      {
        profileId: f.profileId,
        guardianUserId: f.recipientId,
        permissions: ['read_progress'],
        expectedVersion: before.authorizationVersion,
        requestId: randomUUID(),
      },
      true,
    )
    expect(
      (
        await f.governance.respond(
          actor(f.recipientId),
          {
            changeId: pending.changeId,
            expectedVersion: pending.version,
            decision: 'decline',
            requestId: randomUUID(),
          },
          true,
        )
      ).state,
    ).toBe('declined')
    expect(await governanceGuardian(f.profileId, f.recipientId)).toEqual(before)
    const proposal = await f.governance.requestPermissions(
      actor(f.principalId),
      {
        profileId: f.profileId,
        guardianUserId: f.recipientId,
        permissions: ['communicate'],
        expectedVersion: before.authorizationVersion,
        requestId: randomUUID(),
      },
      true,
    )
    expect(
      await rejectionOf(() =>
        f.governance.respond(
          actor(f.recipientId),
          {
            changeId: proposal.changeId,
            expectedVersion: proposal.version,
            decision: 'approve',
            requestId: randomUUID(),
          },
          true,
        ),
      ),
    ).toMatchObject({ code: 'GUARDIAN_SCOPE_REVIEW_REQUIRED' })
    expect(await governanceGuardian(f.profileId, f.recipientId)).toEqual(before)
  })

  test.each([
    'principal',
    'companion',
  ] as const)('governança bilateral: %s pede e só a outra pessoa confirma a retirada', async (role) => {
    const f = await governanceFixture(),
      requesterId = role === 'principal' ? f.principalId : f.recipientId,
      targetId = role === 'principal' ? f.recipientId : f.principalId
    const command = {
      profileId: f.profileId,
      targetUserId: targetId,
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    }
    const pending = await f.governance.request(actor(requesterId), command, true)
    expect(pending.state).toBe('pending')
    expect((await governanceGuardian(f.profileId, targetId)).state).toBe('active')
    const response = {
      changeId: pending.changeId,
      expectedVersion: pending.version,
      decision: 'approve' as const,
      requestId: randomUUID(),
    }
    expect(
      await rejectionOf(() => f.governance.respond(actor(requesterId), response, true)),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    const inbox = await f.governance.view(actor(targetId), { profileId: f.profileId })
    expect(new Set(inbox.changes[0]?.actions)).toEqual(new Set(['approve', 'decline']))
    const completed = await f.governance.respond(actor(targetId), response, true)
    expect(completed).toMatchObject({ state: 'approved', guardianAuthorizationVersion: 2 })
    expect(await f.governance.respond(actor(targetId), response, true)).toEqual(completed)
    const target = await governanceGuardian(f.profileId, targetId)
    expect(target).toMatchObject({ state: 'revoked', authorizationVersion: 2 })
    expect(target.endsAt?.toISOString() === completed.completedAt).toBe(true)
    const [record] = await current()
      .db.select()
      .from(guardianChanges)
      .where(eq(guardianChanges.id, pending.changeId))
    expect(record).toMatchObject({
      requestedBySessionId: actor(requesterId).sessionId,
      respondedBySessionId: actor(targetId).sessionId,
    })
    if (!target.authorityDecisionRef) throw new Error('Guarda nominal sem prova.')
    const [proof] = await current()
      .db.select({ state: guardianAuthorities.state })
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.id, target.authorityDecisionRef))
    expect(proof?.state).toBe('confirmed')
    const [profile] = await current()
      .db.select({ creator: profiles.accountUserId })
      .from(profiles)
      .where(eq(profiles.id, f.profileId))
    const [family] = await current()
      .db.select({ payer: familyAccounts.principalUserId })
      .from(familyAccounts)
      .where(eq(familyAccounts.id, f.family.id))
    expect(profile?.creator).toBe(f.principalId)
    expect(family?.payer).toBe(f.principalId)
  })

  test('governança bilateral: o instante de encerramento é o do recibo mesmo com o relógio avançando entre escritas', async () => {
    let time = now.getTime()
    const observed = observedDatabase((query) => {
      if (query.startsWith('update "auth"."profile_guardians"')) time += 20
    })
    const service = governanceService(observed, () => new Date(time))
    for (const action of ['approval', 'self_leave'] as const) {
      const f = await governanceFixture()
      if (action === 'approval') {
        const pending = await service.request(
          actor(f.principalId),
          {
            profileId: f.profileId,
            targetUserId: f.recipientId,
            expectedGuardianVersion: 1,
            requestId: randomUUID(),
          },
          true,
        )
        const command = {
          changeId: pending.changeId,
          expectedVersion: 1,
          decision: 'approve' as const,
          requestId: randomUUID(),
        }
        const receipt = await service.respond(actor(f.recipientId), command, true)
        expect(
          (await governanceGuardian(f.profileId, f.recipientId)).endsAt?.toISOString() ===
            receipt.completedAt,
        ).toBe(true)
        expect(await service.respond(actor(f.recipientId), command, true)).toEqual(receipt)
      } else {
        const command = {
          profileId: f.profileId,
          expectedGuardianVersion: 1,
          requestId: randomUUID(),
        }
        const receipt = await service.leave(actor(f.principalId), command, true)
        expect(
          (await governanceGuardian(f.profileId, f.principalId)).endsAt?.toISOString() ===
            receipt.completedAt,
        ).toBe(true)
        expect(await service.leave(actor(f.principalId), command, true)).toEqual(receipt)
      }
    }
    expect(time).toBeGreaterThan(now.getTime())
  })

  test('governança bilateral: sair preserva a gestão do outro e o último responsável permanece', async () => {
    const f = await governanceFixture()
    const remainingBefore = await governanceGuardian(f.profileId, f.recipientId)
    const command = { profileId: f.profileId, expectedGuardianVersion: 1, requestId: randomUUID() }
    const receipt = await f.governance.leave(actor(f.principalId), command, true)
    expect(receipt).toMatchObject({ kind: 'self_leave', state: 'approved' })
    expect(await f.governance.leave(actor(f.principalId), command, true)).toEqual(receipt)
    expect(await governanceGuardian(f.profileId, f.recipientId)).toEqual(remainingBefore)
    expect(
      await repository.authorizeGuardian(f.recipientId, f.profileId, 'manage_consents', now, false),
    ).not.toBeNull()
    expect(
      await rejectionOf(() =>
        f.governance.leave(actor(f.recipientId), { ...command, requestId: randomUUID() }, true),
      ),
    ).toMatchObject({ code: 'FAMILY_STATE_CONFLICT' })
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
  })

  test('governança bilateral: duas saídas simultâneas deixam exatamente um responsável', async () => {
    const f = await governanceFixture()
    const results = await Promise.allSettled(
      [f.principalId, f.recipientId].map((userId) =>
        f.governance.leave(
          actor(userId),
          { profileId: f.profileId, expectedGuardianVersion: 1, requestId: randomUUID() },
          true,
        ),
      ),
    )
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    const remaining = await current()
      .db.select()
      .from(profileGuardians)
      .where(and(eq(profileGuardians.profileId, f.profileId), eq(profileGuardians.state, 'active')))
    expect(remaining).toHaveLength(1)
  })

  test('governança bilateral: retirada e recusa não mudam o vínculo e não podem virar aprovação no replay', async () => {
    for (const action of ['withdraw', 'decline'] as const) {
      const f = await governanceFixture()
      const request = await f.governance.request(
        actor(f.principalId),
        {
          profileId: f.profileId,
          targetUserId: f.recipientId,
          expectedGuardianVersion: 1,
          requestId: randomUUID(),
        },
        true,
      )
      const response = { changeId: request.changeId, expectedVersion: 1, requestId: randomUUID() }
      const receipt =
        action === 'withdraw'
          ? await f.governance.withdraw(actor(f.principalId), response, true)
          : await f.governance.respond(
              actor(f.recipientId),
              { ...response, decision: 'decline' },
              true,
            )
      expect(receipt.state).toBe(action === 'withdraw' ? 'withdrawn' : 'declined')
      expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
      expect(
        await rejectionOf(() =>
          f.governance.respond(actor(f.recipientId), { ...response, decision: 'approve' }, true),
        ),
      ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    }
  })

  test('governança bilateral: replay de confirmação não retira um vínculo reativado', async () => {
    const f = await governanceFixture()
    const request = await f.governance.request(
      actor(f.principalId),
      {
        profileId: f.profileId,
        targetUserId: f.recipientId,
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    const response = {
      changeId: request.changeId,
      expectedVersion: 1,
      decision: 'approve' as const,
      requestId: randomUUID(),
    }
    await f.governance.respond(actor(f.recipientId), response, true)
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, f.recipientId))
    if (!recipient) throw new Error('Destinatário ausente.')
    const invitation = await invitationService().issue(
      actor(f.principalId),
      {
        profileId: f.profileId,
        recipientEmail: recipient.email,
        permissions: f.permissions,
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!invitation.delivery) throw new Error('Convite ausente.')
    await invitationService().accept(
      actor(f.recipientId),
      invitation.delivery.token,
      randomUUID(),
      true,
    )
    expect(
      await rejectionOf(() => f.governance.respond(actor(f.recipientId), response, true)),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect(await governanceGuardian(f.profileId, f.recipientId)).toMatchObject({
      state: 'active',
      authorizationVersion: 3,
    })
  })

  test('governança bilateral: prazo, SID e autenticação recente são conferidos na origem', async () => {
    const f = await governanceFixture()
    const command = {
      profileId: f.profileId,
      targetUserId: f.recipientId,
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    }
    const request = await f.governance.request(actor(f.principalId), command, true)
    const response = {
      changeId: request.changeId,
      expectedVersion: 1,
      decision: 'approve' as const,
      requestId: randomUUID(),
    }
    const old = await parentSession(f.recipientId, Math.floor(now.getTime() / 1000) - 20 * 60)
    expect(
      await rejectionOf(() =>
        f.governance.respond({ ...actor(f.recipientId), sessionId: old.sessionId }, response, true),
      ),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, actor(f.recipientId).sessionId))
    expect(
      await rejectionOf(() => f.governance.respond(actor(f.recipientId), response, true)),
    ).toBeInstanceOf(UnauthorizedError)
    const later = new Date(now.getTime() + 7 * 86_400_000 + 1)
    const fresh = await parentSession(f.recipientId, Math.floor(later.getTime() / 1000), later)
    const late = governanceService(current().db, () => later)
    expect(
      await rejectionOf(() =>
        late.respond({ ...actor(f.recipientId), sessionId: fresh.sessionId }, response, true),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect(
      (
        await late.view(
          { ...actor(f.recipientId), sessionId: fresh.sessionId },
          { profileId: f.profileId },
        )
      ).changes,
    ).toEqual([])
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
  })

  test('governança bilateral: erro de auditoria reverte confirmação, guarda e estudo na mesma transação', async () => {
    const f = await governanceFixture()
    const study = await openStudySession(f.recipientId, f.profileId)
    const request = await f.governance.request(
      actor(f.principalId),
      {
        profileId: f.profileId,
        targetUserId: f.recipientId,
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    const response = {
      changeId: request.changeId,
      expectedVersion: 1,
      decision: 'approve' as const,
      requestId: randomUUID(),
    }
    await current().sql.unsafe(
      `create function auth.governance_audit_failure() returns trigger language plpgsql as $$ begin if NEW.action='auth.guardian.governance.approved' then raise exception 'synthetic governance audit failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      'create trigger governance_audit_failure before insert on auth.audit_logs for each row execute function auth.governance_audit_failure()',
    )
    try {
      expect(
        await databaseError(() => f.governance.respond(actor(f.recipientId), response, true)),
      ).toBe('P0001')
      expect(await governanceGuardian(f.profileId, f.recipientId)).toMatchObject({
        state: 'active',
        authorizationVersion: 1,
      })
      const [pending] = await current()
        .db.select()
        .from(guardianChanges)
        .where(eq(guardianChanges.id, request.changeId))
      expect(pending).toMatchObject({ state: 'pending', responseHash: null, version: 1 })
      const [session] = await current()
        .db.select({ revokedAt: refreshTokenFamilies.revokedAt })
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.id, study.claim.sessionId))
      expect(session?.revokedAt).toBeNull()
    } finally {
      await current().sql.unsafe('drop trigger governance_audit_failure on auth.audit_logs')
      await current().sql.unsafe('drop function auth.governance_audit_failure()')
    }
    expect((await f.governance.respond(actor(f.recipientId), response, true)).state).toBe(
      'approved',
    )
  })

  test('governança bilateral: a espera física não renova a janela nem deixa pedido parcial', async () => {
    const f = await governanceFixture(),
      held = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const blocker = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${f.principalId}`},0))`,
      )
      held.resolve()
      await release.promise
    })
    await held.promise
    const command = {
      profileId: f.profileId,
      targetUserId: f.recipientId,
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    }
    const started = performance.now()
    let error: unknown
    try {
      error = await rejectionOf(() => f.governance.request(actor(f.principalId), command, true))
    } finally {
      release.resolve()
      await blocker
    }
    expect(error).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
    expect(performance.now() - started).toBeGreaterThan(1700)
    expect(performance.now() - started).toBeLessThan(5000)
    expect(
      await current()
        .db.select()
        .from(guardianChanges)
        .where(eq(guardianChanges.id, command.requestId)),
    ).toEqual([])
    expect((await f.governance.request(actor(f.principalId), command, true)).state).toBe('pending')
  }, 15000)

  test('gestão de responsáveis lista só o perfil autorizado com páginas independentes e sem segredos', async () => {
    const f = await invitationFixture()
    await f.service.accept(actor(f.recipientId), f.token, randomUUID(), true)
    const service = new GuardianService(repository, () => now),
      first = await service.readManagement(actor(f.principalId), {
        profileId: f.profileId,
        limit: 1,
      })
    expect(first.guardians).toHaveLength(1)
    expect(first.guardiansNextCursor).not.toBeNull()
    expect(first.invitations).toMatchObject([{ id: f.issued.invitationId, state: 'accepted' }])
    const second = await service.readManagement(actor(f.principalId), {
      profileId: f.profileId,
      limit: 1,
      guardiansAfter: first.guardiansNextCursor,
    })
    expect(second.guardians).toHaveLength(1)
    expect(second.guardiansNextCursor).toBeNull()
    expect(
      new Set([...first.guardians, ...second.guardians].map((guardian) => guardian.userId)),
    ).toEqual(new Set([f.principalId, f.recipientId]))
    for (const secret of [
      'tokenHash',
      'requestHash',
      'issuerAuthorityRef',
      f.token,
      'passwordHash',
    ])
      expect(JSON.stringify(first)).not.toContain(secret)
    expect(
      await current()
        .db.select()
        .from(guardianInvitations)
        .where(eq(guardianInvitations.id, f.issued.invitationId)),
    ).toHaveLength(1)
  })

  test('gestão de responsáveis recusa falta de permissão, invasor e SID encerrada sem revelar outras famílias', async () => {
    const f = await invitationFixture(),
      stranger = await newUser(),
      service = new GuardianService(repository, () => now)
    await f.service.accept(actor(f.recipientId), f.token, randomUUID(), true)
    const restricted = await companion(f.profileId, ['read_progress'])
    for (const userId of [restricted.userId, stranger])
      expect(
        await rejectionOf(() => service.readManagement(actor(userId), { profileId: f.profileId })),
      ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        service.readManagement(actor(f.principalId), { profileId: randomUUID() }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await closeParentSession(actor(f.principalId))
    expect(
      await rejectionOf(() =>
        service.readManagement(actor(f.principalId), { profileId: f.profileId }),
      ),
    ).toBeInstanceOf(UnauthorizedError)
  })

  test('gestão de responsáveis confere prazo após SQL e apresenta convite expirado sem alterar a origem', async () => {
    const f = await invitationFixture(),
      expiresAt = new Date(now.getTime() + 1)
    await current()
      .db.update(guardianInvitations)
      .set({ expiresAt })
      .where(eq(guardianInvitations.id, f.issued.invitationId))
    const later = new Date(now.getTime() + 2),
      reader = new GuardianService(
        new DrizzleFamilyRepository(current().db, randomUUID, () => later),
        () => later,
      )
    expect(
      (await reader.readManagement(actor(f.principalId), { profileId: f.profileId })).invitations,
    ).toMatchObject([{ state: 'expired' }])
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.id, f.issued.invitationId))
      )[0]?.state,
    ).toBe('pending')
    let time = now.getTime()
    const db = observedDatabase((query) => {
        if (query.includes('from "auth"."guardian_invitations"')) time += 2000
      }),
      clock = () => new Date(time),
      service = new GuardianService(new DrizzleFamilyRepository(db, randomUUID, clock), clock)
    expect(
      await rejectionOf(() =>
        service.readManagement(actor(f.principalId), { profileId: f.profileId }),
      ),
    ).toHaveProperty('code', 'FAMILY_AUTHORITY_UNAVAILABLE')
  })

  test('gestão de responsáveis distingue registro ativo de acesso expirado sem modificar a guarda', async () => {
    const f = await invitationFixture()
    await f.service.accept(actor(f.recipientId), f.token, randomUUID(), true)
    await current()
      .db.update(profileGuardians)
      .set({ endsAt: new Date(now.getTime() + 1) })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.recipientId),
        ),
      )
    const later = new Date(now.getTime() + 2),
      service = new GuardianService(
        new DrizzleFamilyRepository(current().db, randomUUID, () => later),
        () => later,
      ),
      view = await service.readManagement(actor(f.principalId), { profileId: f.profileId })
    expect(view.guardians.find((guardian) => guardian.userId === f.recipientId)).toMatchObject({
      state: 'active',
      current: false,
    })
    expect(view.guardians.find((guardian) => guardian.userId === f.principalId)?.current).toBe(true)
  })

  test('gestão de responsáveis permite novo link de convite já marcado como expirado com CAS e novo segredo', async () => {
    const f = await invitationFixture()
    await current()
      .db.update(guardianInvitations)
      .set({ state: 'expired', expiresAt: new Date(now.getTime() + 1) })
      .where(eq(guardianInvitations.id, f.issued.invitationId))
    const service = invitationService(new Date(now.getTime() + 2)),
      renewed = await service.issue(
        actor(f.principalId),
        {
          ...f.command,
          requestId: randomUUID(),
          replaces: { invitationId: f.issued.invitationId, expectedVersion: 1 },
        },
        true,
      )
    expect(renewed.delivery?.token).not.toBe(f.token)
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.id, f.issued.invitationId))
      )[0],
    ).toMatchObject({ state: 'withdrawn', version: 2 })
    expect(await rejectionOf(() => service.preview(actor(f.recipientId), f.token))).toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('prévia privada do convite exige destinatário e não aceita nem cria guarda ao ler', async () => {
    const f = await invitationFixture(),
      stranger = await newUser(),
      before = await current()
        .db.select()
        .from(profileGuardians)
        .where(eq(profileGuardians.profileId, f.profileId)),
      preview = await f.service.preview(actor(f.recipientId), f.token)
    expect(preview).toMatchObject({
      invitationId: f.issued.invitationId,
      profileId: f.profileId,
      profileLabel: 'Criança Teste',
      permissions: [...f.command.permissions].sort(),
      state: 'pending',
    })
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(eq(profileGuardians.profileId, f.profileId)),
    ).toEqual(before)
    for (const userId of [stranger, f.principalId])
      expect(await rejectionOf(() => f.service.preview(actor(userId), f.token))).toBeInstanceOf(
        ForbiddenError,
      )
    expect(
      await rejectionOf(() =>
        f.service.preview(actor(f.recipientId), randomBytes(32).toString('base64url')),
      ),
    ).toBeInstanceOf(ForbiddenError)
    for (const secret of [
      f.token,
      'tokenHash',
      'recipientEmail',
      'issuerAuthorityRef',
      'requestHash',
    ])
      expect(JSON.stringify(preview)).not.toContain(secret)
  })

  test('prévia privada do convite acompanha retirada e prazo da autoridade e da resposta', async () => {
    const f = await invitationFixture()
    let time = now.getTime()
    const db = observedDatabase((query) => {
        if (
          query.includes('from "auth"."users"') &&
          query.includes('"last_name"') &&
          !query.includes('"email"')
        )
          time += 2000
      }),
      clock = () => new Date(time),
      service = new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(db, randomUUID, clock),
        clock,
        randomUUID,
      )
    expect(await rejectionOf(() => service.preview(actor(f.recipientId), f.token))).toHaveProperty(
      'code',
      'FAMILY_AUTHORITY_UNAVAILABLE',
    )
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.principalId),
        ),
      )
    expect(
      await rejectionOf(() => f.service.preview(actor(f.recipientId), f.token)),
    ).toBeInstanceOf(ForbiddenError)
    const expired = await invitationFixture()
    await current()
      .db.update(guardianInvitations)
      .set({ expiresAt: new Date(now.getTime() + 1) })
      .where(eq(guardianInvitations.id, expired.issued.invitationId))
    expect(
      await rejectionOf(() =>
        invitationService(new Date(now.getTime() + 2)).preview(
          actor(expired.recipientId),
          expired.token,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('prévia privada de convite já aceito preserva B após desvincular A e recusa B revogado', async () => {
    const f = await invitationFixture()
    await f.service.accept(actor(f.recipientId), f.token, randomUUID(), true)
    const removal = await confirmedDetachment(f.principalId)
    await removal.detachment.detach(removal.command)
    expect(await f.service.preview(actor(f.recipientId), f.token)).toMatchObject({
      state: 'accepted',
      profileId: f.profileId,
    })
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
      .where(
        and(
          eq(profileGuardians.profileId, f.profileId),
          eq(profileGuardians.userId, f.recipientId),
        ),
      )
    expect(
      await rejectionOf(() => f.service.preview(actor(f.recipientId), f.token)),
    ).toBeInstanceOf(ForbiddenError)
  })

  function guardianManagementHttpApp(internalToken = 'family-http-test-internal-token') {
    const service = new GuardianService(repository, () => now),
      logger = createLogger({ level: 'error' })
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(guardiansRoutes({ service, internalToken, governance: governanceService() }))
      .use(
        guardianManagementRoutes({
          guardians: service,
          invitations: invitationService(),
          internalToken,
        }),
      )
  }

  function guardianGovernanceHttpApp() {
    return guardianManagementHttpApp().use(
      guardianGovernanceRoutes({
        guardians: new GuardianService(repository, () => now),
        governance: governanceService(),
        internalToken: 'family-http-test-internal-token',
      }),
    )
  }

  function guardianReviewHttpApp() {
    return guardianGovernanceHttpApp().use(
      guardianReviewRoutes({
        guardians: new GuardianService(repository, () => now),
        reviews: reviewService(),
        internalToken: 'family-http-test-internal-token',
      }),
    )
  }

  test('API excepcional usa sessões reais, recusa decisão no corpo e não revela inspeção aos participantes', async () => {
    const f = await reviewFixture(),
      a = await parentSession(f.principalId),
      operator = await parentSession(f.staffId)
    const app = guardianReviewHttpApp(),
      staffHeaders = { ...operator.headers, 'x-auth-user-role': 'admin' }
    const request = (
      method: string,
      path: string,
      headers: Record<string, string>,
      body?: unknown,
    ) =>
      app.handle(
        new Request(`http://auth.test${path}`, {
          method,
          headers,
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
      )
    const path = `/auth/profiles/${f.profileId}/guardian-disputes`
    const body = {
      targetUserId: f.recipientId,
      operation: 'end_guardianship',
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    }
    expect((await request('POST', path, a.headers, { ...body, approved: true })).status).toBe(400)
    const response = await request('POST', path, a.headers, body)
    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const pending = GuardianReviewReceiptSchema.parse(await response.json())
    const inspectionPath = `/auth/admin/guardian-review-cases/${pending.caseId}`
    expect((await request('GET', inspectionPath, a.headers)).status).toBe(403)
    const inspected = await request('GET', inspectionPath, staffHeaders)
    expect(inspected.status).toBe(200)
    const inspection = GuardianReviewInspectionSchema.parse(await inspected.json())
    const decision = {
      expectedVersion: 1,
      inspectionHash: inspection.inspectionHash,
      decision: 'approve',
      reviewConfirmed: true,
      requestId: randomUUID(),
    }
    expect(
      (
        await request('POST', `${inspectionPath}/decision`, staffHeaders, {
          ...decision,
          reviewedByUserId: f.staffId,
        })
      ).status,
    ).toBe(400)
    const decided = await request('POST', `${inspectionPath}/decision`, staffHeaders, decision)
    expect(decided.status).toBe(200)
    expect(GuardianReviewReceiptSchema.parse(await decided.json()).state).toBe('approved')
    const participant = await request(
      'GET',
      `/auth/guardian-review-cases/${pending.caseId}`,
      a.headers,
    )
    expect(participant.status).toBe(200)
    expect(OwnGuardianReviewViewSchema.parse(await participant.json()).receipt.state).toBe(
      'approved',
    )
  })

  test('API de reconhecimento aguarda o aceite da conta destinatária sem licença ou guarda anteriores', async () => {
    const f = await reviewFixture(),
      candidateId = await newUser(),
      candidate = await parentSession(candidateId),
      operator = await parentSession(f.staffId)
    const app = guardianReviewHttpApp(),
      staffHeaders = { ...operator.headers, 'x-auth-user-role': 'admin' }
    const post = (path: string, headers: Record<string, string>, body: unknown) =>
      app.handle(
        new Request(`http://auth.test${path}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        }),
      )
    const prepared = await post('/auth/admin/guardian-review-cases', staffHeaders, {
      profileId: f.profileId,
      targetUserId: candidateId,
      reason: 'recovery',
      operation: 'recognize_guardianship',
      expectedGuardianVersion: null,
      permissions: ['read_progress'],
      requestId: randomUUID(),
    })
    expect(prepared.status).toBe(201)
    const pending = GuardianReviewReceiptSchema.parse(await prepared.json())
    const inspected = await app.handle(
      new Request(`http://auth.test/auth/admin/guardian-review-cases/${pending.caseId}`, {
        headers: staffHeaders,
      }),
    )
    expect(inspected.status).toBe(200)
    const inspection = GuardianReviewInspectionSchema.parse(await inspected.json())
    const decided = await post(
      `/auth/admin/guardian-review-cases/${pending.caseId}/decision`,
      staffHeaders,
      {
        expectedVersion: 1,
        inspectionHash: inspection.inspectionHash,
        decision: 'approve',
        reviewConfirmed: true,
        requestId: randomUUID(),
      },
    )
    expect(decided.status).toBe(200)
    const receipt = GuardianReviewReceiptSchema.parse(await decided.json())
    expect(receipt.state).toBe('awaiting_acceptance')
    const accept = { expectedVersion: receipt.version, requestId: randomUUID() }
    const accepted = await post(
      `/auth/guardian-review-cases/${pending.caseId}/accept`,
      candidate.headers,
      accept,
    )
    expect(accepted.status).toBe(200)
    expect(GuardianReviewReceiptSchema.parse(await accepted.json())).toMatchObject({
      state: 'approved',
      resultGuardianVersion: 1,
    })
    const [saved] = await current()
      .db.select()
      .from(guardianReviewCases)
      .where(eq(guardianReviewCases.id, pending.caseId))
    expect(saved).toMatchObject({
      openedBySessionId: operator.sessionId,
      reviewedBySessionId: operator.sessionId,
      acceptedBySessionId: candidate.sessionId,
    })
    expect(
      await current().db.select().from(familyMembers).where(eq(familyMembers.userId, candidateId)),
    ).toHaveLength(0)
  })

  test('API legada de retirada não encerra a guarda sem a concordância da outra pessoa', async () => {
    const f = await governanceFixture(),
      a = await parentSession(f.principalId),
      app = guardianGovernanceHttpApp()
    const response = await app.handle(
      new Request(`http://auth.test/auth/profiles/${f.profileId}/guardians/${f.recipientId}`, {
        method: 'DELETE',
        headers: a.headers,
        body: JSON.stringify({ expectedVersion: 1, requestId: randomUUID() }),
      }),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ error: { code: 'GUARDIAN_AGREEMENT_REQUIRED' } })
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    expect(
      await current()
        .db.select()
        .from(guardianChanges)
        .where(eq(guardianChanges.profileId, f.profileId)),
    ).toEqual([])
  })

  test('API de permissões recusa o escritor legado e só aplica a proposta com a sessão do afetado', async () => {
    const f = await governanceFixture(),
      a = await parentSession(f.principalId),
      b = await parentSession(f.recipientId),
      app = guardianGovernanceHttpApp()
    const before = await governanceGuardian(f.profileId, f.recipientId)
    const command = {
      permissions: ['read_progress'],
      expectedVersion: before.authorizationVersion,
      requestId: randomUUID(),
    }
    const send = (method: string, path: string, headers: Record<string, string>, body: unknown) =>
      app.handle(
        new Request(`http://auth.test${path}`, {
          method,
          headers,
          body: JSON.stringify(body),
        }),
      )
    const legacy = await send(
      'PATCH',
      `/auth/profiles/${f.profileId}/guardians/${f.recipientId}`,
      a.headers,
      command,
    )
    expect(legacy.status).toBe(409)
    expect(legacy.headers.get('cache-control')).toBe('private, no-store')
    expect(await legacy.json()).toMatchObject({ error: { code: 'GUARDIAN_AGREEMENT_REQUIRED' } })
    expect(await governanceGuardian(f.profileId, f.recipientId)).toEqual(before)
    expect(
      await current()
        .db.select()
        .from(guardianChanges)
        .where(eq(guardianChanges.profileId, f.profileId)),
    ).toEqual([])
    const path = `/auth/profiles/${f.profileId}/guardian-permission-changes`
    const requested = await send('POST', path, a.headers, {
      ...command,
      guardianUserId: f.recipientId,
    })
    expect(requested.status).toBe(200)
    expect(requested.headers.get('cache-control')).toBe('private, no-store')
    const pending = GuardianGovernanceReceiptSchema.parse(await requested.json())
    expect(pending).toMatchObject({ kind: 'permissions', state: 'pending' })
    expect(await governanceGuardian(f.profileId, f.recipientId)).toEqual(before)
    const response = {
      expectedVersion: pending.version,
      decision: 'approve',
      requestId: randomUUID(),
    }
    const respondPath = `/auth/guardian-removals/${pending.changeId}/respond`
    expect((await send('POST', respondPath, a.headers, response)).status).toBe(404)
    expect(await governanceGuardian(f.profileId, f.recipientId)).toEqual(before)
    const completed = await send('POST', respondPath, b.headers, response)
    expect(completed.status).toBe(200)
    const approved = GuardianGovernanceReceiptSchema.parse(await completed.json())
    expect(approved).toMatchObject({
      kind: 'permissions',
      state: 'approved',
      guardianAuthorizationVersion: before.authorizationVersion + 1,
    })
    expect(await governanceGuardian(f.profileId, f.recipientId)).toMatchObject({
      state: 'active',
      permissions: ['read_progress'],
      authorizationVersion: before.authorizationVersion + 1,
    })
    const replay = await send('POST', respondPath, b.headers, response)
    expect(replay.status).toBe(200)
    expect(GuardianGovernanceReceiptSchema.parse(await replay.json())).toEqual(approved)
    const [saved] = await current()
      .db.select()
      .from(guardianChanges)
      .where(eq(guardianChanges.id, pending.changeId))
    expect(saved).toMatchObject({
      requestedBySessionId: a.sessionId,
      respondedBySessionId: b.sessionId,
    })
  })

  test('API de governança: pedido e confirmação usam as duas sessões reais sem retirar ao pedir', async () => {
    const f = await governanceFixture(),
      a = await parentSession(f.principalId),
      b = await parentSession(f.recipientId)
    const app = guardianGovernanceHttpApp()
    const post = (path: string, headers: Record<string, string>, body: unknown) =>
      app.handle(
        new Request(`http://auth.test${path}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        }),
      )
    const requested = await post(`/auth/profiles/${f.profileId}/guardian-removals`, a.headers, {
      targetUserId: f.recipientId,
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    })
    expect(requested.status).toBe(201)
    expect(requested.headers.get('cache-control')).toBe('private, no-store')
    const pending = GuardianGovernanceReceiptSchema.parse(await requested.json())
    expect(pending.state).toBe('pending')
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    const response = { expectedVersion: 1, decision: 'approve', requestId: randomUUID() }
    expect(
      (await post(`/auth/guardian-removals/${pending.changeId}/respond`, a.headers, response))
        .status,
    ).toBe(404)
    const listed = await app.handle(
      new Request(`http://auth.test/auth/profiles/${f.profileId}/guardian-governance`, {
        headers: b.headers,
      }),
    )
    expect(listed.status).toBe(200)
    expect(
      new Set(GuardianGovernanceViewSchema.parse(await listed.json()).changes[0]?.actions),
    ).toEqual(new Set(['approve', 'decline']))
    const completed = await post(
      `/auth/guardian-removals/${pending.changeId}/respond`,
      b.headers,
      response,
    )
    expect(completed.status).toBe(200)
    expect(GuardianGovernanceReceiptSchema.parse(await completed.json())).toMatchObject({
      state: 'approved',
      guardianAuthorizationVersion: 2,
    })
    const [saved] = await current()
      .db.select()
      .from(guardianChanges)
      .where(eq(guardianChanges.id, pending.changeId))
    expect(saved).toMatchObject({
      requestedBySessionId: a.sessionId,
      respondedBySessionId: b.sessionId,
    })
  })

  test('API de governança: corpo não declara assinaturas e a saída só encerra o próprio vínculo', async () => {
    const f = await governanceFixture(),
      a = await parentSession(f.principalId),
      app = guardianGovernanceHttpApp()
    const path = `http://auth.test/auth/profiles/${f.profileId}/guardianship/leave`
    const command = { expectedGuardianVersion: 1, requestId: randomUUID() }
    const post = (headers: Record<string, string>, body: unknown = command) =>
      app.handle(new Request(path, { method: 'POST', headers, body: JSON.stringify(body) }))
    for (const headers of [
      { ...a.headers, 'x-internal-token': '' },
      { ...a.headers, [KIDS_IDENTITY_HEADERS.context]: 'student' },
      { ...a.headers, 'x-auth-impersonator-id': randomUUID() },
    ])
      expect([401, 403]).toContain((await post(headers)).status)
    for (const extra of [
      { targetUserId: f.recipientId },
      { approvedBy: f.recipientId },
      { actor: actor(f.recipientId) },
      { recentAuthentication: true },
    ])
      expect((await post(a.headers, { ...command, ...extra })).status).toBe(400)
    expect((await governanceGuardian(f.profileId, f.principalId)).state).toBe('active')
    const left = await post(a.headers)
    expect(left.status).toBe(200)
    expect(GuardianGovernanceReceiptSchema.parse(await left.json())).toMatchObject({
      targetUserId: f.principalId,
      state: 'approved',
      kind: 'self_leave',
    })
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    await closeParentSession({ ...actor(f.principalId), sessionId: a.sessionId })
    expect((await post(a.headers)).status).toBe(401)
  })

  test('API de responsáveis emite mostra aceita e recusa retirada unilateral com SQL real', async () => {
    const home = await household(),
      recipientId = await newUser(),
      [recipient] = await current().db.select().from(users).where(eq(users.id, recipientId)),
      a = await parentSession(home.principalId),
      b = await parentSession(recipientId),
      app = guardianManagementHttpApp()
    if (!recipient) throw new Error('Destinatário ausente.')
    const command = {
        profileId: home.profileId,
        recipientEmail: recipient.email,
        permissions: ['read_progress', 'organize_activities'],
        requestId: randomUUID(),
        replaces: null,
      },
      post = (path: string, headers: Record<string, string>, body: unknown) =>
        app.handle(
          new Request(`http://auth.test${path}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
          }),
        ),
      emitted = await post('/auth/profile-guardian-invitations', a.headers, command)
    expect(emitted.status).toBe(200)
    expect(emitted.headers.get('cache-control')).toBe('private, no-store')
    const issued = GuardianInvitationIssuedSchema.parse(await emitted.json())
    if (!issued.delivery) throw new Error('Segredo é entregue só uma vez.')
    expect(
      GuardianInvitationIssuedSchema.parse(
        await (await post('/auth/profile-guardian-invitations', a.headers, command)).json(),
      ).delivery,
    ).toBeNull()
    const listed = await app.handle(
      new Request(`http://auth.test/auth/profiles/${home.profileId}/guardian-management`, {
        headers: a.headers,
      }),
    )
    expect(listed.status).toBe(200)
    expect(GuardianManagementViewSchema.parse(await listed.json()).invitations).toMatchObject([
      { id: issued.invitationId, state: 'pending' },
    ])
    const preview = await post('/auth/profile-guardian-invitations/preview', b.headers, {
      token: issued.delivery.token,
    })
    expect(preview.status).toBe(200)
    expect(GuardianInvitationPreviewSchema.parse(await preview.json()).profileId).toBe(
      home.profileId,
    )
    const accepted = await post('/auth/profile-guardian-invitations/accept', b.headers, {
      token: issued.delivery.token,
      requestId: randomUUID(),
    })
    expect(accepted.status).toBe(200)
    const [guard] = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, recipientId),
        ),
      )
    if (!guard) throw new Error('Guarda persistida ausente.')
    const revoked = await app.handle(
      new Request(`http://auth.test/auth/profiles/${home.profileId}/guardians/${recipientId}`, {
        method: 'DELETE',
        headers: a.headers,
        body: JSON.stringify({
          expectedVersion: guard.authorizationVersion,
          requestId: randomUUID(),
        }),
      }),
    )
    expect(revoked.status).toBe(409)
    expect(
      (
        await post('/auth/profile-guardian-invitations/preview', b.headers, {
          token: issued.delivery.token,
        })
      ).status,
    ).toBe(200)
  })

  test('API de responsáveis recusa sessão infantil suporte token ausente corpo com ator e SID encerrada', async () => {
    const f = await invitationFixture(),
      parent = await parentSession(f.principalId),
      app = guardianManagementHttpApp(),
      path = 'http://auth.test/auth/profile-guardian-invitations',
      post = (headers: Record<string, string>, body: unknown = f.command) =>
        app.handle(new Request(path, { method: 'POST', headers, body: JSON.stringify(body) }))
    for (const headers of [
      { ...parent.headers, 'x-internal-token': '' },
      { ...parent.headers, [KIDS_IDENTITY_HEADERS.context]: 'student' },
      { ...parent.headers, 'x-auth-impersonator-id': randomUUID() },
    ]) {
      const response = await post(headers)
      expect([401, 403]).toContain(response.status)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    expect(
      (await post(parent.headers, { ...f.command, actor: { userId: randomUUID() } })).status,
    ).toBe(400)
    await closeParentSession({ ...actor(f.principalId), sessionId: parent.sessionId })
    expect((await post(parent.headers)).status).toBe(401)
    expect(
      await current()
        .db.select()
        .from(guardianInvitations)
        .where(eq(guardianInvitations.profileId, f.profileId)),
    ).toHaveLength(1)
  })

  test('convidado sem assinatura cria conta e aceita com JWT e sessão regular reais sem virar gestor financeiro', async () => {
    const home = await household(),
      at = new Date(),
      email = `${randomUUID()}@example.test`,
      principalSession = await parentSession(home.principalId, Math.floor(at.getTime() / 1000), at),
      service = new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(current().db, randomUUID),
        () => new Date(),
        randomUUID,
      ),
      issued = await service.issue(
        { ...actor(home.principalId), sessionId: principalSession.sessionId },
        {
          profileId: home.profileId,
          recipientEmail: email,
          permissions: ['read_progress', 'organize_activities'],
          requestId: randomUUID(),
          replaces: null,
        },
        true,
      )
    if (!issued.delivery) throw new Error('Convite real ausente.')
    const studies = new DrizzleStudyAccessRepository(current().db),
      refresh = new DrizzleRefreshTokenRepository(current().db),
      issuer = createJoseTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
        accessTtlSeconds: 900,
        validateKidsSession: (claims) =>
          claims.kids
            ? studies.validateSession(
                claims.kids,
                claims.pfl?.accountId ?? claims.sub,
                claims.pfl ? claims.sub : null,
                new Date(),
              )
            : Promise.resolve(false),
      }),
      tokens = new AuthTokenService(issuer, refresh, {
        refreshTtlDays: 30,
        impersonationRefreshTtlSeconds: 7200,
      }),
      register = new RegisterService(
        new DrizzleUserRepository(current().db),
        createBunPasswordHasher(),
        tokens,
        { passwordMinLength: 10 },
        createLogger({ level: 'error' }),
      ),
      created = await register.execute({
        email,
        password: 'senha-real-de-teste-123',
        firstName: 'Responsável',
        lastName: 'Convidado',
        source: 'guardian-invitation',
        userAgent: null,
        ip: null,
      }),
      claims = await issuer.verifyAccessToken(created.tokens.accessToken)
    // Desde o corte da área dos pais do Kids, o cadastro pelo convite abre a sessão regular.
    if (!claims?.sid) throw new Error('Sessão regular não foi validada no Auth real.')
    const recipient: VerifiedActor = {
      actorId: claims.sub,
      sessionId: claims.sid,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      familyId: null,
      authorizationVersion: 1,
    }
    expect(await service.preview(recipient, issued.delivery.token)).toMatchObject({
      state: 'pending',
      profileId: home.profileId,
    })
    expect(
      await service.accept(recipient, issued.delivery.token, randomUUID(), true),
    ).toMatchObject({ profileId: home.profileId })
    expect(
      await current().db.select().from(familyMembers).where(eq(familyMembers.userId, claims.sub)),
    ).toEqual([])
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.principalUserId, claims.sub)),
    ).toEqual([])
    expect(
      (
        await new DrizzleFamilyRepository(current().db, randomUUID).listGuardedProfiles(
          recipient,
          new Date(),
          { limit: 25, after: null },
        )
      ).profiles,
    ).toMatchObject([{ profileId: home.profileId, guardian: { role: 'companion' } }])
  })

  async function closeParentSession(parent: VerifiedActor) {
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, parent.sessionId))
  }

  test('comando parental revalida SID: criar família após encerrar a sessão não grava', async () => {
    const userId = await newUser(),
      service = new GuardianService(repository, () => now),
      resolved = await service.resolveParentSession(userId, actor(userId).sessionId),
      familyId = randomUUID()
    await closeParentSession(resolved.actor)
    expect(await rejectionOf(() => service.createFamily(resolved.actor, familyId))).toBeInstanceOf(
      UnauthorizedError,
    )
    expect(
      await current().db.select().from(familyAccounts).where(eq(familyAccounts.id, familyId)),
    ).toEqual([])
  })

  test('comando parental revalida SID: emitir e retirar convite exigem sessão ainda aberta', async () => {
    const fixture = await invitationFixture(),
      parent = actor(fixture.principalId)
    await closeParentSession(parent)
    expect(
      await rejectionOf(() =>
        fixture.service.issue(
          parent,
          {
            ...fixture.command,
            requestId: randomUUID(),
          },
          true,
        ),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    expect(
      await rejectionOf(() =>
        fixture.service.withdraw(
          parent,
          {
            invitationId: fixture.issued.invitationId,
            expectedVersion: 1,
            requestId: randomUUID(),
          },
          true,
        ),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.issuedBy, fixture.principalId))
      ).map((row) => row.state),
    ).toEqual(['pending'])
  })

  test('comando parental revalida SID: aceite encerrado não cria guarda nem consome convite', async () => {
    const fixture = await invitationFixture(),
      parent = actor(fixture.recipientId)
    await closeParentSession(parent)
    expect(
      await rejectionOf(() => fixture.service.accept(parent, fixture.token, randomUUID(), true)),
    ).toBeInstanceOf(UnauthorizedError)
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.id, fixture.issued.invitationId))
      )[0]?.state,
    ).toBe('pending')
    expect(
      await repository.authorizeGuardian(
        fixture.recipientId,
        fixture.profileId,
        'read_progress',
        now,
        true,
      ),
    ).toBeNull()
  })

  test('comando parental revalida SID: sessão encerrada não retira acompanhante', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      parent = actor(home.principalId),
      service = governanceService()
    await closeParentSession(parent)
    expect(
      await rejectionOf(() =>
        removeGuardianWithBothTestActors(
          service,
          parent,
          {
            profileId: home.profileId,
            guardianUserId: guest.userId,
            expectedVersion: 1,
            requestId: randomUUID(),
          },
          true,
        ),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    expect(
      await repository.authorizeGuardian(guest.userId, home.profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('comando parental exige autenticação recente real, mesmo recebendo confirmação antiga da borda', async () => {
    const fixture = await invitationFixture(),
      guest = await companion(fixture.profileId),
      stalePrincipal = await parentSession(
        fixture.principalId,
        Math.floor(now.getTime() / 1000) - 901,
      ),
      staleRecipient = await parentSession(
        fixture.recipientId,
        Math.floor(now.getTime() / 1000) - 901,
      ),
      principal = { ...actor(fixture.principalId), sessionId: stalePrincipal.sessionId },
      recipient = { ...actor(fixture.recipientId), sessionId: staleRecipient.sessionId }
    const operations = [
      () => fixture.service.issue(principal, { ...fixture.command, requestId: randomUUID() }, true),
      () =>
        fixture.service.withdraw(
          principal,
          {
            invitationId: fixture.issued.invitationId,
            expectedVersion: 1,
            requestId: randomUUID(),
          },
          true,
        ),
      () => fixture.service.accept(recipient, fixture.token, randomUUID(), true),
      () =>
        removeGuardianWithBothTestActors(
          governanceService(),
          principal,
          {
            profileId: fixture.profileId,
            guardianUserId: guest.userId,
            expectedVersion: 1,
            requestId: randomUUID(),
          },
          true,
        ),
    ]
    for (const operation of operations)
      expect(await rejectionOf(operation)).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.id, fixture.issued.invitationId))
      )[0]?.state,
    ).toBe('pending')
    expect(
      await repository.authorizeGuardian(
        guest.userId,
        fixture.profileId,
        'read_progress',
        now,
        true,
      ),
    ).not.toBeNull()
  })

  test.each([
    'proof',
    'guardian',
    'session',
    'recent',
    'window',
  ] as const)('comando parental desfaz reemissão e auditoria se o prazo %s vence durante o SQL', async (kind) => {
    const fixture = await invitationFixture(),
      parent = { ...actor(fixture.principalId) },
      deadline = new Date(now.getTime() + 500)
    if (kind === 'session')
      await current()
        .db.update(refreshTokenFamilies)
        .set({ expiresAt: deadline })
        .where(eq(refreshTokenFamilies.id, parent.sessionId))
    if (kind === 'recent') {
      const session = await parentSession(
        fixture.principalId,
        Math.floor(now.getTime() / 1000) - 899,
      )
      parent.sessionId = session.sessionId
    }
    if (kind === 'guardian')
      await current()
        .db.update(profileGuardians)
        .set({ endsAt: deadline })
        .where(
          and(
            eq(profileGuardians.profileId, fixture.profileId),
            eq(profileGuardians.userId, fixture.principalId),
          ),
        )
    if (kind === 'proof') {
      const [guard] = await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, fixture.profileId),
            eq(profileGuardians.userId, fixture.principalId),
          ),
        )
      if (!guard) throw new Error('Guarda ausente.')
      await current()
        .db.update(guardianAuthorities)
        .set({ expiresAt: deadline })
        .where(eq(guardianAuthorities.id, guard.authorityDecisionRef))
    }
    let completed = false
    const observedDb = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."audit_logs"')) completed = true
      }),
      clock = () =>
        completed
          ? new Date(now.getTime() + (kind === 'window' ? 2001 : kind === 'recent' ? 1001 : 700))
          : now,
      service = new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(observedDb, randomUUID, clock),
        () => now,
        randomUUID,
      ),
      requestId = randomUUID()
    expect(
      await rejectionOf(() =>
        service.issue(
          parent,
          {
            ...fixture.command,
            requestId,
            replaces: { invitationId: fixture.issued.invitationId, expectedVersion: 1 },
          },
          true,
        ),
      ),
    ).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
    expect(completed).toBe(true)
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.issuedBy, fixture.principalId))
      ).map((row) => ({ id: row.id, state: row.state, version: row.version })),
    ).toEqual([{ id: fixture.issued.invitationId, state: 'pending', version: 1 }])
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, requestId)),
    ).toEqual([])
  })

  test('comando parental desfaz aceite se o convite vence durante a auditoria', async () => {
    const fixture = await invitationFixture(),
      requestId = randomUUID()
    await current()
      .db.update(guardianInvitations)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(eq(guardianInvitations.id, fixture.issued.invitationId))
    let completed = false
    const observedDb = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."audit_logs"')) completed = true
      }),
      clock = () => (completed ? new Date(now.getTime() + 700) : now),
      service = new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(observedDb, randomUUID, clock),
        () => now,
        randomUUID,
      )
    expect(
      await rejectionOf(() =>
        service.accept(actor(fixture.recipientId), fixture.token, requestId, true),
      ),
    ).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
    expect(completed).toBe(true)
    expect(
      (
        await current()
          .db.select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.id, fixture.issued.invitationId))
      )[0]?.state,
    ).toBe('pending')
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(
          and(
            eq(profileGuardians.profileId, fixture.profileId),
            eq(profileGuardians.userId, fixture.recipientId),
          ),
        ),
    ).toEqual([])
    expect(
      await current()
        .db.select()
        .from(guardianAuthorities)
        .where(eq(guardianAuthorities.id, fixture.issued.invitationId)),
    ).toEqual([])
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, requestId)),
    ).toEqual([])
  })

  test('comando parental desfaz criação da família se a sessão vence durante a gravação', async () => {
    const userId = await newUser(),
      parent = actor(userId),
      familyId = randomUUID()
    await current()
      .db.update(refreshTokenFamilies)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(eq(refreshTokenFamilies.id, parent.sessionId))
    let completed = false
    const observedDb = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."family_members"')) completed = true
      }),
      clock = () => (completed ? new Date(now.getTime() + 700) : now),
      service = new GuardianService(
        new DrizzleFamilyRepository(observedDb, randomUUID, clock),
        () => now,
      )
    expect(await rejectionOf(() => service.createFamily(parent, familyId))).toMatchObject({
      code: 'FAMILY_AUTHORITY_UNAVAILABLE',
    })
    expect(completed).toBe(true)
    expect(
      await current().db.select().from(familyAccounts).where(eq(familyAccounts.id, familyId)),
    ).toEqual([])
    expect(
      await current().db.select().from(familyMembers).where(eq(familyMembers.familyId, familyId)),
    ).toEqual([])
  })

  test('comando parental desfaz retirada e sessões de estudo se a prova vence durante a auditoria', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['read_progress', 'organize_activities']),
      requestId = randomUUID(),
      opened = await openStudySession(guest.userId, home.profileId)
    const [principal] = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, home.profileId),
          eq(profileGuardians.userId, home.principalId),
        ),
      )
    if (!principal) throw new Error('Guarda ausente.')
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(eq(guardianAuthorities.id, principal.authorityDecisionRef))
    const pending = await governanceService().request(
      actor(home.principalId),
      {
        profileId: home.profileId,
        targetUserId: guest.userId,
        expectedGuardianVersion: 1,
        requestId: randomUUID(),
      },
      true,
    )
    let completed = false
    const observedDb = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."audit_logs"')) completed = true
      }),
      clock = () => (completed ? new Date(now.getTime() + 700) : now),
      service = governanceService(observedDb, clock)
    expect(
      await rejectionOf(() =>
        service.respond(
          actor(guest.userId),
          {
            changeId: pending.changeId,
            expectedVersion: 1,
            decision: 'approve',
            requestId,
          },
          true,
        ),
      ),
    ).toMatchObject({ code: 'FAMILY_AUTHORITY_UNAVAILABLE' })
    expect(completed).toBe(true)
    expect(
      await repository.authorizeGuardian(guest.userId, home.profileId, 'read_progress', now, true),
    ).not.toBeNull()
    expect(
      await opened.studies.validateSession(opened.claim, guest.userId, home.profileId, now),
    ).toBe(true)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, requestId)),
    ).toEqual([])
  })

  test('diretório de famílias revalida a sessão atual e o prazo da associação até o retorno', async () => {
    const home = await household(),
      parent = actor(home.principalId),
      service = new GuardianService(repository, () => now)
    await closeParentSession(parent)
    expect(await rejectionOf(() => service.listFamilies(parent))).toBeInstanceOf(UnauthorizedError)
    const otherParent = await directoryActor(home.principalId)
    await current()
      .db.update(familyMembers)
      .set({ endsAt: new Date(now.getTime() + 500) })
      .where(
        and(eq(familyMembers.familyId, home.family.id), eq(familyMembers.userId, home.principalId)),
      )
    const bounded = new GuardianService(
      new DrizzleFamilyRepository(current().db, randomUUID, () => new Date(now.getTime() + 700)),
      () => now,
    )
    expect(await rejectionOf(() => bounded.listFamilies(otherParent))).toMatchObject({
      code: 'FAMILY_AUTHORITY_UNAVAILABLE',
    })
  })

  test('convite entrega segredo uma vez e mantém somente hash; replay não aumenta permissões', async () => {
    const fixture = await invitationFixture()
    expect(fixture.token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const [stored] = await current()
      .db.select()
      .from(guardianInvitations)
      .where(eq(guardianInvitations.id, fixture.issued.invitationId))
    expect(stored?.tokenHash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(stored)).not.toContain(fixture.token)
    const replay = await fixture.service.issue(actor(fixture.principalId), fixture.command, true)
    expect(replay).toEqual({
      invitationId: fixture.issued.invitationId,
      version: 1,
      delivery: null,
    })
    let conflict: unknown = null
    try {
      await fixture.service.issue(
        actor(fixture.principalId),
        { ...fixture.command, permissions: ['read_progress'] },
        true,
      )
    } catch (error) {
      conflict = error
    }
    expect(conflict).toBeInstanceOf(GuardianVersionConflictError)
    expect(
      await repository.authorizeGuardian(
        fixture.recipientId,
        fixture.profileId,
        'read_progress',
        now,
        true,
      ),
    ).toBeNull()
  })

  test('conta errada não consome convite; dois aceites concorrentes produzem uma única relação', async () => {
    const fixture = await invitationFixture()
    const stranger = await newUser()
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(stranger), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const accepted = await Promise.all([
      fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
    ])
    expect(accepted[0]).toEqual(accepted[1])
    const guards = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, fixture.profileId),
          eq(profileGuardians.userId, fixture.recipientId),
        ),
      )
    expect(guards).toHaveLength(1)
    expect(guards[0]?.permissions).toEqual(['manage_consents', 'read_progress'])
    expect(
      await repository.authorizeMember(
        fixture.family.id,
        fixture.recipientId,
        'manage_billing',
        now,
      ),
    ).toBeNull()
    const audit = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, fixture.issued.invitationId),
          eq(auditLogs.action, 'auth.guardian.invitation_accepted'),
        ),
      )
    expect(audit).toHaveLength(1)
    expect(JSON.stringify(audit)).not.toContain(fixture.token)
  })

  test('reemissão invalida segredo anterior atomicamente e não o restaura em replay', async () => {
    const fixture = await invitationFixture()
    const replacementCommand = {
      ...fixture.command,
      requestId: randomUUID(),
      replaces: { invitationId: fixture.issued.invitationId, expectedVersion: 1 },
    }
    const replacement = await fixture.service.issue(
      actor(fixture.principalId),
      replacementCommand,
      true,
    )
    if (!replacement.delivery) throw new Error('Reemissão deve entregar o segredo novo.')
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      (await fixture.service.issue(actor(fixture.principalId), fixture.command, true)).delivery,
    ).toBeNull()
    expect(
      await rejectionOf(() =>
        fixture.service.issue(
          actor(fixture.principalId),
          { ...replacementCommand, requestId: randomUUID() },
          true,
        ),
      ),
    ).toBeInstanceOf(GuardianVersionConflictError)
    const accepted = await fixture.service.accept(
      actor(fixture.recipientId),
      replacement.delivery.token,
      randomUUID(),
      true,
    )
    expect(accepted.profileId).toBe(fixture.profileId)
  })

  test('convite expira na borda exata e exige autoridade atual do emitente', async () => {
    const expired = await invitationFixture(),
      expiry = new Date(now.getTime() + 7 * 86_400_000),
      currentParent = await parentSession(
        expired.recipientId,
        Math.floor(expiry.getTime() / 1000),
        expiry,
      )
    expect(
      await rejectionOf(() =>
        invitationService(expiry).accept(
          { ...actor(expired.recipientId), sessionId: currentParent.sessionId },
          expired.token,
          randomUUID(),
          true,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const revoked = await invitationFixture()
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
      .where(
        and(
          eq(profileGuardians.profileId, revoked.profileId),
          eq(profileGuardians.userId, revoked.principalId),
        ),
      )
    expect(
      await rejectionOf(() =>
        revoked.service.accept(actor(revoked.recipientId), revoked.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('replay de aceite não ressuscita acompanhante removido nem autoriza reinvitar a si', async () => {
    const fixture = await invitationFixture()
    await fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true)
    await removeGuardianWithBothTestSessions({
      actorUserId: fixture.principalId,
      actorSessionId: actor(fixture.principalId).sessionId,
      profileId: fixture.profileId,
      guardianUserId: fixture.recipientId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        fixture.service.issue(
          actor(fixture.recipientId),
          { ...fixture.command, requestId: randomUUID() },
          true,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('falha ao auditar aceite não consome convite nem cria autoridade ou guardião', async () => {
    const fixture = await invitationFixture()
    const tag = `reject_invite_audit_${randomUUID().replaceAll('-', '')}`
    await current().sql.unsafe(
      `create function auth.${tag}() returns trigger language plpgsql as $$ begin if NEW.action = 'auth.guardian.invitation_accepted' then raise exception 'synthetic invitation audit failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      `create trigger ${tag} before insert on auth.audit_logs for each row execute function auth.${tag}()`,
    )
    try {
      expect(
        await databaseError(() =>
          fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
        ),
      ).toBe('P0001')
    } finally {
      await current().sql.unsafe(`drop trigger ${tag} on auth.audit_logs`)
      await current().sql.unsafe(`drop function auth.${tag}()`)
    }
    const [invitation] = await current()
      .db.select()
      .from(guardianInvitations)
      .where(eq(guardianInvitations.id, fixture.issued.invitationId))
    expect(invitation?.state).toBe('pending')
    expect(
      await repository.authorizeGuardian(
        fixture.recipientId,
        fixture.profileId,
        'read_progress',
        now,
        true,
      ),
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(guardianAuthorities)
        .where(eq(guardianAuthorities.id, fixture.issued.invitationId)),
    ).toHaveLength(0)
    expect(
      (await fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true))
        .profileId,
    ).toBe(fixture.profileId)
  })

  test('retirada invalida convites anteriores e só emissão nova pode restabelecer', async () => {
    const fixture = await invitationFixture()
    const pending = await fixture.service.issue(
      actor(fixture.principalId),
      { ...fixture.command, requestId: randomUUID() },
      true,
    )
    if (!pending.delivery) throw new Error('Segredo do segundo convite ausente.')
    const previousToken = pending.delivery.token
    await fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true)
    await removeGuardianWithBothTestSessions({
      actorUserId: fixture.principalId,
      actorSessionId: actor(fixture.principalId).sessionId,
      profileId: fixture.profileId,
      guardianUserId: fixture.recipientId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), previousToken, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const fresh = await fixture.service.issue(
      actor(fixture.principalId),
      { ...fixture.command, requestId: randomUUID() },
      true,
    )
    if (!fresh.delivery) throw new Error('Novo convite deve entregar segredo.')
    const restored = await fixture.service.accept(
      actor(fixture.recipientId),
      fresh.delivery.token,
      randomUUID(),
      true,
    )
    expect(restored.authorizationVersion).toBe(3)
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), previousToken, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('email de destinatário cadastrado não transfere convite para outra conta', async () => {
    const fixture = await invitationFixture()
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, fixture.recipientId))
    if (!recipient) throw new Error('Destinatário ausente.')
    await current()
      .db.update(users)
      .set({ email: `changed-${randomUUID()}@example.invalid` })
      .where(eq(users.id, fixture.recipientId))
    const impostor = await newUser()
    await current().db.update(users).set({ email: recipient.email }).where(eq(users.id, impostor))
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(impostor), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await repository.authorizeGuardian(impostor, fixture.profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('principal pode retirar convite pendente com versão; retry não duplica auditoria', async () => {
    const fixture = await invitationFixture()
    const command = {
      invitationId: fixture.issued.invitationId,
      expectedVersion: 1,
      requestId: randomUUID(),
    }
    const stranger = await newUser()
    expect(
      await rejectionOf(() => fixture.service.withdraw(actor(stranger), command, true)),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        fixture.service.withdraw(
          actor(fixture.principalId),
          { ...command, expectedVersion: 2 },
          true,
        ),
      ),
    ).toBeInstanceOf(GuardianVersionConflictError)
    expect(await fixture.service.withdraw(actor(fixture.principalId), command, true)).toEqual({
      version: 2,
    })
    expect(await fixture.service.withdraw(actor(fixture.principalId), command, true)).toEqual({
      version: 2,
    })
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const audit = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, command.invitationId),
          eq(auditLogs.action, 'auth.guardian.invitation_withdrawn'),
        ),
      )
    expect(audit).toHaveLength(1)
  })

  test('retirada e aceite concorrentes têm uma única transição vencedora', async () => {
    const fixture = await invitationFixture()
    const [accepted, withdrawn] = await Promise.allSettled([
      fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      fixture.service.withdraw(
        actor(fixture.principalId),
        { invitationId: fixture.issued.invitationId, expectedVersion: 1, requestId: randomUUID() },
        true,
      ),
    ])
    expect([accepted, withdrawn].filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const currentGuardian = await repository.authorizeGuardian(
      fixture.recipientId,
      fixture.profileId,
      'read_progress',
      now,
      true,
    )
    expect(currentGuardian !== null).toBe(accepted.status === 'fulfilled')
  })

  async function openStudySession(
    accountUserId: string,
    profileId: string,
    deviceHash = randomUUID().replaceAll('-', '').padEnd(64, '0'),
  ) {
    const studies = new DrizzleStudyAccessRepository(current().db)
    const grant = await studies.createGrant({
      accountUserId,
      profileId,
      deviceHash,
      label: 'Tablet de teste',
      expiresAt: new Date(now.getTime() + 86_400_000),
      now,
    })
    expect(grant).not.toBeNull()
    if (!grant) throw new Error('Autorização do aparelho deveria existir.')
    const sessionId = randomUUID()
    const claim = {
      kind: 'student',
      sessionId,
      deviceId: grant.deviceId,
      grantId: grant.id,
    } as const
    // Ordem real do caso de uso: ativar primeiro; persistir a família ao emitir tokens depois.
    expect(await studies.activate(deviceHash, profileId, sessionId, now)).not.toBeNull()
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId: accountUserId,
        kidsContext: claim,
        expiresAt: new Date(now.getTime() + 3_600_000),
        createdAt: now,
        updatedAt: now,
      })
    return { studies, grant, claim, deviceHash }
  }

  function learnerService(db = current().db, clock: () => Date = () => now) {
    return new LearnerProfileDetailsService(
      new DrizzleLearnerProfileRepository(db, randomUUID, clock),
    )
  }

  async function learnerFixture() {
    const home = await household(),
      guest = await companion(home.profileId, ['organize_activities']),
      opened = await openStudySession(guest.userId, home.profileId)
    const claims: AccessTokenClaims = {
      sub: home.profileId,
      pfl: { accountId: guest.userId },
      kids: opened.claim,
      email: '',
      firstName: '',
      lastName: '',
      role: 'customer',
      status: 'active',
    }
    return { home, guest, opened, claims, service: learnerService() }
  }

  function certificateRequest(f: Awaited<ReturnType<typeof learnerFixture>>) {
    return {
      purpose: 'learner_certificate_identity' as const,
      actor: {
        userId: f.guest.userId,
        profileId: f.home.profileId,
        sessionId: f.opened.claim.sessionId,
      },
    }
  }

  test('certificado nativo usa a sessão de B e preserva o criador A após remoção física', async () => {
    const f = await learnerFixture(),
      request = certificateRequest(f),
      reader = new DrizzleLearnerCertificateIdentityRepository(current().db, () => now)
    await current()
      .db.update(profiles)
      .set({
        name: 'Nome privado confirmado',
        publicNickname: 'Criadora Azul',
        identityConfirmedAt: now,
      })
      .where(eq(profiles.id, f.home.profileId))
    const aggregate = FamilyAccountAggregate.restore(f.home.family)
    aggregate.losePrincipal(f.home.principalId, now)
    const recovered = aggregate.toSnapshot()
    // Fixture: a perda da conta financeira não muda a custódia nem a proveniência da criança.
    await current().db.transaction(async (tx) => {
      await tx
        .update(familyAccounts)
        .set({
          state: recovered.state,
          principalUserId: recovered.principalUserId,
          version: recovered.version,
          updatedAt: new Date(recovered.updatedAt),
        })
        .where(eq(familyAccounts.id, f.home.family.id))
      await tx.delete(users).where(eq(users.id, f.home.principalId))
    })
    expect(
      await current().db.select().from(users).where(eq(users.id, f.home.principalId)),
    ).toHaveLength(0)
    expect(await reader.read(request)).toMatchObject({
      state: 'resolved',
      request,
      identity: {
        kind: 'learner_profile',
        profileId: f.home.profileId,
        creatorAccountSnapshotId: f.home.principalId,
      },
      certificateIdentity: { fullName: 'Nome privado confirmado', confirmed: true },
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    })
    expect(
      (await reader.read({ ...request, actor: { ...request.actor, userId: f.home.principalId } }))
        .state,
    ).toBe('denied')
    expect(
      (await reader.read({ ...request, actor: { ...request.actor, profileId: randomUUID() } }))
        .state,
    ).toBe('denied')
    expect(
      (
        await reader.read({
          ...request,
          actor: { ...request.actor, sessionId: parentSessions.get(f.guest.userId)! },
        })
      ).state,
    ).toBe('denied')
  })

  test('certificado nativo não confirma nome por licença e conserva a janela original até a devolução', async () => {
    const f = await learnerFixture(),
      request = certificateRequest(f),
      reader = new DrizzleLearnerCertificateIdentityRepository(current().db, () => now)
    expect(await reader.read(request)).toMatchObject({
      state: 'resolved',
      certificateIdentity: { confirmed: false },
    })
    await current()
      .db.update(studyGrants)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(eq(studyGrants.id, f.opened.grant.id))
    expect(await reader.read(request)).toMatchObject({
      state: 'resolved',
      validUntil: new Date(now.getTime() + 500).toISOString(),
    })
    let read = false
    const db = observedDatabase((query) => {
      if (query.includes('from "auth"."profile_creation_intents"')) read = true
    })
    const late = new DrizzleLearnerCertificateIdentityRepository(db, () =>
      read ? new Date(now.getTime() + 501) : now,
    )
    expect(await rejectionOf(() => late.read(request))).toMatchObject({
      code: 'STUDY_AUTHORITY_UNAVAILABLE',
    })
    expect(read).toBe(true)
    await current()
      .db.update(studyGrants)
      .set({ revokedAt: now })
      .where(eq(studyGrants.id, f.opened.grant.id))
    expect((await reader.read(request)).state).toBe('denied')
  })

  test('certificado nativo só expõe nome privado na fonte interna com sessão de estudo atual', async () => {
    const f = await learnerFixture(),
      request = certificateRequest(f),
      secret = 'synthetic-certificate-token',
      service = new ReadLearnerCertificateIdentityService(
        new DrizzleLearnerCertificateIdentityRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(learnerCertificateIdentityRoutes({ service, internalToken: secret })),
      send = (headers: Record<string, string>) =>
        app.handle(
          new Request('http://local/auth/internal/learner-certificate-identity', {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(request),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'wrong' },
      { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
      { 'x-internal-token': secret, 'x-auth-user-id': f.guest.userId },
    ]
    for (const headers of invalidHeaders) expect((await send(headers)).status).toBe(401)
    const response = await send({ 'x-internal-token': secret })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const body = await response.json()
    expect(body).toMatchObject({
      state: 'resolved',
      request,
      certificateIdentity: { confirmed: false },
    })
    expect(body).not.toHaveProperty('verifiedActor')
    expect(body).not.toHaveProperty('familyId')
  })

  function legacyOriginRequest(f: Awaited<ReturnType<typeof learnerFixture>>) {
    return {
      purpose: 'learner_legacy_access_origin' as const,
      actor: {
        userId: f.guest.userId,
        profileId: f.home.profileId,
        sessionId: f.opened.claim.sessionId,
      },
    }
  }
  test('origem legada do estudo separa criador A, autorizador B e registro financeiro C após remoção física', async () => {
    const f = await learnerFixture(),
      legacyAccountId = await newUser(),
      request = legacyOriginRequest(f),
      repository = new DrizzleLearnerLegacyAccessOriginRepository(current().db, () => now)
    await current()
      .db.update(familyAccounts)
      .set({ legacyOwnerUserId: legacyAccountId })
      .where(eq(familyAccounts.id, f.home.family.id))
    const aggregate = FamilyAccountAggregate.restore(f.home.family)
    aggregate.losePrincipal(f.home.principalId, now)
    const recovered = aggregate.toSnapshot()
    await current().db.transaction(async (tx) => {
      await tx
        .update(familyAccounts)
        .set({
          state: recovered.state,
          principalUserId: null,
          version: recovered.version,
          updatedAt: new Date(recovered.updatedAt),
        })
        .where(eq(familyAccounts.id, f.home.family.id))
      await tx.delete(users).where(inArray(users.id, [f.home.principalId, legacyAccountId]))
    })
    const result = await repository.read(request)
    expect(result).toMatchObject({
      state: 'resolved',
      request,
      identity: {
        kind: 'learner_profile',
        profileId: f.home.profileId,
        creatorAccountSnapshotId: f.home.principalId,
      },
      family: { familyId: f.home.family.id, legacyAccountId },
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    })
    expect(result).not.toHaveProperty('license')
    expect(
      (
        await repository.read({
          ...request,
          actor: { ...request.actor, userId: f.home.principalId },
        })
      ).state,
    ).toBe('denied')
    expect(
      (
        await repository.read({
          ...request,
          actor: { ...request.actor, sessionId: parentSessions.get(f.guest.userId)! },
        })
      ).state,
    ).toBe('denied')
  })
  test('origem legada ausente não inventa comprador e a janela original cobre a leitura da família', async () => {
    const f = await learnerFixture(),
      request = legacyOriginRequest(f),
      repository = new DrizzleLearnerLegacyAccessOriginRepository(current().db, () => now)
    await current()
      .db.update(familyAccounts)
      .set({ legacyOwnerUserId: null })
      .where(eq(familyAccounts.id, f.home.family.id))
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      family: { familyId: f.home.family.id, legacyAccountId: null },
    })
    await current()
      .db.update(studyGrants)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(eq(studyGrants.id, f.opened.grant.id))
    expect(await repository.read(request)).toMatchObject({
      state: 'resolved',
      validUntil: new Date(now.getTime() + 500).toISOString(),
    })
    let read = false
    const db = observedDatabase((query) => {
        if (query.includes('from "auth"."family_accounts"')) read = true
      }),
      late = new DrizzleLearnerLegacyAccessOriginRepository(db, () =>
        read ? new Date(now.getTime() + 501) : now,
      )
    expect(await rejectionOf(() => late.read(request))).toMatchObject({
      code: 'STUDY_AUTHORITY_UNAVAILABLE',
    })
    expect(read).toBe(true)
    await current()
      .db.update(studyGrants)
      .set({ revokedAt: now })
      .where(eq(studyGrants.id, f.opened.grant.id))
    expect((await repository.read(request)).state).toBe('denied')
  })
  test('origem legada só tem fonte HTTP privada com sessão atual, sem preço ou direito fabricado', async () => {
    const f = await learnerFixture(),
      request = legacyOriginRequest(f),
      secret = 'synthetic-legacy-origin-token',
      service = new ReadLearnerLegacyAccessOriginService(
        new DrizzleLearnerLegacyAccessOriginRepository(current().db, () => now),
      ),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(learnerLegacyAccessOriginRoutes({ service, internalToken: secret })),
      send = (headers: Record<string, string>, body: unknown = request) =>
        app.handle(
          new Request('http://local/auth/internal/learner-legacy-access-origin', {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(body),
          }),
        )
    const invalidHeaders: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'wrong' },
      { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
      { 'x-internal-token': secret, 'x-auth-user-id': f.guest.userId },
    ]
    for (const headers of invalidHeaders) expect((await send(headers)).status).toBe(401)
    expect(
      (await send({ 'x-internal-token': secret }, { ...request, legacyAccountId: f.guest.userId }))
        .status,
    ).toBe(400)
    const response = await send({ 'x-internal-token': secret })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const result = await response.json()
    expect(result).toMatchObject({
      state: 'resolved',
      request,
      family: { familyId: f.home.family.id, legacyAccountId: f.home.principalId },
    })
    for (const key of [
      'license',
      'price',
      'email',
      'studentName',
      'principalUserId',
      'verifiedActor',
    ])
      expect(result).not.toHaveProperty(key)
  })

  function learnerEdit(nickname = 'Criadora Azul') {
    return {
      requestId: randomUUID(),
      expectedDetailsVersion: 1,
      expectedAuthorizationVersion: 1,
      changes: { publicNickname: nickname },
    }
  }

  test('autoedição mantém o perfil legado de estudo e separa o recibo parental do mesmo emissor', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId),
      opened = await openStudySession(userId, profileId),
      service = learnerService()
    const claims: AccessTokenClaims = {
      sub: profileId,
      pfl: { accountId: userId },
      kids: opened.claim,
      email: '',
      firstName: '',
      lastName: '',
      role: 'customer',
      status: 'active',
    }
    const first = learnerEdit()
    expect(await service.edit(claims, first)).toMatchObject({ detailsVersion: 2 })
    expect(await service.edit(claims, first)).toMatchObject({ detailsVersion: 2 })
    await repository.preserveLegacyOwner(userId, profileId, now)
    const requestId = randomUUID(),
      parentCommand = {
        ...editCommand(),
        requestId,
        expectedDetailsVersion: 2,
        changes: { publicNickname: 'Apelido definido' },
      }
    await detailsService().edit(actor(userId), profileId, parentCommand)
    expect(
      await rejectionOf(() =>
        service.edit(claims, {
          ...learnerEdit('Apelido definido'),
          requestId,
          expectedDetailsVersion: 2,
        }),
      ),
    ).toMatchObject({ code: 'PROFILE_DETAILS_REQUEST_CONFLICT' })
    expect((await service.read(claims)).detailsVersion).toBe(3)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, requestId)),
    ).toHaveLength(1)
  })

  test.each([
    'proof',
    'window',
  ] as const)('leitura da autoedição conserva o prazo %s até devolver a identidade', async (kind) => {
    const f = await learnerFixture()
    if (kind === 'proof')
      await current()
        .db.update(guardianAuthorities)
        .set({ expiresAt: new Date(now.getTime() + 500) })
        .where(eq(guardianAuthorities.id, f.guest.authorityId))
    let readAuthority = false
    const db = observedDatabase((query) => {
        if (query.includes('from "auth"."profile_guardians"')) readAuthority = true
      }),
      service = learnerService(db, () =>
        readAuthority ? new Date(now.getTime() + (kind === 'window' ? 2001 : 700)) : now,
      )
    expect(await rejectionOf(() => service.read(f.claims))).toMatchObject({
      code: 'STUDY_AUTHORITY_UNAVAILABLE',
    })
    expect(readAuthority).toBe(true)
  })

  test('autoedição de estudo usa autorização do acompanhante e mantém cadastro privado e dono histórico', async () => {
    const f = await learnerFixture(),
      command = {
        ...learnerEdit(),
        changes: { publicNickname: 'Minha  criação', whatsapp: '11912345678' },
      }
    const before = await f.service.read(f.claims)
    expect(before).toMatchObject({
      profileId: f.home.profileId,
      detailsVersion: 1,
      authorizationVersion: 1,
      label: 'Criador(a)',
    })
    expect(Object.keys(before).sort()).toEqual([
      'authorizationVersion',
      'detailsVersion',
      'identityConfirmed',
      'label',
      'profileId',
      'publicNickname',
      'whatsapp',
    ])
    expect(await f.service.edit(f.claims, command)).toEqual({
      requestId: command.requestId,
      profileId: f.home.profileId,
      detailsVersion: 2,
    })
    expect(await f.service.read(f.claims)).toMatchObject({
      detailsVersion: 2,
      publicNickname: 'Minha criação',
      whatsapp: '11912345678',
      label: 'Minha criação',
    })
    const [saved] = await current()
      .db.select()
      .from(profiles)
      .where(eq(profiles.id, f.home.profileId))
    expect(saved).toMatchObject({
      name: 'Criança Teste',
      birthDate: '2018-01-10',
      accountUserId: f.home.principalId,
      voiceInputEnabled: false,
      publicProfileEnabled: false,
    })
    expect(
      await current()
        .db.select()
        .from(profileVoiceInputEvents)
        .where(eq(profileVoiceInputEvents.profileId, f.home.profileId)),
    ).toEqual([])
    expect(
      (
        await current()
          .db.select()
          .from(auditLogs)
          .where(eq(auditLogs.requestId, command.requestId))
      )[0],
    ).toMatchObject({
      actorId: f.guest.userId,
      targetId: f.home.profileId,
      action: 'auth.profile.self_details_updated',
    })
  })

  test('autoedição não aceita outro perfil, campo parental ou suporte', async () => {
    const f = await learnerFixture(),
      sibling = await legacyProfile(f.home.principalId)
    await repository.preserveLegacyOwner(f.home.principalId, sibling, now)
    expect(await rejectionOf(() => f.service.read({ ...f.claims, sub: sibling }))).toMatchObject({
      code: 'STUDY_ACCESS_REQUIRED',
    })
    expect(
      await rejectionOf(() => f.service.edit({ ...f.claims, sub: sibling }, learnerEdit())),
    ).toMatchObject({ code: 'STUDY_ACCESS_REQUIRED' })
    for (const changes of [
      { name: 'Nome vedado' },
      { birthDate: '2019-01-01' },
      { voiceInputEnabled: true },
      { publicProfileEnabled: true },
      { avatarUrl: 'https://example.invalid/avatar.png' },
      {},
    ]) {
      const command = { ...learnerEdit(), changes }
      expect(await rejectionOf(() => f.service.edit(f.claims, command))).toBeInstanceOf(z.ZodError)
    }
    expect(
      await rejectionOf(() => f.service.read({ ...f.claims, act: { sub: f.home.principalId } })),
    ).toBeInstanceOf(ForbiddenError)
    expect((await f.service.read(f.claims)).detailsVersion).toBe(1)
  })

  test('autoedição repete recibo, conflita no pedido alterado e revalida autorização no retry', async () => {
    const f = await learnerFixture(),
      command = learnerEdit(),
      first = await f.service.edit(f.claims, command)
    expect(await f.service.edit(f.claims, command)).toEqual(first)
    expect(
      await rejectionOf(() =>
        f.service.edit(f.claims, { ...command, changes: { publicNickname: 'Outra tentativa' } }),
      ),
    ).toMatchObject({ code: 'PROFILE_DETAILS_REQUEST_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(profileDetailsOperations)
        .where(eq(profileDetailsOperations.requestId, command.requestId)),
    ).toHaveLength(1)
    await removeGuardianWithBothTestSessions({
      actorUserId: f.home.principalId,
      actorSessionId: actor(f.home.principalId).sessionId,
      profileId: f.home.profileId,
      guardianUserId: f.guest.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(await rejectionOf(() => f.service.edit(f.claims, command))).toMatchObject({
      code: 'STUDY_ACCESS_REQUIRED',
    })
    expect(await rejectionOf(() => f.service.read(f.claims))).toMatchObject({
      code: 'STUDY_ACCESS_REQUIRED',
    })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, f.home.profileId)))[0]
        ?.status,
    ).toBe('active')
  })

  test('autoedição disputa a mesma versão com o principal, sem sobrescrever nem reutilizar recibo parental', async () => {
    const f = await learnerFixture(),
      parent = detailsService(),
      parentCommand = editCommand(),
      ownCommand = learnerEdit()
    const results = await Promise.allSettled([
      f.service.edit(f.claims, ownCommand),
      parent.edit(actor(f.home.principalId), f.home.profileId, parentCommand),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const failed = results.find((result) => result.status === 'rejected')
    expect(failed?.status === 'rejected' ? failed.reason : null).toMatchObject({
      code: 'PROFILE_DETAILS_VERSION_CONFLICT',
    })
    expect(await parent.read(actor(f.home.principalId), f.home.profileId)).toMatchObject({
      detailsVersion: 2,
    })
    expect(
      await rejectionOf(() =>
        f.service.edit(f.claims, {
          ...learnerEdit(),
          expectedDetailsVersion: 2,
          expectedAuthorizationVersion: 2,
        }),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
  })

  test('autoedição encerrada ou trocada no aparelho não mantém poder de alterar o perfil anterior', async () => {
    const f = await learnerFixture(),
      sibling = await legacyProfile(f.home.principalId)
    await repository.preserveLegacyOwner(f.home.principalId, sibling, now)
    await companion(sibling, ['organize_activities'], f.guest.userId)
    const next = await openStudySession(f.guest.userId, sibling, f.opened.deviceHash)
    expect(await rejectionOf(() => f.service.edit(f.claims, learnerEdit()))).toMatchObject({
      code: 'STUDY_ACCESS_REQUIRED',
    })
    const nextClaims = { ...f.claims, sub: sibling, kids: next.claim }
    expect(await f.service.edit(nextClaims, learnerEdit())).toMatchObject({
      profileId: sibling,
      detailsVersion: 2,
    })
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, next.claim.sessionId))
    expect(await rejectionOf(() => f.service.read(nextClaims))).toMatchObject({
      code: 'STUDY_ACCESS_REQUIRED',
    })
  })

  test.each([
    'proof',
    'guardian',
    'session',
    'device',
    'grant',
    'window',
  ] as const)('autoedição faz rollback integral quando %s vence durante o SQL', async (kind) => {
    const f = await learnerFixture(),
      deadline = new Date(now.getTime() + 500),
      command = learnerEdit()
    if (kind === 'proof')
      await current()
        .db.update(guardianAuthorities)
        .set({ expiresAt: deadline })
        .where(eq(guardianAuthorities.id, f.guest.authorityId))
    if (kind === 'guardian')
      await current()
        .db.update(profileGuardians)
        .set({ endsAt: deadline })
        .where(
          and(
            eq(profileGuardians.profileId, f.home.profileId),
            eq(profileGuardians.userId, f.guest.userId),
          ),
        )
    if (kind === 'session')
      await current()
        .db.update(refreshTokenFamilies)
        .set({ expiresAt: deadline })
        .where(eq(refreshTokenFamilies.id, f.opened.claim.sessionId))
    if (kind === 'device')
      await current()
        .db.update(studyDevices)
        .set({ expiresAt: deadline })
        .where(eq(studyDevices.id, f.opened.claim.deviceId))
    if (kind === 'grant')
      await current()
        .db.update(studyGrants)
        .set({ expiresAt: deadline })
        .where(eq(studyGrants.id, f.opened.claim.grantId))
    let completed = false
    const db = observedDatabase((query) => {
        if (query.startsWith('insert into "auth"."audit_logs"')) completed = true
      }),
      service = learnerService(db, () =>
        completed ? new Date(now.getTime() + (kind === 'window' ? 2001 : 700)) : now,
      )
    expect(await rejectionOf(() => service.edit(f.claims, command))).toMatchObject({
      code: 'STUDY_AUTHORITY_UNAVAILABLE',
    })
    expect(completed).toBe(true)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, f.home.profileId)))[0],
    ).toMatchObject({ detailsVersion: 1, publicNickname: null })
    expect(
      await current()
        .db.select()
        .from(profileDetailsOperations)
        .where(eq(profileDetailsOperations.requestId, command.requestId)),
    ).toEqual([])
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, command.requestId)),
    ).toEqual([])
  })

  test('autoedição concorrente à suspensão do aparelho não inverte locks nem grava após encerrar SID', async () => {
    const f = await learnerFixture(),
      held = Promise.withResolvers<void>(),
      proceed = Promise.withResolvers<void>(),
      queued = Promise.withResolvers<void>()
    // Mesma cerca SQL da suspensão anônima: aparelho, depois SID infantil.
    const suspension = current().db.transaction(async (tx) => {
      await tx
        .select({ id: studyDevices.id })
        .from(studyDevices)
        .where(eq(studyDevices.id, f.opened.claim.deviceId))
        .for('update')
      held.resolve()
      await proceed.promise
      await tx
        .update(refreshTokenFamilies)
        .set({ revokedAt: now })
        .where(eq(refreshTokenFamilies.id, f.opened.claim.sessionId))
    })
    try {
      await held.promise
      const observedDb = observedDatabase((query) => {
          if (query.includes('from "auth"."study_devices"') && query.includes('for update'))
            queued.resolve()
        }),
        service = learnerService(observedDb),
        edit = service.edit(f.claims, learnerEdit())
      await queued.promise
      proceed.resolve()
      const outcomes = await Promise.allSettled([suspension, edit])
      expect(outcomes[0]?.status).toBe('fulfilled')
      const refused = outcomes[1]
      expect(refused?.status === 'rejected' ? refused.reason : null).toMatchObject({
        code: 'STUDY_ACCESS_REQUIRED',
      })
      expect(
        (await current().db.select().from(profiles).where(eq(profiles.id, f.home.profileId)))[0]
          ?.detailsVersion,
      ).toBe(1)
    } finally {
      proceed.resolve()
      await Promise.allSettled([suspension])
    }
  })

  test('API de autoedição usa JWT real de estudo e ignora identidade forjada nos headers', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['organize_activities']),
      flow = await publicStudyServices(guest.userId),
      deviceToken = randomBytes(32).toString('base64url')
    await flow.service.create(flow.claims, {
      profileId: home.profileId,
      label: 'Tablet da criança',
      durationDays: 7,
      deviceToken,
      mode: 'current',
    })
    const entered = await flow.service.enter({ profileId: home.profileId, deviceToken }),
      logger = createLogger({ level: 'error' }),
      app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger })
          set.status = result.status
          return result.body
        })
        .use(
          learnerProfileDetailsRoutes({
            service: learnerService(current().db, () => new Date()),
            tokenIssuer: flow.issuer,
            internalToken: 'family-http-test-internal-token',
          }),
        ),
      path = 'http://localhost/auth/kids/profile/details',
      headers = {
        'x-internal-token': 'family-http-test-internal-token',
        authorization: `Bearer ${entered.tokens.accessToken}`,
        'content-type': 'application/json',
        'x-auth-user-id': randomUUID(),
        'x-auth-account-id': home.principalId,
      }
    expect((await app.handle(new Request(path))).status).toBe(401)
    const read = await app.handle(new Request(path, { headers }))
    expect(read.status).toBe(200)
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    expect(await read.json()).toMatchObject({ profileId: home.profileId, detailsVersion: 1 })
    const command = learnerEdit()
    for (const bad of [
      { ...command, profileId: randomUUID() },
      { ...command, changes: { name: 'Nome privado' } },
    ])
      expect(
        (
          await app.handle(
            new Request(path, { method: 'PATCH', headers, body: JSON.stringify(bad) }),
          )
        ).status,
      ).toBe(400)
    expect(
      (
        await app.handle(
          new Request(path, { method: 'PATCH', headers, body: JSON.stringify(command) }),
        )
      ).status,
    ).toBe(200)
    await flow.service.suspend(deviceToken)
    expect((await app.handle(new Request(path, { headers }))).status).toBe(401)
  })

  test('retirada corta sessão infantil delegada já aberta e preserva a criança', async () => {
    const home = await household()
    const delegate = await companion(home.profileId, ['read_progress', 'organize_activities'])
    const opened = await openStudySession(delegate.userId, home.profileId)
    expect(
      await opened.studies.validateSession(opened.claim, delegate.userId, home.profileId, now),
    ).toBe(true)
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      profileId: home.profileId,
      guardianUserId: delegate.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(
      await opened.studies.validateSession(opened.claim, delegate.userId, home.profileId, now),
    ).toBe(false)
    expect(
      await opened.studies.activate(opened.deviceHash, home.profileId, randomUUID(), now),
    ).toBeNull()
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
    ).toHaveLength(1)
    const next = await household()
    expect(
      await opened.studies.createGrant({
        accountUserId: next.principalId,
        profileId: next.profileId,
        deviceHash: opened.deviceHash,
        label: 'Novo responsável',
        expiresAt: new Date(now.getTime() + 86_400_000),
        now,
      }),
    ).not.toBeNull()
  })

  test('ponte legada mantém sessão válida; guarda explícita não admite fallback pelo antigo proprietário', async () => {
    const principalId = await newUser()
    const profileId = await legacyProfile(principalId)
    const opened = await openStudySession(principalId, profileId)
    expect(await opened.studies.validateSession(opened.claim, principalId, profileId, now)).toBe(
      true,
    )
    await repository.preserveLegacyOwner(principalId, profileId, now)
    expect(await opened.studies.validateSession(opened.claim, principalId, profileId, now)).toBe(
      true,
    )
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
      .where(
        and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, principalId)),
      )
    expect(await opened.studies.validateSession(opened.claim, principalId, profileId, now)).toBe(
      false,
    )
  })

  test('acompanhar progresso sozinho não concede autorização de aparelho', async () => {
    const home = await household()
    const reader = await companion(home.profileId, ['read_progress'])
    const studies = new DrizzleStudyAccessRepository(current().db)
    expect(
      await studies.createGrant({
        accountUserId: reader.userId,
        profileId: home.profileId,
        deviceHash: randomUUID(),
        label: 'Sem permissão',
        expiresAt: new Date(now.getTime() + 86_400_000),
        now,
      }),
    ).toBeNull()
  })

  test('novo convite não reativa código nem sessão infantil retirados anteriormente', async () => {
    const home = await household()
    const delegate = await companion(home.profileId, ['organize_activities'])
    const opened = await openStudySession(delegate.userId, home.profileId)
    const studies = new DrizzleStudyAccessRepository(current().db, { clock: () => now })
    const codeHash = randomUUID()
    await studies.createCode({
      id: randomUUID(),
      accountUserId: delegate.userId,
      profileId: home.profileId,
      codeHash,
      durationDays: 30,
      label: 'Código anterior',
      expiresAt: new Date(now.getTime() + 600_000),
    })
    const consumedHash = randomUUID()
    await studies.createCode({
      id: randomUUID(),
      accountUserId: delegate.userId,
      profileId: home.profileId,
      codeHash: consumedHash,
      durationDays: 30,
      label: 'Código já usado',
      expiresAt: new Date(now.getTime() + 600_000),
    })
    expect(
      await studies.redeemCode({ codeHash: consumedHash, deviceHash: opened.deviceHash, now }),
    ).not.toBeNull()
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      profileId: home.profileId,
      guardianUserId: delegate.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, delegate.userId))
    if (!recipient) throw new Error('Destinatário ausente.')
    const service = invitationService()
    const issued = await service.issue(
      actor(home.principalId),
      {
        profileId: home.profileId,
        recipientEmail: recipient.email,
        permissions: ['organize_activities'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('Segredo novo ausente.')
    await service.accept(actor(delegate.userId), issued.delivery.token, randomUUID(), true)
    expect(await studies.validateSession(opened.claim, delegate.userId, home.profileId, now)).toBe(
      false,
    )
    expect(
      await studies.redeemCode({ codeHash: consumedHash, deviceHash: opened.deviceHash, now }),
    ).toBeNull()
    const [cancelled] = await current()
      .db.select()
      .from(studyCodes)
      .where(eq(studyCodes.codeHash, codeHash))
    expect(cancelled?.consumedAt).toBeNull()
    expect(cancelled?.revokedAt).not.toBeNull()
    expect(await studies.redeemCode({ codeHash, deviceHash: randomUUID(), now })).toBeNull()
    expect(
      await studies.createGrant({
        accountUserId: delegate.userId,
        profileId: home.profileId,
        deviceHash: opened.deviceHash,
        label: 'Nova autorização explícita',
        expiresAt: new Date(now.getTime() + 86_400_000),
        now,
      }),
    ).not.toBeNull()
    expect(await studies.validateSession(opened.claim, delegate.userId, home.profileId, now)).toBe(
      false,
    )
    expect(
      await studies.redeemCode({ codeHash: consumedHash, deviceHash: opened.deviceHash, now }),
    ).toBeNull()
  })

  test('emissão de código/aparelho concorrente à retirada não deixa credencial ativa', async () => {
    const home = await household()
    const delegate = await companion(home.profileId, ['organize_activities'])
    const studies = new DrizzleStudyAccessRepository(current().db, { clock: () => now })
    const codeHash = randomUUID()
    const results = await Promise.allSettled([
      studies.createGrant({
        accountUserId: delegate.userId,
        profileId: home.profileId,
        deviceHash: randomUUID(),
        label: 'Em concorrência',
        expiresAt: new Date(now.getTime() + 86_400_000),
        now,
      }),
      studies.createCode({
        id: randomUUID(),
        accountUserId: delegate.userId,
        profileId: home.profileId,
        codeHash,
        label: 'Em concorrência',
        durationDays: 30,
        expiresAt: new Date(now.getTime() + 600_000),
      }),
      removeGuardianWithBothTestSessions({
        actorUserId: home.principalId,
        actorSessionId: actor(home.principalId).sessionId,
        profileId: home.profileId,
        guardianUserId: delegate.userId,
        expectedVersion: 1,
        requestId: randomUUID(),
      }),
    ])
    expect(results[2]?.status).toBe('fulfilled')
    const grants = await current()
      .db.select()
      .from(studyGrants)
      .where(
        and(
          eq(studyGrants.accountUserId, delegate.userId),
          eq(studyGrants.profileId, home.profileId),
        ),
      )
    expect(grants.every((grant) => grant.revokedAt !== null)).toBe(true)
    const codes = await current()
      .db.select()
      .from(studyCodes)
      .where(eq(studyCodes.codeHash, codeHash))
    expect(codes.every((code) => code.revokedAt !== null)).toBe(true)
  })

  async function restoreOrganizer(principalId: string, profileId: string, userId: string) {
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
    if (!recipient) throw new Error('Destinatário ausente.')
    const service = invitationService()
    const invitation = await service.issue(
      actor(principalId),
      {
        profileId,
        recipientEmail: recipient.email,
        permissions: ['organize_activities'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!invitation.delivery) throw new Error('Segredo do novo convite ausente.')
    return service.accept(actor(userId), invitation.delivery.token, randomUUID(), true)
  }

  test('mesmo perfil e aparelho recebem nova autorização quando muda o responsável', async () => {
    const home = await household()
    const delegate = await companion(home.profileId, ['organize_activities'])
    const old = await openStudySession(delegate.userId, home.profileId)
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      profileId: home.profileId,
      guardianUserId: delegate.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    const replacement = await old.studies.createGrant({
      accountUserId: home.principalId,
      profileId: home.profileId,
      deviceHash: old.deviceHash,
      label: 'Mesmo aparelho',
      expiresAt: new Date(now.getTime() + 86_400_000),
      now,
    })
    expect(replacement?.accountUserId).toBe(home.principalId)
    expect(replacement?.id).not.toBe(old.grant.id)
    const [previous] = await current()
      .db.select()
      .from(studyGrants)
      .where(eq(studyGrants.id, old.grant.id))
    expect(previous?.revokedAt).not.toBeNull()
    const currentSession = await openStudySession(home.principalId, home.profileId, old.deviceHash)
    expect(
      await currentSession.studies.validateSession(
        currentSession.claim,
        home.principalId,
        home.profileId,
        now,
      ),
    ).toBe(true)
    expect(await old.studies.validateSession(old.claim, delegate.userId, home.profileId, now)).toBe(
      false,
    )
  })

  test('emissão tardia de refresh depois da retirada não ressuscita sessão na reautorização', async () => {
    const home = await household()
    const delegate = await companion(home.profileId, ['organize_activities'])
    const studies = new DrizzleStudyAccessRepository(current().db, { clock: () => now })
    const deviceHash = randomUUID()
    const grant = await studies.createGrant({
      accountUserId: delegate.userId,
      profileId: home.profileId,
      deviceHash,
      label: 'Em emissão',
      expiresAt: new Date(now.getTime() + 86_400_000),
      now,
    })
    if (!grant) throw new Error('Grant inicial ausente.')
    const sessionId = randomUUID()
    const claim = {
      kind: 'student',
      sessionId,
      deviceId: grant.deviceId,
      grantId: grant.id,
    } as const
    expect(await studies.activate(deviceHash, home.profileId, sessionId, now)).not.toBeNull()
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      profileId: home.profileId,
      guardianUserId: delegate.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId: delegate.userId,
        kidsContext: claim,
        expiresAt: new Date(now.getTime() + 3_600_000),
        createdAt: now,
        updatedAt: now,
      })
    await restoreOrganizer(home.principalId, home.profileId, delegate.userId)
    expect(
      await studies.createGrant({
        accountUserId: delegate.userId,
        profileId: home.profileId,
        deviceHash,
        label: 'Novo aceite',
        expiresAt: new Date(now.getTime() + 86_400_000),
        now,
      }),
    ).not.toBeNull()
    expect(await studies.validateSession(claim, delegate.userId, home.profileId, now)).toBe(false)
  })

  test('retirada de um perfil preserva a sessão atual do outro perfil no mesmo aparelho', async () => {
    const home = await household()
    const siblingId = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, siblingId, now)
    const delegate = await companion(home.profileId, ['organize_activities'])
    await restoreOrganizer(home.principalId, siblingId, delegate.userId)
    const first = await openStudySession(delegate.userId, home.profileId)
    const sibling = await openStudySession(delegate.userId, siblingId, first.deviceHash)
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      profileId: home.profileId,
      guardianUserId: delegate.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(
      await sibling.studies.validateSession(sibling.claim, delegate.userId, siblingId, now),
    ).toBe(true)
    expect(
      await first.studies.validateSession(first.claim, delegate.userId, home.profileId, now),
    ).toBe(false)
  })

  test('criação repetida usa a mesma família e não cria guarda por consequência financeira', async () => {
    const userId = await newUser()
    const familyId = randomUUID()
    const first = await repository.createForPrincipal(actor(userId), familyId)
    const second = await repository.createForPrincipal(actor(userId), familyId)
    expect(second).toEqual(first)
    expect(
      (await repository.listForUser(actor(userId), now, { limit: 25, after: null })).families
        .length,
    ).toBe(1)
    expect((await repository.authorizeMember(familyId, userId, 'manage_billing', now))?.id).toBe(
      familyId,
    )
    const stranger = await newUser()
    const profileId = await legacyProfile(stranger)
    expect(
      await repository.authorizeGuardian(userId, profileId, 'read_progress', now, true),
    ).toBeNull()
    expect(await repository.createForPrincipal(actor(stranger), familyId)).toBeNull()
  })

  test('duas contas disputam o mesmo ID sem erro SQL ou autoridade compartilhada', async () => {
    const a = await newUser()
    const b = await newUser()
    const familyId = randomUUID()
    const results = await Promise.all([
      repository.createForPrincipal(actor(a), familyId),
      repository.createForPrincipal(actor(b), familyId),
    ])
    expect(results.filter((result) => result !== null).length).toBe(1)
    const members = await current()
      .db.select()
      .from(familyMembers)
      .where(eq(familyMembers.familyId, familyId))
    expect(members.length).toBe(1)
  })

  test('HTTP resolve principal na sessão atual e não aceita outro ator no corpo', async () => {
    const userId = await newUser()
    const stranger = await newUser()
    const { headers } = await parentSession(userId)
    const requestId = randomUUID()
    const app = httpApp()
    const response = await app.handle(
      new Request('http://family.test/auth/families', {
        method: 'POST',
        headers,
        body: JSON.stringify({ requestId, principalUserId: stranger, actorId: stranger }),
      }),
    )
    expect(response.status).toBe(201)
    const result = z.object({ family: FamilyAccountSchema }).parse(await response.json())
    expect(result.family.principalUserId).toBe(userId)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(
      await repository.authorizeMember(result.family.id, stranger, 'manage_billing', now),
    ).toBeNull()
    const page = await app.handle(
      new Request('http://family.test/auth/families?limit=1', { headers }),
    )
    expect(page.status).toBe(200)
    expect(await page.json()).toMatchObject({ families: [{ id: requestId }], nextCursor: null })
    const malformed = await app.handle(
      new Request('http://family.test/auth/families?limit=1.5', { headers }),
    )
    expect(malformed.status).toBe(400)
  })

  test('HTTP recusa sessão revogada, SID de outra conta e ausência de prova da borda', async () => {
    const userId = await newUser()
    const stranger = await newUser()
    const { headers, sessionId } = await parentSession(userId)
    const app = httpApp()
    const read = (patch: Record<string, string>) =>
      app.handle(
        new Request('http://family.test/auth/families', { headers: { ...headers, ...patch } }),
      )
    expect((await read({ 'x-internal-token': 'incorreto' })).status).toBe(401)
    expect((await read({ 'x-auth-user-id': stranger })).status).toBe(401)
    // SID vazio não forma o portador regular: recusa antes de ler a família.
    expect((await read({ [REGULAR_SESSION_HEADER]: '' })).status).toBe(403)
    expect((await read({ 'x-auth-impersonator-id': stranger })).status).toBe(403)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, sessionId))
    expect((await read({})).status).toBe(401)
  })

  test('HTTP não transforma hora de login forjada em autorização recente', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const { headers } = await parentSession(principalId, Math.floor(now.getTime() / 1000) - 901)
    headers[REGULAR_SESSION_AUTH_TIME_HEADER] = String(Math.floor(now.getTime() / 1000))
    const response = await httpApp().handle(
      new Request(`http://family.test/auth/profiles/${profileId}/guardians/${other.userId}`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ expectedVersion: 1, requestId: randomUUID() }),
      }),
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('HTTP legado recusa a retirada unilateral para qualquer versão sem modificar a guarda', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const { headers } = await parentSession(principalId)
    const app = httpApp()
    const revoke = (expectedVersion: number) =>
      app.handle(
        new Request(`http://family.test/auth/profiles/${profileId}/guardians/${other.userId}`, {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ expectedVersion, requestId: randomUUID() }),
        }),
      )
    const conflict = await revoke(2)
    expect(conflict.status).toBe(409)
    expect(await conflict.json()).toMatchObject({ error: { code: 'GUARDIAN_AGREEMENT_REQUIRED' } })
    expect((await revoke(1)).status).toBe(409)
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('mais de cem famílias têm paginação explícita, sem sumiço ou vazamento', async () => {
    const userId = await newUser()
    const ids = Array.from({ length: 101 }, () => randomUUID())
    await current()
      .db.insert(familyAccounts)
      .values(
        ids.map((id): typeof familyAccounts.$inferInsert => ({
          id,
          principalUserId: userId,
          state: 'active',
          createdAt: now,
          updatedAt: now,
        })),
      )
    await current()
      .db.insert(familyMembers)
      .values(
        ids.map((familyId): typeof familyMembers.$inferInsert => ({
          familyId,
          userId,
          permissions: ['manage_family'],
          startsAt: now,
        })),
      )
    const service = new GuardianService(repository, () => now)
    const first = await service.listFamilies(actor(userId), { limit: 100, after: null })
    expect(first.families.length).toBe(100)
    expect(first.nextCursor).not.toBeNull()
    const second = await service.listFamilies(actor(userId), {
      limit: 100,
      after: first.nextCursor,
    })
    expect(second.families.length).toBe(1)
    expect(second.nextCursor).toBeNull()
    expect(new Set([...first.families, ...second.families].map((family) => family.id)).size).toBe(
      101,
    )
    const stranger = await newUser()
    expect(
      (await service.listFamilies(actor(stranger), { limit: 100, after: first.nextCursor }))
        .families.length,
    ).toBe(0)
  })

  test('backfill preserva profileId inclusive quando coincide com a conta, sem inventar aceite', async () => {
    const userId = await newUser()
    const profileId = await legacyProfile(userId, userId)
    const first = await repository.preserveLegacyOwner(userId, profileId, now)
    const second = await repository.preserveLegacyOwner(userId, profileId, now)
    expect(second?.id).toBe(first?.id)
    expect(first?.id === userId).toBe(false)
    const guardian = await repository.authorizeGuardian(
      userId,
      profileId,
      'read_progress',
      now,
      true,
    )
    expect(guardian?.profileId).toBe(profileId)
    expect(guardian?.activationBasis).toBe('preserved_legacy_owner')
    expect(guardian?.acceptedAt).toBeNull()
    const decisions = await current()
      .db.select()
      .from(profileConsentDecisions)
      .where(eq(profileConsentDecisions.profileId, profileId))
    expect(decisions.length).toBe(0)
    const proofs = await current()
      .db.select()
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.profileId, profileId))
    expect(proofs.length).toBe(1)
  })

  test('financiador não herda acompanhamento e acompanhante não herda financeiro', async () => {
    const { profileId, family } = await household()
    const payer = await newUser()
    await current()
      .db.insert(familyMembers)
      .values({
        familyId: family.id,
        userId: payer,
        permissions: ['manage_billing'],
        startsAt: now,
      })
    expect(await repository.authorizeMember(family.id, payer, 'manage_billing', now)).not.toBeNull()
    expect(await repository.authorizeMember(family.id, payer, 'manage_family', now)).toBeNull()
    expect(
      await repository.authorizeGuardian(payer, profileId, 'read_progress', now, true),
    ).toBeNull()
    const other = await companion(profileId)
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'manage_consents', now, true),
    ).toBeNull()
    expect(
      await repository.authorizeMember(family.id, other.userId, 'manage_billing', now),
    ).toBeNull()
  })

  test('revogação invalida a leitura atual mesmo com ator da sessão antigo', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const oldActor = actor(other.userId)
    expect(
      (await repository.authorizeGuardian(oldActor.actorId, profileId, 'read_progress', now, true))
        ?.authorizationVersion,
    ).toBe(1)
    const service = governanceService()
    expect(
      await removeGuardianWithBothTestActors(
        service,
        actor(principalId),
        { profileId, guardianUserId: other.userId, expectedVersion: 1, requestId: randomUUID() },
        true,
      ),
    ).toEqual({ authorizationVersion: 2 })
    expect(
      await repository.authorizeGuardian(oldActor.actorId, profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('versão antiga não cria pedido nem altera o vínculo dos responsáveis', async () => {
    const f = await governanceFixture()
    expect(
      await rejectionOf(() =>
        f.governance.request(
          actor(f.principalId),
          {
            profileId: f.profileId,
            targetUserId: f.recipientId,
            expectedGuardianVersion: 2,
            requestId: randomUUID(),
          },
          true,
        ),
      ),
    ).toMatchObject({ code: 'GUARDIAN_VERSION_CONFLICT' })
    expect((await governanceGuardian(f.profileId, f.recipientId)).state).toBe('active')
    expect(
      await current()
        .db.select()
        .from(guardianChanges)
        .where(eq(guardianChanges.profileId, f.profileId)),
    ).toEqual([])
  })

  test('duas revogações concorrentes produzem uma mudança e uma auditoria', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const command = {
      actorUserId: principalId,
      actorSessionId: actor(principalId).sessionId,
      profileId,
      guardianUserId: other.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    }
    const results = await Promise.all([
      removeGuardianWithBothTestSessions(command),
      removeGuardianWithBothTestSessions(command),
    ])
    expect(results.every((result) => result.outcome === 'revoked')).toBe(true)
    const rows = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, command.requestId),
          eq(auditLogs.action, 'auth.guardian.governance.approved'),
        ),
      )
    expect(rows.length).toBe(1)
  })

  test('chave composta impede reutilizar prova de outra criança', async () => {
    const left = await household()
    const right = await household()
    const other = await companion(left.profileId)
    expect(
      await databaseError(() =>
        current()
          .db.insert(profileGuardians)
          .values({
            profileId: right.profileId,
            userId: other.userId,
            role: 'companion',
            state: 'active',
            permissions: ['read_progress'],
            authorityDecisionRef: other.authorityId,
            activationBasis: 'accepted_invitation',
            acceptedAt: now,
            startsAt: now,
          }),
      ),
    ).toBe('23503')
  })

  test('CHECK de custódia não deixa NULL contornar a combinação exclusiva', async () => {
    const { principalId, family } = await household()
    const profileId = await legacyProfile(principalId)
    expect(
      await databaseError(() =>
        current()
          .db.update(profiles)
          .set({ familyId: family.id })
          .where(eq(profiles.id, profileId)),
      ),
    ).toBe('23514')
    expect(
      await databaseError(() =>
        current()
          .db.update(profiles)
          .set({
            custodyKind: 'family_account',
            familyId: family.id,
            custodyInstitutionId: randomUUID(),
          })
          .where(eq(profiles.id, profileId)),
      ),
    ).toBe('23514')
    await current()
      .db.update(profiles)
      .set({ custodyKind: 'family_account', familyId: family.id })
      .where(eq(profiles.id, profileId))
    expect(
      await databaseError(() =>
        current().db.execute(
          sql`update auth.profiles set custody_kind='inexistente' where id=${profileId}`,
        ),
      ),
    ).toBe('23514')
  })

  test('conta suspensa e prova expirada são recusadas na borda exata', async () => {
    const { profileId } = await household()
    const other = await companion(profileId)
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 1) })
      .where(eq(guardianAuthorities.id, other.authorityId))
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
    expect(
      await repository.authorizeGuardian(
        other.userId,
        profileId,
        'read_progress',
        new Date(now.getTime() + 1),
        true,
      ),
    ).toBeNull()
    await current().db.update(users).set({ status: 'suspended' }).where(eq(users.id, other.userId))
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('serviço recusa suporte e aprendiz antes de uma alteração', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const service = governanceService()
    const command = {
      profileId,
      guardianUserId: other.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    }
    await expect(
      removeGuardianWithBothTestActors(
        service,
        { ...actor(principalId), supportCaseId: randomUUID() },
        command,
        true,
      ),
    ).rejects.toThrow()
    await expect(
      removeGuardianWithBothTestActors(
        service,
        { ...actor(principalId), kind: 'learner', effectiveProfileId: profileId },
        command,
        true,
      ),
    ).rejects.toThrow()
    await expect(
      removeGuardianWithBothTestActors(service, actor(principalId), command, false),
    ).rejects.toThrow()
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  function accessIdentityService() {
    return new ReadAccessIdentityService(
      new DrizzleAccessIdentityRepository(
        current().db,
        new DrizzleLearnerStorageRepository(current().db, () => now),
      ),
      () => now,
    )
  }

  test('escopo preserva guarda em família sem principal e recusa recuperação incoerente ou encerrada', async () => {
    const home = await household()
    const other = await companion(home.profileId, ['read_progress', 'organize_activities'])
    const parent = await parentSession(other.userId)
    const opened = await openStudySession(other.userId, home.profileId)
    const sut = accessIdentityService()
    const guardianRequest = {
      actor: { ...actor(other.userId), sessionId: parent.sessionId },
      profileId: home.profileId,
      action: 'read',
    } as const
    const learnerRequest = {
      actor: {
        ...actor(other.userId),
        kind: 'learner',
        sessionId: opened.claim.sessionId,
        effectiveProfileId: home.profileId,
      },
      profileId: home.profileId,
      action: 'edit',
    } as const
    await current()
      .db.update(familyAccounts)
      .set({ state: 'recovery_pending', principalUserId: null })
      .where(eq(familyAccounts.id, home.family.id))
    expect(await sut.execute(guardianRequest)).toMatchObject({ actorAllowed: true })
    expect(await sut.execute(learnerRequest)).toMatchObject({ actorAllowed: true })
    await current()
      .db.update(familyAccounts)
      .set({ principalUserId: home.principalId })
      .where(eq(familyAccounts.id, home.family.id))
    expect(await sut.execute(guardianRequest)).toMatchObject({ actorAllowed: false })
    expect(await sut.execute(learnerRequest)).toMatchObject({ actorAllowed: false })
    await current()
      .db.update(familyAccounts)
      .set({ state: 'closed', principalUserId: null })
      .where(eq(familyAccounts.id, home.family.id))
    expect(await sut.execute(guardianRequest)).toMatchObject({ actorAllowed: false })
    expect(await sut.execute(learnerRequest)).toMatchObject({ actorAllowed: false })
  })

  test('escopo de acesso revalida a permissão da ação sem transformar acompanhamento em edição', async () => {
    const home = await household()
    const other = await companion(home.profileId, ['read_progress'])
    const { sessionId } = await parentSession(other.userId)
    const parent = { ...actor(other.userId), sessionId }
    const sut = accessIdentityService()
    expect(
      await sut.execute({ actor: parent, profileId: home.profileId, action: 'read' }),
    ).toMatchObject({ actorAllowed: true, admission: 'ready' })
    expect(
      await sut.execute({ actor: parent, profileId: home.profileId, action: 'edit' }),
    ).toMatchObject({ actorAllowed: false })
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      guardianUserId: other.userId,
      profileId: home.profileId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(
      await sut.execute({ actor: parent, profileId: home.profileId, action: 'read' }),
    ).toMatchObject({ actorAllowed: false })
  })

  test('escopo não aceita SID alheio, suporte declarado, comprador sem guarda ou custódia em recuperação', async () => {
    const home = await household()
    const { sessionId } = await parentSession(home.principalId)
    const parent = { ...actor(home.principalId), sessionId }
    const sut = accessIdentityService()
    const request = { actor: parent, profileId: home.profileId, action: 'edit' } as const
    expect(await sut.execute(request)).toMatchObject({
      actorAllowed: true,
      validUntil: new Date(now.getTime() + 2_000).toISOString(),
    })
    expect(
      await sut.execute({ ...request, actor: { ...parent, actorId: await newUser() } }),
    ).toMatchObject({ actorAllowed: false })
    expect(
      await sut.execute({ ...request, actor: { ...parent, supportCaseId: randomUUID() } }),
    ).toMatchObject({ actorAllowed: false })
    const payer = await newUser()
    const payerSession = await parentSession(payer)
    expect(
      await sut.execute({
        ...request,
        actor: { ...actor(payer), sessionId: payerSession.sessionId },
      }),
    ).toMatchObject({ actorAllowed: false })
    await current()
      .db.update(profiles)
      .set({ custodyKind: 'recovery_pending', familyId: null, recoveryCaseId: randomUUID() })
      .where(eq(profiles.id, home.profileId))
    expect(await sut.execute(request)).toMatchObject({ actorAllowed: false })
  })

  test('escopo do aprendiz confere sessão/aparelho atuais e não atravessa para um irmão', async () => {
    const home = await household()
    const other = await companion(home.profileId, ['read_progress', 'organize_activities'])
    const opened = await openStudySession(other.userId, home.profileId)
    const learner: VerifiedActor = {
      ...actor(other.userId),
      kind: 'learner',
      sessionId: opened.claim.sessionId,
      effectiveProfileId: home.profileId,
    }
    const sut = accessIdentityService()
    expect(
      await sut.execute({ actor: learner, profileId: home.profileId, action: 'edit' }),
    ).toMatchObject({ actorAllowed: true })
    expect(
      await sut.execute({ actor: learner, profileId: home.profileId, action: 'manage' }),
    ).toMatchObject({ actorAllowed: false })
    expect(
      await sut.execute({
        actor: learner,
        profileId: await legacyProfile(home.principalId),
        action: 'read',
      }),
    ).toMatchObject({ actorAllowed: false })
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      guardianUserId: other.userId,
      profileId: home.profileId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect(
      await sut.execute({ actor: learner, profileId: home.profileId, action: 'edit' }),
    ).toMatchObject({ actorAllowed: false })
  })

  test('API interna de escopo exige token mesmo em dev e revalida o ator recebido', async () => {
    const home = await household()
    const { sessionId } = await parentSession(home.principalId)
    const token = 'access-scope-sql-test-token'
    const logger = createLogger({ level: 'error' })
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(accessIdentityRoutes({ service: accessIdentityService(), internalToken: token }))
    const body = JSON.stringify({
      actor: { ...actor(home.principalId), sessionId },
      profileId: home.profileId,
      action: 'edit',
    })
    const request = (headers: Record<string, string> = {}) =>
      new Request('http://test/auth/internal/access-identity', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body,
      })
    expect((await app.handle(request())).status).toBe(401)
    expect(
      (await app.handle(request({ 'x-internal-token': token, 'x-auth-user-id': home.principalId })))
        .status,
    ).toBe(401)
    const response = await app.handle(request({ 'x-internal-token': token }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({ actorAllowed: true })
  })

  test('preparo de cascata legada não encaminha família canônica para purga externa', async () => {
    const home = await household()
    const error = await rejectionOf(() =>
      new DrizzleUserRepository(current().db).prepareDeletion(home.principalId),
    )
    expect(error).toMatchObject({ code: 'ACCOUNT_REMOVAL_REQUIRED' })
    expect(
      (await current().db.select().from(users).where(eq(users.id, home.principalId)))[0]?.status,
    ).toBe('active')
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)))[0]
        ?.custodyKind,
    ).toBe('family_account')
  })

  test('cascata antiga não apaga perfil de outra pessoa quando seu UUID coincide com a conta', async () => {
    const userId = await newUser(),
      owner = await newUser()
    await legacyProfile(owner, userId)
    const error = await rejectionOf(() =>
      new DrizzleUserRepository(current().db).prepareDeletion(userId),
    )
    expect(error).toMatchObject({ code: 'ACCOUNT_REMOVAL_REQUIRED' })
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, userId)))[0]?.accountUserId,
    ).toBe(owner)
  })

  test('DELETE legado direto também recusa família durável e mantém identidade/histórico', async () => {
    const home = await household()
    const error = await rejectionOf(() =>
      new DrizzleUserRepository(current().db).deleteById(home.principalId),
    )
    expect(error).toMatchObject({ code: 'ACCOUNT_REMOVAL_REQUIRED' })
    expect(
      await repository.authorizeGuardian(
        home.principalId,
        home.profileId,
        'read_progress',
        now,
        true,
      ),
    ).not.toBeNull()
    expect(
      (await current().db.select().from(users).where(eq(users.id, home.principalId)))[0]?.status,
    ).toBe('active')
  })

  test('cascata legada disputa a mesma trava da criação de família, sem bloquear um principal já criado', async () => {
    const userId = await newUser(),
      familyId = randomUUID()
    const results = await Promise.allSettled([
      repository.createForPrincipal(actor(userId), familyId),
      new DrizzleUserRepository(current().db).prepareDeletion(userId),
    ])
    const families = await current()
      .db.select()
      .from(familyAccounts)
      .where(eq(familyAccounts.id, familyId))
    const [user] = await current().db.select().from(users).where(eq(users.id, userId))
    if (families.length) {
      expect(user?.status).toBe('active')
      expect(results[1]?.status).toBe('rejected')
    } else {
      expect(user?.status).toBe('blocked')
      expect(results[0]).toMatchObject({ status: 'fulfilled', value: null })
    }
  })

  test('preparo de exclusão não pode ser revertido pelo editor comum antes da purga', async () => {
    const userId = await newUser()
    const usersRepo = new DrizzleUserRepository(current().db)
    await usersRepo.prepareDeletion(userId)
    const user = await usersRepo.findById(userId)
    if (!user) throw new Error('Usuário ausente.')
    const version = user.version
    user.changeStatus('active', now)
    const error = await rejectionOf(() => usersRepo.update(user, version))
    expect(error).toMatchObject({ code: 'ACCOUNT_DELETION_IN_PROGRESS' })
    expect(await repository.createForPrincipal(actor(userId), randomUUID())).toBeNull()
  })

  test('bloqueio de moderação continua reversível quando não há intenção de exclusão', async () => {
    const userId = await newUser()
    const usersRepo = new DrizzleUserRepository(current().db)
    const user = await usersRepo.findById(userId)
    if (!user) throw new Error('Usuário ausente.')
    const originalVersion = user.version
    user.changeStatus('blocked', now)
    expect(await usersRepo.update(user, originalVersion)).toBe(true)
    const blocked = await usersRepo.findById(userId)
    if (!blocked) throw new Error('Usuário ausente.')
    const blockedVersion = blocked.version
    blocked.changeStatus('active', now)
    expect(await usersRepo.update(blocked, blockedVersion)).toBe(true)
    expect(await repository.createForPrincipal(actor(userId), randomUUID())).not.toBeNull()
  })

  test('retry conserva o escopo preparado e intenção impede família mesmo com status divergente', async () => {
    const userId = await newUser()
    const profileId = await legacyProfile(userId)
    const usersRepo = new DrizzleUserRepository(current().db)
    expect(await usersRepo.prepareDeletion(userId)).toEqual({ profileIds: [profileId] })
    // Simula divergência externa; não representa uma operação autorizada do produto.
    await current().db.update(users).set({ status: 'active' }).where(eq(users.id, userId))
    expect(await repository.createForPrincipal(actor(userId), randomUUID())).toBeNull()
    expect(await repository.preserveLegacyOwner(userId, profileId, now)).toBeNull()
    expect(await usersRepo.prepareDeletion(userId)).toEqual({ profileIds: [profileId] })
    await usersRepo.deleteById(userId)
    expect(await usersRepo.findDeletionReceipt(userId)).toEqual({ profileIds: [profileId] })
    const replacement = UserAggregate.register({
      id: userId,
      email: Email.create(`replacement-${randomUUID()}@example.invalid`),
      passwordHash: 'synthetic',
      firstName: 'Teste',
      lastName: 'Teste',
      now,
    })
    expect(await rejectionOf(() => usersRepo.create(replacement))).toMatchObject({
      code: 'ACCOUNT_DELETION_IN_PROGRESS',
    })
  })

  test('recibo de DELETE direto também impede reutilizar sujeito encerrado', async () => {
    const userId = await newUser()
    const usersRepo = new DrizzleUserRepository(current().db)
    const original = await usersRepo.findById(userId)
    if (!original) throw new Error('Usuário ausente.')
    await usersRepo.deleteById(userId)
    expect(await rejectionOf(() => usersRepo.create(original))).toMatchObject({
      code: 'ACCOUNT_DELETION_IN_PROGRESS',
    })
    expect(await usersRepo.findById(userId)).toBeNull()
  })

  function backfill() {
    return new DrizzleFamilyIdentityBackfillRepository(current().db, randomUUID)
  }
  function migrationCommand(...profileIds: string[]): FamilyIdentityBackfillCommand {
    return { runId: randomUUID(), selection: { kind: 'profiles', profileIds } }
  }

  test('inventário de migração é READ ONLY e não cria família, aceite ou execução', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId)
    const before = await current().db.select().from(familyIdentityBackfillRuns)
    expect(await backfill().preview(now)).toMatchObject({ mode: 'dry_run', noMutation: true })
    expect(await current().db.select().from(familyIdentityBackfillRuns)).toHaveLength(before.length)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, profileId)))[0]
        ?.custodyKind,
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.legacyOwnerUserId, userId)),
    ).toHaveLength(0)
  })

  test('migração congela coorte, retoma em outro worker e preserva IDs sem inventar consentimentos', async () => {
    const userId = await newUser(),
      first = await legacyProfile(userId),
      second = await legacyProfile(userId)
    await current().db.update(profiles).set({ status: 'archived' }).where(eq(profiles.id, second))
    const command = migrationCommand(first, second)
    const start = await backfill().start(command, now)
    expect(start).toMatchObject({ state: 'running', cohortCount: 2, counts: { pending: 2 } })
    const late = await legacyProfile(userId)
    expect(
      await rejectionOf(() =>
        backfill().start(
          {
            runId: command.runId,
            selection: { kind: 'profiles', profileIds: [first, second, late] },
          },
          now,
        ),
      ),
    ).toMatchObject({ code: 'FAMILY_STATE_CONFLICT' })
    expect(await backfill().start(command, new Date(now.getTime() + 1_000))).toEqual(start)
    expect((await backfill().next(command.runId, now)).summary?.counts).toMatchObject({
      pending: 1,
      preserved: 1,
    })
    const resumed = new DrizzleFamilyIdentityBackfillRepository(current().db, randomUUID)
    const result = await resumed.next(command.runId, now)
    expect(result.summary).toMatchObject({
      state: 'completed',
      cohortCount: 2,
      counts: { pending: 0, preserved: 2 },
    })
    const rows = await current()
      .db.select()
      .from(profiles)
      .where(sql`${profiles.id} in (${first}::uuid, ${second}::uuid)`)
    expect(
      rows.every((row) => row.accountUserId === userId && row.custodyKind === 'family_account'),
    ).toBe(true)
    expect(new Set(rows.map((row) => row.familyId)).size).toBe(1)
    const guardians = await current()
      .db.select()
      .from(profileGuardians)
      .where(eq(profileGuardians.userId, userId))
    expect(guardians).toHaveLength(2)
    expect(
      guardians.every(
        (row) => row.acceptedAt === null && row.activationBasis === 'preserved_legacy_owner',
      ),
    ).toBe(true)
    expect(
      await current()
        .db.select()
        .from(profileConsentDecisions)
        .where(eq(profileConsentDecisions.profileId, first)),
    ).toHaveLength(0)
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, late)))[0]?.custodyKind,
    ).toBeNull()
  })

  test('dois workers disputando o último perfil produzem uma preservação e um checkpoint', async () => {
    const userId = await newUser(),
      profileId = await legacyProfile(userId),
      command = migrationCommand(profileId)
    await backfill().start(command, now)
    const results = await Promise.all([
      backfill().next(command.runId, now),
      backfill().next(command.runId, now),
    ])
    expect(results.filter((result) => result.processed)).toHaveLength(1)
    expect((await backfill().report(command.runId))?.counts.preserved).toBe(1)
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.legacyOwnerUserId, userId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(eq(profileGuardians.profileId, profileId)),
    ).toHaveLength(1)
    expect((await backfill().start(command, now)).state).toBe('completed')
  })

  test('dono indisponível e mudança de dono na coorte exigem revisão, sem substituição automática', async () => {
    const blocked = await newUser(),
      profileId = await legacyProfile(blocked),
      command = migrationCommand(profileId)
    await backfill().start(command, now)
    await new DrizzleUserRepository(current().db).prepareDeletion(blocked)
    expect((await backfill().next(command.runId, now)).summary).toMatchObject({
      state: 'needs_review',
      counts: { needs_review: 1 },
    })
    expect(
      (
        await current()
          .db.select()
          .from(familyIdentityBackfillItems)
          .where(eq(familyIdentityBackfillItems.runId, command.runId))
      )[0]?.reason,
    ).toBe('owner_unavailable')
    const owner = await newUser(),
      other = await newUser(),
      changed = await legacyProfile(owner),
      second = migrationCommand(changed)
    await backfill().start(second, now)
    await current()
      .db.update(profiles)
      .set({ accountUserId: other })
      .where(eq(profiles.id, changed))
    expect((await backfill().next(second.runId, now)).summary?.state).toBe('needs_review')
    expect(
      (
        await current()
          .db.select()
          .from(familyIdentityBackfillItems)
          .where(eq(familyIdentityBackfillItems.runId, second.runId))
      )[0]?.reason,
    ).toBe('owner_changed')
    expect(
      (await current().db.select().from(profiles).where(eq(profiles.id, changed)))[0]?.custodyKind,
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.legacyOwnerUserId, other)),
    ).toHaveLength(0)
  })

  test('conflito de guardião revogado desfaz família criada no savepoint e não o ressuscita', async () => {
    const owner = await newUser(),
      profileId = await legacyProfile(owner),
      authorityId = randomUUID()
    await current().db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId,
      userId: owner,
      method: 'legacy_owner_record',
      purpose: 'preserve_existing_profile_administration',
      state: 'confirmed',
      policyVersion: 'legacy-profile-owner-v1',
      evidenceRef: profileId,
      assessedAt: now,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId,
        userId: owner,
        role: 'principal',
        state: 'revoked',
        permissions: ['read_progress'],
        authorityDecisionRef: authorityId,
        activationBasis: 'preserved_legacy_owner',
        acceptedAt: null,
        startsAt: now,
        endsAt: now,
      })
    const command = migrationCommand(profileId)
    await backfill().start(command, now)
    expect((await backfill().next(command.runId, now)).summary?.state).toBe('needs_review')
    expect(
      (
        await current()
          .db.select()
          .from(familyIdentityBackfillItems)
          .where(eq(familyIdentityBackfillItems.runId, command.runId))
      )[0]?.reason,
    ).toBe('family_conflict')
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.legacyOwnerUserId, owner)),
    ).toHaveLength(0)
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(eq(profileGuardians.profileId, profileId))
      )[0]?.state,
    ).toBe('revoked')
  })

  test('coorte respeita custódia explícita e não reativa autoridade retirada', async () => {
    const home = await household()
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(eq(profileGuardians.profileId, home.profileId))
    const command = migrationCommand(home.profileId)
    await backfill().start(command, now)
    expect((await backfill().next(command.runId, now)).summary?.counts).toMatchObject({
      already_canonical: 1,
      preserved: 0,
    })
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(eq(profileGuardians.profileId, home.profileId))
      )[0]?.state,
    ).toBe('revoked')
    expect(
      await databaseError(() =>
        current()
          .db.update(familyIdentityBackfillItems)
          .set({ state: 'preserved', familyId: null })
          .where(eq(familyIdentityBackfillItems.runId, command.runId)),
      ),
    ).toBe('23514')
  })

  test('falha no checkpoint reverte perfil e família; retry retoma o mesmo item', async () => {
    const owner = await newUser(),
      profileId = await legacyProfile(owner),
      command = migrationCommand(profileId)
    await backfill().start(command, now)
    await current().sql.unsafe(
      `create function auth.fail_family_backfill_test() returns trigger language plpgsql as $$ begin raise exception 'checkpoint failed'; end $$`,
    )
    await current().sql.unsafe(
      'create trigger fail_family_backfill_test before update on auth.family_identity_backfill_items for each row execute function auth.fail_family_backfill_test()',
    )
    try {
      expect(await databaseError(() => backfill().next(command.runId, now))).toBe('P0001')
      expect((await backfill().report(command.runId))?.counts).toMatchObject({
        pending: 1,
        preserved: 0,
      })
      expect(
        (await current().db.select().from(profiles).where(eq(profiles.id, profileId)))[0]
          ?.custodyKind,
      ).toBeNull()
      expect(
        await current()
          .db.select()
          .from(familyAccounts)
          .where(eq(familyAccounts.legacyOwnerUserId, owner)),
      ).toHaveLength(0)
    } finally {
      await current().sql.unsafe(
        'drop trigger fail_family_backfill_test on auth.family_identity_backfill_items',
      )
      await current().sql.unsafe('drop function auth.fail_family_backfill_test()')
    }
    expect((await backfill().next(command.runId, now)).summary?.state).toBe('completed')
  })

  test('CLI de migração mantém dry-run sem efeitos e retoma a coorte com a mesma chave', async () => {
    const owner = await newUser(),
      first = await legacyProfile(owner),
      second = await legacyProfile(owner)
    const runId = randomUUID()
    if (!configuredUrl) throw new Error('Banco ausente.')
    const url = new URL(configuredUrl)
    url.pathname = `/${databaseName}`
    const cli = async (args: string[], environment?: string) => {
      const child = Bun.spawn(
        [process.execPath, '--no-env-file', 'scripts/backfill-family-identity.ts', ...args],
        {
          cwd: path.join(import.meta.dir, '../..'),
          env: {
            ...process.env,
            DATABASE_URL: url.toString(),
            RAILWAY_ENVIRONMENT_NAME: environment,
          },
          stdout: 'pipe',
          stderr: 'pipe',
        },
      )
      const [output, error, exitCode] = await Promise.all([
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
        child.exited,
      ])
      return { output, error, exitCode }
    }
    const before = (await current().db.select().from(familyIdentityBackfillRuns)).length
    const dry = await cli(['--environment', 'local'])
    expect(dry.exitCode).toBe(0)
    expect(JSON.parse(dry.output)).toMatchObject({ mode: 'dry_run', noMutation: true })
    expect(await current().db.select().from(familyIdentityBackfillRuns)).toHaveLength(before)
    expect(
      (await cli(['--environment', 'local', '--apply', '--dry-run', '--run-id', runId])).exitCode,
    ).toBe(1)
    const wrong = await cli(
      ['--environment', 'staging', '--apply', '--run-id', runId],
      'production',
    )
    expect(wrong.exitCode).toBe(1)
    expect(wrong.error).toContain('FAMILY_IDENTITY_BACKFILL_CONFIGURATION_FAILED')
    expect(wrong.error).not.toContain(url.toString())
    const args = [
      '--environment',
      'local',
      '--apply',
      '--run-id',
      runId,
      '--profiles',
      `${first},${second}`,
      '--limit',
      '1',
    ]
    const started = await cli(args)
    expect(started.exitCode).toBe(0)
    expect(JSON.parse(started.output)).toMatchObject({
      state: 'running',
      cohortCount: 2,
      counts: { preserved: 1, pending: 1 },
    })
    const resumed = await cli(args)
    expect(resumed.exitCode).toBe(0)
    expect(JSON.parse(resumed.output)).toMatchObject({
      state: 'completed',
      cohortCount: 2,
      counts: { preserved: 2, pending: 0 },
    })
  })

  test('outro principal ativo vira conflito de família e não trava o próximo item da fila', async () => {
    const owner = await newUser(),
      otherPrincipal = await newUser()
    const [conflicted, valid] = [await legacyProfile(owner), await legacyProfile(owner)].sort()
    if (!conflicted || !valid) throw new Error('Perfis ausentes.')
    const authorityId = randomUUID()
    await current().db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId: conflicted,
      userId: otherPrincipal,
      method: 'manual_review',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      policyVersion: 'manual-review-test-v1',
      evidenceRef: randomUUID(),
      verifiedBy: randomUUID(),
      assessedAt: now,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId: conflicted,
        userId: otherPrincipal,
        role: 'principal',
        state: 'active',
        permissions: ['read_progress'],
        authorityDecisionRef: authorityId,
        activationBasis: 'verified_transfer',
        acceptedAt: now,
        startsAt: now,
      })
    const command = migrationCommand(conflicted, valid)
    await backfill().start(command, now)
    expect((await backfill().next(command.runId, now)).summary?.counts).toMatchObject({
      needs_review: 1,
      pending: 1,
    })
    expect((await backfill().next(command.runId, now)).summary).toMatchObject({
      state: 'needs_review',
      counts: { preserved: 1, needs_review: 1, pending: 0 },
    })
    expect(
      (
        await current()
          .db.select()
          .from(familyIdentityBackfillItems)
          .where(
            and(
              eq(familyIdentityBackfillItems.runId, command.runId),
              eq(familyIdentityBackfillItems.profileId, conflicted),
            ),
          )
      )[0]?.reason,
    ).toBe('family_conflict')
    expect(
      (
        await current()
          .db.select()
          .from(profileGuardians)
          .where(eq(profileGuardians.profileId, conflicted))
      )[0]?.userId,
    ).toBe(otherPrincipal)
    expect(
      await current()
        .db.select()
        .from(profileGuardians)
        .where(and(eq(profileGuardians.profileId, conflicted), eq(profileGuardians.userId, owner))),
    ).toHaveLength(0)
  })

  test('migração não confirma prova vencida para recuperar um principal legado', async () => {
    const owner = await newUser(),
      profileId = await legacyProfile(owner),
      authorityId = randomUUID()
    await current()
      .db.insert(guardianAuthorities)
      .values({
        id: authorityId,
        profileId,
        userId: owner,
        method: 'legacy_owner_record',
        purpose: 'preserve_existing_profile_administration',
        state: 'confirmed',
        policyVersion: 'legacy-profile-owner-v1',
        evidenceRef: profileId,
        assessedAt: new Date(now.getTime() - 1_000),
        expiresAt: now,
      })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId,
        userId: owner,
        role: 'principal',
        state: 'active',
        permissions: ['read_progress'],
        authorityDecisionRef: authorityId,
        activationBasis: 'preserved_legacy_owner',
        acceptedAt: null,
        startsAt: now,
      })
    const command = migrationCommand(profileId)
    await backfill().start(command, now)
    expect((await backfill().next(command.runId, now)).summary?.state).toBe('needs_review')
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.legacyOwnerUserId, owner)),
    ).toHaveLength(0)
    expect(
      (
        await current()
          .db.select()
          .from(guardianAuthorities)
          .where(eq(guardianAuthorities.id, authorityId))
      )[0]?.expiresAt,
    ).toEqual(now)
  })

  test('perfil removido depois da captura não é recriado pela migração', async () => {
    const owner = await newUser(),
      profileId = await legacyProfile(owner),
      command = migrationCommand(profileId)
    await backfill().start(command, now)
    await current().db.delete(profiles).where(eq(profiles.id, profileId))
    expect((await backfill().next(command.runId, now)).summary?.state).toBe('needs_review')
    expect(
      (
        await current()
          .db.select()
          .from(familyIdentityBackfillItems)
          .where(eq(familyIdentityBackfillItems.runId, command.runId))
      )[0]?.reason,
    ).toBe('profile_missing')
    expect(
      await current().db.select().from(profiles).where(eq(profiles.id, profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(familyAccounts)
        .where(eq(familyAccounts.legacyOwnerUserId, owner)),
    ).toHaveLength(0)
  })

  test('lista privada separa guarda da criança de associação financeira à família', async () => {
    const home = await household()
    const sibling = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, sibling, now)
    const guest = await companion(home.profileId)
    const page = await repository.listGuardedProfiles(await directoryActor(guest.userId), now, {
      limit: 25,
      after: null,
    })
    expect(page.profiles.map((profile) => profile.profileId)).toEqual([home.profileId])
    expect(page.profiles[0]?.guardian).toMatchObject({
      role: 'companion',
      permissions: ['read_progress'],
      authorizationVersion: 1,
    })
    expect(Object.keys(page.profiles[0] ?? {}).sort()).toEqual([
      'admission',
      'avatarUrl',
      'custodyKind',
      'guardian',
      'label',
      'profileId',
    ])
    expect(
      await repository.authorizeMember(home.family.id, guest.userId, 'manage_billing', now),
    ).toBeNull()
    const payer = await newUser()
    await current()
      .db.insert(familyMembers)
      .values({
        familyId: home.family.id,
        userId: payer,
        permissions: ['manage_billing'],
        startsAt: now,
      })
    expect(
      await repository.authorizeMember(home.family.id, payer, 'manage_billing', now),
    ).not.toBeNull()
    expect(
      (
        await repository.listGuardedProfiles(await directoryActor(payer), now, {
          limit: 25,
          after: null,
        })
      ).profiles,
    ).toHaveLength(0)
  })

  test('leitor paginado não usa cadastro legado, perfil arquivado ou prova vencida como guarda atual', async () => {
    const home = await household(),
      second = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, second, now)
    await legacyProfile(home.principalId)
    const firstPage = await repository.listGuardedProfiles(
      await directoryActor(home.principalId),
      now,
      {
        limit: 1,
        after: null,
      },
    )
    expect(firstPage.profiles).toHaveLength(1)
    const firstProfile = firstPage.profiles[0]
    if (!firstProfile) throw new Error('A primeira página deveria conter um perfil.')
    expect(firstPage.nextCursor).toBe(firstProfile.profileId)
    const nextPage = await repository.listGuardedProfiles(
      await directoryActor(home.principalId),
      now,
      {
        limit: 1,
        after: firstPage.nextCursor,
      },
    )
    expect(nextPage.profiles).toHaveLength(1)
    expect(nextPage.nextCursor).toBeNull()
    expect(
      new Set([...firstPage.profiles, ...nextPage.profiles].map((profile) => profile.profileId))
        .size,
    ).toBe(2)
    await current().db.update(profiles).set({ status: 'archived' }).where(eq(profiles.id, second))
    expect(
      (
        await repository.listGuardedProfiles(await directoryActor(home.principalId), now, {
          limit: 25,
          after: null,
        })
      ).profiles.map((profile) => profile.profileId),
    ).toEqual([home.profileId])
    const guest = await companion(home.profileId, ['manage_consents'])
    expect(
      (
        await repository.listGuardedProfiles(await directoryActor(guest.userId), now, {
          limit: 25,
          after: null,
        })
      ).profiles,
    ).toHaveLength(1)
    await current()
      .db.update(guardianAuthorities)
      .set({ assessedAt: new Date(now.getTime() - 1_000), expiresAt: now })
      .where(eq(guardianAuthorities.id, guest.authorityId))
    expect(
      (
        await repository.listGuardedProfiles(await directoryActor(guest.userId), now, {
          limit: 25,
          after: null,
        })
      ).profiles,
    ).toHaveLength(0)
  })

  test('revogar um perfil retira sua leitura com SID aberto e conserva outra criança autorizada', async () => {
    const home = await household(),
      second = await legacyProfile(home.principalId)
    await repository.preserveLegacyOwner(home.principalId, second, now)
    const guest = await companion(home.profileId)
    await companion(second, ['read_progress'], guest.userId)
    const { headers } = await parentSession(guest.userId)
    const app = httpApp()
    const request = () => new Request('http://test/auth/parents/guarded-profiles', { headers })
    const before = await app.handle(request())
    expect(before.status).toBe(200)
    expect(before.headers.get('cache-control')).toBe('private, no-store')
    const initial = GuardedProfilePageSchema.parse(await before.json())
    expect(initial.profiles).toHaveLength(2)
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      guardianUserId: guest.userId,
      profileId: home.profileId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    const after = await app.handle(request())
    expect(after.status).toBe(200)
    const result = GuardedProfilePageSchema.parse(await after.json())
    expect(result.profiles.map((profile: { profileId: string }) => profile.profileId)).toEqual([
      second,
    ])
  })

  test('API de perfis acompanhados revalida sessão atual e recusa aluno, suporte e autoridade do query', async () => {
    const home = await household(),
      { headers, sessionId } = await parentSession(home.principalId),
      app = httpApp()
    const request = (extra: Record<string, string> = {}) =>
      new Request(
        'http://test/auth/parents/guarded-profiles?limit=1&actorId=11111111-1111-4111-8111-111111111111',
        { headers: { ...headers, ...extra } },
      )
    expect(
      (await app.handle(new Request('http://test/auth/parents/guarded-profiles'))).status,
    ).toBe(401)
    expect((await app.handle(request({ 'x-auth-impersonator-id': randomUUID() }))).status).toBe(403)
    expect((await app.handle(request({ [KIDS_IDENTITY_HEADERS.context]: 'student' }))).status).toBe(
      403,
    )
    const response = await app.handle(request())
    expect(response.status).toBe(200)
    expect(
      GuardedProfilePageSchema.parse(await response.json()).profiles.map(
        (profile) => profile.profileId,
      ),
    ).toEqual([home.profileId])
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, sessionId))
    expect((await app.handle(request())).status).toBe(401)
  })
  test('autorização parental atual distingue progresso, consentimentos e pagador', async () => {
    const home = await household(),
      guest = await companion(home.profileId),
      payer = await newUser()
    await current()
      .db.insert(familyMembers)
      .values({
        familyId: home.family.id,
        userId: payer,
        permissions: ['manage_billing'],
        startsAt: now,
      })
    const auth = new DrizzleGuardianAuthorizationRepository(current().db)
    const guestSession = await parentSession(guest.userId),
      payerSession = await parentSession(payer)
    const request = {
      actor: { userId: guest.userId, sessionId: guestSession.sessionId },
      profileId: home.profileId,
      permission: 'read_progress' as const,
    }
    expect((await auth.authorize(request, now)).allowed).toBe(true)
    expect((await auth.authorize({ ...request, permission: 'manage_consents' }, now)).allowed).toBe(
      false,
    )
    expect(
      (
        await auth.authorize(
          { ...request, actor: { userId: payer, sessionId: payerSession.sessionId } },
          now,
        )
      ).allowed,
    ).toBe(false)
    expect(
      (
        await auth.authorize(
          { ...request, actor: { userId: home.principalId, sessionId: guestSession.sessionId } },
          now,
        )
      ).allowed,
    ).toBe(false)
    await removeGuardianWithBothTestSessions({
      actorUserId: home.principalId,
      actorSessionId: actor(home.principalId).sessionId,
      guardianUserId: guest.userId,
      profileId: home.profileId,
      expectedVersion: 1,
      requestId: randomUUID(),
    })
    expect((await auth.authorize(request, now)).allowed).toBe(false)
  })

  test('ponte parental usa dono legado só antes da custódia e preserva guarda durante recuperação', async () => {
    const owner = await newUser(),
      profileId = await legacyProfile(owner),
      session = await parentSession(owner)
    const auth = new DrizzleGuardianAuthorizationRepository(current().db)
    const request = {
      actor: { userId: owner, sessionId: session.sessionId },
      profileId,
      permission: 'manage_consents' as const,
    }
    const legacy = await auth.authorize(request, now)
    expect(legacy.allowed).toBe(true)
    expect(legacy.validUntil).toBe(new Date(now.getTime() + 2_000).toISOString())
    await repository.preserveLegacyOwner(owner, profileId, now)
    await current()
      .db.update(profiles)
      .set({
        custodyKind: 'recovery_pending',
        custodyInstitutionId: null,
        custodyRegistrationId: null,
        recoveryCaseId: randomUUID(),
        familyId: null,
      })
      .where(eq(profiles.id, profileId))
    expect((await auth.authorize(request, now)).allowed).toBe(true)
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, owner)))
    expect((await auth.authorize(request, now)).allowed).toBe(false)
  })

  test('autorização parental limita validade pela prova e recusa SID revogado e autenticação futura', async () => {
    const home = await household(),
      guest = await companion(home.profileId, ['manage_consents'])
    const session = await parentSession(guest.userId),
      auth = new DrizzleGuardianAuthorizationRepository(current().db)
    const request = {
      actor: { userId: guest.userId, sessionId: session.sessionId },
      profileId: home.profileId,
      permission: 'manage_consents' as const,
    }
    const end = new Date(now.getTime() + 500)
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: end })
      .where(eq(guardianAuthorities.id, guest.authorityId))
    expect((await auth.authorize(request, now)).validUntil).toBe(end.toISOString())
    expect((await auth.authorize(request, end)).allowed).toBe(false)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, session.sessionId))
    expect((await auth.authorize(request, now)).allowed).toBe(false)
    const future = await parentSession(home.principalId, Math.floor(now.getTime() / 1_000) + 1)
    expect(
      (
        await auth.authorize(
          { ...request, actor: { userId: home.principalId, sessionId: future.sessionId } },
          now,
        )
      ).allowed,
    ).toBe(false)
  })

  test('endpoint de autorização parental só aceita chamada S2S e não expõe prova ou pagador', async () => {
    const home = await household(),
      session = await parentSession(home.principalId)
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        guardianAuthorizationRoutes({
          service: new ReadGuardianAuthorizationService(
            new DrizzleGuardianAuthorizationRepository(current().db),
            () => now,
          ),
          internalToken: 'family-http-test-internal-token',
        }),
      )
    const body = {
      actor: { userId: home.principalId, sessionId: session.sessionId },
      profileId: home.profileId,
      permission: 'manage_consents',
    }
    const request = (headers: Record<string, string>) =>
      new Request('http://test/auth/internal/guardian-authorization', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      })
    expect((await app.handle(request({}))).status).toBe(401)
    expect((await app.handle(request(session.headers))).status).toBe(401)
    const response = await app.handle(
      request({ 'x-internal-token': 'family-http-test-internal-token' }),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({
      ...body,
      allowed: true,
      authorizationVersion: 1,
      validUntil: new Date(now.getTime() + 2_000).toISOString(),
    })
  })
  test('ponte legada não ignora guarda canônica revogada, restrita, vencida ou de outro principal', async () => {
    const results: {
      reason: string
      guardianAllowed: boolean
      accessAllowed: boolean
      studyAllowed: boolean
      activationAllowed: boolean
      grantAllowed: boolean
    }[] = []
    for (const reason of ['revoked', 'missing_permission', 'expired_proof', 'other_principal']) {
      const home = await household(),
        session = await parentSession(home.principalId)
      const opened = await openStudySession(home.principalId, home.profileId)
      const guest = reason === 'other_principal' ? await companion(home.profileId) : null
      await current()
        .db.update(profiles)
        .set({ custodyKind: null, familyId: null })
        .where(eq(profiles.id, home.profileId))
      if (reason === 'revoked' || reason === 'other_principal')
        await current()
          .db.update(profileGuardians)
          .set({ state: 'revoked', endsAt: now })
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, home.principalId),
            ),
          )
      if (guest)
        await current()
          .db.update(profileGuardians)
          .set({ role: 'principal' })
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, guest.userId),
            ),
          )
      if (reason === 'missing_permission')
        await current()
          .db.update(profileGuardians)
          .set({ permissions: ['read_progress'] })
          .where(
            and(
              eq(profileGuardians.profileId, home.profileId),
              eq(profileGuardians.userId, home.principalId),
            ),
          )
      if (reason === 'expired_proof')
        await current()
          .db.update(guardianAuthorities)
          .set({ assessedAt: new Date(now.getTime() - 1_000), expiresAt: now })
          .where(
            and(
              eq(guardianAuthorities.profileId, home.profileId),
              eq(guardianAuthorities.userId, home.principalId),
            ),
          )
      const guardian = await new DrizzleGuardianAuthorizationRepository(current().db).authorize(
        {
          actor: { userId: home.principalId, sessionId: session.sessionId },
          profileId: home.profileId,
          permission: 'manage_consents',
        },
        now,
      )
      const access = await new DrizzleAccessIdentityRepository(
        current().db,
        new DrizzleLearnerStorageRepository(current().db, () => now),
      ).scope(
        {
          actor: { ...actor(home.principalId), sessionId: session.sessionId },
          profileId: home.profileId,
          action: 'manage',
        },
        now,
      )
      const studyAllowed = await opened.studies.validateSession(
        opened.claim,
        home.principalId,
        home.profileId,
        now,
      )
      const activation = await opened.studies.activate(
        opened.deviceHash,
        home.profileId,
        randomUUID(),
        now,
      )
      const grant = await opened.studies.createGrant({
        accountUserId: home.principalId,
        profileId: home.profileId,
        deviceHash: randomUUID().replaceAll('-', '').padEnd(64, '0'),
        label: 'Novo aparelho',
        expiresAt: new Date(now.getTime() + 86_400_000),
        now,
      })
      results.push({
        studyAllowed,
        activationAllowed: activation !== null,
        grantAllowed: grant !== null,
        reason,
        guardianAllowed: guardian.allowed,
        accessAllowed: access.actorAllowed,
      })
    }
    expect(results).toEqual(
      ['revoked', 'missing_permission', 'expired_proof', 'other_principal'].map((reason) => ({
        reason,
        guardianAllowed: false,
        accessAllowed: false,
        studyAllowed: false,
        activationAllowed: false,
        grantAllowed: false,
      })),
    )
  })

  async function consentPolicy(
    purpose: ConsentPurpose = 'conversational_ai',
    contextKind: ConsentContext['kind'] = 'platform',
    state: 'draft' | 'published' = 'published',
  ) {
    const operator = await newUser()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, operator))
    const policies = new DrizzleConsentPolicyRepository(current().db, () => now, randomUUID)
    const id = randomUUID(),
      textBody = `Texto sintético de autorização para teste ${id}`
    let draft = await policies.createDraft(operator, {
      requestId: id,
      purpose,
      contextKind,
      policyVersion: `policy-${id}`,
      textVersion: `text-${id}`,
      textBody,
    })
    if (state === 'published') {
      const inspection = await policies.inspect(operator, id)
      await policies.publish(operator, {
        requestId: randomUUID(),
        policyId: id,
        expectedCurrentPolicyId: inspection.currentPolicyId,
        textSha256: draft.policy.textSha256,
        reviewed: true,
      })
      draft = (await policies.inspect(operator, id)).document
    }
    return { ...draft.policy, textBody: draft.textBody }
  }

  async function consentFixture() {
    const home = await household(),
      session = await parentSession(home.principalId),
      policy = await consentPolicy()
    const actor = { userId: home.principalId, sessionId: session.sessionId }
    const command: RecordConsentCommand = {
      requestId: randomUUID(),
      profileId: home.profileId,
      purpose: 'conversational_ai',
      context: { kind: 'platform' },
      decision: 'allow',
      expectedSequence: 0,
      replacesDecisionId: null,
      policyId: policy.id,
    }
    const repository = new DrizzleConsentRepository(current().db, () => now, randomUUID)
    return {
      home,
      actor,
      command,
      policy,
      repository,
      selection: { profileId: home.profileId, purpose: command.purpose, context: command.context },
    }
  }

  test('revisão parental mostra texto atual e decisão própria sem metadados administrativos', async () => {
    const fixture = await consentFixture()
    const before = await fixture.repository.review(fixture.actor, fixture.selection)
    expect(before).toMatchObject({
      policy: { id: fixture.policy.id, textBody: fixture.policy.textBody },
      ownDecision: null,
      effective: { state: 'pending' },
      canAllow: true,
      blockedByGeneralDecision: false,
    })
    const receipt = await fixture.repository.record(fixture.actor, fixture.command)
    const after = await fixture.repository.review(fixture.actor, fixture.selection)
    expect(after).toMatchObject({
      ownDecision: { id: receipt.id, sequence: 1, decision: 'allow' },
      effective: { state: 'allowed' },
    })
    for (const key of [
      'userId',
      'createdBy',
      'publication',
      'authorityDecisionRef',
      'guardianAuthorizationVersion',
      'decisionRefs',
    ])
      expect(JSON.stringify(after)).not.toContain(`"${key}"`)
    expect(ParentConsentReviewSchema.safeParse(after).success).toBe(true)
  })
  test('consentimento parental termina aos 18; negativa histórica também não veta a autonomia adulta', async () => {
    const fixture = await consentFixture()
    await current()
      .db.update(profiles)
      .set({ birthDate: '2008-11-30' })
      .where(eq(profiles.id, fixture.home.profileId))
    const allowed = await fixture.repository.record(fixture.actor, fixture.command)
    const before = new DrizzleConsentRepository(
      current().db,
      () => new Date('2026-11-30T02:59:59.500Z'),
      randomUUID,
    )
    const after = new DrizzleConsentRepository(
      current().db,
      () => new Date('2026-11-30T03:00:00Z'),
      randomUUID,
    )
    expect(await before.current(fixture.selection)).toMatchObject({
      state: 'allowed',
      validUntil: '2026-11-30T03:00:00.000Z',
    })
    expect(await after.current(fixture.selection)).toMatchObject({
      state: 'temporarily_unavailable',
      decisionRefs: [],
    })
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'deny',
      expectedSequence: 1,
      replacesDecisionId: allowed.id,
    })
    expect(await before.current(fixture.selection)).toMatchObject({ state: 'denied' })
    expect(await after.current(fixture.selection)).toMatchObject({
      state: 'temporarily_unavailable',
      decisionRefs: [],
    })
    expect(
      await current()
        .db.select()
        .from(profileConsentDecisions)
        .where(eq(profileConsentDecisions.profileId, fixture.home.profileId)),
    ).toHaveLength(2)
  })
  test('revisão parental de acompanhante não herda financeiro e não expõe autor da negativa alheia', async () => {
    const fixture = await consentFixture(),
      guest = await companion(fixture.home.profileId, ['manage_consents']),
      session = await parentSession(guest.userId)
    const denied = await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      decision: 'deny',
    })
    const review = await fixture.repository.review(
      { userId: guest.userId, sessionId: session.sessionId },
      fixture.selection,
    )
    expect(review).toMatchObject({
      ownDecision: null,
      effective: { state: 'denied' },
      canAllow: true,
    })
    for (const secret of [fixture.actor.userId, denied.id, denied.authorityDecisionRef].filter(
      (value) => value !== null,
    ))
      expect(JSON.stringify(review)).not.toContain(secret)
    const own = await fixture.repository.review(fixture.actor, fixture.selection)
    expect(own).toMatchObject({ ownDecision: { id: denied.id, decision: 'deny' }, canAllow: false })
  })
  test('revisão parental rejeita financiador sem guarda, permissão insuficiente e sessão revogada', async () => {
    const fixture = await consentFixture(),
      stranger = await newUser(),
      session = await parentSession(stranger)
    expect(
      await rejectionOf(() =>
        fixture.repository.review(
          { userId: stranger, sessionId: session.sessionId },
          fixture.selection,
        ),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    const guest = await companion(fixture.home.profileId, ['read_progress']),
      guestSession = await parentSession(guest.userId)
    expect(
      await rejectionOf(() =>
        fixture.repository.review(
          { userId: guest.userId, sessionId: guestSession.sessionId },
          fixture.selection,
        ),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, fixture.actor.sessionId))
    expect(
      await rejectionOf(() => fixture.repository.review(fixture.actor, fixture.selection)),
    ).toBeInstanceOf(UnauthorizedError)
  })
  test('revisão parental preserva referência da negativa própria ao trocar o texto publicado', async () => {
    const fixture = await consentFixture(),
      denied = await fixture.repository.record(fixture.actor, {
        ...fixture.command,
        decision: 'deny',
      })
    const replacement = await consentPolicy()
    const review = await fixture.repository.review(fixture.actor, fixture.selection)
    expect(review).toMatchObject({
      policy: { id: replacement.id },
      ownDecision: { policyId: fixture.policy.id, id: denied.id, decision: 'deny' },
      effective: { state: 'denied' },
      canAllow: false,
    })
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'withdraw',
      expectedSequence: 1,
      replacesDecisionId: denied.id,
    })
    expect(await fixture.repository.review(fixture.actor, fixture.selection)).toMatchObject({
      ownDecision: { decision: 'withdraw', sequence: 2 },
      effective: { state: 'pending' },
      canAllow: true,
    })
  })
  test('revisão parental separa negativa geral do estado da sessão da oficina', async () => {
    const fixture = await consentFixture()
    await fixture.repository.record(fixture.actor, { ...fixture.command, decision: 'deny' })
    const sessionPolicy = await consentPolicy('conversational_ai', 'workshop_session')
    const selection: ConsentSelection = {
      ...fixture.selection,
      context: { kind: 'workshop_session', sessionId: randomUUID() },
    }
    const review = await fixture.repository.review(fixture.actor, selection)
    expect(review).toMatchObject({
      policy: { id: sessionPolicy.id },
      ownDecision: null,
      effective: { state: 'denied' },
      blockedByGeneralDecision: true,
    })
  })
  test('revisão parental deixa recuperar negativa sem inventar aceite quando não há texto publicado', async () => {
    const fixture = await consentFixture(),
      denied = await fixture.repository.record(fixture.actor, {
        ...fixture.command,
        decision: 'deny',
      })
    const [policy] = await current()
      .db.select()
      .from(consentPolicies)
      .where(eq(consentPolicies.id, fixture.policy.id))
    if (!policy?.publishedBy) throw new Error('Publicação de teste ausente.')
    const publisher = new DrizzleConsentPolicyRepository(current().db, () => now, randomUUID)
    await publisher.withdraw(policy.publishedBy, {
      requestId: randomUUID(),
      policyId: fixture.policy.id,
      textSha256: fixture.policy.textSha256,
      reason: 'policy_change',
    })
    expect(await fixture.repository.review(fixture.actor, fixture.selection)).toMatchObject({
      policy: null,
      ownDecision: { id: denied.id },
      canAllow: false,
      effective: { state: 'denied' },
    })
    await current()
      .db.update(profiles)
      .set({ custodyKind: 'recovery_pending', familyId: null, recoveryCaseId: randomUUID() })
      .where(eq(profiles.id, fixture.home.profileId))
    const replacement = await consentPolicy()
    expect(await fixture.repository.review(fixture.actor, fixture.selection)).toMatchObject({
      policy: { id: replacement.id },
      custody: 'recovery_pending',
      canAllow: false,
    })
  })
  test('revisão parental aceita leitura antiga mas exige reautenticação para nova decisão', async () => {
    const fixture = await consentFixture(),
      old = await parentSession(fixture.actor.userId, Math.floor(now.getTime() / 1000) - 1_800)
    const actor = { userId: fixture.actor.userId, sessionId: old.sessionId }
    expect(await fixture.repository.review(actor, fixture.selection)).toMatchObject({
      canAllow: false,
      reauthenticationRequired: true,
    })
    expect(
      await rejectionOf(() => fixture.repository.record(actor, fixture.command)),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
  })

  test('API parental de consentimentos exige sessão real e separa corpo, autor e contexto', async () => {
    const fixture = await consentFixture(),
      session = await parentSession(fixture.actor.userId)
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        parentConsentsRoutes({
          service: new ConsentService(fixture.repository),
          internalToken: 'family-http-test-internal-token',
        }),
      )
    const url = `http://test/auth/profiles/${fixture.home.profileId}/consents`
    const query = '/review?purpose=conversational_ai&contextKind=platform'
    const deniedHeaders: Record<string, string>[] = [
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-desktop-device-id': randomUUID() },
      { [KIDS_IDENTITY_HEADERS.context]: 'student' },
    ]
    for (const patch of deniedHeaders)
      expect(
        (await app.handle(new Request(url + query, { headers: { ...session.headers, ...patch } })))
          .status,
      ).toBe(403)
    expect((await app.handle(new Request(url + query))).status).toBe(401)
    for (const invalidQuery of [
      '/review?contextKind=platform',
      '/review?purpose=conversational_ai',
      `/review?purpose=conversational_ai&contextKind=platform&contextId=${randomUUID()}`,
      '/review?purpose=conversational_ai&contextKind=workshop_session',
    ])
      expect(
        (await app.handle(new Request(url + invalidQuery, { headers: session.headers }))).status,
      ).toBe(400)
    const response = await app.handle(new Request(url + query, { headers: session.headers }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(ParentConsentReviewSchema.parse(await response.json()).ownDecision).toBeNull()
    const { profileId: _profileId, ...command } = fixture.command
    for (const change of [
      { userId: randomUUID() },
      { profileId: randomUUID() },
      { decision: 'withdraw' },
      { expectedSequence: 1 },
    ])
      expect(
        (
          await app.handle(
            new Request(url, {
              method: 'POST',
              headers: session.headers,
              body: JSON.stringify({ ...command, ...change }),
            }),
          )
        ).status,
      ).toBe(400)
    const recorded = await app.handle(
      new Request(url, { method: 'POST', headers: session.headers, body: JSON.stringify(command) }),
    )
    expect(recorded.status).toBe(201)
    expect(ConsentDecisionSchema.parse(await recorded.json())).toMatchObject({
      profileId: fixture.home.profileId,
      userId: fixture.actor.userId,
      sequence: 1,
    })
    expect(
      (
        await app.handle(
          new Request(url, {
            method: 'POST',
            headers: session.headers,
            body: JSON.stringify(command),
          }),
        )
      ).status,
    ).toBe(201)
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(
        and(
          eq(profileGuardians.profileId, fixture.home.profileId),
          eq(profileGuardians.userId, fixture.actor.userId),
        ),
      )
    expect((await app.handle(new Request(url + query, { headers: session.headers }))).status).toBe(
      404,
    )
  })

  async function supportSession(
    targetUserId: string,
    options: { writable?: boolean; role?: 'admin' | 'superadmin' | 'customer' } = {},
  ) {
    const supportUserId = await newUser()
    await current()
      .db.update(users)
      .set({ role: options.role ?? 'admin' })
      .where(eq(users.id, supportUserId))
    const familyId = randomUUID()
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: familyId,
        userId: targetUserId,
        impersonatorUserId: supportUserId,
        impersonationWritable: options.writable ?? true,
        expiresAt: new Date(now.getTime() + 7_200_000),
        createdAt: now,
        updatedAt: now,
      })
    return {
      familyId,
      actor: { userId: targetUserId, impersonatorUserId: supportUserId },
      headers: {
        'x-internal-token': 'family-http-test-internal-token',
        'x-auth-user-id': targetUserId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-impersonator-id': supportUserId,
        'content-type': 'application/json',
      },
    }
  }

  test('suporte em modo escrita nega e retira, nunca autoriza; o recibo guarda o ator real', async () => {
    const fixture = await consentFixture(),
      support = await supportSession(fixture.actor.userId)
    const decisions = () =>
      current()
        .db.select()
        .from(profileConsentDecisions)
        .where(eq(profileConsentDecisions.profileId, fixture.home.profileId))
    expect(
      await rejectionOf(() => fixture.repository.recordAsSupport(support.actor, fixture.command)),
    ).toMatchObject({ code: 'CONSENT_SUPPORT_ALLOW_FORBIDDEN' })
    expect(await decisions()).toHaveLength(0)
    const allowed = await fixture.repository.record(fixture.actor, fixture.command)
    const denyCommand: RecordConsentCommand = {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'deny',
      expectedSequence: 1,
      replacesDecisionId: allowed.id,
    }
    const denied = await fixture.repository.recordAsSupport(support.actor, denyCommand)
    expect(denied).toMatchObject({ userId: fixture.actor.userId, decision: 'deny', sequence: 2 })
    expect(await fixture.repository.recordAsSupport(support.actor, denyCommand)).toEqual(denied)
    const [row] = (await decisions()).filter((record) => record.id === denied.id)
    expect(row?.supportActorUserId).toBe(support.actor.impersonatorUserId)
    expect(
      (await decisions()).find((record) => record.id === allowed.id)?.supportActorUserId,
    ).toBeNull()
    const [audit] = await current()
      .db.select()
      .from(auditLogs)
      .where(eq(auditLogs.requestId, denyCommand.requestId))
    expect(audit).toMatchObject({
      actorId: fixture.actor.userId,
      impersonatorId: support.actor.impersonatorUserId,
      action: 'auth.profile.consent.recorded',
    })
    // O responsável não reaproveita o pedido do suporte como se fosse o mesmo comando.
    expect(
      await rejectionOf(() => fixture.repository.record(fixture.actor, denyCommand)),
    ).toMatchObject({ code: 'CONSENT_IDEMPOTENCY_CONFLICT' })
    const review = await fixture.repository.reviewAsSupport(support.actor, fixture.selection)
    expect(review).toMatchObject({
      ownDecision: { id: denied.id, decision: 'deny' },
      effective: { state: 'denied' },
      reauthenticationRequired: true,
      canAllow: false,
    })
    const withdrawn = await fixture.repository.recordAsSupport(support.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'withdraw',
      expectedSequence: 2,
      replacesDecisionId: denied.id,
    })
    expect(withdrawn).toMatchObject({ decision: 'withdraw', sequence: 3 })
    expect((await fixture.repository.current(fixture.selection)).state === 'allowed').toBe(false)
    // O banco recusa a combinação mesmo fora do repositório.
    expect(
      await databaseError(() =>
        current()
          .db.update(profileConsentDecisions)
          .set({ supportActorUserId: support.actor.impersonatorUserId })
          .where(eq(profileConsentDecisions.id, allowed.id)),
      ),
    ).toBe('23514')
  })

  test('suporte só age com família de impersonação viva, em escrita, de ator da equipe', async () => {
    const fixture = await consentFixture(),
      allowed = await fixture.repository.record(fixture.actor, fixture.command)
    const deny = (): RecordConsentCommand => ({
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'deny',
      expectedSequence: 1,
      replacesDecisionId: allowed.id,
    })
    const readonly = await supportSession(fixture.actor.userId, { writable: false })
    expect(
      await rejectionOf(() => fixture.repository.recordAsSupport(readonly.actor, deny())),
    ).toBeInstanceOf(UnauthorizedError)
    const demoted = await supportSession(fixture.actor.userId, { role: 'customer' })
    expect(
      await rejectionOf(() => fixture.repository.recordAsSupport(demoted.actor, deny())),
    ).toBeInstanceOf(UnauthorizedError)
    const revoked = await supportSession(fixture.actor.userId)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, revoked.familyId))
    expect(
      await rejectionOf(() => fixture.repository.recordAsSupport(revoked.actor, deny())),
    ).toBeInstanceOf(UnauthorizedError)
    expect(
      await rejectionOf(() => fixture.repository.reviewAsSupport(revoked.actor, fixture.selection)),
    ).toBeInstanceOf(UnauthorizedError)
    // Sessão de suporte de outro alvo não serve para este responsável.
    const elsewhere = await supportSession(await newUser())
    expect(
      await rejectionOf(() =>
        fixture.repository.recordAsSupport(
          {
            userId: fixture.actor.userId,
            impersonatorUserId: elsewhere.actor.impersonatorUserId,
          },
          deny(),
        ),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    const rows = await current()
      .db.select()
      .from(profileConsentDecisions)
      .where(eq(profileConsentDecisions.profileId, fixture.home.profileId))
    expect(rows.map((row) => row.id)).toEqual([allowed.id])
  })

  test('API de consentimentos: suporte sem contexto Kids nega, nunca autoriza', async () => {
    const fixture = await consentFixture(),
      support = await supportSession(fixture.actor.userId)
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        parentConsentsRoutes({
          service: new ConsentService(fixture.repository),
          internalToken: 'family-http-test-internal-token',
        }),
      )
    const url = `http://test/auth/profiles/${fixture.home.profileId}/consents`
    const { profileId: _profileId, ...command } = fixture.command
    const post = (body: unknown, headers: Record<string, string> = support.headers) =>
      app.handle(new Request(url, { method: 'POST', headers, body: JSON.stringify(body) }))
    expect((await post(command)).status).toBe(403)
    const patches: Record<string, string>[] = [
      { [KIDS_IDENTITY_HEADERS.context]: 'student' },
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-desktop-device-id': randomUUID() },
      { 'x-auth-impersonator-id': 'nao-e-uuid' },
    ]
    for (const patch of patches)
      expect(
        (await post({ ...command, decision: 'deny' }, { ...support.headers, ...patch })).status,
      ).toBe(403)
    const review = await app.handle(
      new Request(`${url}/review?purpose=conversational_ai&contextKind=platform`, {
        headers: support.headers,
      }),
    )
    expect(review.status).toBe(200)
    expect(ParentConsentReviewSchema.parse(await review.json()).canAllow).toBe(false)
    const denied = await post({ ...command, decision: 'deny' })
    expect(denied.status).toBe(201)
    expect(ConsentDecisionSchema.parse(await denied.json())).toMatchObject({
      userId: fixture.actor.userId,
      decision: 'deny',
    })
    expect((await fixture.repository.current(fixture.selection)).state).toBe('denied')
  })

  test('consentimento persiste texto/autor atuais e repete pedido sem duplicar decisão ou auditoria', async () => {
    const fixture = await consentFixture(),
      receipt = await fixture.repository.record(fixture.actor, fixture.command)
    expect(receipt).toMatchObject({
      userId: fixture.actor.userId,
      profileId: fixture.home.profileId,
      policyId: fixture.policy.id,
      textSha256: fixture.policy.textSha256,
      sequence: 1,
      decision: 'allow',
    })
    expect(await fixture.repository.record(fixture.actor, fixture.command)).toEqual(receipt)
    expect(await fixture.repository.current(fixture.selection)).toMatchObject({
      state: 'allowed',
      reason: 'current_consent',
      decisionRefs: [receipt.id],
    })
    const rows = await current()
      .db.select()
      .from(profileConsentDecisions)
      .where(eq(profileConsentDecisions.profileId, fixture.home.profileId))
    const audit = await current()
      .db.select()
      .from(auditLogs)
      .where(eq(auditLogs.path, `/auth/profiles/${fixture.home.profileId}/consents`))
    expect(rows).toHaveLength(1)
    expect(audit).toHaveLength(1)
    const conflict = await rejectionOf(() =>
      fixture.repository.record(fixture.actor, { ...fixture.command, decision: 'deny' }),
    )
    expect(conflict).toMatchObject({ code: 'CONSENT_IDEMPOTENCY_CONFLICT' })
  })

  test('negativa de acompanhante prevalece e só seu autor a retira explicitamente', async () => {
    const fixture = await consentFixture(),
      guest = await companion(fixture.home.profileId, ['manage_consents']),
      session = await parentSession(guest.userId)
    const guestActor = { userId: guest.userId, sessionId: session.sessionId }
    const accepted = await fixture.repository.record(fixture.actor, fixture.command)
    const denied = await fixture.repository.record(guestActor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'deny',
    })
    expect(await fixture.repository.current(fixture.selection)).toMatchObject({
      state: 'denied',
      decisionRefs: [denied.id],
    })
    expect(
      await rejectionOf(() =>
        fixture.repository.record(fixture.actor, {
          ...fixture.command,
          requestId: randomUUID(),
          decision: 'withdraw',
          expectedSequence: 1,
          replacesDecisionId: denied.id,
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_VERSION_CONFLICT' })
    expect(
      await rejectionOf(() =>
        fixture.repository.record(guestActor, {
          ...fixture.command,
          requestId: randomUUID(),
          expectedSequence: 1,
          replacesDecisionId: denied.id,
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_WITHDRAW_REQUIRED' })
    const withdrawn = await fixture.repository.record(guestActor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'withdraw',
      expectedSequence: 1,
      replacesDecisionId: denied.id,
    })
    expect(withdrawn.sequence).toBe(2)
    expect(await fixture.repository.current(fixture.selection)).toMatchObject({
      state: 'allowed',
      decisionRefs: [accepted.id],
    })
  })

  test('retirar o autor invalida aceite mas não faz negativa desaparecer em disputa', async () => {
    for (const decision of ['allow', 'deny'] as const) {
      const fixture = await consentFixture(),
        guest = await companion(fixture.home.profileId, ['manage_consents']),
        session = await parentSession(guest.userId)
      const guestActor = { userId: guest.userId, sessionId: session.sessionId }
      await fixture.repository.record(guestActor, { ...fixture.command, decision })
      await removeGuardianWithBothTestSessions({
        actorUserId: fixture.home.principalId,
        actorSessionId: actor(fixture.home.principalId).sessionId,
        guardianUserId: guest.userId,
        profileId: fixture.home.profileId,
        expectedVersion: 1,
        requestId: randomUUID(),
      })
      expect((await fixture.repository.current(fixture.selection)).state).toBe(
        decision === 'allow' ? 'pending' : 'denied',
      )
      expect(
        await rejectionOf(() =>
          fixture.repository.record(guestActor, {
            ...fixture.command,
            requestId: randomUUID(),
            decision: 'withdraw',
            expectedSequence: 1,
            replacesDecisionId: randomUUID(),
          }),
        ),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    }
  })

  test('troca de política exige novo aceite mas permite retirar negativa com seu texto histórico', async () => {
    const fixture = await consentFixture(),
      denied = await fixture.repository.record(fixture.actor, {
        ...fixture.command,
        decision: 'deny',
      })
    const next = await consentPolicy()
    expect((await fixture.repository.current(fixture.selection)).state).toBe('denied')
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'withdraw',
      expectedSequence: 1,
      replacesDecisionId: denied.id,
    })
    expect((await fixture.repository.current(fixture.selection)).state).toBe('pending')
    const latest = await current()
      .db.select()
      .from(profileConsentDecisions)
      .where(eq(profileConsentDecisions.profileId, fixture.home.profileId))
    expect(latest.every((record) => record.policyId === fixture.policy.id)).toBe(true)
    const withdrawn = latest.find((record) => record.decision === 'withdraw')
    if (!withdrawn) throw new Error('Retirada ausente.')
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      policyId: next.id,
      expectedSequence: 2,
      replacesDecisionId: withdrawn.id,
    })
    expect((await fixture.repository.current(fixture.selection)).state).toBe('allowed')
  })

  test('escritas concorrentes do mesmo autor respeitam versão e dois autores conservam a negativa', async () => {
    const fixture = await consentFixture()
    const outcomes = await Promise.allSettled([
      fixture.repository.record(fixture.actor, fixture.command),
      fixture.repository.record(fixture.actor, {
        ...fixture.command,
        requestId: randomUUID(),
        decision: 'deny',
      }),
    ])
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1)
    const rejected = outcomes.find((outcome) => outcome.status === 'rejected')
    if (rejected?.status !== 'rejected') throw new Error('Conflito esperado.')
    expect(rejected.reason).toMatchObject({ code: 'CONSENT_VERSION_CONFLICT' })
    const other = await consentFixture(),
      guest = await companion(other.home.profileId, ['manage_consents']),
      session = await parentSession(guest.userId)
    await Promise.all([
      other.repository.record(other.actor, other.command),
      other.repository.record(
        { userId: guest.userId, sessionId: session.sessionId },
        { ...other.command, requestId: randomUUID(), decision: 'deny' },
      ),
    ])
    expect((await other.repository.current(other.selection)).state).toBe('denied')
  })

  test('decisão e auditoria são atômicas: falha da auditoria não deixa aceite órfão', async () => {
    const fixture = await consentFixture(),
      duplicate = randomUUID()
    await current().db.insert(auditLogs).values({
      id: duplicate,
      actorId: fixture.actor.userId,
      action: 'test.audit',
      status: 200,
      method: 'POST',
      path: '/test',
      createdAt: now,
    })
    let ids = 0
    const broken = new DrizzleConsentRepository(
      current().db,
      () => now,
      () => (ids++ === 0 ? randomUUID() : duplicate),
    )
    expect(await databaseError(() => broken.record(fixture.actor, fixture.command))).toBe('23505')
    expect(
      await current()
        .db.select()
        .from(profileConsentDecisions)
        .where(eq(profileConsentDecisions.profileId, fixture.home.profileId)),
    ).toHaveLength(0)
    await fixture.repository.record(fixture.actor, fixture.command)
    expect((await fixture.repository.current(fixture.selection)).state).toBe('allowed')
  })

  test('consentimento exige sessão parental recente, guarda explícita e permissão específica', async () => {
    const fixture = await consentFixture(),
      old = await parentSession(fixture.actor.userId, Math.floor(now.getTime() / 1_000) - 901)
    expect(
      await rejectionOf(() =>
        fixture.repository.record({ ...fixture.actor, sessionId: old.sessionId }, fixture.command),
      ),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    const guest = await companion(fixture.home.profileId, ['read_progress']),
      session = await parentSession(guest.userId)
    expect(
      await rejectionOf(() =>
        fixture.repository.record(
          { userId: guest.userId, sessionId: session.sessionId },
          fixture.command,
        ),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await rejectionOf(() =>
        fixture.repository.record(
          { ...fixture.actor, sessionId: session.sessionId },
          fixture.command,
        ),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    const owner = await newUser(),
      profile = await legacyProfile(owner),
      legacySession = await parentSession(owner)
    expect(
      await rejectionOf(() =>
        fixture.repository.record(
          { userId: owner, sessionId: legacySession.sessionId },
          { ...fixture.command, profileId: profile },
        ),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
  })

  test('texto em rascunho, hash divergente ou publicação futura não permitem aceite', async () => {
    const fixture = await consentFixture(),
      draft = await consentPolicy('conversational_ai', 'platform', 'draft')
    expect(
      await rejectionOf(() =>
        fixture.repository.record(fixture.actor, { ...fixture.command, policyId: draft.id }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_UNAVAILABLE' })
    const published = await consentPolicy()
    await current()
      .db.update(consentPolicies)
      .set({ textBody: 'Texto alterado sem nova versão' })
      .where(eq(consentPolicies.id, published.id))
    expect(
      await rejectionOf(() =>
        fixture.repository.record(fixture.actor, { ...fixture.command, policyId: published.id }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_UNAVAILABLE' })
    expect((await fixture.repository.current(fixture.selection)).state).toBe(
      'temporarily_unavailable',
    )
    const future = await consentPolicy('conversational_ai', 'platform', 'draft')
    const operator = await newUser()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, operator))
    const futurePublisher = new DrizzleConsentPolicyRepository(
      current().db,
      () => new Date(now.getTime() + 1_000),
      randomUUID,
    )
    const inspection = await futurePublisher.inspect(operator, future.id)
    await futurePublisher.publish(operator, {
      requestId: randomUUID(),
      policyId: future.id,
      expectedCurrentPolicyId: inspection.currentPolicyId,
      textSha256: future.textSha256,
      reviewed: true,
    })
    expect(
      await rejectionOf(() =>
        fixture.repository.record(fixture.actor, { ...fixture.command, policyId: future.id }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_UNAVAILABLE' })
  })

  test('a prova vencida enquanto o comando aguarda não produz decisão com autoridade antiga', async () => {
    const fixture = await consentFixture(),
      guest = await companion(fixture.home.profileId, ['manage_consents']),
      session = await parentSession(guest.userId)
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 500) })
      .where(eq(guardianAuthorities.id, guest.authorityId))
    let reads = 0
    const clock = () => new Date(now.getTime() + (reads++ === 0 ? 0 : 1_000))
    const service = new DrizzleConsentRepository(current().db, clock, randomUUID)
    expect(
      await rejectionOf(() =>
        service.record({ userId: guest.userId, sessionId: session.sessionId }, fixture.command),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      await current()
        .db.select()
        .from(profileConsentDecisions)
        .where(eq(profileConsentDecisions.profileId, fixture.home.profileId)),
    ).toHaveLength(0)
  })

  test('consentimento de voz não autoriza câmera e negativa geral bloqueia uma sessão específica', async () => {
    const fixture = await consentFixture(),
      voice = await consentPolicy('voice_messages'),
      camera = await consentPolicy('live_camera'),
      sessionPolicy = await consentPolicy('live_camera', 'workshop_session')
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      policyId: voice.id,
      purpose: 'voice_messages',
    })
    const selection = { ...fixture.selection, purpose: 'live_camera' as const }
    expect((await fixture.repository.current(selection)).state).toBe('pending')
    const denied = await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      policyId: camera.id,
      purpose: 'live_camera',
      decision: 'deny',
    })
    const context: ConsentContext = { kind: 'workshop_session', sessionId: randomUUID() }
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      policyId: sessionPolicy.id,
      purpose: 'live_camera',
      context,
    })
    expect(await fixture.repository.current({ ...selection, context })).toMatchObject({
      state: 'denied',
      decisionRefs: [denied.id],
    })
  })

  test('recuperação mantém retirada/negativa mas não permite novo aceite opcional', async () => {
    const fixture = await consentFixture()
    await current()
      .db.update(profiles)
      .set({ familyId: null, custodyKind: 'recovery_pending', recoveryCaseId: randomUUID() })
      .where(eq(profiles.id, fixture.home.profileId))
    expect(
      await rejectionOf(() => fixture.repository.record(fixture.actor, fixture.command)),
    ).toMatchObject({ code: 'CONSENT_POLICY_UNAVAILABLE' })
    const deny = await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      decision: 'deny',
    })
    expect((await fixture.repository.current(fixture.selection)).state).toBe('denied')
    await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'withdraw',
      expectedSequence: 1,
      replacesDecisionId: deny.id,
    })
    expect((await fixture.repository.current(fixture.selection)).state).toBe('pending')
  })

  test('FK conserva snapshot do texto e o banco não admite expiração silenciosa de negativa', async () => {
    const fixture = await consentFixture(),
      denied = await fixture.repository.record(fixture.actor, {
        ...fixture.command,
        decision: 'deny',
      })
    expect(
      await databaseError(() =>
        current()
          .db.update(consentPolicies)
          .set({ textVersion: 'rewrite' })
          .where(eq(consentPolicies.id, fixture.policy.id)),
      ),
    ).toBe('23503')
    expect(
      await databaseError(() =>
        current()
          .db.update(profileConsentDecisions)
          .set({ expiresAt: new Date(now.getTime() + 1_000) })
          .where(eq(profileConsentDecisions.id, denied.id)),
      ),
    ).toBe('23514')
  })
  test('API de consentimento é somente interna e devolve decisão mínima sem identidade dos autores', async () => {
    const fixture = await consentFixture(),
      receipt = await fixture.repository.record(fixture.actor, fixture.command)
    const service = new ConsentService(fixture.repository)
    const build = (internalToken: string | undefined) =>
      new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = result.status
          return result.body
        })
        .use(consentStateRoutes({ service, internalToken }))
    const request = (headers: Record<string, string>) =>
      new Request('http://test/auth/internal/consent-state', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(fixture.selection),
      })
    const app = build('consent-test-token')
    expect((await app.handle(request({}))).status).toBe(401)
    expect(
      (
        await app.handle(
          request({
            'x-internal-token': 'consent-test-token',
            'x-auth-user-id': fixture.actor.userId,
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (await build(undefined).handle(request({ 'x-internal-token': 'consent-test-token' }))).status,
    ).toBe(401)
    const response = await app.handle(request({ 'x-internal-token': 'consent-test-token' }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const body = CurrentConsentStateSchema.parse(await response.json())
    expect(body).toEqual({
      selection: fixture.selection,
      state: 'allowed',
      reason: 'current_consent',
      decisionRefs: [receipt.id],
      validUntil: new Date(now.getTime() + 2_000).toISOString(),
    })
    expect(Object.keys(body).sort()).toEqual([
      'decisionRefs',
      'reason',
      'selection',
      'state',
      'validUntil',
    ])
  })

  test('consentimento normaliza UUIDs antes de comparar, registrar e repetir a operação', async () => {
    const fixture = await consentFixture()
    const uppercase = {
      ...fixture.command,
      requestId: fixture.command.requestId.toUpperCase(),
      profileId: fixture.command.profileId.toUpperCase(),
      policyId: fixture.command.policyId.toUpperCase(),
    }
    const receipt = await fixture.repository.record(
      {
        userId: fixture.actor.userId.toUpperCase(),
        sessionId: fixture.actor.sessionId.toUpperCase(),
      },
      uppercase,
    )
    expect(receipt.profileId).toBe(fixture.home.profileId)
    expect(receipt.userId).toBe(fixture.actor.userId)
    expect(await fixture.repository.record(fixture.actor, fixture.command)).toEqual(receipt)
  })
  test('reafirmar negativa conserva a restrição e referência antiga não retira a versão nova', async () => {
    const fixture = await consentFixture(),
      denied = await fixture.repository.record(fixture.actor, {
        ...fixture.command,
        decision: 'deny',
      })
    const reaffirmed = await fixture.repository.record(fixture.actor, {
      ...fixture.command,
      requestId: randomUUID(),
      decision: 'deny',
      expectedSequence: 1,
      replacesDecisionId: denied.id,
    })
    expect(reaffirmed.sequence).toBe(2)
    expect(await fixture.repository.current(fixture.selection)).toMatchObject({
      state: 'denied',
      decisionRefs: [reaffirmed.id],
    })
    expect(
      await rejectionOf(() =>
        fixture.repository.record(fixture.actor, {
          ...fixture.command,
          requestId: randomUUID(),
          decision: 'withdraw',
          expectedSequence: 1,
          replacesDecisionId: denied.id,
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_VERSION_CONFLICT' })
  })

  test('prova com finalidade alheia não conserva aceite nem autoriza nova decisão', async () => {
    const fixture = await consentFixture()
    await fixture.repository.record(fixture.actor, fixture.command)
    await current()
      .db.update(guardianAuthorities)
      .set({ purpose: 'unrelated_purpose' })
      .where(
        and(
          eq(guardianAuthorities.profileId, fixture.home.profileId),
          eq(guardianAuthorities.userId, fixture.actor.userId),
        ),
      )
    expect((await fixture.repository.current(fixture.selection)).state).toBe('pending')
    expect(
      await rejectionOf(() =>
        fixture.repository.record(fixture.actor, {
          ...fixture.command,
          requestId: randomUUID(),
          decision: 'deny',
        }),
      ),
    ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
    expect(
      (
        await repository.listGuardedProfiles(await directoryActor(fixture.actor.userId), now, {
          limit: 25,
          after: null,
        })
      ).profiles,
    ).toHaveLength(0)
  })
  async function policyDraft() {
    const operator = await newUser()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, operator))
    const repository = new DrizzleConsentPolicyRepository(current().db, () => now, randomUUID)
    const command = {
      requestId: randomUUID(),
      purpose: 'learning_followup' as const,
      contextKind: 'platform' as const,
      policyVersion: randomUUID(),
      textVersion: 'text-v1',
      textBody: 'Texto sintético que exige revisão explícita.',
    }
    const draft = await repository.createDraft(operator, command)
    const inspection = await repository.inspect(operator, draft.policy.id)
    const publication: PublishConsentPolicyCommand = {
      requestId: randomUUID(),
      policyId: draft.policy.id,
      expectedCurrentPolicyId: inspection.currentPolicyId,
      textSha256: draft.policy.textSha256,
      reviewed: true,
    }
    return { operator, repository, command, draft, publication }
  }

  test('rascunho de política é imutável por versão, idempotente e não constitui publicação', async () => {
    const fixture = await policyDraft()
    expect(fixture.draft.policy.state).toBe('draft')
    expect(fixture.draft.publication).toBeNull()
    expect(await fixture.repository.createDraft(fixture.operator, fixture.command)).toEqual(
      fixture.draft,
    )
    expect(
      await rejectionOf(() =>
        fixture.repository.createDraft(fixture.operator, {
          ...fixture.command,
          textBody: 'Outro texto',
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_DRAFT_CONFLICT' })
    expect(
      await rejectionOf(() =>
        fixture.repository.createDraft(fixture.operator, {
          ...fixture.command,
          requestId: randomUUID(),
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_DRAFT_CONFLICT' })
    expect(
      await current()
        .db.select()
        .from(consentPolicyReviews)
        .where(eq(consentPolicyReviews.policyId, fixture.draft.policy.id)),
    ).toHaveLength(0)
    const page = await fixture.repository.list(fixture.operator, {
      limit: 100,
      after: null,
      purpose: 'learning_followup',
    })
    expect(page.policies.some((document) => document.policy.id === fixture.draft.policy.id)).toBe(
      true,
    )
    expect(page.policies.every((document) => document.policy.purpose === 'learning_followup')).toBe(
      true,
    )
  })

  test('publicação exige revisão do hash atual, CAS da versão publicada e identidade administrativa atual', async () => {
    const fixture = await policyDraft()
    expect(
      PublishConsentPolicyCommandSchema.safeParse({ ...fixture.publication, reviewed: false })
        .success,
    ).toBe(false)
    expect(
      PublishConsentPolicyCommandSchema.safeParse({
        ...fixture.publication,
        approvalRef: randomUUID(),
      }).success,
    ).toBe(false)
    expect(
      await rejectionOf(() =>
        fixture.repository.publish(fixture.operator, {
          ...fixture.publication,
          textSha256: 'f'.repeat(64),
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_REVIEW_REQUIRED' })
    expect(
      await rejectionOf(() =>
        fixture.repository.publish(fixture.operator, {
          ...fixture.publication,
          expectedCurrentPolicyId: randomUUID(),
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_PUBLICATION_CONFLICT' })
    const customer = await newUser()
    expect(
      await rejectionOf(() => fixture.repository.publish(customer, fixture.publication)),
    ).toBeInstanceOf(ForbiddenError)
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, fixture.operator))
    expect(
      await rejectionOf(() => fixture.repository.publish(fixture.operator, fixture.publication)),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        fixture.repository.inspect(fixture.operator, fixture.draft.policy.id),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('recibo de revisão registra o admin real e retry não republica versão já substituída', async () => {
    const first = await policyDraft(),
      receipt = await first.repository.publish(first.operator, first.publication)
    expect(receipt).toMatchObject({
      policyId: first.draft.policy.id,
      reviewedBy: first.operator,
      textSha256: first.draft.policy.textSha256,
      previousPolicyId: first.publication.expectedCurrentPolicyId,
    })
    const second = await policyDraft()
    expect(second.publication.expectedCurrentPolicyId).toBe(first.draft.policy.id)
    await second.repository.publish(second.operator, second.publication)
    expect(await first.repository.publish(first.operator, first.publication)).toEqual(receipt)
    const state = await first.repository.inspect(first.operator, first.draft.policy.id)
    expect(state.document.policy.state).toBe('withdrawn')
    expect(state.currentPolicyId).toBe(second.draft.policy.id)
    expect(
      await current()
        .db.select()
        .from(consentPolicyReviews)
        .where(eq(consentPolicyReviews.policyId, first.draft.policy.id)),
    ).toHaveLength(1)
    expect(
      await rejectionOf(() =>
        first.repository.publish(first.operator, {
          ...first.publication,
          textSha256: 'b'.repeat(64),
        }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_PUBLICATION_CONFLICT' })
  })

  test('publicações concorrentes mantêm uma só versão atual e não deixam revisão órfã', async () => {
    const one = await policyDraft(),
      two = await policyDraft()
    expect(one.publication.expectedCurrentPolicyId).toBe(two.publication.expectedCurrentPolicyId)
    const results = await Promise.allSettled([
      one.repository.publish(one.operator, one.publication),
      two.repository.publish(two.operator, two.publication),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const failed = results.find((result) => result.status === 'rejected')
    if (failed?.status !== 'rejected') throw new Error('Uma publicação deveria conflitar.')
    expect(failed.reason).toMatchObject({ code: 'CONSENT_POLICY_PUBLICATION_CONFLICT' })
    const reviews = await current()
      .db.select()
      .from(consentPolicyReviews)
      .where(
        sql`${consentPolicyReviews.policyId} in (${one.draft.policy.id}, ${two.draft.policy.id})`,
      )
    expect(reviews).toHaveLength(1)
    const heads = await current()
      .db.select()
      .from(consentPolicies)
      .where(
        and(
          eq(consentPolicies.purpose, 'learning_followup'),
          eq(consentPolicies.contextKind, 'platform'),
          eq(consentPolicies.state, 'published'),
        ),
      )
    expect(heads).toHaveLength(1)
    expect(heads[0]?.id).toBe(reviews[0]?.policyId)
  })

  test('falha depois de retirar versão antiga desfaz a publicação e o recibo inteiro', async () => {
    const old = await policyDraft()
    await old.repository.publish(old.operator, old.publication)
    const next = await policyDraft(),
      duplicate = randomUUID()
    await current().db.insert(auditLogs).values({
      id: duplicate,
      actorId: next.operator,
      action: 'test.publication',
      method: 'POST',
      path: '/test',
      status: 200,
      createdAt: now,
    })
    let sequence = 0
    const broken = new DrizzleConsentPolicyRepository(
      current().db,
      () => now,
      () => (sequence++ === 0 ? randomUUID() : duplicate),
    )
    expect(await databaseError(() => broken.publish(next.operator, next.publication))).toBe('23505')
    expect(
      (await next.repository.inspect(next.operator, next.draft.policy.id)).document.policy.state,
    ).toBe('draft')
    expect(
      (await old.repository.inspect(old.operator, old.draft.policy.id)).document.policy.state,
    ).toBe('published')
    expect(
      await current()
        .db.select()
        .from(consentPolicyReviews)
        .where(eq(consentPolicyReviews.policyId, next.draft.policy.id)),
    ).toHaveLength(0)
  })

  test('FK não aceita referência de revisão inventada nem recibo de outro texto ou autor', async () => {
    const one = await policyDraft(),
      receipt = await one.repository.publish(one.operator, one.publication),
      second = await policyDraft()
    const distinct = await second.repository.createDraft(second.operator, {
      ...second.command,
      requestId: randomUUID(),
      policyVersion: randomUUID(),
      purpose: 'live_recording',
      contextKind: 'institution',
    })
    const target = { ...second, draft: distinct }
    expect(
      (await target.repository.inspect(target.operator, target.draft.policy.id)).currentPolicyId,
    ).toBeNull()
    const patch = {
      state: 'published' as const,
      publicationRef: randomUUID(),
      publishedBy: target.operator,
      publishedAt: now,
    }
    expect(
      await databaseError(() =>
        current()
          .db.update(consentPolicies)
          .set(patch)
          .where(eq(consentPolicies.id, target.draft.policy.id)),
      ),
    ).toBe('23503')
    expect(
      await databaseError(() =>
        current()
          .db.update(consentPolicies)
          .set({ ...patch, publicationRef: receipt.id, publishedBy: one.operator })
          .where(eq(consentPolicies.id, target.draft.policy.id)),
      ),
    ).toBe('23503')
    expect(
      (await target.repository.inspect(target.operator, target.draft.policy.id)).document.policy
        .state,
    ).toBe('draft')
  })

  test('mesma chave de rascunho em autores e finalidades diferentes conflita no domínio', async () => {
    const one = await policyDraft(),
      other = await newUser()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, other))
    const command = { ...one.command, requestId: randomUUID(), policyVersion: randomUUID() }
    const results = await Promise.allSettled([
      one.repository.createDraft(one.operator, command),
      one.repository.createDraft(other, { ...command, purpose: 'social_publication' }),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const failed = results.find((result) => result.status === 'rejected')
    if (failed?.status !== 'rejected') throw new Error('Uma criação deveria conflitar.')
    expect(failed.reason).toMatchObject({ code: 'CONSENT_POLICY_DRAFT_CONFLICT' })
  })
  function policyHttpApp(internalToken: string | undefined = 'policy-http-test-token') {
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        consentPoliciesRoutes({
          service: new ConsentPolicyService(
            new DrizzleConsentPolicyRepository(current().db, () => now, randomUUID),
          ),
          internalToken,
        }),
      )
  }
  function policyAdminHeaders(userId: string, extra: Record<string, string> = {}) {
    return {
      'content-type': 'application/json',
      'x-internal-token': 'policy-http-test-token',
      'x-auth-user-id': userId,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      ...extra,
    }
  }

  test('API de políticas exige gestão atual e recusa suporte, perfil infantil e token ausente', async () => {
    const fixture = await policyDraft(),
      app = policyHttpApp()
    const url = 'http://test/auth/admin/consent-policies'
    const missing = await app.handle(new Request(url))
    expect(missing.status).toBe(401)
    const invalidActor = await app.handle(
      new Request(url, { headers: policyAdminHeaders('invalid-identity') }),
    )
    expect(invalidActor.status).toBe(401)
    const unconfigured = await policyHttpApp('').handle(
      new Request(url, { headers: policyAdminHeaders(fixture.operator) }),
    )
    expect(unconfigured.status).toBe(401)
    const forbidden: Record<string, string>[] = [
      { 'x-auth-user-role': 'staff' },
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-account-id': fixture.operator },
    ]
    for (const extra of forbidden) {
      const denied = await app.handle(
        new Request(url, { headers: policyAdminHeaders(fixture.operator, extra) }),
      )
      expect(denied.status).toBe(403)
    }
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, fixture.operator))
    const downgraded = await app.handle(
      new Request(url, { headers: policyAdminHeaders(fixture.operator) }),
    )
    expect(downgraded.status).toBe(403)
  })

  test('API de políticas calcula hash, fixa autor real e ignora tentativa de publicar pelo rascunho', async () => {
    const fixture = await policyDraft(),
      app = policyHttpApp(),
      requestId = randomUUID()
    const body = {
      ...fixture.command,
      requestId,
      policyVersion: randomUUID(),
      textBody: 'Texto de teste\r\ncom duas linhas.',
      createdBy: randomUUID(),
      state: 'published',
      publicationRef: randomUUID(),
      textSha256: 'f'.repeat(64),
    }
    const response = await app.handle(
      new Request('http://test/auth/admin/consent-policies', {
        method: 'POST',
        headers: policyAdminHeaders(fixture.operator),
        body: JSON.stringify(body),
      }),
    )
    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const result = ConsentPolicyDocumentSchema.parse(await response.json())
    expect(result.createdBy).toBe(fixture.operator)
    expect(result.policy.id).toBe(requestId)
    expect(result.policy.state).toBe('draft')
    expect(result.publication).toBeNull()
    expect(result.textBody).toBe('Texto de teste\ncom duas linhas.')
    expect(result.policy.textSha256 === body.textSha256).toBe(false)
  })

  test('API de publicação exige aceite explícito e registra operador do JWT, sem aprovação declarada no corpo', async () => {
    const fixture = await policyDraft(),
      app = policyHttpApp()
    const url = `http://test/auth/admin/consent-policies/${fixture.draft.policy.id.toUpperCase()}/publish`
    const { policyId: _policyId, ...body } = fixture.publication
    const request = (change: Record<string, unknown>) =>
      new Request(url, {
        method: 'POST',
        headers: policyAdminHeaders(fixture.operator),
        body: JSON.stringify({ ...body, ...change }),
      })
    const unchecked = await app.handle(request({ reviewed: false }))
    expect(unchecked.status).toBe(400)
    const response = await app.handle(
      request({ reviewedBy: randomUUID(), publicationRef: randomUUID(), policyId: randomUUID() }),
    )
    expect(response.status).toBe(200)
    const receipt = ConsentPolicyPublicationReceiptSchema.parse(await response.json())
    expect(receipt.reviewedBy).toBe(fixture.operator)
    expect(receipt.policyId).toBe(fixture.draft.policy.id)
    expect(receipt.textSha256).toBe(fixture.draft.policy.textSha256)
  })
  test('listar políticas sem filtros não presume primeira finalidade ou contexto da enumeração', async () => {
    const fixture = await policyDraft()
    const ai = await fixture.repository.createDraft(fixture.operator, {
      ...fixture.command,
      requestId: randomUUID(),
      policyVersion: randomUUID(),
      purpose: 'conversational_ai',
    })
    const local = await fixture.repository.createDraft(fixture.operator, {
      ...fixture.command,
      requestId: randomUUID(),
      policyVersion: randomUUID(),
      contextKind: 'institution',
    })
    const response = await policyHttpApp().handle(
      new Request('http://test/auth/admin/consent-policies?limit=100', {
        headers: policyAdminHeaders(fixture.operator),
      }),
    )
    expect(response.status).toBe(200)
    const page = ConsentPolicyPageSchema.parse(await response.json())
    expect(page.policies.some((document) => document.policy.id === ai.policy.id)).toBe(true)
    expect(page.policies.some((document) => document.policy.id === local.policy.id)).toBe(true)
  })
  test('retirada administrativa suspende positivos, conserva negativas e repete o recibo sem reativar texto', async () => {
    const family = await consentFixture()
    await family.repository.record(family.actor, family.command)
    const other = await household(),
      session = await parentSession(other.principalId)
    const negative = await family.repository.record(
      { userId: other.principalId, sessionId: session.sessionId },
      { ...family.command, requestId: randomUUID(), profileId: other.profileId, decision: 'deny' },
    )
    const manager = await policyDraft(),
      command = {
        requestId: randomUUID(),
        policyId: family.policy.id,
        textSha256: family.policy.textSha256,
        reason: 'safety_review' as const,
      }
    const receipt = await manager.repository.withdraw(manager.operator, command)
    expect(receipt.withdrawnBy).toBe(manager.operator)
    expect(await manager.repository.withdraw(manager.operator, command)).toEqual(receipt)
    expect((await family.repository.current(family.selection)).state).toBe(
      'temporarily_unavailable',
    )
    expect(
      await family.repository.current({ ...family.selection, profileId: other.profileId }),
    ).toMatchObject({ state: 'denied', decisionRefs: [negative.id] })
    const inspection = await manager.repository.inspect(manager.operator, family.policy.id)
    expect(inspection.currentPolicyId).toBeNull()
    expect(inspection.document.policy.state).toBe('withdrawn')
    expect(inspection.withdrawal).toEqual(receipt)
    expect(
      await rejectionOf(() =>
        manager.repository.withdraw(manager.operator, { ...command, reason: 'text_correction' }),
      ),
    ).toMatchObject({ code: 'CONSENT_POLICY_PUBLICATION_CONFLICT' })
  })

  test('publicar nova versão e retirar a atual concorrentemente respeitam a decisão que venceu', async () => {
    const old = await policyDraft()
    await old.repository.publish(old.operator, old.publication)
    const next = await policyDraft()
    const results = await Promise.allSettled([
      old.repository.withdraw(old.operator, {
        requestId: randomUUID(),
        policyId: old.draft.policy.id,
        textSha256: old.draft.policy.textSha256,
        reason: 'publication_error',
      }),
      next.repository.publish(next.operator, next.publication),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const failed = results.find((result) => result.status === 'rejected')
    if (failed?.status !== 'rejected') throw new Error('Uma alteração deveria conflitar.')
    expect(failed.reason).toMatchObject({ code: 'CONSENT_POLICY_PUBLICATION_CONFLICT' })
    const state = await next.repository.inspect(next.operator, next.draft.policy.id)
    expect(state.currentPolicyId).toBe(
      results[1]?.status === 'fulfilled' ? next.draft.policy.id : null,
    )
    expect(
      (await old.repository.inspect(old.operator, old.draft.policy.id)).document.policy.state,
    ).toBe('withdrawn')
  })

  test('falha da auditoria de retirada mantém política publicada e não conserva retirada parcial', async () => {
    const fixture = await policyDraft()
    await fixture.repository.publish(fixture.operator, fixture.publication)
    const duplicate = randomUUID()
    await current().db.insert(auditLogs).values({
      id: duplicate,
      actorId: fixture.operator,
      action: 'test.withdrawal',
      method: 'POST',
      path: '/test',
      status: 200,
      createdAt: now,
    })
    let ids = 0
    const broken = new DrizzleConsentPolicyRepository(
      current().db,
      () => now,
      () => (ids++ === 0 ? randomUUID() : duplicate),
    )
    expect(
      await databaseError(() =>
        broken.withdraw(fixture.operator, {
          requestId: randomUUID(),
          policyId: fixture.draft.policy.id,
          textSha256: fixture.draft.policy.textSha256,
          reason: 'text_correction',
        }),
      ),
    ).toBe('23505')
    expect(
      (await fixture.repository.inspect(fixture.operator, fixture.draft.policy.id)).document.policy
        .state,
    ).toBe('published')
    expect(
      await current()
        .db.select()
        .from(consentPolicyWithdrawals)
        .where(eq(consentPolicyWithdrawals.policyId, fixture.draft.policy.id)),
    ).toHaveLength(0)
  })

  test('seletores obrigatórios não assumem valor implícito quando o cliente omite o campo', async () => {
    const fixture = await policyDraft(),
      app = policyHttpApp()
    const { purpose: _purpose, ...withoutPurpose } = fixture.command
    const { contextKind: _kind, ...withoutKind } = fixture.command
    for (const input of [withoutPurpose, withoutKind]) {
      const response = await app.handle(
        new Request('http://test/auth/admin/consent-policies', {
          method: 'POST',
          headers: policyAdminHeaders(fixture.operator),
          body: JSON.stringify({ ...input, requestId: randomUUID(), policyVersion: randomUUID() }),
        }),
      )
      expect(response.status).toBe(400)
    }
    const home = await household(),
      session = await parentSession(home.principalId)
    const parent = { ...actor(home.principalId), sessionId: session.sessionId }
    const base = () =>
      new Elysia().onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
    const headers = {
      'content-type': 'application/json',
      'x-internal-token': 'selector-test-token',
    }
    const access = base().use(
      accessIdentityRoutes({
        service: accessIdentityService(),
        internalToken: 'selector-test-token',
      }),
    )
    const noAction = await access.handle(
      new Request('http://test/auth/internal/access-identity', {
        method: 'POST',
        headers,
        body: JSON.stringify({ actor: parent, profileId: home.profileId }),
      }),
    )
    expect(noAction.status).toBe(400)
    const { kind: _actorKind, ...actorWithoutKind } = parent
    const noKind = await access.handle(
      new Request('http://test/auth/internal/access-identity', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          actor: actorWithoutKind,
          profileId: home.profileId,
          action: 'read',
        }),
      }),
    )
    expect(noKind.status).toBe(400)
    const guardian = base().use(
      guardianAuthorizationRoutes({
        service: new ReadGuardianAuthorizationService(
          new DrizzleGuardianAuthorizationRepository(current().db),
          () => now,
        ),
        internalToken: 'selector-test-token',
      }),
    )
    const noPermission = await guardian.handle(
      new Request('http://test/auth/internal/guardian-authorization', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          actor: { userId: home.principalId, sessionId: session.sessionId },
          profileId: home.profileId,
        }),
      }),
    )
    expect(noPermission.status).toBe(400)
    const consents = base().use(
      consentStateRoutes({
        service: new ConsentService(
          new DrizzleConsentRepository(current().db, () => now, randomUUID),
        ),
        internalToken: 'selector-test-token',
      }),
    )
    const noPurpose = await consents.handle(
      new Request('http://test/auth/internal/consent-state', {
        method: 'POST',
        headers,
        body: JSON.stringify({ profileId: home.profileId, context: { kind: 'platform' } }),
      }),
    )
    expect(noPurpose.status).toBe(400)
  })

  test('API de retirada exige motivo explícito e preserva autoria administrativa da operação', async () => {
    const fixture = await policyDraft()
    await fixture.repository.publish(fixture.operator, fixture.publication)
    const app = policyHttpApp(),
      url = `http://test/auth/admin/consent-policies/${fixture.draft.policy.id}/withdraw`
    const request = (body: Record<string, unknown>) =>
      new Request(url, {
        method: 'POST',
        headers: policyAdminHeaders(fixture.operator),
        body: JSON.stringify(body),
      })
    const body = { requestId: randomUUID(), textSha256: fixture.draft.policy.textSha256 }
    const omitted = await app.handle(request(body))
    expect(omitted.status).toBe(400)
    const response = await app.handle(
      request({ ...body, reason: 'policy_change', withdrawnBy: randomUUID() }),
    )
    expect(response.status).toBe(200)
    const receipt = ConsentPolicyWithdrawalReceiptSchema.parse(await response.json())
    expect(receipt.withdrawnBy).toBe(fixture.operator)
    expect(receipt.reason).toBe('policy_change')
  })

  describe('exclusão definitiva do perfil da criança (lote 2, Auth)', () => {
    function removal(clock: () => Date = () => now) {
      return new DrizzleLearnerRemovalRepository(current().db, clock)
    }

    test('o principal pede: perfil bloqueado, aparelhos revogados, 7 dias para desistir; repetir devolve a mesma', async () => {
      const home = await household()
      const operationId = randomUUID()
      const view = await removal().request(actor(home.principalId), home.profileId, operationId)
      expect(view).toMatchObject({
        operationId,
        state: 'scheduled',
        eraseAfter: new Date(now.getTime() + 7 * 86_400_000).toISOString(),
      })
      const [profile] = await current()
        .db.select({ status: profiles.status })
        .from(profiles)
        .where(eq(profiles.id, home.profileId))
      expect(profile?.status).toBe('archived')
      expect(await removal().request(actor(home.principalId), home.profileId, operationId)).toEqual(
        view,
      )
      expect(
        await rejectionOf(() =>
          removal().request(actor(home.principalId), home.profileId, randomUUID()),
        ),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
      expect(await removal().read(actor(home.principalId), home.profileId)).toEqual(view)
      // O perfil arquivado some da lista da família; a exclusão em andamento aparece aqui.
      const mine = await removal().listMine(actor(home.principalId))
      expect(mine.find((item) => item.removal.operationId === operationId)?.removal).toEqual(view)
      expect(await removal().listMine(actor(await newUser()))).toEqual([])
    })

    test('quem não tem a guarda não pede nem lê; login antigo pede de novo a senha', async () => {
      const home = await household(),
        stranger = await newUser()
      expect(
        await rejectionOf(() => removal().request(actor(stranger), home.profileId, randomUUID())),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
      expect(
        await rejectionOf(() => removal().read(actor(stranger), home.profileId)),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
      const old = await parentSession(home.principalId, Math.floor(now.getTime() / 1000) - 20 * 60)
      expect(
        await rejectionOf(() =>
          removal().request(
            { ...actor(home.principalId), sessionId: old.sessionId },
            home.profileId,
            randomUUID(),
          ),
        ),
      ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
      const [profile] = await current()
        .db.select({ status: profiles.status })
        .from(profiles)
        .where(eq(profiles.id, home.profileId))
      expect(profile?.status).toBe('active')
    })

    test('cancelar no prazo devolve o perfil; depois do prazo não cancela e o propósito passa a valer', async () => {
      const home = await household()
      const first = randomUUID()
      await removal().request(actor(home.principalId), home.profileId, first)
      const cancelled = await removal().cancel(actor(home.principalId), home.profileId, first)
      expect(cancelled.state).toBe('cancelled')
      const [back] = await current()
        .db.select({ status: profiles.status })
        .from(profiles)
        .where(eq(profiles.id, home.profileId))
      expect(back?.status).toBe('active')
      const second = randomUUID()
      await removal().request(actor(home.principalId), home.profileId, second)
      const target = { kind: 'learner_profile' as const, profileId: home.profileId }
      const request = {
        purpose: 'learner_removal_purpose_v1' as const,
        operationId: second,
        target,
      }
      // No prazo: não há o que apagar.
      expect((await removal().purpose(request)).confirmation).toBeNull()
      const later = new Date(now.getTime() + 7 * 86_400_000 + 1000)
      // Uma sessão nova, de agora (a de antes venceu), e o prazo já passou: não cancela mais.
      const fresh = await parentSession(home.principalId, Math.floor(later.getTime() / 1000), later)
      expect(
        await rejectionOf(() =>
          removal(() => later).cancel(
            { ...actor(home.principalId), sessionId: fresh.sessionId },
            home.profileId,
            second,
          ),
        ),
      ).toMatchObject({ code: 'LEARNER_REMOVAL_CONFLICT' })
      const purpose = await removal(() => later).purpose(request)
      expect(purpose.confirmation?.record).toMatchObject({
        operationId: second,
        requestedBy: home.principalId,
      })
      // Operação cancelada nunca confirma.
      expect(
        (await removal(() => later).purpose({ ...request, operationId: first })).confirmation,
      ).toBeNull()
    })

    function fakePeer(retained: Record<string, number> = {}, down = false) {
      const calls: string[] = []
      return {
        calls,
        peer: {
          namespace: 'members' as const,
          async purge(request: LearnerRemovalPeerRequest) {
            calls.push(request.operationId)
            if (down) throw new Error('fora do ar')
            const base = {
              namespace: 'members' as const,
              operationId: request.operationId,
              target: request.target,
              state: 'peer_purged' as const,
              purposeHash: request.expectedPurposeHash,
              policy: 'members-learner-v1',
              completedAt: now.toISOString(),
              deleted: { lesson_progress: 2 },
              queued: {},
              retained,
            }
            return { ...base, receiptHash: learnerRemovalPeerReceiptHash(base) }
          },
        },
      }
    }

    test('depois do prazo o trabalhador chama o par e finaliza: o perfil e a guarda saem, o registro mínimo fica', async () => {
      const home = await household()
      const operationId = randomUUID()
      await removal().request(actor(home.principalId), home.profileId, operationId)
      const later = new Date(now.getTime() + 7 * 86_400_000 + 1000)
      const f = fakePeer()
      // No prazo, nada é chamado.
      expect(
        (
          await new LearnerRemovalWorker(
            removal(),
            [f.peer],
            createLogger({ level: 'error' }),
          ).runCycle(50)
        )[operationId],
      ).toBeUndefined()
      const worker = new LearnerRemovalWorker(
        removal(() => later),
        [f.peer],
        createLogger({ level: 'error' }),
      )
      expect((await worker.runCycle(50))[operationId]).toBe('finalized')
      expect(f.calls).toContain(operationId)
      expect(
        await current().db.select().from(profiles).where(eq(profiles.id, home.profileId)),
      ).toEqual([])
      expect(
        await current()
          .db.select()
          .from(profileGuardians)
          .where(eq(profileGuardians.profileId, home.profileId)),
      ).toEqual([])
      const [operation] = await current()
        .db.select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, operationId))
      expect(operation?.state).toBe('finalized')
      // Mais uma volta não pega a mesma operação.
      expect((await worker.runCycle(50))[operationId]).toBeUndefined()
    })

    test('com histórico escolar (vínculo já encerrado), vai à revisão antes de qualquer par apagar', async () => {
      const home = await household()
      const operationId = randomUUID()
      await removal().request(actor(home.principalId), home.profileId, operationId)
      await current()
        .db.insert(institutionLinks)
        .values({
          id: randomUUID(),
          subjectId: home.profileId,
          subjectKind: 'profile',
          institutionId: randomUUID(),
          institutionKind: 'escola',
          role: 'aluno',
          status: 'ended',
          startsAt: new Date(now.getTime() - 86_400_000),
          endsAt: now,
          createdAt: now,
          updatedAt: now,
        })
      const later = new Date(now.getTime() + 7 * 86_400_000 + 1000)
      const f = fakePeer()
      const worker = new LearnerRemovalWorker(
        removal(() => later),
        [f.peer],
        createLogger({ level: 'error' }),
      )
      expect((await worker.runCycle(50))[operationId]).toBeUndefined()
      expect(f.calls).not.toContain(operationId)
      const [operation] = await current()
        .db.select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, operationId))
      expect(operation?.state).toBe('review')
    })

    test('perfil-padrão com o mesmo UUID da conta vai à revisão antes de qualquer par apagar', async () => {
      const principalId = await newUser()
      const profileId = await legacyProfile(principalId, principalId)
      if (!(await repository.preserveLegacyOwner(principalId, profileId, now)))
        throw new Error('Família não preservada.')
      const operationId = randomUUID()
      await removal().request(actor(principalId), profileId, operationId)
      const later = new Date(now.getTime() + 7 * 86_400_000 + 1000)
      const f = fakePeer()
      const worker = new LearnerRemovalWorker(
        removal(() => later),
        [f.peer],
        createLogger({ level: 'error' }),
      )
      expect((await worker.runCycle(50))[operationId]).toBeUndefined()
      expect(f.calls).not.toContain(operationId)
      const [operation] = await current()
        .db.select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, operationId))
      expect(operation?.state).toBe('review')
    })

    test('par fora do ar espera; recibo com algo retido vai à revisão e o perfil fica', async () => {
      const down = await household()
      const downOperation = randomUUID()
      await removal().request(actor(down.principalId), down.profileId, downOperation)
      const later = new Date(now.getTime() + 7 * 86_400_000 + 1000)
      const offline = fakePeer({}, true)
      const worker = new LearnerRemovalWorker(
        removal(() => later),
        [offline.peer],
        createLogger({ level: 'error' }),
      )
      expect((await worker.runCycle(50))[downOperation]).toBe('retry')
      // A espera crescente segura a próxima tentativa.
      expect((await worker.runCycle(50))[downOperation]).toBeUndefined()
      const held = await household()
      const heldOperation = randomUUID()
      await removal().request(actor(held.principalId), held.profileId, heldOperation)
      const retaining = fakePeer({ learning_creations: 3 })
      expect(
        (
          await new LearnerRemovalWorker(
            removal(() => later),
            [retaining.peer],
            createLogger({ level: 'error' }),
          ).runCycle(50)
        )[heldOperation],
      ).toBe('review')
      const [profile] = await current()
        .db.select({ status: profiles.status })
        .from(profiles)
        .where(eq(profiles.id, held.profileId))
      expect(profile?.status).toBe('archived')
    })
  })
})
