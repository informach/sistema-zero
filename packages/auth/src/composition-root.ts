import { randomUUID } from 'node:crypto'
import {
  LEARNER_REMOVAL_REQUIRED_PEERS,
  type LearnerRemovalNamespace,
} from '@sistemazero/core/account-removal/learner'
import { createLogger, type Logger } from '@sistemazero/core/logging'
import {
  type ProfileRevocation,
  sendProfileRevocation,
} from '@sistemazero/core/multiplayer/profile-revocation'
import { sendSubjectPurge } from '@sistemazero/core/multiplayer/subject-purge'
import { BatchGetProfilesService } from './application/admin/batch-get-profiles/batch-get-profiles.service'
import { BatchGetUsersService } from './application/admin/batch-get-users/batch-get-users.service'
import { CreateUserService } from './application/admin/create-user/create-user.service'
import { DeleteUserService } from './application/admin/delete-user/delete-user.service'
import { GetUserService } from './application/admin/get-user/get-user.service'
import { ListUsersService } from './application/admin/list-users/list-users.service'
import { ReadAuditLogService } from './application/admin/read-audit-log/read-audit-log.service'
import { ResendInviteService } from './application/admin/resend-invite/resend-invite.service'
import { SearchProfilesService } from './application/admin/search-profiles/search-profiles.service'
import { SetUserPasswordService } from './application/admin/set-password/set-user-password.service'
import { UpdateUserService } from './application/admin/update-user/update-user.service'
import { AssuranceService } from './application/assurance/assurance.service'
import { BrowserSessionService } from './application/browser/browser-session.service'
import { ConsentService } from './application/consents/consent.service'
import { ConsentPolicyService } from './application/consents/consent-policy.service'
import { DesktopSessionService } from './application/desktop/desktop-session.service'
import { EnsureBuyerService } from './application/ensure-buyer/ensure-buyer.service'
import { FamilyMembershipService } from './application/family/family-membership.service'
import { FamilyShowcaseRosterService } from './application/family/family-showcase-roster.service'
import { ReadFamilyShowcaseRosterV2Service } from './application/family/read-family-showcase-roster-v2.service'
import { GetMeService } from './application/get-me/get-me.service'
import { GetOwnProfileService } from './application/get-me/get-own-profile.service'
import { GuardianService } from './application/guardians/guardian.service'
import { GuardianInvitationService } from './application/guardians/guardian-invitation.service'
import { GuardianshipPolicyService } from './application/guardians/guardianship-policy.service'
import { ParentAgeDeclarationService } from './application/guardians/parent-age-declaration.service'
import { ParentLearnerDirectoryService } from './application/guardians/parent-learner-directory.service'
import { ParentProfileDetailsService } from './application/guardians/parent-profile-details.service'
import { ChangeImpersonationModeService } from './application/impersonation/change-impersonation-mode.service'
import { CreateImpersonationTokenService } from './application/impersonation/create-impersonation-token.service'
import { ExchangeImpersonationTokenService } from './application/impersonation/exchange-impersonation-token.service'
import { ImpersonationSessionValidator } from './application/impersonation/impersonation-session-validator'
import { InstitutionLinksService } from './application/institution-links/institution-links.service'
import { AdultRemovalCaseService } from './application/internal/adult-removal-case.service'
import { AdultRemovalOperationService } from './application/internal/adult-removal-operation.service'
import { AdultRemovalOrchestratorService } from './application/internal/adult-removal-orchestrator.service'
import { InspectHistoryIdentitiesService } from './application/internal/inspect-history-identities.service'
import { ParentReportDeliveryService } from './application/internal/parent-report-delivery.service'
import { ParentReportGamesService } from './application/internal/parent-report-games.service'
import { ReadAccessIdentityService } from './application/internal/read-access-identity.service'
import { ReadAdultRemovalPreflightService } from './application/internal/read-adult-removal-preflight.service'
import { ReadAdultRemovalPurposeService } from './application/internal/read-adult-removal-purpose.service'
import { ReadAdultRemovalRecoveryService } from './application/internal/read-adult-removal-recovery.service'
import { ReadConversationDeliveryLifecycleService } from './application/internal/read-conversation-delivery-lifecycle.service'
import { ReadGuardianAuthorizationService } from './application/internal/read-guardian-authorization.service'
import { ReadGuardianSubjectContextService } from './application/internal/read-guardian-subject-context.service'
import { ReadLearnerCertificateIdentityService } from './application/internal/read-learner-certificate-identity.service'
import { ReadLearnerLegacyAccessOriginService } from './application/internal/read-learner-legacy-access-origin.service'
import { ReadLearnerLegacyAccessOriginV2Service } from './application/internal/read-learner-legacy-access-origin-v2.service'
import { ReadLearnerStorageService } from './application/internal/read-learner-storage.service'
import { ReadLearningEventDeliveryLifecycleService } from './application/internal/read-learning-event-delivery-lifecycle.service'
import { ReadOwnParentSessionService } from './application/internal/read-own-parent-session.service'
import { ReadOwnRegularSessionService } from './application/internal/read-own-regular-session.service'
import { ReadPensaParticipantFactsService } from './application/internal/read-pensa-participant-facts.service'
import { ReadProfileAffiliationsService } from './application/internal/read-profile-affiliations.service'
import { ReadProfileAgeBandsService } from './application/internal/read-profile-age-bands.service'
import { ReadRankingCohortFactsService } from './application/internal/read-ranking-cohort-facts.service'
import { ReadSchoolLearningScopeService } from './application/internal/read-school-learning-scope.service'
import { ReadStaffAccessRightsAuthorityService } from './application/internal/read-staff-access-rights-authority.service'
import { ReadStaffConversationAuthorityService } from './application/internal/read-staff-conversation-authority.service'
import { ReadStaffLearningPreviewService } from './application/internal/read-staff-learning-preview.service'
import { ReadStaffRecipientDirectoryService } from './application/internal/read-staff-recipient-directory.service'
import { ReadSubjectStandingService } from './application/internal/read-subject-standing.service'
import { ReadTeamOperationAuthorityService } from './application/internal/read-team-operation-authority.service'
import { WriteAuditLogService } from './application/internal/write-audit-log/write-audit-log.service'
import { LoginService } from './application/login/login.service'
import { LogoutService } from './application/logout/logout.service'
import { AdultRemovalWorker } from './application/maintenance/adult-removal-worker'
import { LearnerRemovalWorker } from './application/maintenance/learner-removal-worker'
import {
  adultNoticeJobState,
  NotifyAdultProfilesService,
} from './application/maintenance/notify-adult-profiles.service'
import { ProfileAdmissionWorker } from './application/maintenance/profile-admission-worker'
import { purgeExpiredRecords } from './application/maintenance/purge-expired'
import { ChangeMyPasswordService } from './application/me/change-password.service'
import { UpdateProfileService } from './application/me/update-profile.service'
import { RequestOtpService } from './application/otp/request-otp.service'
import { ResetPasswordWithOtpService } from './application/otp/reset-password-otp.service'
import { VerifyOtpService } from './application/otp/verify-otp.service'
import { CreatePasswordTokenService } from './application/password-reset/create-password-token.service'
import { ForgotPasswordService } from './application/password-reset/forgot-password.service'
import { ResetPasswordService } from './application/password-reset/reset-password.service'
import { ProfileMergeService } from './application/profile-merge/profile-merge.service'
import { ArchiveProfileService } from './application/profiles/archive-profile.service'
import { CreateProfileService } from './application/profiles/create-profile.service'
import { ExitProfileSessionService } from './application/profiles/exit-profile-session.service'
import { FamilyAdmissionService } from './application/profiles/family-admission.service'
import { FamilyProfileCreationService } from './application/profiles/family-profile-creation.service'
import { FamilyProfileRequestService } from './application/profiles/family-profile-request.service'
import { GetPublicProfileService } from './application/profiles/get-public-profile.service'
import { LearnerProfileDetailsService } from './application/profiles/learner-profile-details.service'
import { ListProfilesService } from './application/profiles/list-profiles.service'
import { ListSiblingsService } from './application/profiles/list-siblings.service'
import { ProfileAdmissionService } from './application/profiles/profile-admission.service'
import { SelectProfileService } from './application/profiles/select-profile.service'
import { UpdateProfileDetailsService } from './application/profiles/update-profile.service'
import { RefreshService } from './application/refresh/refresh.service'
import { RegisterService } from './application/register/register.service'
import { SchoolAccessService } from './application/school-access/school-access.service'
import { SessionStepUpService } from './application/session/session-step-up.service'
import { SponsoredGuestPurgeService } from './application/sponsored-play/guest-purge.service'
import { SponsoredPlayService } from './application/sponsored-play/sponsored-play.service'
import { StaffOperationsService } from './application/staff/staff-operations.service'
import { StudyAccessService } from './application/study-access/study-access.service'
import { SupportChildViewService } from './application/support-child-view/support-child-view.service'
import { AuthTokenService } from './application/tokens/auth-token.service'
import type { Env } from './infrastructure/config/env'
import { createAdultRemovalPeerHttpGateway } from './infrastructure/gateways/adult-removal-peer-http.gateway'
import { createLearnerRemovalPeerHttpGateway } from './infrastructure/gateways/learner-removal-peer-http.gateway'
import { createMembersAllowanceGateway } from './infrastructure/gateways/members-allowance.gateway'
import { createMembersLearnerMaterializationGateway } from './infrastructure/gateways/members-learner-materialization.gateway'
import { createMembersProfileCapacityGateway } from './infrastructure/gateways/members-profile-capacity.gateway'
import { createMembersProfileJourneyGateway } from './infrastructure/gateways/members-profile-journey.gateway'
import { createMembersSchoolProvisionalWorkGateway } from './infrastructure/gateways/members-school-provisional-work.gateway'
import { createProfileMergePeerHttpGateway } from './infrastructure/gateways/profile-merge-peer-http.gateway'
import {
  createGatewayMessagingClient,
  createNullMessagingClient,
} from './infrastructure/messaging/gateway-messaging-client'
import { createStaffGateway } from './infrastructure/messaging/staff-gateway'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { AccessHelp } from './infrastructure/persistence/drizzle/access-help'
import { DrizzleAccessIdentityRepository } from './infrastructure/persistence/drizzle/access-identity.repository'
import { DrizzleActivityDemoNoticeRecipientReader } from './infrastructure/persistence/drizzle/activity-demo-notice-recipient.reader'
import { DrizzleAdultAuthDetachmentRepository } from './infrastructure/persistence/drizzle/adult-auth-detachment.repository'
import { DrizzleAdultRemovalCaseRepository } from './infrastructure/persistence/drizzle/adult-removal-case.repository'
import { DrizzleAdultRemovalFinalizationRepository } from './infrastructure/persistence/drizzle/adult-removal-finalization.repository'
import { DrizzleAdultRemovalOperationRepository } from './infrastructure/persistence/drizzle/adult-removal-operation.repository'
import { DrizzleAdultRemovalPreflightRepository } from './infrastructure/persistence/drizzle/adult-removal-preflight.repository'
import { DrizzleAdultRemovalPurposeRepository } from './infrastructure/persistence/drizzle/adult-removal-purpose.repository'
import { DrizzleAdultRemovalRecoveryRepository } from './infrastructure/persistence/drizzle/adult-removal-recovery.repository'
import { DrizzleAdultRemovalSchedule } from './infrastructure/persistence/drizzle/adult-removal-schedule.repository'
import { DrizzleAdultRemovalSoleGuardianCheck } from './infrastructure/persistence/drizzle/adult-removal-sole-guardian'
import { DrizzleAgeAssessmentRepository } from './infrastructure/persistence/drizzle/age-assessment.repository'
import { DrizzleAssurancePolicyRepository } from './infrastructure/persistence/drizzle/assurance-policy.repository'
import { DrizzleAuditLogRepository } from './infrastructure/persistence/drizzle/audit-log.repository'
import { DrizzleBrowserSessionRepository } from './infrastructure/persistence/drizzle/browser-session.repository'
import { DrizzleConsentRepository } from './infrastructure/persistence/drizzle/consent.repository'
import { DrizzleConsentPolicyRepository } from './infrastructure/persistence/drizzle/consent-policy.repository'
import { DrizzleConversationDeliveryLifecycleRepository } from './infrastructure/persistence/drizzle/conversation-delivery-lifecycle.repository'
import { createDbConnection, type DbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzleDesktopSessionRepository } from './infrastructure/persistence/drizzle/desktop-session.repository'
import { DrizzleFamilyRepository } from './infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyAdmissionRepository } from './infrastructure/persistence/drizzle/family-admission.repository'
import { DrizzleFamilyAuthorityRepository } from './infrastructure/persistence/drizzle/family-authority.repository'
import { DrizzleFamilyCommerceAuthorityRepository } from './infrastructure/persistence/drizzle/family-commerce-authority.repository'
import { DrizzleFamilyDirectoryReader } from './infrastructure/persistence/drizzle/family-directory.repository'
import { DrizzleFamilyMembershipRepository } from './infrastructure/persistence/drizzle/family-membership.repository'
import { DrizzleFamilyProfileCreationRepository } from './infrastructure/persistence/drizzle/family-profile-creation.repository'
import { DrizzleFamilyProfileDirectory } from './infrastructure/persistence/drizzle/family-profile-directory.repository'
import { DrizzleFamilyProfileRequestRepository } from './infrastructure/persistence/drizzle/family-profile-request.repository'
import { DrizzleFamilyShowcaseRosterV2Repository } from './infrastructure/persistence/drizzle/family-showcase-roster-v2.repository'
import { DrizzleGuardianAuthorizationRepository } from './infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleGuardianInvitationRepository } from './infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleGuardianSubjectContextRepository } from './infrastructure/persistence/drizzle/guardian-subject-context.repository'
import { DrizzleGuardianshipPolicyRepository } from './infrastructure/persistence/drizzle/guardianship-policy.repository'
import { DrizzleHistoryIdentityInspectionRepository } from './infrastructure/persistence/drizzle/history-identity-inspection.repository'
import { DrizzleImpersonationTokenRepository } from './infrastructure/persistence/drizzle/impersonation-token.repository'
import { DrizzleInstitutionLinkRepository } from './infrastructure/persistence/drizzle/institution-link.repository'
import { DrizzleLearnerCertificateIdentityRepository } from './infrastructure/persistence/drizzle/learner-certificate-identity.repository'
import { DrizzleLearnerLegacyAccessOriginRepository } from './infrastructure/persistence/drizzle/learner-legacy-access-origin.repository'
import { DrizzleLearnerLegacyAccessOriginV2Repository } from './infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository'
import { DrizzleLearnerProfileRepository } from './infrastructure/persistence/drizzle/learner-profile.repository'
import { DrizzleLearnerRemovalRepository } from './infrastructure/persistence/drizzle/learner-removal.repository'
import { DrizzleLearnerStorageRepository } from './infrastructure/persistence/drizzle/learner-storage.repository'
import { DrizzleLearningEventDeliveryLifecycleRepository } from './infrastructure/persistence/drizzle/learning-event-delivery-lifecycle.repository'
import { DrizzleLegacyFamilyBridgeRepository } from './infrastructure/persistence/drizzle/legacy-family-bridge.repository'
import { DrizzleOtpCodeRepository } from './infrastructure/persistence/drizzle/otp-code.repository'
import { DrizzleOwnParentSessionRepository } from './infrastructure/persistence/drizzle/own-parent-session.repository'
import { DrizzleOwnRegularSessionRepository } from './infrastructure/persistence/drizzle/own-regular-session.repository'
import { DrizzleParentAgeDeclarationRepository } from './infrastructure/persistence/drizzle/parent-age-declaration.repository'
import { DrizzleParentLearnerDirectoryRepository } from './infrastructure/persistence/drizzle/parent-learner-directory.repository'
import { DrizzleParentReportDeliveryRepository } from './infrastructure/persistence/drizzle/parent-report-delivery.repository'
import { DrizzlePasswordResetTokenRepository } from './infrastructure/persistence/drizzle/password-reset-token.repository'
import { DrizzlePensaParticipantFactsRepository } from './infrastructure/persistence/drizzle/pensa-participant-facts.repository'
import { DrizzleProfileRepository } from './infrastructure/persistence/drizzle/profile.repository'
import { DrizzleProfileAdministrationRepository } from './infrastructure/persistence/drizzle/profile-administration.repository'
import { DrizzleProfileAdmissionRepository } from './infrastructure/persistence/drizzle/profile-admission.repository'
import { DrizzleProfileAdultNoticeRepository } from './infrastructure/persistence/drizzle/profile-adult-notice.repository'
import { DrizzleProfileAffiliationsRepository } from './infrastructure/persistence/drizzle/profile-affiliations.repository'
import { DrizzleProfileCreationTermsRepository } from './infrastructure/persistence/drizzle/profile-creation-terms.repository'
import { DrizzleProfileMergeRepository } from './infrastructure/persistence/drizzle/profile-merge.repository'
import { DrizzleRankingCohortFactsRepository } from './infrastructure/persistence/drizzle/ranking-cohort-facts.repository'
import { DrizzleRefreshTokenRepository } from './infrastructure/persistence/drizzle/refresh-token.repository'
import { DrizzleRegularSessionStepUpRepository } from './infrastructure/persistence/drizzle/regular-session-step-up.repository'
import { DrizzleSchoolAccessRepository } from './infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleSchoolLearningScopeRepository } from './infrastructure/persistence/drizzle/school-learning-scope.repository'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'
import { DrizzleSponsoredPlayRepository } from './infrastructure/persistence/drizzle/sponsored-play.repository'
import { DrizzleStaffAccessRightsAuthorityRepository } from './infrastructure/persistence/drizzle/staff-access-rights-authority.repository'
import { DrizzleStaffConversationAuthorityRepository } from './infrastructure/persistence/drizzle/staff-conversation-authority.repository'
import { DrizzleStaffLearningPreviewRepository } from './infrastructure/persistence/drizzle/staff-learning-preview.repository'
import { DrizzleStaffRecipientDirectoryRepository } from './infrastructure/persistence/drizzle/staff-recipient-directory.repository'
import { DrizzleStudyAccessRepository } from './infrastructure/persistence/drizzle/study-access.repository'
import { DrizzleSubjectStandingRepository } from './infrastructure/persistence/drizzle/subject-standing.repository'
import { DrizzleSupportChildViewRepository } from './infrastructure/persistence/drizzle/support-child-view.repository'
import { DrizzleTeamOperationAuthorityRepository } from './infrastructure/persistence/drizzle/team-operation-authority.repository'
import { DrizzleUserRepository } from './infrastructure/persistence/drizzle/user.repository'
import { createBunPasswordHasher } from './infrastructure/security/bun-password-hasher'
import { createGuestTokenIssuer } from './infrastructure/security/guest-token-issuer'
import { createJoseTokenIssuer } from './infrastructure/security/jose-token-issuer'
import { loadSigningMaterial } from './infrastructure/security/keys'
import { createServer } from './interfaces/http/server'

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

