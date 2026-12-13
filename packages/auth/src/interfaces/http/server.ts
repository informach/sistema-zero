import { swagger } from '@elysiajs/swagger'
import type { FamilyDependencyFacts } from '@sistemazero/core/family-continuity'
import type { Logger } from '@sistemazero/core/logging'
import type { ProfileCreationTerms } from '@sistemazero/core/profile-admission'
import { Elysia } from 'elysia'
import type { BatchGetProfilesService } from '../../application/admin/batch-get-profiles/batch-get-profiles.service'
import type { BatchGetUsersService } from '../../application/admin/batch-get-users/batch-get-users.service'
import type { CreateUserService } from '../../application/admin/create-user/create-user.service'
import type { DeleteUserService } from '../../application/admin/delete-user/delete-user.service'
import type { GetUserService } from '../../application/admin/get-user/get-user.service'
import type { ListUsersService } from '../../application/admin/list-users/list-users.service'
import type { ReadAuditLogService } from '../../application/admin/read-audit-log/read-audit-log.service'
import type { ResendInviteService } from '../../application/admin/resend-invite/resend-invite.service'
import type { SearchProfilesService } from '../../application/admin/search-profiles/search-profiles.service'
import type { SetUserPasswordService } from '../../application/admin/set-password/set-user-password.service'
import type { UpdateUserService } from '../../application/admin/update-user/update-user.service'
import type { AssuranceService } from '../../application/assurance/assurance.service'
import type { BrowserSessionService } from '../../application/browser/browser-session.service'
import type { ConsentService } from '../../application/consents/consent.service'
import type { ConsentPolicyService } from '../../application/consents/consent-policy.service'
import type { DesktopSessionService } from '../../application/desktop/desktop-session.service'
import type { EnsureBuyerService } from '../../application/ensure-buyer/ensure-buyer.service'
import type { FamilyMembershipService } from '../../application/family/family-membership.service'
import type { GetMeService } from '../../application/get-me/get-me.service'
import type { GetOwnProfileService } from '../../application/get-me/get-own-profile.service'
import type { GuardianService } from '../../application/guardians/guardian.service'
import type { GuardianGovernanceService } from '../../application/guardians/guardian-governance.service'
import type { GuardianInvitationService } from '../../application/guardians/guardian-invitation.service'
import type { GuardianReviewService } from '../../application/guardians/guardian-review.service'
import type { GuardianshipPolicyService } from '../../application/guardians/guardianship-policy.service'
import type { ChangeImpersonationModeService } from '../../application/impersonation/change-impersonation-mode.service'
import type { CreateImpersonationTokenService } from '../../application/impersonation/create-impersonation-token.service'
import type { ExchangeImpersonationTokenService } from '../../application/impersonation/exchange-impersonation-token.service'
import type { InstitutionLinksService } from '../../application/institution-links/institution-links.service'
import type { AdultRemovalCaseService } from '../../application/internal/adult-removal-case.service'
import type { AdultRemovalOperationService } from '../../application/internal/adult-removal-operation.service'
import { DiscoverGuardedProfilesService } from '../../application/internal/discover-guarded-profiles.service'
import type { InspectHistoryIdentitiesService } from '../../application/internal/inspect-history-identities.service'
import type { ParentReportDeliveryService } from '../../application/internal/parent-report-delivery.service'
import type { ParentReportGamesService } from '../../application/internal/parent-report-games.service'
import type { ReadAccessIdentityService } from '../../application/internal/read-access-identity.service'
import type { ReadAdultRemovalPreflightService } from '../../application/internal/read-adult-removal-preflight.service'
import type { ReadAdultRemovalPurposeService } from '../../application/internal/read-adult-removal-purpose.service'
import type { ReadConversationDeliveryLifecycleService } from '../../application/internal/read-conversation-delivery-lifecycle.service'
import type { ReadGuardianAuthorizationService } from '../../application/internal/read-guardian-authorization.service'
import type { ReadGuardianSubjectContextService } from '../../application/internal/read-guardian-subject-context.service'
import type { ReadLearnerCertificateIdentityService } from '../../application/internal/read-learner-certificate-identity.service'
import type { ReadLearnerLegacyAccessOriginService } from '../../application/internal/read-learner-legacy-access-origin.service'
import type { ReadLearnerLegacyAccessOriginV2Service } from '../../application/internal/read-learner-legacy-access-origin-v2.service'
import type { ReadLearnerStorageService } from '../../application/internal/read-learner-storage.service'
import type { ReadLearningEventDeliveryLifecycleService } from '../../application/internal/read-learning-event-delivery-lifecycle.service'
import type { ReadOwnParentSessionService } from '../../application/internal/read-own-parent-session.service'
import type { ReadOwnRegularSessionService } from '../../application/internal/read-own-regular-session.service'
import type { ReadPensaParticipantFactsService } from '../../application/internal/read-pensa-participant-facts.service'
import type { ReadProfileAffiliationsService } from '../../application/internal/read-profile-affiliations.service'
import type { ReadProfileAgeBandsService } from '../../application/internal/read-profile-age-bands.service'
import type { ReadRankingCohortFactsService } from '../../application/internal/read-ranking-cohort-facts.service'
import type { ReadSchoolLearningScopeService } from '../../application/internal/read-school-learning-scope.service'
import type { ReadStaffAccessRightsAuthorityService } from '../../application/internal/read-staff-access-rights-authority.service'
import type { ReadStaffConversationAuthorityService } from '../../application/internal/read-staff-conversation-authority.service'
import type { ReadStaffLearningPreviewService } from '../../application/internal/read-staff-learning-preview.service'
import type { ReadStaffRecipientDirectoryService } from '../../application/internal/read-staff-recipient-directory.service'
import type { ReadTeamOperationAuthorityService } from '../../application/internal/read-team-operation-authority.service'
import type { WriteAuditLogService } from '../../application/internal/write-audit-log/write-audit-log.service'
import type { LoginService } from '../../application/login/login.service'
import type { LogoutService } from '../../application/logout/logout.service'
import type { ChangeMyPasswordService } from '../../application/me/change-password.service'
import type { UpdateProfileService } from '../../application/me/update-profile.service'
import type { RequestOtpService } from '../../application/otp/request-otp.service'
import type { ResetPasswordWithOtpService } from '../../application/otp/reset-password-otp.service'
import type { VerifyOtpService } from '../../application/otp/verify-otp.service'
import type { CreatePasswordTokenService } from '../../application/password-reset/create-password-token.service'
import type { ForgotPasswordService } from '../../application/password-reset/forgot-password.service'
import type { ResetPasswordService } from '../../application/password-reset/reset-password.service'
import type { FamilyProfileCreationService } from '../../application/profiles/family-profile-creation.service'
import type { LearnerProfileDetailsService } from '../../application/profiles/learner-profile-details.service'
import type { RefreshService } from '../../application/refresh/refresh.service'
import type { RegisterService } from '../../application/register/register.service'
import type { SchoolAccessService } from '../../application/school-access/school-access.service'
import type { SessionStepUpService } from '../../application/session/session-step-up.service'
import type { StaffOperationsService } from '../../application/staff/staff-operations.service'
import type { StudyAccessService } from '../../application/study-access/study-access.service'
import type { SupportChildViewService } from '../../application/support-child-view/support-child-view.service'
import type { FamilyDirectoryReader } from '../../domain/ports/family-directory.port'
import type { OwnedLearningProfileReader } from '../../domain/ports/owned-learning-profile.port'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import type { TokenIssuer } from '../../domain/ports/token-issuer.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import type { Env } from '../../infrastructure/config/env'
import { buildErrorResponse } from './error-handler'
import { PayloadTooLargeError } from './errors'
import { isOversizeBody, markOversizeBody } from './raw-body'
import { accessIdentityRoutes } from './routes/access-identity.routes'
import { activityDemoNoticeRecipientRoutes } from './routes/activity-demo-notice-recipient.routes'
import { adminRoutes } from './routes/admin.routes'
import { adminFamiliesRoutes } from './routes/admin-families.routes'
import { adultRemovalAdminRoutes } from './routes/adult-removal-admin.routes'
import { adultRemovalCaseRoutes } from './routes/adult-removal-case.routes'
import { adultRemovalOperationRoutes } from './routes/adult-removal-operation.routes'
import { adultRemovalPreflightRoutes } from './routes/adult-removal-preflight.routes'
import { adultRemovalPurposeRoutes } from './routes/adult-removal-purpose.routes'
import { ageQualificationRoutes, assuranceAdminRoutes } from './routes/assurance.routes'
import { authRoutes } from './routes/auth.routes'
import { browserRoutes } from './routes/browser.routes'
import { consentPoliciesRoutes } from './routes/consent-policies.routes'
import { consentStateRoutes } from './routes/consent-state.routes'
import { conversationDeliveryLifecycleRoutes } from './routes/conversation-delivery-lifecycle.routes'
import { desktopRoutes } from './routes/desktop.routes'
import {
  familyAuthorityRoutes,
  familyCommerceAuthorityRoutes,
  legacyFamilyBridgeRoutes,
} from './routes/family-authority.routes'
import {
  familyContinuityRemovalRoutes,
  familyContinuityRoutes,
} from './routes/family-continuity.routes'
import { familyDependencyChangesRoutes } from './routes/family-dependency-changes.routes'
import { familyDependencyFactsRoutes } from './routes/family-dependency-facts.routes'
import { familyMembershipRoutes } from './routes/family-membership.routes'
import { familyProfilesRoutes } from './routes/family-profiles.routes'
import { familyShowcaseRosterRoutes } from './routes/family-showcase-roster.routes'
import { familyShowcaseRosterV2Routes } from './routes/family-showcase-roster-v2.routes'
import { guardedProfileDiscoveryRoutes } from './routes/guarded-profile-discovery.routes'
import { guardianAuthorizationRoutes } from './routes/guardian-authorization.routes'
import { guardianGovernanceRoutes } from './routes/guardian-governance.routes'
import { guardianManagementRoutes } from './routes/guardian-management.routes'
import { guardianReviewRoutes } from './routes/guardian-review.routes'
import { guardianSubjectContextRoutes } from './routes/guardian-subject-context.routes'
import { guardiansRoutes } from './routes/guardians.routes'
import { guardianshipPolicyRoutes } from './routes/guardianship-policy.routes'
import { healthRoutes, type ReadinessProbe } from './routes/health.routes'
import { historyIdentityInspectionRoutes } from './routes/history-identity-inspection.routes'
import { impersonationRoutes } from './routes/impersonation.routes'
import { institutionLinksRoutes } from './routes/institution-links.routes'
import { internalRoutes } from './routes/internal.routes'
import { learnerCertificateIdentityRoutes } from './routes/learner-certificate-identity.routes'
import { learnerLegacyAccessOriginRoutes } from './routes/learner-legacy-access-origin.routes'
import { learnerLegacyAccessOriginV2Routes } from './routes/learner-legacy-access-origin-v2.routes'
import { learnerProfileDetailsRoutes } from './routes/learner-profile-details.routes'
import { learnerRemovalPurposeRoutes, learnerRemovalRoutes } from './routes/learner-removal.routes'
import { learnerStorageRoutes } from './routes/learner-storage.routes'
import { learningEventDeliveryLifecycleRoutes } from './routes/learning-event-delivery-lifecycle.routes'
import { ownParentSessionRoutes } from './routes/own-parent-session.routes'
import { ownRegularSessionRoutes } from './routes/own-regular-session.routes'
import { ownedLearningProfileRoutes } from './routes/owned-learning-profile.routes'
import { parentAgeDeclarationRoutes } from './routes/parent-age-declaration.routes'
import { parentConsentsRoutes } from './routes/parent-consents.routes'
import { parentLearnerDirectoryRoutes } from './routes/parent-learner-directory.routes'
import { parentProfileDetailsRoutes } from './routes/parent-profile-details.routes'
import { parentReportDeliveryRoutes } from './routes/parent-report-delivery.routes'
import { parentReportGamesRoutes } from './routes/parent-report-games.routes'
import { pensaParticipantFactsRoutes } from './routes/pensa-participant-facts.routes'
import { profileAffiliationsRoutes } from './routes/profile-affiliations.routes'
import {
  profileMergeAdminRoutes,
  profileMergePurposeRoutes,
  profileMergeRoutes,
} from './routes/profile-merge.routes'
import { type ProfilesRoutesDeps, profilesRoutes } from './routes/profiles.routes'
import { rankingCohortFactsRoutes } from './routes/ranking-cohort-facts.routes'
import { schoolAccessRoutes } from './routes/school-access.routes'
import { schoolLearningScopeRoutes } from './routes/school-learning-scope.routes'
import { sessionStepUpRoutes } from './routes/session-step-up.routes'
import { staffRoutes } from './routes/staff.routes'
import { staffAccessRightsAuthorityRoutes } from './routes/staff-access-rights-authority.routes'
import { staffConversationAuthorityRoutes } from './routes/staff-conversation-authority.routes'
import { staffLearningPreviewRoutes } from './routes/staff-learning-preview.routes'
import { staffRecipientDirectoryRoutes } from './routes/staff-recipient-directory.routes'
import { studyAccessRoutes } from './routes/study-access.routes'
import { supportChildViewRoutes } from './routes/support-child-view.routes'
import { teamOperationAuthorityRoutes } from './routes/team-operation-authority.routes'