/**
 * Chave do advisory lock do ciclo de purga de tokens ('auth' em ASCII int8;
 * string + cast ::bigint — o driver não tipa BigInt como parâmetro). O espaço de
 * advisory locks é GLOBAL ao banco compartilhado do monorepo — a constante
 * precisa ser única entre os serviços (o payments usa 8103081227979411315).
 */
const PURGE_ADVISORY_LOCK_KEY = '1635430504'
/** Intervalo entre ciclos de purga (fora do hot path; 1 réplica por ciclo). */
const PURGE_INTERVAL_MS = 6 * 60 * 60 * 1000
/**
 * Folga além do `expiresAt` antes de apagar. Refresh tokens recém-expirados
 * ainda servem à detecção tardia de reuso (token roubado apresentado depois);
 * após a folga não há mais o que detectar — o token nem verificaria.
 */
const PURGE_GRACE_MS = 7 * 24 * 60 * 60 * 1000
/** Retenção da trilha de auditoria (compliance) — bem mais longa que a dos tokens. */
const AUDIT_RETENTION_MS = 365 * 24 * 60 * 60 * 1000
/**
 * Advisory lock (de SESSÃO) do aviso de 18 anos — 1 réplica por ciclo. Mesmo espaço GLOBAL
 * do banco compartilhado: precisa ser única entre os serviços.
 */
const ADULT_NOTICE_ADVISORY_LOCK_KEY = '1635430518'

/**
 * Raiz de composição (injeção de dependências). ÚNICO lugar onde adapters
 * concretos são instanciados e plugados nos ports. É assíncrona porque o material
 * de assinatura (chaves JWT) e o hash "isca" do login são resolvidos no boot.
 */
export async function createApplication(env: Env): Promise<Application> {
  // Espelho Sentry: TODO log de nível ERROR vira evento/issue (a convenção do
  // package é "log ERROR = sinal alertável": e-mail de reset/OTP que não saiu,
  // purga falhando...). No-op sem SENTRY_DSN.
  const logger = withSentryMirror(
    createLogger({
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      pretty: env.NODE_ENV !== 'production',
    }),
  )

  // Multiplayer (5.5c): o aviso imediato ao Multiplayer, sem travar nem falhar quem grava.
  const multiplayerNotice = (notice: ProfileRevocation) => {
    void sendProfileRevocation(
      { url: env.MULTIPLAYER_REVOCATION_URL, token: env.MULTIPLAYER_REVOCATION_TOKEN },
      notice,
    ).then((sent) => {
      if (!sent && env.MULTIPLAYER_REVOCATION_URL)
        logger.warn('multiplayer.revocation_failed', { reason: notice.reason })
    })
  }

  const connection: DbConnection = createDbConnection(env.DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
  })
  const db = connection.db

  // Adapters
  const users = new DrizzleUserRepository(db)
  const studyAccessRepository = new DrizzleStudyAccessRepository(db)
  // E5 (Sistema Zero Escola): o aluno da escola, o bilhete, o tablet e o crachá.
  const schoolAccessRepository = new DrizzleSchoolAccessRepository(db)
  const desktopSessionRepository = new DrizzleDesktopSessionRepository(db)
  const refreshTokens = new DrizzleRefreshTokenRepository(db)
  const passwordResetTokens = new DrizzlePasswordResetTokenRepository(db)
  const otpCodes = new DrizzleOtpCodeRepository(db)
  const impersonationTokens = new DrizzleImpersonationTokenRepository(db)
  const profilesRepo = new DrizzleProfileRepository(db)
  const auditLogs = new DrizzleAuditLogRepository(db)
  const institutionLinksRepo = new DrizzleInstitutionLinkRepository(db)
  const hasher = createBunPasswordHasher()
  const impersonationSessions = new ImpersonationSessionValidator(users)

  // Teto de perfis (kids) resolvido S2S no members (matrícula = fonte da verdade).
  const profileAllowance = createMembersAllowanceGateway({
    baseUrl: env.MEMBERS_BASE_URL,
    internalToken: env.MEMBERS_INTERNAL_TOKEN,
    timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
  })

  // E-mail via gateway → messaging (HMAC). Sem config completa → no-op (best-effort).
  const messagingConfigured = Boolean(env.GATEWAY_URL && env.AUTH_HMAC_SECRET)
  const messaging =
    env.GATEWAY_URL && env.AUTH_HMAC_SECRET
      ? createGatewayMessagingClient({
          gatewayUrl: env.GATEWAY_URL,
          consumerId: env.AUTH_CONSUMER_ID,
          hmacSecret: env.AUTH_HMAC_SECRET,
          timeoutMs: env.GATEWAY_REQUEST_TIMEOUT_MS,
        })
      : createNullMessagingClient(logger)

  const signing = await loadSigningMaterial(env, logger)
  // Suporte na área da criança: guarda + autorização `support_access`, conferidas a cada pedido.
  const consentRepository = new DrizzleConsentRepository(
    db,
    () => new Date(),
    () => crypto.randomUUID(),
  )
  const supportChildView = new DrizzleSupportChildViewRepository(db, consentRepository)
  const tokenIssuer = createJoseTokenIssuer({
    validateDesktopSession: (claims) =>
      claims.desktop
        ? desktopSessionRepository.validate(claims.desktop, claims.sub, new Date())
        : Promise.resolve(false),
    validateKidsSession: (claims) =>
      !claims.kids
        ? Promise.resolve(false)
        : claims.kids.kind === 'support'
          ? supportChildView.validateSession(
              claims.kids,
              claims.pfl?.accountId ?? '',
              claims.sub,
              claims.act?.sub,
              new Date(),
            )
          : claims.kids.kind === 'school'
            ? // E5: a sessão do crachá da escola tem leitor próprio (tablet, crachá e perfil de agora).
              schoolAccessRepository.validateSession(claims.kids, claims.sub, new Date())
            : studyAccessRepository.validateSession(
                claims.kids,
                claims.pfl?.accountId ?? claims.sub,
                claims.pfl ? claims.sub : null,
                new Date(),
              ),
    signing,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    accessTtlSeconds: env.ACCESS_TOKEN_TTL_SECONDS,
  })

  const authTokens = new AuthTokenService(tokenIssuer, refreshTokens, {
    refreshTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
    impersonationRefreshTtlSeconds: env.IMPERSONATION_REFRESH_TTL_SECONDS,
    // Vínculos com instituições na claim `inst` (lote 10), relidos a cada emissão.
    institutionLinks: institutionLinksRepo,
    logger,
  })
  const studyAccess = new StudyAccessService(
    studyAccessRepository,
    profilesRepo,
    users,
    authTokens,
    new DrizzleGuardianAuthorizationRepository(connection.db),
  )
  const desktopSessions = new DesktopSessionService(desktopSessionRepository, users, authTokens)
  const browserSessions = new BrowserSessionService(
    new DrizzleBrowserSessionRepository(connection.db),
    users,
    authTokens,
  )

  // Hash "isca" p/ equalizar o tempo do login quando o e-mail não existe (anti-enumeração).
  const dummyHash = await hasher.hash('timing-equalizer-not-a-real-password')

  // Casos de uso
  const register = new RegisterService(
    users,
    hasher,
    authTokens,
    { passwordMinLength: env.PASSWORD_MIN_LENGTH },
    logger,
  )
  const login = new LoginService(users, hasher, authTokens, { dummyHash }, logger)
  // Garante o usuário do comprador (novo/recorrente) no fluxo S2S pós-pagamento.
  const ensureBuyer = new EnsureBuyerService(
    users,
    hasher,
    { passwordMinLength: env.PASSWORD_MIN_LENGTH },
    logger,
  )
  const refresh = new RefreshService(
    users,
    refreshTokens,
    authTokens,
    profilesRepo,
    impersonationSessions,
    logger,
    studyAccessRepository,
    supportChildView,
  )
  const logout = new LogoutService(refreshTokens, (accountId) =>
    multiplayerNotice({ accountId, profileIds: [], reason: 'session_ended' }),
  )
  const getMe = new GetMeService(users)
  const getOwnProfile = new GetOwnProfileService(
    profilesRepo,
    studyAccessRepository,
    consentRepository,
  )
  // Reset/definição de senha + self-service de perfil.
  const createPasswordToken = new CreatePasswordTokenService(users, passwordResetTokens, {
    ttlMinutes: env.RESET_TOKEN_TTL_MINUTES,
  })
  const forgotPassword = new ForgotPasswordService(
    createPasswordToken,
    messaging,
    {
      // Senha e convite são da conta adulta do responsável: desde o corte da área dos pais do Kids
      // (fase 2) o link leva ao Família também quando o pedido diz `platform: 'kids'`.
      urls: { main: env.COMMUNITY_URL, kids: env.COMMUNITY_URL },
      cooldownSeconds: env.RESET_REQUEST_COOLDOWN_SECONDS,
    },
    logger,
  )
  // Multiplayer (5.5e): senha trocada derruba as sessões; as salas da conta reconferem já.
  const passwordSessionsEnded = (accountId: string) =>
    multiplayerNotice({ accountId, profileIds: [], reason: 'session_ended' })
  const resetPassword = new ResetPasswordService(
    users,
    passwordResetTokens,
    refreshTokens,
    hasher,
    {
      passwordMinLength: env.PASSWORD_MIN_LENGTH,
    },
    passwordSessionsEnded,
  )
  // OTP: login passwordless + recuperação de senha por código.
  const requestOtp = new RequestOtpService(
    users,
    otpCodes,
    messaging,
    {
      ttlMinutes: env.OTP_TTL_MINUTES,
      cooldownSeconds: env.OTP_REQUEST_COOLDOWN_SECONDS,
    },
    logger,
  )
  const verifyOtp = new VerifyOtpService(users, otpCodes, authTokens, {
    maxAttempts: env.OTP_MAX_ATTEMPTS,
  })
  // Confirmação de identidade da sessão regular própria (senha ou código `step_up`): renova
  // `authenticated_at` da família e reemite só o access token.
  const sessionStepUp = new SessionStepUpService(
    users,
    hasher,
    otpCodes,
    new DrizzleRegularSessionStepUpRepository(db),
    authTokens,
    requestOtp,
    { otpMaxAttempts: env.OTP_MAX_ATTEMPTS },
    logger,
  )
  const resetPasswordWithOtp = new ResetPasswordWithOtpService(
    users,
    otpCodes,
    refreshTokens,
    hasher,
    {
      passwordMinLength: env.PASSWORD_MIN_LENGTH,
      maxAttempts: env.OTP_MAX_ATTEMPTS,
    },
    passwordSessionsEnded,
  )
  const updateProfile = new UpdateProfileService(users)
  const changeMyPassword = new ChangeMyPasswordService(
    users,
    refreshTokens,
    hasher,
    { passwordMinLength: env.PASSWORD_MIN_LENGTH },
    passwordSessionsEnded,
  )
  // Casos de uso do painel admin (gestão de usuários).
  const listUsers = new ListUsersService(users)
  const getUser = new GetUserService(users)
  // Criação pelo painel (fluxo convite: senha aleatória + e-mail de definição).
  const createUser = new CreateUserService(
    users,
    hasher,
    createPasswordToken,
    messaging,
    {
      // Senha e convite são da conta adulta do responsável: desde o corte da área dos pais do Kids
      // (fase 2) o link leva ao Família também quando o pedido diz `platform: 'kids'`.
      urls: { main: env.COMMUNITY_URL, kids: env.COMMUNITY_URL },
      inviteTokenTtlMinutes: env.INVITE_TOKEN_TTL_MINUTES,
    },
    logger,
  )
  // Reenvio de convite (link expirado) + definição manual de senha (suporte).
  const resendInvite = new ResendInviteService(
    users,
    createPasswordToken,
    messaging,
    {
      // Senha e convite são da conta adulta do responsável: desde o corte da área dos pais do Kids
      // (fase 2) o link leva ao Família também quando o pedido diz `platform: 'kids'`.
      urls: { main: env.COMMUNITY_URL, kids: env.COMMUNITY_URL },
      inviteTokenTtlMinutes: env.INVITE_TOKEN_TTL_MINUTES,
    },
    logger,
  )
  const setUserPassword = new SetUserPasswordService(
    users,
    refreshTokens,
    hasher,
    {
      passwordMinLength: env.PASSWORD_MIN_LENGTH,
    },
    logger,
    passwordSessionsEnded,
  )
  const updateUser = new UpdateUserService(users, refreshTokens, logger, (accountId) =>
    multiplayerNotice({ accountId, profileIds: [], reason: 'account_status' }),
  )
  // Exclusão física (limpeza de contas de teste): superadmin-only, guards no serviço.
  const deleteUser = new DeleteUserService(users, logger, ({ accountId, profileIds }) =>
    multiplayerNotice({ accountId, profileIds, reason: 'account_removed' }),
  )
  const batchGetUsers = new BatchGetUsersService(users)
  const batchGetProfiles = new BatchGetProfilesService(profilesRepo)
  // Busca unificada do painel: criança (perfil) OU responsável (conta).
  const searchProfiles = new SearchProfilesService(profilesRepo)
  // Auditoria: o gateway emite (S2S) e o painel lê.
  const writeAuditLog = new WriteAuditLogService(auditLogs)
  const readAuditLog = new ReadAuditLogService(auditLogs)
  // Impersonação (suporte): handoff single-use admin→community + exchange por sessão.
  const createImpersonationToken = new CreateImpersonationTokenService(
    users,
    impersonationTokens,
    { ttlSeconds: env.IMPERSONATION_TOKEN_TTL_SECONDS },
    logger,
  )
  const exchangeImpersonationToken = new ExchangeImpersonationTokenService(
    users,
    impersonationTokens,
    authTokens,
    impersonationSessions,
    logger,
  )
  const changeImpersonationMode = new ChangeImpersonationModeService(
    users,
    refreshTokens,
    profilesRepo,
    authTokens,
    impersonationSessions,
    logger,
  )
  // Admissão canônica por fonte (P1-02): reserva de capacidade e materialização no Members,
  // sempre pelo worker existente (sem HTTP sob locks). A credencial é a dedicada de admissão.
  const familyAdmissionRepository = new DrizzleFamilyAdmissionRepository(db, () => new Date())
  const familyAdmission = new FamilyAdmissionService(
    familyAdmissionRepository,
    createMembersProfileCapacityGateway({
      baseUrl: env.MEMBERS_BASE_URL,
      admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
      timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
    }),
    createMembersLearnerMaterializationGateway({
      baseUrl: env.MEMBERS_BASE_URL,
      admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
      timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
    }),
    () => new Date(),
    logger,
  )
  const familyGuardians = new GuardianService(
    new DrizzleFamilyRepository(db, () => crypto.randomUUID()),
    () => new Date(),
    ({ guardianUserId, profileId }) =>
      multiplayerNotice({
        accountId: guardianUserId,
        profileIds: [profileId],
        reason: 'guardian_changed',
      }),
  )
  const schoolAccess = new SchoolAccessService({
    repository: schoolAccessRepository,
    tokens: tokenIssuer,
    guardians: familyGuardians,
    guardianAuthority: new DrizzleGuardianAuthorizationRepository(connection.db),
    // Revisão final: o trabalho da escola do provisório, no Members, perguntado dentro do resgate
    // (com o aluno travado). O prazo curto cabe na janela da guarda do adulto (até 2 segundos).
    provisionalWork: createMembersSchoolProvisionalWorkGateway({
      baseUrl: env.MEMBERS_BASE_URL,
      admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
      timeoutMs: Math.min(env.MEMBERS_REQUEST_TIMEOUT_MS, 1_500),
    }),
  })
  const familyMembership = new FamilyMembershipService(
    new DrizzleFamilyMembershipRepository(db, () => crypto.randomUUID()),
    messaging,
    { familiaUrl: env.COMMUNITY_URL, newId: () => crypto.randomUUID(), logger },
  )
  const parentLearnerDirectory = new ParentLearnerDirectoryService(
    new DrizzleParentLearnerDirectoryRepository(db, () => new Date()),
  )
  const familyProfileCreation = new FamilyProfileCreationService(
    new DrizzleFamilyProfileCreationRepository(
      db,
      () => new Date(),
      () => randomUUID(),
    ),
    familyAdmissionRepository,
    () => new Date(),
    logger,
    new DrizzleFamilyProfileDirectory(db, () => new Date()),
    familyAdmission,
  )
  // Perfis (estilo Netflix) gerenciados pelo responsável.
  const profileAdmission = new ProfileAdmissionService(
    new DrizzleProfileAdmissionRepository(db),
    createMembersProfileJourneyGateway({
      baseUrl: env.MEMBERS_BASE_URL,
      admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
      timeoutMs: env.MEMBERS_REQUEST_TIMEOUT_MS,
    }),
    () => new Date(),
    logger,
    familyAdmission,
  )
  const profileAdmissionWorker = new ProfileAdmissionWorker(profileAdmission, logger)
  // Credenciais não são aceite de implantação. O corte V2 fica desabilitado
  // até qualificação explícita; as pendências continuam no ledger durável.
  const {
    HUB_BASE_URL: hubBaseUrl,
    HUB_INTERNAL_TOKEN: hubToken,
    MEMBERS_INTERNAL_TOKEN: membersToken,
  } = env
  // A criança não fica sem responsável: a remoção do único responsável ativo é recusada.
  const adultRemovalSoleGuardian = new DrizzleAdultRemovalSoleGuardianCheck(db)
  const adultRemovalWorker =
    env.ADULT_REMOVAL_V2_ENABLED && hubBaseUrl && hubToken && membersToken
      ? (() => {
          const finalization = new DrizzleAdultRemovalFinalizationRepository(db, () => new Date())
          return new AdultRemovalWorker(
            new AdultRemovalOrchestratorService({
              schedule: new DrizzleAdultRemovalSchedule(db, () => new Date(), randomUUID),
              detachment: new DrizzleAdultAuthDetachmentRepository(db, () => new Date()),
              peers: [
                createAdultRemovalPeerHttpGateway({
                  namespace: 'members',
                  baseUrl: env.MEMBERS_BASE_URL,
                  internalToken: membersToken,
                }),
                createAdultRemovalPeerHttpGateway({
                  namespace: 'hub',
                  baseUrl: hubBaseUrl,
                  internalToken: hubToken,
                }),
              ],
              finalization,
              logger,
            }),
            logger,
          )
        })()
      : null
  // Exclusão definitiva do perfil da criança (lotes 2 e 4): as rotas e o trabalhador.
  const learnerRemoval = env.LEARNER_REMOVAL_ENABLED
    ? new DrizzleLearnerRemovalRepository(db)
    : null
  const learnerRemovalPeerUrls: Partial<Record<LearnerRemovalNamespace, [string, string]>> = {
    ...(membersToken ? { members: [env.MEMBERS_BASE_URL, membersToken] as [string, string] } : {}),
    ...(hubBaseUrl && hubToken ? { hub: [hubBaseUrl, hubToken] as [string, string] } : {}),
    ...(env.HELPDESK_BASE_URL && env.HELPDESK_INTERNAL_TOKEN
      ? { helpdesk: [env.HELPDESK_BASE_URL, env.HELPDESK_INTERNAL_TOKEN] as [string, string] }
      : {}),
    ...(env.ARQUIPELAGO_BASE_URL && env.ARQUIPELAGO_INTERNAL_TOKEN
      ? {
          arquipelago: [env.ARQUIPELAGO_BASE_URL, env.ARQUIPELAGO_INTERNAL_TOKEN] as [
            string,
            string,
          ],
        }
      : {}),
  }
  // Ligada, a exclusão exige todos os pares: sem um deles, a finalização deixaria dados para trás.
  const missingLearnerRemovalPeers = LEARNER_REMOVAL_REQUIRED_PEERS.filter(
    (name) => !learnerRemovalPeerUrls[name],
  )
  if (learnerRemoval && missingLearnerRemovalPeers.length > 0)
    throw new Error(
      `LEARNER_REMOVAL_ENABLED exige a URL e o token de todos os pares; faltam: ${missingLearnerRemovalPeers.join(', ')}`,
    )
  const learnerRemovalWorker = learnerRemoval
    ? new LearnerRemovalWorker(
        learnerRemoval,
        LEARNER_REMOVAL_REQUIRED_PEERS.map((namespace) => {
          const [baseUrl, internalToken] = learnerRemovalPeerUrls[namespace]!
          return createLearnerRemovalPeerHttpGateway({ namespace, baseUrl, internalToken })
        }),
        logger,
      )
    : null
  // Lote M do Sistema Zero Escola: a junção do perfil da escola no da família (rotas, propósito e
  // trabalhador). Ligada, exige os três pares (o env já recusa sem eles).
  const profileMerges = env.PROFILE_MERGE_ENABLED
    ? new ProfileMergeService({
        repository: new DrizzleProfileMergeRepository(db),
        peers: [
          createProfileMergePeerHttpGateway({
            peer: 'members',
            baseUrl: env.MEMBERS_BASE_URL,
            internalToken: membersToken ?? '',
          }),
          createProfileMergePeerHttpGateway({
            peer: 'hub',
            baseUrl: hubBaseUrl ?? '',
            internalToken: hubToken ?? '',
          }),
          createProfileMergePeerHttpGateway({
            peer: 'institutions',
            baseUrl: env.INSTITUTIONS_BASE_URL ?? '',
            internalToken: env.INSTITUTIONS_INTERNAL_TOKEN ?? '',
          }),
        ],
        guardianAuthority: new DrizzleGuardianAuthorizationRepository(connection.db),
        provisionalWork: createMembersSchoolProvisionalWorkGateway({
          baseUrl: env.MEMBERS_BASE_URL,
          admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
          timeoutMs: Math.min(env.MEMBERS_REQUEST_TIMEOUT_MS, 1_500),
        }),
        // A volta da cerca só reativa S (coorte b) se a conta ainda tiver lugar no teto.
        allowance: profileAllowance,
        logger,
      })
    : null
  // Lote M: o ligar com trabalho da escola começa a junção com a prévia (o bilhete, coorte c).
  schoolAccess.useProfileMerges(profileMerges)
  const listProfiles = new ListProfilesService(profilesRepo)
  const createProfile = new CreateProfileService(
    profilesRepo,
    profileAllowance,
    () => randomUUID(),
    () => new Date(),
    profileAdmission,
  )
  const updateProfileDetails = new UpdateProfileDetailsService(profilesRepo, () => new Date())
  const archiveProfile = new ArchiveProfileService(
    profilesRepo,
    () => new Date(),
    (profileId) =>
      multiplayerNotice({ accountId: null, profileIds: [profileId], reason: 'profile_archived' }),
  )
  const selectProfile = new SelectProfileService(
    profilesRepo,
    users,
    authTokens,
    impersonationSessions,
    refreshTokens,
  )
  const supportChildViewService = new SupportChildViewService({
    authority: supportChildView,
    log: supportChildView,
    users,
    profiles: profilesRepo,
    impersonationSessions,
    refreshTokens,
    authTokens,
    logger,
  })
  const exitProfileSession = new ExitProfileSessionService(
    users,
    hasher,
    authTokens,
    impersonationSessions,
    refreshTokens,
  )
  const getPublicProfile = new GetPublicProfileService(profilesRepo, () => new Date())

  // Readiness (`/readyz`, healthcheck do Railway): a réplica só é promovida
  // quando o banco responde (sem banco não há login/refresh — não recebe tráfego).
  const readiness = async () => {
    const checks: Record<string, string> = { db: 'ok' }
    try {
      await connection.sql`select 1`
    } catch {
      checks.db = 'error'
    }
    return { ready: checks.db === 'ok', checks }
  }

  const familyCommerceAuthority = new DrizzleFamilyCommerceAuthorityRepository(db, () => new Date())
  const server = createServer({
    familyManagement: {
      guardians: familyGuardians,
      invitations: new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(db, () => crypto.randomUUID()),
        () => new Date(),
        () => crypto.randomUUID(),
      ),
      membership: familyMembership,
      // Multiplayer 5.4: os convidados gratuitos do responsável e a sessão de convidado.
      sponsoredPlay: new SponsoredPlayService({
        repository: new DrizzleSponsoredPlayRepository(db),
        tokens: createGuestTokenIssuer({
          signing,
          issuer: env.JWT_ISSUER,
          audience: env.JWT_AUDIENCE,
        }),
        clock: () => new Date(),
        notifyMultiplayer: multiplayerNotice,
      }),
    },
    familyProfiles: {
      creation: familyProfileCreation,
      requests: new FamilyProfileRequestService(
        new DrizzleFamilyProfileRequestRepository(db, () => new Date(), randomUUID),
      ),
      terms: new DrizzleProfileCreationTermsRepository(db),
    },
    guardianshipPolicies: new GuardianshipPolicyService(
      new DrizzleGuardianshipPolicyRepository(
        db,
        () => new Date(),
        () => crypto.randomUUID(),
      ),
    ),
    assurance: new AssuranceService(
      new DrizzleAssurancePolicyRepository(
        db,
        () => new Date(),
        () => crypto.randomUUID(),
      ),
      new DrizzleAgeAssessmentRepository(
        db,
        () => new Date(),
        () => crypto.randomUUID(),
      ),
    ),
    consentPolicies: new ConsentPolicyService(
      new DrizzleConsentPolicyRepository(
        db,
        () => new Date(),
        () => crypto.randomUUID(),
      ),
    ),
    parentProfileDetails: new ParentProfileDetailsService(
      new DrizzleProfileAdministrationRepository(db, () => crypto.randomUUID()),
    ),
    ...(learnerRemoval ? { learnerRemoval } : {}),
    ...(profileMerges ? { profileMerges } : {}),
    parentAgeDeclarations: new ParentAgeDeclarationService(
      new DrizzleParentAgeDeclarationRepository(db, () => crypto.randomUUID()),
    ),
    parentLearnerDirectory,
    familyShowcaseRosterV2: new ReadFamilyShowcaseRosterV2Service(
      new DrizzleFamilyShowcaseRosterV2Repository(db),
    ),
    familyShowcaseRoster: new FamilyShowcaseRosterService(
      familyGuardians,
      parentLearnerDirectory,
      familyMembership,
    ),
    consents: new ConsentService(consentRepository),
    familyAuthority: new DrizzleFamilyAuthorityRepository(db),
    activityDemoNoticeRecipient: new DrizzleActivityDemoNoticeRecipientReader(db),
    familyCommerceAuthority,
    familySelection: familyCommerceAuthority,
    legacyFamilyBridge: new DrizzleLegacyFamilyBridgeRepository(db),
    readGuardianAuthorization: new ReadGuardianAuthorizationService(
      new DrizzleGuardianAuthorizationRepository(db),
      () => new Date(),
    ),
    readAccessIdentity: new ReadAccessIdentityService(
      new DrizzleAccessIdentityRepository(db, studyAccessRepository, supportChildView),
      () => new Date(),
    ),
    staffOperations: new StaffOperationsService(
      users,
      refreshTokens,
      tokenIssuer,
      auditLogs,
      createStaffGateway({
        gatewayUrl: env.GATEWAY_URL,
        consumerId: env.AUTH_CONSUMER_ID,
        hmacSecret: env.AUTH_HMAC_SECRET,
        studioUrl: env.STUDIO_PRO_RUNTIME_URL,
        studioToken: env.STUDIO_PRO_RUNTIME_TOKEN,
        timeoutMs: env.GATEWAY_REQUEST_TIMEOUT_MS,
      }),
    ),
    browserSessions,
    desktopSessions,
    studyAccess,
    schoolAccess,
    accessHelp: new AccessHelp(db),
    learnerProfileDetails: new LearnerProfileDetailsService(
      new DrizzleLearnerProfileRepository(db, () => crypto.randomUUID()),
    ),
    learnerStorage: new ReadLearnerStorageService(
      new DrizzleLearnerStorageRepository(db, () => new Date(), supportChildView),
    ),
    schoolLearningScope: new ReadSchoolLearningScopeService(
      new DrizzleSchoolLearningScopeRepository(db, () => new Date()),
      () => new Date(),
    ),
    profileAffiliations: new ReadProfileAffiliationsService(
      new DrizzleProfileAffiliationsRepository(db, () => new Date()),
    ),
    staffAccessRightsAuthority: new ReadStaffAccessRightsAuthorityService(
      new DrizzleStaffAccessRightsAuthorityRepository(db, () => new Date()),
    ),
    learnerLegacyAccessOrigin: new ReadLearnerLegacyAccessOriginService(
      new DrizzleLearnerLegacyAccessOriginRepository(db, () => new Date(), supportChildView),
    ),
    learnerLegacyAccessOriginV2: new ReadLearnerLegacyAccessOriginV2Service(
      new DrizzleLearnerLegacyAccessOriginV2Repository(db, () => new Date(), supportChildView),
    ),
    learnerCertificateIdentity: new ReadLearnerCertificateIdentityService(
      new DrizzleLearnerCertificateIdentityRepository(db, () => new Date()),
    ),
    ownParentSession: new ReadOwnParentSessionService(
      new DrizzleOwnParentSessionRepository(db, () => new Date()),
    ),
    ownRegularSession: new ReadOwnRegularSessionService(
      new DrizzleOwnRegularSessionRepository(db, () => new Date()),
    ),
    subjectStanding: new ReadSubjectStandingService(
      new DrizzleSubjectStandingRepository(db, () => new Date()),
    ),
    staffLearningPreview: new ReadStaffLearningPreviewService(
      new DrizzleStaffLearningPreviewRepository(db, () => new Date()),
    ),
    staffConversationAuthority: new ReadStaffConversationAuthorityService(
      new DrizzleStaffConversationAuthorityRepository(db, () => new Date()),
    ),
    familyDirectory: new DrizzleFamilyDirectoryReader(db),
    staffRecipientDirectory: new ReadStaffRecipientDirectoryService(
      new DrizzleStaffRecipientDirectoryRepository(db, () => new Date()),
    ),
    teamOperationAuthority: new ReadTeamOperationAuthorityService(
      new DrizzleTeamOperationAuthorityRepository(db, () => new Date()),
    ),
    learningEventDeliveryLifecycle: new ReadLearningEventDeliveryLifecycleService(
      new DrizzleLearningEventDeliveryLifecycleRepository(db, () => new Date()),
    ),
    pensaParticipantFacts: new ReadPensaParticipantFactsService(
      new DrizzlePensaParticipantFactsRepository(db, () => new Date()),
    ),
    guardianSubjectContext: new ReadGuardianSubjectContextService(
      new DrizzleGuardianSubjectContextRepository(db, () => new Date()),
    ),
    rankingCohortFacts: new ReadRankingCohortFactsService(
      new DrizzleRankingCohortFactsRepository(db, () => new Date()),
    ),
    parentReportGames: new ParentReportGamesService(
      new DrizzleParentReportDeliveryRepository(db, () => new Date()),
      () => new Date(),
    ),
    parentReportDelivery: new ParentReportDeliveryService(
      new DrizzleParentReportDeliveryRepository(db, () => new Date()),
    ),
    conversationDeliveryLifecycle: new ReadConversationDeliveryLifecycleService(
      new DrizzleConversationDeliveryLifecycleRepository(db, () => new Date()),
    ),
    adultRemovalPreflight: new ReadAdultRemovalPreflightService(
      new DrizzleAdultRemovalPreflightRepository(db, () => new Date()),
    ),
    adultRemovalRecovery: new ReadAdultRemovalRecoveryService(
      new DrizzleAdultRemovalRecoveryRepository(db, () => new Date()),
    ),
    adultRemovalCases: new AdultRemovalCaseService(
      new DrizzleAdultRemovalCaseRepository(db, () => new Date()),
      adultRemovalSoleGuardian,
    ),
    adultRemovalFinalizations: new DrizzleAdultRemovalFinalizationRepository(db, () => new Date()),
    adultRemovalExecutionState: adultRemovalWorker ? 'enabled' : 'paused',
    adultRemovalOperations: new AdultRemovalOperationService(
      new DrizzleAdultRemovalOperationRepository(db, () => new Date()),
      adultRemovalSoleGuardian,
      (accountId) => multiplayerNotice({ accountId, profileIds: [], reason: 'account_removed' }),
    ),
    adultRemovalPurpose: new ReadAdultRemovalPurposeService(
      new DrizzleAdultRemovalPurposeRepository(db, () => new Date()),
    ),
    historyIdentityInspection: new InspectHistoryIdentitiesService(
      new DrizzleHistoryIdentityInspectionRepository(db, () => new Date()),
    ),
    // Vínculos com instituições (S2S; o serviço `institutions` passa a chamar no lote 11).
    institutionLinks: new InstitutionLinksService(
      institutionLinksRepo,
      users,
      profilesRepo,
      () => new Date(),
      logger,
    ),
    env,
    logger,
    readiness,
    tokenIssuer,
    register,
    login,
    refresh,
    logout,
    getMe,
    getOwnProfile,
    forgotPassword,
    resetPassword,
    requestOtp,
    verifyOtp,
    resetPasswordWithOtp,
    updateProfile,
    changeMyPassword,
    createPasswordToken,
    ensureBuyer,
    listUsers,
    getUser,
    createUser,
    updateUser,
    deleteUser,
    batchGetUsers,
    batchGetProfiles,
    searchProfiles,
    resendInvite,
    setUserPassword,
    writeAuditLog,
    readAuditLog,
    createImpersonationToken,
    exchangeImpersonationToken,
    changeImpersonationMode,
    supportChildView: supportChildViewService,
    sessionStepUp,
    // Report dos pais (S2S members): identidade mínima em lote.
    users,
    profilesRepo,
    readProfileAgeBands: new ReadProfileAgeBandsService(profilesRepo),
    profiles: {
      listProfiles,
      listSiblings: new ListSiblingsService(profilesRepo),
      createProfile,
      updateProfile: updateProfileDetails,
      archiveProfile,
      selectProfile,
      exitProfileSession,
      getPublicProfile,
      trustProxy: env.TRUST_PROXY,
      trustedProxyHops: env.TRUSTED_PROXY_HOPS,
      internalToken: env.AUTH_INTERNAL_TOKEN,
    },
  })

  // MP-15 (Passo 2): a exclusão definitiva dos convidados gratuitos apagados, com o recibo do
  // Multiplayer (o mesmo endereço e token do aviso imediato).
  const guestPurge = new SponsoredGuestPurgeService({
    repository: new DrizzleSponsoredPlayRepository(db),
    purgeInMultiplayer: (command) =>
      sendSubjectPurge(
        { url: env.MULTIPLAYER_REVOCATION_URL, token: env.MULTIPLAYER_REVOCATION_TOKEN },
        command,
      ),
    logger,
  })

  // Purga periódica (fora do hot path): refresh tokens, tokens de reset e códigos
  // OTP expirados há mais que a folga — as três tabelas crescem a cada
  // login/rotação/pedido e nada mais as limpa. O advisory lock garante que SÓ UMA
  // réplica executa o ciclo (xact-lock → solta sozinho no commit/crash).
  const runPurgeCycle = async () => {
    await connection.sql.begin(async (gate) => {
      const [row] = await gate`
        select pg_try_advisory_xact_lock(${PURGE_ADVISORY_LOCK_KEY}::bigint) as locked
      `
      if (!row?.locked) return // outra réplica está purgando neste ciclo
      // A auditoria tem retenção PRÓPRIA (mais longa que a folga dos tokens) — é
      // trilha de compliance, não dado efêmero de sessão. O acesso por aparelho roda
      // isolado dentro do ciclo (falha dele não pula os tokens).
      await purgeExpiredRecords({
        logger,
        study: studyAccessRepository,
        schoolAccess: schoolAccessRepository,
        refreshTokens,
        passwordResetTokens,
        otpCodes,
        impersonationTokens,
        auditLogs,
        graceMs: PURGE_GRACE_MS,
        auditRetentionMs: AUDIT_RETENTION_MS,
      })
      for (let batch = 0; batch < 20; batch++) {
        const removed = await desktopSessionRepository.purgePairings(
          new Date(Date.now() - 24 * 60 * 60 * 1000),
        )
        if (removed < 5000) break
      }
    })
    // MP-15 (Passo 2): os convidados gratuitos apagados saem de vez (fora da transação do ciclo:
    // a ida ao Multiplayer é por HTTP). Falha só adia: a linha apagada é a fila.
    await guestPurge.run().catch((error) =>
      logger.warn('sponsored_play.guest_purge_failed', {
        error: error instanceof Error ? error.message : String(error),
      }),
    )
  }

  let purgeTimer: ReturnType<typeof setInterval> | null = null
  let purgeCycle: Promise<void> | null = null

  // Aviso de 18 anos: e-mail único ao responsável; o perfil segue funcionando.
  const notifyAdultProfiles = new NotifyAdultProfilesService(
    new DrizzleProfileAdultNoticeRepository(db),
    messaging,
    () => new Date(),
    logger,
  )
  // Sem Messaging configurado o job NÃO sobe: o cliente nulo resolveria o envio e o aviso seria
  // registrado como dado sem e-mail nenhum (o dedupe é para sempre).
  const adultNoticeState = adultNoticeJobState({
    nodeEnv: env.NODE_ENV,
    intervalMs: env.PROFILE_ADULT_NOTICE_INTERVAL_MS,
    messagingConfigured,
  })
  let adultNoticeTimer: ReturnType<typeof setInterval> | null = null
  let adultNoticeCycle: Promise<void> | null = null
  let stopping = false
  const purgeSafely = () => {
    if (purgeCycle || stopping) return
    purgeCycle = runPurgeCycle()
      .catch((error) =>
        logger.error('tokens.purge.failed', {
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      .finally(() => {
        purgeCycle = null
      })
  }
  const runAdultNoticeCycle = () => {
    if (adultNoticeCycle || stopping) return // ciclo anterior ainda enviando nesta réplica
    adultNoticeCycle = withSessionAdvisoryLock(connection.sql, ADULT_NOTICE_ADVISORY_LOCK_KEY, () =>
      notifyAdultProfiles.runCycle(() => !stopping).then(() => undefined),
    )
      .then(() => undefined)
      .catch((error) =>
        logger.error('profile.adult_notice.cycle_failed', {
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      .finally(() => {
        adultNoticeCycle = null
      })
  }

  return {
    logger,
    async start() {
      profileAdmissionWorker.start()
      adultRemovalWorker?.start()
      learnerRemovalWorker?.start()
      profileMerges?.startWorker()
      if (adultNoticeState === 'enabled') {
        // Boot + intervalo (deploys frequentes não deixam o job sem rodar).
        runAdultNoticeCycle()
        adultNoticeTimer = setInterval(runAdultNoticeCycle, env.PROFILE_ADULT_NOTICE_INTERVAL_MS)
      } else if (adultNoticeState === 'messaging-not-configured') {
        logger.warn('profile.adult_notice.disabled', {
          reason: 'messaging-not-configured',
          detail: 'sem GATEWAY_URL + AUTH_HMAC_SECRET o aviso de 18 anos não roda',
        })
      }
      // Um ciclo no boot (deploys mais frequentes que o intervalo não deixam a
      // purga órfã) + intervalo. O advisory lock segura a concorrência entre réplicas.
      purgeSafely()
      purgeTimer = setInterval(purgeSafely, PURGE_INTERVAL_MS)
      // `::` = dual-stack (IPv4+IPv6) — necessário p/ o private networking do
      // Railway (`auth.railway.internal` resolve IPv6).
      server.listen({ port: env.PORT, hostname: env.HOST })
      logger.info('http.listening', { port: env.PORT, host: env.HOST, alg: signing.alg })
    },
    async stop() {
      if (purgeTimer) clearInterval(purgeTimer)
      stopping = true
      if (adultNoticeTimer) clearInterval(adultNoticeTimer)
      await server.stop()
      await adultNoticeCycle
      await profileAdmissionWorker.stop()
      await adultRemovalWorker?.stop()
      await learnerRemovalWorker?.stop()
      await profileMerges?.stopWorker()
      await purgeCycle
      await connection.close()
      logger.info('app.stopped')
    },
  }
}