export interface HttpDeps {
  familyManagement?: {
    guardians: GuardianService
    invitations: GuardianInvitationService
    governance?: GuardianGovernanceService
    reviews?: GuardianReviewService
    /** Pertença adulta, apelido e saídas (proposta Família, 1.5). */
    membership?: FamilyMembershipService
  }
  /** Criação por fonte + admissão canônica (P1-02); exige também `familyManagement`. */
  familyProfiles?: {
    creation: FamilyProfileCreationService
    requests?: Parameters<typeof familyProfilesRoutes>[0]['requests']
    terms: { current(): Promise<ProfileCreationTerms> }
  }
  learnerStorage?: ReadLearnerStorageService
  schoolLearningScope?: ReadSchoolLearningScopeService
  profileAffiliations?: ReadProfileAffiliationsService
  learnerLegacyAccessOrigin?: ReadLearnerLegacyAccessOriginService
  learnerLegacyAccessOriginV2?: ReadLearnerLegacyAccessOriginV2Service
  learnerCertificateIdentity?: ReadLearnerCertificateIdentityService
  ownParentSession?: ReadOwnParentSessionService
  ownRegularSession?: ReadOwnRegularSessionService
  ownedLearningProfile?: OwnedLearningProfileReader
  staffLearningPreview?: ReadStaffLearningPreviewService
  staffConversationAuthority?: ReadStaffConversationAuthorityService
  staffAccessRightsAuthority?: ReadStaffAccessRightsAuthorityService
  staffRecipientDirectory?: ReadStaffRecipientDirectoryService
  teamOperationAuthority?: ReadTeamOperationAuthorityService
  /** Leitura da família para a equipe (busca e ficha no admin). */
  familyDirectory?: FamilyDirectoryReader
  conversationDeliveryLifecycle?: ReadConversationDeliveryLifecycleService
  learningEventDeliveryLifecycle?: ReadLearningEventDeliveryLifecycleService
  pensaParticipantFacts?: ReadPensaParticipantFactsService
  guardianSubjectContext?: ReadGuardianSubjectContextService
  parentReportDelivery?: ParentReportDeliveryService
  parentReportGames?: ParentReportGamesService
  rankingCohortFacts?: ReadRankingCohortFactsService
  familyDependencyFacts?: { read(input: unknown): Promise<FamilyDependencyFacts> }
  familyDependencyChanges?: Parameters<typeof familyDependencyChangesRoutes>[0]['changes']
  familyContinuity?: Parameters<typeof familyContinuityRoutes>[0]['service']
  adultRemovalPreflight?: ReadAdultRemovalPreflightService
  adultRemovalRecovery?: Parameters<typeof adultRemovalAdminRoutes>[0]['recovery']
  adultRemovalCases?: AdultRemovalCaseService
  adultRemovalOperations?: AdultRemovalOperationService
  adultRemovalFinalizations?: Parameters<typeof adultRemovalAdminRoutes>[0]['finalizations']
  adultRemovalExecutionState?: Parameters<typeof adultRemovalAdminRoutes>[0]['executionState']
  adultRemovalPurpose?: ReadAdultRemovalPurposeService
  historyIdentityInspection?: InspectHistoryIdentitiesService
  guardianshipPolicies?: GuardianshipPolicyService
  assurance?: AssuranceService
  consentPolicies?: ConsentPolicyService
  consents?: ConsentService
  /** Cadastro privado canônico do perfil pelo responsável (P1-02/A7); exige `familyManagement`. */
  parentProfileDetails?: Parameters<typeof parentProfileDetailsRoutes>[0]['details']
  /** Exclusão definitiva parental e própria, disponíveis com o mesmo worker completo. */
  learnerRemoval?: Parameters<typeof learnerRemovalRoutes>[0]['removal'] &
    Parameters<typeof learnerRemovalPurposeRoutes>[0]['removal'] &
    Parameters<typeof familyContinuityRemovalRoutes>[0]['removal']
  /** Lote M do Sistema Zero Escola: a junção do perfil da escola no da família. */
  profileMerges?: Parameters<typeof profileMergeRoutes>[0]['merges']
  parentAgeDeclarations?: Parameters<typeof parentAgeDeclarationRoutes>[0]['declarations']
  /** Parental directory by current guardian authority, separate from financial/legacy profiles. */
  parentLearnerDirectory?: Parameters<typeof parentLearnerDirectoryRoutes>[0]['directory']
  readGuardianAuthorization?: ReadGuardianAuthorizationService
  /** Mural "Da minha família": quem é da família agora, só para o Hub (S2S). */
  familyShowcaseRosterV2?: Parameters<typeof familyShowcaseRosterV2Routes>[0]['service']
  familyShowcaseRoster?: Parameters<typeof familyShowcaseRosterRoutes>[0]['service']
  /** D2 (P1-02): autoridade familiar atual para consumidores internos. */
  familyAuthority?: Parameters<typeof familyAuthorityRoutes>[0]['authority']
  /** Destinatário atual do aviso da obra adulta; finalidade interna, sem dados de crianças. */
  activityDemoNoticeRecipient?: Parameters<typeof activityDemoNoticeRecipientRoutes>[0]['reader']
  /** Autoridade familiar por conta para o comércio (P1-05), S2S. */
  familyCommerceAuthority?: Parameters<typeof familyCommerceAuthorityRoutes>[0]['authority']
  /** O segundo responsável também escolhe a criança numa vaga da oficina (régua da compra). */
  familySelection?: Parameters<typeof internalRoutes>[0]['familySelection']
  /** D3: ponte perfil → família → conta antiga (Members, migração de direitos legados). */
  legacyFamilyBridge?: Parameters<typeof legacyFamilyBridgeRoutes>[0]['bridge']
  readAccessIdentity: ReadAccessIdentityService
  staffOperations?: StaffOperationsService
  browserSessions?: BrowserSessionService
  desktopSessions?: DesktopSessionService
  studyAccess?: StudyAccessService
  /** E5 (Sistema Zero Escola): o aluno da escola, o bilhete, o tablet e o crachá. */
  schoolAccess?: SchoolAccessService
  learnerProfileDetails: LearnerProfileDetailsService
  /** Vínculos com instituições (rotas internas, lote 10). Ausente: as rotas não existem. */
  institutionLinks?: InstitutionLinksService
  env: Env
  logger: Logger
  /** Probe do `/readyz` (banco alcançável) — montado no composition-root. */
  readiness: ReadinessProbe
  tokenIssuer: TokenIssuer
  register: RegisterService
  login: LoginService
  refresh: RefreshService
  logout: LogoutService
  getMe: GetMeService
  getOwnProfile: GetOwnProfileService
  forgotPassword: ForgotPasswordService
  resetPassword: ResetPasswordService
  requestOtp: RequestOtpService
  verifyOtp: VerifyOtpService
  resetPasswordWithOtp: ResetPasswordWithOtpService
  updateProfile: UpdateProfileService
  changeMyPassword: ChangeMyPasswordService
  createPasswordToken: CreatePasswordTokenService
  ensureBuyer: EnsureBuyerService
  listUsers: ListUsersService
  getUser: GetUserService
  createUser: CreateUserService
  updateUser: UpdateUserService
  deleteUser: DeleteUserService
  batchGetUsers: BatchGetUsersService
  batchGetProfiles: BatchGetProfilesService
  /** Busca unificada de perfis (criança OU responsável) do painel admin. */
  searchProfiles: SearchProfilesService
  resendInvite: ResendInviteService
  setUserPassword: SetUserPasswordService
  writeAuditLog: WriteAuditLogService
  readAuditLog: ReadAuditLogService
  createImpersonationToken: CreateImpersonationTokenService
  exchangeImpersonationToken: ExchangeImpersonationTokenService
  changeImpersonationMode: ChangeImpersonationModeService
  /** Suporte na área da criança (`/auth/support/*`), com a autorização `support_access`. */
  supportChildView?: SupportChildViewService
  /** Confirmação de identidade da sessão regular própria (`/auth/session/step-up*`). */
  sessionStepUp?: SessionStepUpService
  /** Report dos pais (S2S members): identidade mínima em lote (users/emails + profiles/batch). */
  users: UserRepository
  profilesRepo: ProfileRepository
  /** Faixa etária pela data de nascimento (S2S members, trilhas por faixa). */
  readProfileAgeBands: ReadProfileAgeBandsService
  /** Gerenciamento de perfis (estilo Netflix) pelo responsável. */
  profiles: ProfilesRoutesDeps
}

/**
 * Monta a aplicação Elysia do serviço de identidade: limite de corpo (anti-DoS),
 * tratamento central de erros, Swagger (fora de produção) e as rotas.
 */
export function createServer(deps: HttpDeps) {
  const app = new Elysia({
    serve: { maxRequestBodySize: Math.max(deps.env.MAX_REQUEST_BODY_BYTES, 2_032_768) },
  })
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      const maxBytes =
        new URL(request.url).pathname === '/auth/staff/operations'
          ? 2_032_768
          : deps.env.MAX_REQUEST_BODY_BYTES
      const declared = Number(request.headers.get('content-length') ?? '0')
      if (Number.isFinite(declared) && declared > maxBytes) {
        markOversizeBody(request)
        return undefined
      }
      if (contentType?.includes('application/json')) {
        const text = await request.text()
        // Rede de segurança caso o Content-Length minta/esteja ausente.
        if (Buffer.byteLength(text, 'utf8') > maxBytes) {
          markOversizeBody(request)
          return {}
        }
        return text.length > 0 ? JSON.parse(text) : {}
      }
      return undefined
    })
    .onTransform({ as: 'global' }, ({ request }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
    })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: deps.logger })
      set.status = status
      return body
    })

  // Swagger só FORA de produção (não expõe o mapa de rotas/esquema de auth).
  if (deps.env.NODE_ENV !== 'production') {
    app.use(
      swagger({
        path: '/swagger',
        documentation: {
          info: {
            title: 'Sistema Zero — Auth API',
            version: '0.1.0',
            description:
              'Serviço de identidade: registro/login, emissão de JWT (access + refresh) e JWKS.',
          },
        },
      }),
    )
  }

  if (deps.desktopSessions)
    app.use(desktopRoutes({ service: deps.desktopSessions, tokenIssuer: deps.tokenIssuer }))
  if (deps.browserSessions) app.use(browserRoutes(deps.browserSessions))
  if (deps.familyManagement) {
    app.use(
      guardiansRoutes({
        service: deps.familyManagement.guardians,
        governance: deps.familyManagement.governance,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    app.use(
      guardianManagementRoutes({
        ...deps.familyManagement,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    if (deps.familyManagement.governance)
      app.use(
        guardianGovernanceRoutes({
          guardians: deps.familyManagement.guardians,
          governance: deps.familyManagement.governance,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.familyManagement.reviews)
      app.use(
        guardianReviewRoutes({
          guardians: deps.familyManagement.guardians,
          reviews: deps.familyManagement.reviews,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.familyManagement.membership)
      app.use(
        familyMembershipRoutes({
          membership: deps.familyManagement.membership,
          guardians: deps.familyManagement.guardians,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    // P1-02/A7: consentimentos e cadastro canônico pela sessão do responsável (Auth revalida).
    if (deps.consents)
      app.use(
        parentConsentsRoutes({
          service: deps.consents,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.parentProfileDetails)
      app.use(
        parentProfileDetailsRoutes({
          service: deps.familyManagement.guardians,
          details: deps.parentProfileDetails,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.learnerRemoval)
      app.use(
        learnerRemovalRoutes({
          service: deps.familyManagement.guardians,
          removal: deps.learnerRemoval,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.profileMerges)
      app.use(
        profileMergeRoutes({
          service: deps.familyManagement.guardians,
          merges: deps.profileMerges,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.parentLearnerDirectory)
      app.use(
        parentLearnerDirectoryRoutes({
          service: deps.familyManagement.guardians,
          directory: deps.parentLearnerDirectory,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.parentAgeDeclarations)
      app.use(
        parentAgeDeclarationRoutes({
          service: deps.familyManagement.guardians,
          declarations: deps.parentAgeDeclarations,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
    if (deps.familyProfiles)
      app.use(
        familyProfilesRoutes({
          guardians: deps.familyManagement.guardians,
          ...deps.familyProfiles,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
  }
  if (deps.guardianshipPolicies)
    app.use(
      guardianshipPolicyRoutes({
        service: deps.guardianshipPolicies,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.assurance) {
    app.use(
      assuranceAdminRoutes({
        service: deps.assurance,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    app.use(
      ageQualificationRoutes({
        service: deps.assurance,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  }
  // P1-02: autoridade familiar (D2, sessão parental) e autoridade por conta do comércio (P1-05).
  if (deps.familyAuthority)
    app.use(
      familyAuthorityRoutes({
        authority: deps.familyAuthority,
        clock: () => new Date(),
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.activityDemoNoticeRecipient)
    app.use(
      activityDemoNoticeRecipientRoutes({
        reader: deps.activityDemoNoticeRecipient,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyCommerceAuthority)
    app.use(
      familyCommerceAuthorityRoutes({
        authority: deps.familyCommerceAuthority,
        clock: () => new Date(),
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.legacyFamilyBridge)
    app.use(
      legacyFamilyBridgeRoutes({
        bridge: deps.legacyFamilyBridge,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.adultRemovalOperations)
    app.use(
      adultRemovalOperationRoutes({
        service: deps.adultRemovalOperations,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (
    deps.adultRemovalOperations &&
    deps.adultRemovalCases &&
    deps.adultRemovalPreflight &&
    deps.adultRemovalRecovery &&
    deps.adultRemovalFinalizations
  )
    app.use(
      adultRemovalAdminRoutes({
        preflight: deps.adultRemovalPreflight,
        recovery: deps.adultRemovalRecovery,
        cases: deps.adultRemovalCases,
        operations: deps.adultRemovalOperations,
        finalizations: deps.adultRemovalFinalizations,
        executionState: deps.adultRemovalExecutionState ?? 'paused',
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.studyAccess)
    app.use(
      studyAccessRoutes({
        service: deps.studyAccess,
        tokenIssuer: deps.tokenIssuer,
        trustProxy: deps.env.TRUST_PROXY,
        trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
      }),
    )
  if (deps.schoolAccess)
    app.use(
      schoolAccessRoutes({
        service: deps.schoolAccess,
        tokenIssuer: deps.tokenIssuer,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        trustProxy: deps.env.TRUST_PROXY,
        trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
      }),
    )
  if (deps.institutionLinks)
    app.use(
      institutionLinksRoutes({
        service: deps.institutionLinks,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.learnerRemoval)
    app.use(
      learnerRemovalPurposeRoutes({
        removal: deps.learnerRemoval,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.profileMerges) {
    app.use(
      profileMergePurposeRoutes({
        merges: deps.profileMerges,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    if (deps.familyManagement)
      app.use(
        profileMergeAdminRoutes({
          service: deps.familyManagement.guardians,
          merges: deps.profileMerges,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
  }
  if (deps.adultRemovalPurpose)
    app.use(
      adultRemovalPurposeRoutes({
        service: deps.adultRemovalPurpose,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.adultRemovalCases)
    app.use(
      adultRemovalCaseRoutes({
        service: deps.adultRemovalCases,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.adultRemovalPreflight)
    app.use(
      adultRemovalPreflightRoutes({
        service: deps.adultRemovalPreflight,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.parentReportDelivery)
    app.use(
      parentReportDeliveryRoutes({
        service: deps.parentReportDelivery,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.rankingCohortFacts)
    app.use(
      rankingCohortFactsRoutes({
        service: deps.rankingCohortFacts,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyDependencyFacts)
    app.use(
      familyDependencyFactsRoutes({
        reader: deps.familyDependencyFacts,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyDependencyChanges)
    app.use(
      familyDependencyChangesRoutes({
        changes: deps.familyDependencyChanges,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyContinuity) {
    if (!deps.consents) throw new Error('Continuidade própria exige o serviço de consentimentos.')
    app.use(
      familyContinuityRoutes({
        service: deps.familyContinuity,
        consents: deps.consents,
        tokenIssuer: deps.tokenIssuer,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    if (deps.learnerRemoval)
      app.use(
        familyContinuityRemovalRoutes({
          removal: deps.learnerRemoval,
          tokenIssuer: deps.tokenIssuer,
          internalToken: deps.env.AUTH_INTERNAL_TOKEN,
        }),
      )
  }
  if (deps.parentReportGames)
    app.use(
      parentReportGamesRoutes({
        service: deps.parentReportGames,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.pensaParticipantFacts)
    app.use(
      pensaParticipantFactsRoutes({
        service: deps.pensaParticipantFacts,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.guardianSubjectContext)
    app.use(
      guardianSubjectContextRoutes({
        service: deps.guardianSubjectContext,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.learningEventDeliveryLifecycle)
    app.use(
      learningEventDeliveryLifecycleRoutes({
        service: deps.learningEventDeliveryLifecycle,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.conversationDeliveryLifecycle)
    app.use(
      conversationDeliveryLifecycleRoutes({
        service: deps.conversationDeliveryLifecycle,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyDirectory)
    app.use(
      adminFamiliesRoutes({
        reader: deps.familyDirectory,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.staffRecipientDirectory)
    app.use(
      staffRecipientDirectoryRoutes({
        service: deps.staffRecipientDirectory,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.teamOperationAuthority)
    app.use(
      teamOperationAuthorityRoutes({
        service: deps.teamOperationAuthority,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.historyIdentityInspection)
    app.use(
      historyIdentityInspectionRoutes({
        service: deps.historyIdentityInspection,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.staffAccessRightsAuthority)
    app.use(
      staffAccessRightsAuthorityRoutes({
        service: deps.staffAccessRightsAuthority,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.learnerLegacyAccessOrigin)
    app.use(
      learnerLegacyAccessOriginRoutes({
        service: deps.learnerLegacyAccessOrigin,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.learnerLegacyAccessOriginV2)
    app.use(
      learnerLegacyAccessOriginV2Routes({
        service: deps.learnerLegacyAccessOriginV2,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.learnerCertificateIdentity)
    app.use(
      learnerCertificateIdentityRoutes({
        service: deps.learnerCertificateIdentity,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.ownParentSession && deps.familyManagement)
    app.use(
      guardedProfileDiscoveryRoutes({
        service: new DiscoverGuardedProfilesService({
          own: deps.ownParentSession,
          guardians: deps.familyManagement.guardians,
        }),
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.ownParentSession)
    app.use(
      ownParentSessionRoutes({
        service: deps.ownParentSession,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.ownRegularSession)
    app.use(
      ownRegularSessionRoutes({
        service: deps.ownRegularSession,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.ownedLearningProfile)
    app.use(
      ownedLearningProfileRoutes({
        reader: deps.ownedLearningProfile,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.staffLearningPreview)
    app.use(
      staffLearningPreviewRoutes({
        service: deps.staffLearningPreview,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.staffConversationAuthority)
    app.use(
      staffConversationAuthorityRoutes({
        service: deps.staffConversationAuthority,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.learnerStorage)
    app.use(
      learnerStorageRoutes({
        service: deps.learnerStorage,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.schoolLearningScope)
    app.use(
      schoolLearningScopeRoutes({
        service: deps.schoolLearningScope,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.profileAffiliations)
    app.use(
      profileAffiliationsRoutes({
        service: deps.profileAffiliations,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.consentPolicies)
    app.use(
      consentPoliciesRoutes({
        service: deps.consentPolicies,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.consents)
    app.use(
      consentStateRoutes({
        service: deps.consents,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyShowcaseRosterV2)
    app.use(
      familyShowcaseRosterV2Routes({
        service: deps.familyShowcaseRosterV2,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.familyShowcaseRoster)
    app.use(
      familyShowcaseRosterRoutes({
        service: deps.familyShowcaseRoster,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  if (deps.readGuardianAuthorization)
    app.use(
      guardianAuthorizationRoutes({
        service: deps.readGuardianAuthorization,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
  return app
    .use(healthRoutes(deps.readiness))
    .use(deps.staffOperations ? staffRoutes(deps.staffOperations) : new Elysia())
    .use(
      authRoutes({
        trustProxy: deps.env.TRUST_PROXY,
        trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
        tokenIssuer: deps.tokenIssuer,
        register: deps.register,
        login: deps.login,
        refresh: deps.refresh,
        logout: deps.logout,
        getMe: deps.getMe,
        getOwnProfile: deps.getOwnProfile,
        forgotPassword: deps.forgotPassword,
        resetPassword: deps.resetPassword,
        requestOtp: deps.requestOtp,
        verifyOtp: deps.verifyOtp,
        resetPasswordWithOtp: deps.resetPasswordWithOtp,
        updateProfile: deps.updateProfile,
        changeMyPassword: deps.changeMyPassword,
      }),
    )
    .use(
      internalRoutes({
        // Lote 14: o mesmo serviço de criar perfil da área dos pais (teto, admissão, consentimento).
        createProfile: deps.profiles.createProfile,
        createPasswordToken: deps.createPasswordToken,
        inviteTokenTtlMinutes: deps.env.INVITE_TOKEN_TTL_MINUTES,
        ensureBuyer: deps.ensureBuyer,
        writeAuditLog: deps.writeAuditLog,
        users: deps.users,
        profiles: deps.profilesRepo,
        readProfileAgeBands: deps.readProfileAgeBands,
        ...(deps.familySelection ? { familySelection: deps.familySelection } : {}),
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    .use(
      impersonationRoutes({
        trustProxy: deps.env.TRUST_PROXY,
        trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
        exchange: deps.exchangeImpersonationToken,
        changeMode: deps.changeImpersonationMode,
      }),
    )
    .use(
      deps.supportChildView
        ? supportChildViewRoutes({
            service: deps.supportChildView,
            internalToken: deps.env.AUTH_INTERNAL_TOKEN,
            trustProxy: deps.env.TRUST_PROXY,
            trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          })
        : new Elysia(),
    )
    .use(
      deps.sessionStepUp
        ? sessionStepUpRoutes({
            service: deps.sessionStepUp,
            tokenIssuer: deps.tokenIssuer,
            trustProxy: deps.env.TRUST_PROXY,
            trustedProxyHops: deps.env.TRUSTED_PROXY_HOPS,
          })
        : new Elysia(),
    )
    .use(profilesRoutes(deps.profiles))
    .use(
      learnerProfileDetailsRoutes({
        service: deps.learnerProfileDetails,
        tokenIssuer: deps.tokenIssuer,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    .use(
      accessIdentityRoutes({
        service: deps.readAccessIdentity,
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
    .use(
      adminRoutes({
        listUsers: deps.listUsers,
        getUser: deps.getUser,
        createUser: deps.createUser,
        updateUser: deps.updateUser,
        deleteUser: deps.deleteUser,
        batchGetUsers: deps.batchGetUsers,
        batchGetProfiles: deps.batchGetProfiles,
        searchProfiles: deps.searchProfiles,
        resendInvite: deps.resendInvite,
        setUserPassword: deps.setUserPassword,
        readAuditLog: deps.readAuditLog,
        createImpersonationToken: deps.createImpersonationToken,
        listProfiles: deps.profiles.listProfiles,
        urls: { main: deps.env.COMMUNITY_URL, kids: deps.env.KIDS_COMMUNITY_URL },
        internalToken: deps.env.AUTH_INTERNAL_TOKEN,
      }),
    )
}
