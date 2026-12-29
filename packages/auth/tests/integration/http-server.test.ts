import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ConsentDecisionSchema,
  ParentConsentOverviewSchema,
  ParentConsentReviewSchema,
} from '@sistemazero/core/consents'
import {
  ParentProfileDetailsReceiptSchema,
  ParentProfileDetailsSchema,
  type VerifiedActor,
  VerifiedActorSchema,
} from '@sistemazero/core/family-identity'
import { ParentLearnerDirectoryPageSchema } from '@sistemazero/core/family-identity/parent-directory'
import { ForbiddenError } from '@sistemazero/core/http'
import { parseKidsSessionClaim, sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { decodeJwt } from 'jose'
import { z } from 'zod'
import { BatchGetProfilesService } from '../../src/application/admin/batch-get-profiles/batch-get-profiles.service'
import { BatchGetUsersService } from '../../src/application/admin/batch-get-users/batch-get-users.service'
import { CreateUserService } from '../../src/application/admin/create-user/create-user.service'
import { DeleteUserService } from '../../src/application/admin/delete-user/delete-user.service'
import { GetUserService } from '../../src/application/admin/get-user/get-user.service'
import { ListUsersService } from '../../src/application/admin/list-users/list-users.service'
import { ReadAuditLogService } from '../../src/application/admin/read-audit-log/read-audit-log.service'
import { ResendInviteService } from '../../src/application/admin/resend-invite/resend-invite.service'
import { SearchProfilesService } from '../../src/application/admin/search-profiles/search-profiles.service'
import { SetUserPasswordService } from '../../src/application/admin/set-password/set-user-password.service'
import { UpdateUserService } from '../../src/application/admin/update-user/update-user.service'
import { AssuranceService } from '../../src/application/assurance/assurance.service'
import { ConsentService } from '../../src/application/consents/consent.service'
import { EnsureBuyerService } from '../../src/application/ensure-buyer/ensure-buyer.service'
import { FamilyMembershipService } from '../../src/application/family/family-membership.service'
import { GetMeService } from '../../src/application/get-me/get-me.service'
import { GetOwnProfileService } from '../../src/application/get-me/get-own-profile.service'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { GuardianshipPolicyService } from '../../src/application/guardians/guardianship-policy.service'
import { ParentLearnerDirectoryService } from '../../src/application/guardians/parent-learner-directory.service'
import { ParentProfileDetailsService } from '../../src/application/guardians/parent-profile-details.service'
import { ChangeImpersonationModeService } from '../../src/application/impersonation/change-impersonation-mode.service'
import { CreateImpersonationTokenService } from '../../src/application/impersonation/create-impersonation-token.service'
import { ExchangeImpersonationTokenService } from '../../src/application/impersonation/exchange-impersonation-token.service'
import { ImpersonationSessionValidator } from '../../src/application/impersonation/impersonation-session-validator'
import { AdultRemovalCaseService } from '../../src/application/internal/adult-removal-case.service'
import { AdultRemovalOperationService } from '../../src/application/internal/adult-removal-operation.service'
import { ReadAccessIdentityService } from '../../src/application/internal/read-access-identity.service'
import { ReadAdultRemovalPreflightService } from '../../src/application/internal/read-adult-removal-preflight.service'
import { ReadAdultRemovalPurposeService } from '../../src/application/internal/read-adult-removal-purpose.service'
import { ReadAdultRemovalRecoveryService } from '../../src/application/internal/read-adult-removal-recovery.service'
import { ReadConversationDeliveryLifecycleService } from '../../src/application/internal/read-conversation-delivery-lifecycle.service'
import { ReadLearnerCertificateIdentityService } from '../../src/application/internal/read-learner-certificate-identity.service'
import { ReadLearnerLegacyAccessOriginService } from '../../src/application/internal/read-learner-legacy-access-origin.service'
import { ReadOwnParentSessionService } from '../../src/application/internal/read-own-parent-session.service'
import { ReadOwnRegularSessionService } from '../../src/application/internal/read-own-regular-session.service'
import { ReadPensaParticipantFactsService } from '../../src/application/internal/read-pensa-participant-facts.service'
import { ReadProfileAgeBandsService } from '../../src/application/internal/read-profile-age-bands.service'
import { ReadStaffRecipientDirectoryService } from '../../src/application/internal/read-staff-recipient-directory.service'
import { WriteAuditLogService } from '../../src/application/internal/write-audit-log/write-audit-log.service'
import { LoginService } from '../../src/application/login/login.service'
import { LogoutService } from '../../src/application/logout/logout.service'
import { ChangeMyPasswordService } from '../../src/application/me/change-password.service'
import { UpdateProfileService } from '../../src/application/me/update-profile.service'
import { RequestOtpService } from '../../src/application/otp/request-otp.service'
import { ResetPasswordWithOtpService } from '../../src/application/otp/reset-password-otp.service'
import { VerifyOtpService } from '../../src/application/otp/verify-otp.service'
import { CreatePasswordTokenService } from '../../src/application/password-reset/create-password-token.service'
import { ForgotPasswordService } from '../../src/application/password-reset/forgot-password.service'
import { ResetPasswordService } from '../../src/application/password-reset/reset-password.service'
import { ArchiveProfileService } from '../../src/application/profiles/archive-profile.service'
import { CreateProfileService } from '../../src/application/profiles/create-profile.service'
import { ExitProfileSessionService } from '../../src/application/profiles/exit-profile-session.service'
import { FamilyProfileCreationService } from '../../src/application/profiles/family-profile-creation.service'
import { GetPublicProfileService } from '../../src/application/profiles/get-public-profile.service'
import { LearnerProfileDetailsService } from '../../src/application/profiles/learner-profile-details.service'
import { ListProfilesService } from '../../src/application/profiles/list-profiles.service'
import { ListSiblingsService } from '../../src/application/profiles/list-siblings.service'
import { ProfileAdmissionService } from '../../src/application/profiles/profile-admission.service'
import { SelectProfileService } from '../../src/application/profiles/select-profile.service'
import { UpdateProfileDetailsService } from '../../src/application/profiles/update-profile.service'
import { RefreshService } from '../../src/application/refresh/refresh.service'
import { RegisterService } from '../../src/application/register/register.service'
import { SessionStepUpService } from '../../src/application/session/session-step-up.service'
import { SupportChildViewService } from '../../src/application/support-child-view/support-child-view.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import type { AccessIdentityRepository } from '../../src/domain/ports/access-identity-repository.port'
import type { FamilyRepository } from '../../src/domain/ports/family-repository.port'
import { ConversationDeliveryLifecycleUnavailableError } from '../../src/domain/profile/conversation-delivery-lifecycle.errors'
import { PensaParticipantFactsUnavailableError } from '../../src/domain/profile/pensa-participant-facts.errors'
import { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'
import { StudyAccessRequiredError } from '../../src/domain/study-access/errors'
import { AdultRemovalCaseUnavailableError } from '../../src/domain/user/adult-removal-case.errors'
import { AdultRemovalPreflightUnavailableError } from '../../src/domain/user/adult-removal-preflight.errors'
import { AdultRemovalPurposeUnavailableError } from '../../src/domain/user/adult-removal-purpose.errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import type { UserRole } from '../../src/domain/user/user.role'
import type { UserStatus } from '../../src/domain/user/user.status'
import { Email } from '../../src/domain/value-objects/email'
import type { Env } from '../../src/infrastructure/config/env'
import type { JoseTokenIssuerOptions } from '../../src/infrastructure/security/jose-token-issuer'
import { createServer, type HttpDeps } from '../../src/interfaces/http/server'
import {
  FakeMessagingClient,
  FakeProfileAllowanceGateway,
  FakeProfileJourneyGateway,
  fakeHasher,
  InMemoryAuditLogRepository,
  InMemoryImpersonationTokenRepository,
  InMemoryOtpCodeRepository,
  InMemoryPasswordResetTokenRepository,
  InMemoryProfileRepository,
  InMemoryRefreshTokenRepository,
  InMemoryRegularSessionStepUpRepository,
  InMemoryUserRepository,
  silentLogger,
} from '../fakes/in-memory'
import { testTokenIssuer } from '../helpers'

const COMMUNITY_URL = 'http://localhost:3007'
const KIDS_COMMUNITY_URL = 'http://localhost:3008'
const INTERNAL_TOKEN = 'internal-token-de-teste'

const unexpectedFamilyHttpCall = async () => {
  throw new Error('Operação familiar fora do recorte HTTP.')
}
function familyHttpManagement(
  resolveParentSessionActor: FamilyRepository['resolveParentSessionActor'] = unexpectedFamilyHttpCall,
) {
  return {
    guardians: new GuardianService(
      {
        readManagement: unexpectedFamilyHttpCall,
        resolveParentSessionActor,
        listGuardedProfiles: unexpectedFamilyHttpCall,
        createForPrincipal: unexpectedFamilyHttpCall,
        prepareInitialForPrincipal: unexpectedFamilyHttpCall,
        listForUser: unexpectedFamilyHttpCall,
        authorizeMember: unexpectedFamilyHttpCall,
        authorizeGuardian: unexpectedFamilyHttpCall,
        preserveLegacyOwner: unexpectedFamilyHttpCall,
        revokeCompanion: unexpectedFamilyHttpCall,
        updateCompanionPermissions: unexpectedFamilyHttpCall,
      },
      () => new Date(),
    ),
    invitations: new GuardianInvitationService(
      {
        preview: unexpectedFamilyHttpCall,
        issue: unexpectedFamilyHttpCall,
        issueGroup: unexpectedFamilyHttpCall,
        withdraw: unexpectedFamilyHttpCall,
        accept: unexpectedFamilyHttpCall,
      },
      () => new Date(),
      randomUUID,
    ),
  }
}

function buildApp(
  opts: {
    otpCooldownSeconds?: number
    resetCooldownSeconds?: number
    ready?: boolean
    journeyReady?: boolean
    staffRecipientDirectory?: ReadStaffRecipientDirectoryService
    conversationDeliveryLifecycle?: ReadConversationDeliveryLifecycleService
    adultRemovalPreflight?: ReadAdultRemovalPreflightService
    adultRemovalPurpose?: ReadAdultRemovalPurposeService
    adultRemovalCases?: AdultRemovalCaseService
    adultRemovalOperations?: AdultRemovalOperationService
    familyManagement?: HttpDeps['familyManagement']
    familySelection?: HttpDeps['familySelection']
    familyProfiles?: HttpDeps['familyProfiles']
    consents?: HttpDeps['consents']
    parentProfileDetails?: HttpDeps['parentProfileDetails']
    parentLearnerDirectory?: HttpDeps['parentLearnerDirectory']
    adultRemovalFinalizations?: { read(id: string): Promise<null> }
    adultRemovalExecutionState?: HttpDeps['adultRemovalExecutionState']
    ownRegularSession?: HttpDeps['ownRegularSession']
    ownParentSession?: HttpDeps['ownParentSession']
    learnerCertificateIdentity?: HttpDeps['learnerCertificateIdentity']
    learnerLegacyAccessOrigin?: HttpDeps['learnerLegacyAccessOrigin']
    pensaParticipantFacts?: HttpDeps['pensaParticipantFacts']
    adultRemovalRecovery?: HttpDeps['adultRemovalRecovery']
    supportChildView?: HttpDeps['supportChildView']
    /** A conferência da sessão Kids (no Auth real, o banco). Sem ela, todo token Kids cai. */
    validateKidsSession?: JoseTokenIssuerOptions['validateKidsSession']
  } = {},
) {
  // Cooldowns DESLIGADOS por default: os fluxos da suíte fazem pedidos em rajada
  // (ex.: dois forgot-password seguidos). Os testes de cooldown ligam via opts.
  const otpCooldownSeconds = opts.otpCooldownSeconds ?? 0
  const resetCooldownSeconds = opts.resetCooldownSeconds ?? 0
  const users = new InMemoryUserRepository()
  // A autorização por ação é provada com o repository SQL na suíte familiar.
  const accessIdentityRepository: AccessIdentityRepository = {
    async scope() {
      throw new Error('Use tests/db/family-identity.test.ts para a identidade atual.')
    },
  }
  const impersonationSessions = new ImpersonationSessionValidator(users)
  const refreshTokens = new InMemoryRefreshTokenRepository()
  const resetTokens = new InMemoryPasswordResetTokenRepository()
  const otpCodes = new InMemoryOtpCodeRepository()
  const messaging = new FakeMessagingClient()
  const tokenIssuer = testTokenIssuer(900, { validateKidsSession: opts.validateKidsSession })
  const authTokens = new AuthTokenService(tokenIssuer, refreshTokens, {
    refreshTtlDays: 30,
    impersonationRefreshTtlSeconds: 7200,
  })

  const register = new RegisterService(
    users,
    fakeHasher,
    authTokens,
    { passwordMinLength: 10 },
    silentLogger,
  )
  const login = new LoginService(users, fakeHasher, authTokens, {})
  // O repositório de contas alimenta o LEFT JOIN da busca unificada de perfis.
  const profilesRepo = new InMemoryProfileRepository(users)
  const refresh = new RefreshService(
    users,
    refreshTokens,
    authTokens,
    profilesRepo,
    impersonationSessions,
    silentLogger,
  )
  const logout = new LogoutService(refreshTokens)
  const getMe = new GetMeService(users)
  const getOwnProfile = new GetOwnProfileService(
    profilesRepo,
    {
      // This in-memory fixture covers legacy profile sessions; delegated Kids sessions use real SQL.
      validateSession: async () => false,
    },
    {
      current: async () => {
        throw new Error('Sessão sem perfil de estudo')
      },
    },
  )
  const createPasswordToken = new CreatePasswordTokenService(users, resetTokens, {
    ttlMinutes: 60,
  })
  const ensureBuyer = new EnsureBuyerService(
    users,
    fakeHasher,
    { passwordMinLength: 10 },
    silentLogger,
  )
  const requestOtp = new RequestOtpService(
    users,
    otpCodes,
    messaging,
    { ttlMinutes: 10, cooldownSeconds: otpCooldownSeconds },
    silentLogger,
  )
  const verifyOtp = new VerifyOtpService(users, otpCodes, authTokens, { maxAttempts: 5 })
  const resetPasswordWithOtp = new ResetPasswordWithOtpService(
    users,
    otpCodes,
    refreshTokens,
    fakeHasher,
    { passwordMinLength: 10, maxAttempts: 5 },
  )
  const forgotPassword = new ForgotPasswordService(
    createPasswordToken,
    messaging,
    {
      urls: { main: COMMUNITY_URL, kids: KIDS_COMMUNITY_URL },
      cooldownSeconds: resetCooldownSeconds,
    },
    silentLogger,
  )
  const resetPassword = new ResetPasswordService(users, resetTokens, refreshTokens, fakeHasher, {
    passwordMinLength: 10,
  })
  const updateProfile = new UpdateProfileService(users)
  const changeMyPassword = new ChangeMyPasswordService(users, refreshTokens, fakeHasher, {
    passwordMinLength: 10,
  })
  const listUsers = new ListUsersService(users)
  const getUser = new GetUserService(users)
  const createUser = new CreateUserService(
    users,
    fakeHasher,
    createPasswordToken,
    messaging,
    { urls: { main: COMMUNITY_URL, kids: KIDS_COMMUNITY_URL }, inviteTokenTtlMinutes: 20160 },
    silentLogger,
  )
  const resendInvite = new ResendInviteService(
    users,
    createPasswordToken,
    messaging,
    { urls: { main: COMMUNITY_URL, kids: KIDS_COMMUNITY_URL }, inviteTokenTtlMinutes: 20160 },
    silentLogger,
  )
  const setUserPassword = new SetUserPasswordService(
    users,
    refreshTokens,
    fakeHasher,
    { passwordMinLength: 10 },
    silentLogger,
  )
  const updateUser = new UpdateUserService(users, refreshTokens, silentLogger)
  const deleteUser = new DeleteUserService(users, silentLogger)
  const batchGetUsers = new BatchGetUsersService(users)
  const batchGetProfiles = new BatchGetProfilesService(profilesRepo)
  const searchProfiles = new SearchProfilesService(profilesRepo)
  const auditLogs = new InMemoryAuditLogRepository()
  const writeAuditLog = new WriteAuditLogService(auditLogs)
  const readAuditLog = new ReadAuditLogService(auditLogs)
  const impersonationTokens = new InMemoryImpersonationTokenRepository()
  const createImpersonationToken = new CreateImpersonationTokenService(
    users,
    impersonationTokens,
    { ttlSeconds: 60 },
    silentLogger,
  )
  const exchangeImpersonationToken = new ExchangeImpersonationTokenService(
    users,
    impersonationTokens,
    authTokens,
    impersonationSessions,
    silentLogger,
  )
  const allowance = new FakeProfileAllowanceGateway()
  const journeyGateway = new FakeProfileJourneyGateway()
  journeyGateway.result = opts.journeyReady === false ? 'not_ready' : 'admitted'
  let profileSeq = 0
  const listProfiles = new ListProfilesService(profilesRepo)
  const createProfile = new CreateProfileService(
    profilesRepo,
    allowance,
    () => `00000000-0000-4000-8000-${String(++profileSeq).padStart(12, '0')}`,
    () => new Date(),
    new ProfileAdmissionService(profilesRepo, journeyGateway, () => new Date(), silentLogger),
  )
  const updateProfileDetails = new UpdateProfileDetailsService(profilesRepo, () => new Date())
  const archiveProfile = new ArchiveProfileService(profilesRepo, () => new Date())
  const selectProfile = new SelectProfileService(
    profilesRepo,
    users,
    authTokens,
    impersonationSessions,
    refreshTokens,
  )
  const exitProfileSession = new ExitProfileSessionService(
    users,
    fakeHasher,
    authTokens,
    impersonationSessions,
    refreshTokens,
  )
  const getPublicProfile = new GetPublicProfileService(profilesRepo)
  const changeImpersonationMode = new ChangeImpersonationModeService(
    users,
    refreshTokens,
    profilesRepo,
    authTokens,
    impersonationSessions,
    silentLogger,
  )

  const env = {
    MAX_REQUEST_BODY_BYTES: 16 * 1024,
    NODE_ENV: 'test',
    TRUST_PROXY: false,
    TRUSTED_PROXY_HOPS: 1,
    AUTH_INTERNAL_TOKEN: INTERNAL_TOKEN,
    COMMUNITY_URL,
    KIDS_COMMUNITY_URL,
  } as unknown as Env

  const unexpectedAssuranceCall = async () => {
    throw new Error(
      'A prova positiva de aferição usa serviços e PostgreSQL reais em tests/db/assurance-policy.test.ts.',
    )
  }
  const app = createServer({
    staffRecipientDirectory: opts.staffRecipientDirectory,
    ownRegularSession: opts.ownRegularSession,
    ownParentSession: opts.ownParentSession,
    learnerCertificateIdentity: opts.learnerCertificateIdentity,
    learnerLegacyAccessOrigin: opts.learnerLegacyAccessOrigin,
    pensaParticipantFacts: opts.pensaParticipantFacts,
    conversationDeliveryLifecycle: opts.conversationDeliveryLifecycle,
    adultRemovalPreflight: opts.adultRemovalPreflight,
    adultRemovalPurpose: opts.adultRemovalPurpose,
    adultRemovalCases: opts.adultRemovalCases,
    adultRemovalOperations: opts.adultRemovalOperations,
    familyManagement: opts.familyManagement,
    ...(opts.familySelection ? { familySelection: opts.familySelection } : {}),
    familyProfiles: opts.familyProfiles,
    consents: opts.consents,
    parentProfileDetails: opts.parentProfileDetails,
    parentLearnerDirectory: opts.parentLearnerDirectory,
    adultRemovalFinalizations: opts.adultRemovalFinalizations as never,
    adultRemovalExecutionState: opts.adultRemovalExecutionState,
    adultRemovalRecovery: opts.adultRemovalRecovery,
    ...(opts.supportChildView ? { supportChildView: opts.supportChildView } : {}),
    guardianshipPolicies: new GuardianshipPolicyService({
      createDraft: unexpectedAssuranceCall,
      publish: unexpectedAssuranceCall,
      withdraw: unexpectedAssuranceCall,
      review: unexpectedAssuranceCall,
      list: unexpectedAssuranceCall,
      current: unexpectedAssuranceCall,
    }),
    assurance: new AssuranceService(
      {
        createDraft: unexpectedAssuranceCall,
        publish: unexpectedAssuranceCall,
        withdraw: unexpectedAssuranceCall,
        inspect: unexpectedAssuranceCall,
        review: unexpectedAssuranceCall,
        list: unexpectedAssuranceCall,
      },
      {
        recordReviewed: unexpectedAssuranceCall,
        reviewSubject: unexpectedAssuranceCall,
        revoke: unexpectedAssuranceCall,
        qualify: unexpectedAssuranceCall,
      },
    ),
    // Esta fixture geral não admite sessões de estudo. O caminho positivo usa JWT e PostgreSQL reais.
    learnerProfileDetails: new LearnerProfileDetailsService({
      async read() {
        throw new StudyAccessRequiredError()
      },
      async edit() {
        throw new StudyAccessRequiredError()
      },
    }),
    readAccessIdentity: new ReadAccessIdentityService(accessIdentityRepository, () => new Date()),
    env,
    logger: silentLogger,
    readiness: async () => {
      const ready = opts.ready ?? true
      return { ready, checks: { db: ready ? 'ok' : 'error' } }
    },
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
    sessionStepUp: new SessionStepUpService(
      users,
      fakeHasher,
      otpCodes,
      new InMemoryRegularSessionStepUpRepository(refreshTokens, users),
      authTokens,
      requestOtp,
      { otpMaxAttempts: 5 },
      silentLogger,
    ),
    users,
    profilesRepo,
    readProfileAgeBands: new ReadProfileAgeBandsService(profilesRepo),
    profiles: {
      listSiblings: new ListSiblingsService(profilesRepo),
      listProfiles,
      createProfile,
      updateProfile: updateProfileDetails,
      archiveProfile,
      selectProfile,
      exitProfileSession,
      getPublicProfile,
      trustProxy: false,
      trustedProxyHops: 1,
      internalToken: INTERNAL_TOKEN,
    },
  })
  return {
    app,
    users,
    profilesRepo,
    allowance,
    journeyGateway,
    refreshTokens,
    resetTokens,
    otpCodes,
    impersonationTokens,
    auditLogs,
    messaging,
    tokenIssuer,
    authTokens,
  }
}

const REGISTER_BODY = {
  email: 'Maria@Example.com',
  password: 'senha-super-secreta',
  firstName: 'Maria',
  lastName: 'Silva',
  phone: '+5511999998888',
  source: 'funnel',
}

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

function patch(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${path}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

interface Tokens {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
}
interface UserView {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  status: string
  phone?: string
  signupSource?: string
}

describe('Auth HTTP server', () => {
  test('autoedição de estudo está registrada e exige autenticação própria', async () => {
    const { app } = buildApp()
    const response = await app.handle(new Request('http://localhost/auth/kids/profile/details'))
    expect(response.status).toBe(401)
  })
  test('login com o antigo platform Kids abre a sessão regular, como nos outros produtos (corte da área dos pais)', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    for (const platform of ['kids', 'main']) {
      const response = await app.handle(
        post('/auth/login', {
          email: 'maria@example.com',
          password: REGISTER_BODY.password,
          platform,
        }),
      )
      expect(response.status).toBe(200)
      const body = (await response.json()) as { tokens: Tokens }
      const claims = decodeJwt(body.tokens.accessToken)
      expect(claims.kids).toBeUndefined()
      expect(typeof claims.sid).toBe('string')
      expect(claims.pfl).toBeUndefined()
    }
  })
  test('GET /health → 200', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/health'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ status: 'ok', service: 'auth' })
  })

  test('escopo interno por ação está registrado e não abre sem token S2S', async () => {
    const { app } = buildApp()
    const id = '00000000-0000-4000-8000-000000000001'
    const response = await app.handle(
      post('/auth/internal/access-identity', {
        profileId: id,
        action: 'read',
        actor: {
          actorId: id,
          sessionId: id,
          familyId: null,
          kind: 'adult',
          effectiveProfileId: null,
          supportCaseId: null,
          authorizationVersion: 1,
        },
      }),
    )
    expect(response.status).toBe(401)
  })

  test('POST /auth/register cria usuário e retorna tokens (sem passwordHash) → 201', async () => {
    const { app } = buildApp()
    const res = await app.handle(post('/auth/register', REGISTER_BODY))
    expect(res.status).toBe(201)
    const json = (await res.json()) as { user: UserView; tokens: Tokens }
    // E-mail normalizado, papel/status padrão, opcionais preservados.
    expect(json.user.email).toBe('maria@example.com')
    expect(json.user.role).toBe('customer')
    expect(json.user.status).toBe('active')
    expect(json.user.phone).toBe('+5511999998888')
    expect(json.user.signupSource).toBe('funnel')
    expect((json.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined()
    expect(json.tokens.accessToken).toBeTruthy()
    expect(json.tokens.refreshToken).toBeTruthy()
    expect(json.tokens.tokenType).toBe('Bearer')
  })

  test('POST /auth/register com o antigo platform Kids abre a sessão regular, sem contexto Kids nem perfil', async () => {
    const { app, refreshTokens, profilesRepo } = buildApp(),
      response = await app.handle(post('/auth/register', { ...REGISTER_BODY, platform: 'kids' }))
    expect(response.status).toBe(201)
    const data = z
        .object({
          user: z.object({ id: z.string() }),
          tokens: z.object({ accessToken: z.string(), refreshToken: z.string() }),
        })
        .parse(await response.json()),
      claims = decodeJwt(data.tokens.accessToken),
      kids = parseKidsSessionClaim(claims.kids),
      refresh = await refreshTokens.findByHash(sha256Hex(data.tokens.refreshToken))
    // Corte da área dos pais do Kids (fase 2): não há mais sessão adulta do Kids.
    expect(kids).toBeNull()
    expect(claims?.kids).toBeUndefined()
    expect(typeof claims?.sid).toBe('string')
    expect(claims?.pfl).toBeUndefined()
    expect(claims?.act).toBeUndefined()
    expect(refresh?.kidsContext ?? null).toBeNull()
    expect(refresh?.activeProfileId).toBeNull()
    expect(await profilesRepo.listLegacyForSession(data.user.id, true)).toEqual([])
  })

  test('POST /auth/register com senha curta → 400', async () => {
    const { app } = buildApp()
    const res = await app.handle(post('/auth/register', { ...REGISTER_BODY, password: 'curta' }))
    expect(res.status).toBe(400)
  })

  test('POST /auth/register com e-mail duplicado → 409', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const res = await app.handle(post('/auth/register', REGISTER_BODY))
    expect(res.status).toBe(409)
  })

  test('POST /auth/register com e-mail inválido → 400', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      post('/auth/register', { ...REGISTER_BODY, email: 'nao-eh-email' }),
    )
    expect(res.status).toBe(400)
  })

  test('POST /auth/login com credenciais válidas → 200 + tokens', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const res = await app.handle(
      post('/auth/login', { email: 'maria@example.com', password: 'senha-super-secreta' }),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { user: UserView; tokens: Tokens }
    expect(json.user.email).toBe('maria@example.com')
    expect(json.tokens.accessToken).toBeTruthy()
  })

  test('POST /auth/login com senha errada → 401', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const res = await app.handle(
      post('/auth/login', { email: 'maria@example.com', password: 'senha-errada-123' }),
    )
    expect(res.status).toBe(401)
  })

  test('POST /auth/login com e-mail inexistente → 401', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      post('/auth/login', { email: 'ninguem@example.com', password: 'qualquer-coisa-123' }),
    )
    expect(res.status).toBe(401)
  })

  test('POST /auth/login com conta suspensa → 403', async () => {
    const { app, users } = buildApp()
    const now = new Date()
    users.seed(
      UserAggregate.restore({
        id: crypto.randomUUID(),
        version: 0,
        email: Email.create('sus@example.com').value,
        passwordHash: 'hashed:senha-super-secreta',
        firstName: 'Sus',
        lastName: 'Pended',
        passwordSetAt: null,
        role: 'customer',
        status: 'suspended',
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      }),
    )
    const res = await app.handle(
      post('/auth/login', { email: 'sus@example.com', password: 'senha-super-secreta' }),
    )
    expect(res.status).toBe(403)
  })

  test('POST /auth/refresh rotaciona e detecta reuso (revoga família) → 401', async () => {
    const { app } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    const r1 = reg.tokens.refreshToken

    // 1ª rotação: R1 → R2 (200).
    const rot = await app.handle(post('/auth/refresh', { refreshToken: r1 }))
    expect(rot.status).toBe(200)
    const { tokens: t2 } = (await rot.json()) as { tokens: Tokens }
    expect(t2.refreshToken).toBeTruthy()
    expect(t2.refreshToken).not.toBe(r1)

    // Reapresentar R1 (já rotacionado) → 401 + revoga a família.
    const reuse = await app.handle(post('/auth/refresh', { refreshToken: r1 }))
    expect(reuse.status).toBe(401)

    // R2 também cai (família revogada por detecção de reuso) → 401.
    const r2Reuse = await app.handle(post('/auth/refresh', { refreshToken: t2.refreshToken }))
    expect(r2Reuse.status).toBe(401)
  })

  test('POST /auth/logout revoga o refresh (refresh subsequente → 401)', async () => {
    const { app } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    const logout = await app.handle(post('/auth/logout', { refreshToken: reg.tokens.refreshToken }))
    expect(logout.status).toBe(200)
    const after = await app.handle(post('/auth/refresh', { refreshToken: reg.tokens.refreshToken }))
    expect(after.status).toBe(401)
  })

  test('POST /auth/logout allSessions revoga TODOS os dispositivos (famílias)', async () => {
    const { app } = buildApp()
    // Dispositivo A: registro (1ª família). Dispositivo B: login (2ª família).
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    const loginRes = await app.handle(
      post('/auth/login', { email: REGISTER_BODY.email, password: REGISTER_BODY.password }),
    )
    expect(loginRes.status).toBe(200)
    const { tokens: deviceB } = (await loginRes.json()) as { tokens: Tokens }

    // Logout "todas as sessões" pelo dispositivo A → o refresh do B também cai.
    const logout = await app.handle(
      post('/auth/logout', { refreshToken: reg.tokens.refreshToken, allSessions: true }),
    )
    expect(logout.status).toBe(200)
    expect(
      (await app.handle(post('/auth/refresh', { refreshToken: deviceB.refreshToken }))).status,
    ).toBe(401)
  })

  test('GET /auth/me com access token → 200 (contrato do usuário)', async () => {
    const { app } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    const res = await app.handle(
      new Request('http://localhost/auth/me', {
        headers: { authorization: `Bearer ${reg.tokens.accessToken}` },
      }),
    )
    expect(res.status).toBe(200)
    const { user } = (await res.json()) as { user: UserView }
    expect(user.email).toBe('maria@example.com')
    expect(user.role).toBe('customer')
    expect(user.status).toBe('active')
  })

  test('GET /auth/me sem token → 401; token inválido → 401', async () => {
    const { app } = buildApp()
    expect((await app.handle(new Request('http://localhost/auth/me'))).status).toBe(401)
    const bad = await app.handle(
      new Request('http://localhost/auth/me', { headers: { authorization: 'Bearer not.a.jwt' } }),
    )
    expect(bad.status).toBe(401)
  })

  test('GET /auth/me com token válido mas usuário removido → 401 (contrato null)', async () => {
    const { app, users } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    users.byId.clear() // usuário some
    const res = await app.handle(
      new Request('http://localhost/auth/me', {
        headers: { authorization: `Bearer ${reg.tokens.accessToken}` },
      }),
    )
    expect(res.status).toBe(401)
  })

  test('a sessão do crachá da escola nunca lê nem escreve a conta, nem com o id igual ao da conta', async () => {
    // A sessão do crachá está aberta e válida (a equipe da escola consegue uma de verdade).
    const { app, tokenIssuer } = buildApp({ validateKidsSession: async () => true })
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      user: { id: string }
      tokens: Tokens
    }
    // O perfil-padrão antigo tem o id da conta (`profiles.id = users.id`) e pode ser ligado à
    // escola pelo bilhete. O token do crachá dele tem `sub` = esse id, sem `pfl`.
    const school = await tokenIssuer.issueSchoolAccessToken({
      profileId: reg.user.id,
      kids: {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
      expiresInSeconds: 600,
    })
    const bearer = { authorization: `Bearer ${school.token}` }
    const errorCode = async (res: Response) =>
      ((await res.json()) as { error?: { code?: string } }).error?.code
    const me = await app.handle(new Request('http://localhost/auth/me', { headers: bearer }))
    expect(me.status).toBe(403)
    const body = (await me.json()) as Record<string, unknown>
    expect('user' in body).toBe(false)
    expect('profile' in body).toBe(false)
    expect(JSON.stringify(body).includes('maria@example.com')).toBe(false)
    expect((body.error as { code?: string } | undefined)?.code).toBe('KIDS_CONTEXT_FORBIDDEN')

    // Direto no Auth, sem a borda: as escritas da conta também recusam.
    const edit = await app.handle(patch('/auth/me', { firstName: 'Escola' }, bearer))
    expect(edit.status).toBe(403)
    expect(await errorCode(edit)).toBe('KIDS_CONTEXT_FORBIDDEN')
    const password = await app.handle(
      post(
        '/auth/me/password',
        { currentPassword: REGISTER_BODY.password, newPassword: 'outraSenhaForte10' },
        bearer,
      ),
    )
    expect(password.status).toBe(403)
    expect(await errorCode(password)).toBe('KIDS_CONTEXT_FORBIDDEN')
    const stepUp = await app.handle(
      post('/auth/session/step-up', { password: REGISTER_BODY.password }, bearer),
    )
    expect(stepUp.status).toBe(403)
    const after = (await (
      await app.handle(
        new Request('http://localhost/auth/me', {
          headers: { authorization: `Bearer ${reg.tokens.accessToken}` },
        }),
      )
    ).json()) as { user: UserView }
    expect(after.user.firstName).toBe('Maria')
    expect(
      (
        await app.handle(
          post('/auth/login', { email: REGISTER_BODY.email, password: REGISTER_BODY.password }),
        )
      ).status,
    ).toBe(200)
  })

  // Corte da área dos pais, fase 2 (1865fec6a7): o login com `platform: 'kids'` abre a sessão
  // regular (sem a claim `kids`); o responsável continua lendo a própria conta, e só o crachá da
  // escola é recusado no /auth/me.
  test('o responsável que entra pelo Kids recebe a sessão regular e lê a própria conta no /auth/me', async () => {
    const { app } = buildApp({ validateKidsSession: async () => true })
    await app.handle(post('/auth/register', REGISTER_BODY))
    const login = await app.handle(
      post('/auth/login', {
        email: REGISTER_BODY.email,
        password: REGISTER_BODY.password,
        platform: 'kids',
      }),
    )
    expect(login.status).toBe(200)
    const { tokens } = (await login.json()) as { tokens: Tokens }
    expect(decodeJwt(tokens.accessToken).kids).toBeUndefined()
    const me = await app.handle(
      new Request('http://localhost/auth/me', {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      }),
    )
    expect(me.status).toBe(200)
    const { user } = (await me.json()) as { user: UserView }
    expect(user.email).toBe('maria@example.com')
  })

  test('GET /auth/.well-known/jwks.json → 200 (HS256 = sem chaves)', async () => {
    const { app } = buildApp()
    const res = await app.handle(new Request('http://localhost/auth/.well-known/jwks.json'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ keys: [] })
  })
})

describe('Password reset + perfil self-service', () => {
  /** Extrai o token cru do link enviado no e-mail (fake messaging). */
  function tokenFromEmail(messaging: FakeMessagingClient): string {
    const link = messaging.sent.at(-1)?.variables.link ?? ''
    return new URL(link).searchParams.get('token') ?? ''
  }

  test('forgot-password com conta ativa → 200 + e-mail com link do community', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const res = await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    expect(res.status).toBe(200)
    expect(messaging.sent).toHaveLength(1)
    const sent = messaging.sent[0]
    expect(sent?.templateKey).toBe('password-reset')
    expect(sent?.recipient.email).toBe('maria@example.com')
    expect(sent?.variables.link).toStartWith(`${COMMUNITY_URL}/redefinir-senha?token=`)
  })

  test('forgot-password com platform=kids → link com a base kids', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const res = await app.handle(
      post('/auth/forgot-password', { email: 'maria@example.com', platform: 'kids' }),
    )
    expect(res.status).toBe(200)
    expect(messaging.sent[0]?.variables.link).toStartWith(
      `${KIDS_COMMUNITY_URL}/redefinir-senha?token=`,
    )
  })

  test('forgot-password com platform inválida → 400 na borda', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      post('/auth/forgot-password', { email: 'maria@example.com', platform: 'teen' }),
    )
    expect(res.status).toBe(400)
  })

  test('forgot-password com e-mail inexistente → 200 SEM envio (anti-enumeração)', async () => {
    const { app, messaging } = buildApp()
    const res = await app.handle(post('/auth/forgot-password', { email: 'ghost@example.com' }))
    expect(res.status).toBe(200)
    expect(messaging.sent).toHaveLength(0)
  })

  test('forgot-password com messaging fora do ar → 200 mesmo assim (best-effort)', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    messaging.failNext = true
    const res = await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    expect(res.status).toBe(200)
  })

  test('reset-password troca a senha, revoga sessões e consome o token', async () => {
    const { app, messaging } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    const token = tokenFromEmail(messaging)
    expect(token.length).toBeGreaterThan(10)

    const res = await app.handle(
      post('/auth/reset-password', { token, newPassword: 'nova-senha-super-secreta' }),
    )
    expect(res.status).toBe(200)

    // Senha antiga não vale mais; a nova vale.
    const oldLogin = await app.handle(
      post('/auth/login', { email: 'maria@example.com', password: 'senha-super-secreta' }),
    )
    expect(oldLogin.status).toBe(401)
    const newLogin = await app.handle(
      post('/auth/login', { email: 'maria@example.com', password: 'nova-senha-super-secreta' }),
    )
    expect(newLogin.status).toBe(200)

    // Sessões antigas revogadas (refresh emitido no registro não renova mais).
    const refresh = await app.handle(
      post('/auth/refresh', { refreshToken: reg.tokens.refreshToken }),
    )
    expect(refresh.status).toBe(401)

    // Token é single-use.
    const reuse = await app.handle(
      post('/auth/reset-password', { token, newPassword: 'outra-senha-super-secreta' }),
    )
    expect(reuse.status).toBe(401)
  })

  test('reset-password concorrente com o mesmo token → só uma troca é aceita', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    const token = tokenFromEmail(messaging)

    const responses = await Promise.all([
      app.handle(post('/auth/reset-password', { token, newPassword: 'nova-senha-race-a-123' })),
      app.handle(post('/auth/reset-password', { token, newPassword: 'nova-senha-race-b-123' })),
    ])

    expect(responses.map((res) => res.status).sort((a, b) => a - b)).toEqual([200, 401])

    const loginStatuses = await Promise.all(
      ['nova-senha-race-a-123', 'nova-senha-race-b-123'].map(async (password) => {
        const res = await app.handle(post('/auth/login', { email: 'maria@example.com', password }))
        return res.status
      }),
    )
    expect(loginStatuses.filter((status) => status === 200)).toHaveLength(1)
    expect(loginStatuses.filter((status) => status === 401)).toHaveLength(1)
  })

  test('reset-password com token desconhecido → 401; senha curta → 400', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    expect(
      (
        await app.handle(
          post('/auth/reset-password', {
            token: 'token-inexistente-xyz',
            newPassword: 'nova-senha-super',
          }),
        )
      ).status,
    ).toBe(401)

    await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    const token = tokenFromEmail(messaging)
    expect(
      (await app.handle(post('/auth/reset-password', { token, newPassword: 'curta' }))).status,
    ).toBe(400)
  })

  test('reset-password com token expirado → 401', async () => {
    const { app, messaging, resetTokens } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    const token = tokenFromEmail(messaging)
    for (const record of resetTokens.byId.values()) record.expiresAt = new Date(Date.now() - 1000)
    const res = await app.handle(
      post('/auth/reset-password', { token, newPassword: 'nova-senha-super-secreta' }),
    )
    expect(res.status).toBe(401)
  })

  test('novo forgot-password invalida o token anterior (1 token vivo)', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    const first = tokenFromEmail(messaging)
    await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))
    const second = tokenFromEmail(messaging)
    expect(second).not.toBe(first)

    expect(
      (
        await app.handle(
          post('/auth/reset-password', { token: first, newPassword: 'nova-senha-super-secreta' }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await app.handle(
          post('/auth/reset-password', { token: second, newPassword: 'nova-senha-super-secreta' }),
        )
      ).status,
    ).toBe(200)
  })

  test('PATCH /auth/me edita nome/telefone (sem e-mail); sem Bearer → 401', async () => {
    const { app } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    expect(
      (
        await app.handle(
          new Request('http://localhost/auth/me', {
            method: 'PATCH',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ firstName: 'Hack' }),
          }),
        )
      ).status,
    ).toBe(401)

    const res = await app.handle(
      new Request('http://localhost/auth/me', {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${reg.tokens.accessToken}`,
        },
        body: JSON.stringify({ firstName: 'Mariana', phone: '+5511888887777' }),
      }),
    )
    expect(res.status).toBe(200)
    const { user } = (await res.json()) as { user: UserView }
    expect(user.firstName).toBe('Mariana')
    expect(user.phone).toBe('+5511888887777')
    // E-mail intocado (não é editável no self-service).
    expect(user.email).toBe('maria@example.com')
  })

  test('POST /auth/me/password exige a senha atual e revoga sessões', async () => {
    const { app } = buildApp()
    const reg = (await (await app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      tokens: Tokens
    }
    const auth = { authorization: `Bearer ${reg.tokens.accessToken}` }

    // Senha atual errada → 401.
    expect(
      (
        await app.handle(
          post(
            '/auth/me/password',
            { currentPassword: 'senha-errada-123', newPassword: 'nova-senha-super-secreta' },
            auth,
          ),
        )
      ).status,
    ).toBe(401)

    // Sucesso → sessões revogadas + login só com a nova.
    const res = await app.handle(
      post(
        '/auth/me/password',
        { currentPassword: 'senha-super-secreta', newPassword: 'nova-senha-super-secreta' },
        auth,
      ),
    )
    expect(res.status).toBe(200)
    expect(
      (await app.handle(post('/auth/refresh', { refreshToken: reg.tokens.refreshToken }))).status,
    ).toBe(401)
    expect(
      (
        await app.handle(
          post('/auth/login', { email: 'maria@example.com', password: 'nova-senha-super-secreta' }),
        )
      ).status,
    ).toBe(200)
  })

  test('quem entra só pelo código fica ATIVADO; a primeira senha nasce do código do e-mail', async () => {
    const { app, messaging } = buildApp()
    const comprador = (await (
      await app.handle(
        post('/auth/internal/ensure-buyer', REGISTER_BODY, { 'x-internal-token': INTERNAL_TOKEN }),
      )
    ).json()) as { userId: string }
    const ativado = async () => {
      const res = await app.handle(
        post(
          '/auth/internal/users/emails',
          { ids: [comprador.userId] },
          { 'x-internal-token': INTERNAL_TOKEN },
        ),
      )
      return ((await res.json()) as { users: { activated: boolean }[] }).users[0]?.activated
    }
    expect(await ativado()).toBe(false)
    const pedirCodigo = async (purpose: 'sign_in' | 'password_reset') => {
      await app.handle(post('/auth/otp/request', { email: 'maria@example.com', purpose }))
      return messaging.sent.filter((email) => email.templateKey === 'otp').at(-1)?.variables.codigo
    }
    const code = await pedirCodigo('sign_in')
    const verificado = await app.handle(
      post('/auth/otp/verify', { email: 'maria@example.com', code }),
    )
    expect(verificado.status).toBe(200)
    // Entrou pelo código, sem senha: a conta conta como ativada (o Desafio não pede senha).
    expect(await ativado()).toBe(true)
    const entrou = (await verificado.json()) as { tokens: Tokens }
    // Sem senha atual, a troca logada é recusada: a primeira senha prova o e-mail de novo.
    expect(
      (
        await app.handle(
          post(
            '/auth/me/password',
            { newPassword: 'minha-senha-nova-123' },
            { authorization: `Bearer ${entrou.tokens.accessToken}` },
          ),
        )
      ).status,
    ).toBe(400)
    const reset = await pedirCodigo('password_reset')
    expect(
      (
        await app.handle(
          post('/auth/password/reset-otp', {
            email: 'maria@example.com',
            code: reset,
            newPassword: 'minha-senha-nova-123',
          }),
        )
      ).status,
    ).toBe(200)
    const login = await app.handle(
      post('/auth/login', { email: 'maria@example.com', password: 'minha-senha-nova-123' }),
    )
    expect(((await login.json()) as { user: { passwordSet: boolean } }).user.passwordSet).toBe(true)
  })
  test('POST /auth/internal/password-tokens exige o token interno e emite token utilizável', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))

    // Sem/errado x-internal-token → 401.
    expect(
      (await app.handle(post('/auth/internal/password-tokens', { email: 'maria@example.com' })))
        .status,
    ).toBe(401)
    expect(
      (
        await app.handle(
          post(
            '/auth/internal/password-tokens',
            { email: 'maria@example.com' },
            { 'x-internal-token': 'token-errado' },
          ),
        )
      ).status,
    ).toBe(401)

    // E-mail inexistente → 404 (S2S).
    expect(
      (
        await app.handle(
          post(
            '/auth/internal/password-tokens',
            { email: 'ghost@example.com' },
            { 'x-internal-token': INTERNAL_TOKEN },
          ),
        )
      ).status,
    ).toBe(404)

    // Sucesso → 201 + token que redefine a senha (1º acesso pós-compra).
    const res = await app.handle(
      post(
        '/auth/internal/password-tokens',
        { email: 'maria@example.com' },
        { 'x-internal-token': INTERNAL_TOKEN },
      ),
    )
    expect(res.status).toBe(201)
    const { token, expiresAt } = (await res.json()) as { token: string; expiresAt: string }
    expect(token.length).toBeGreaterThan(10)
    expect(new Date(expiresAt).getTime()).toBeGreaterThan(Date.now())

    const reset = await app.handle(
      post('/auth/reset-password', { token, newPassword: 'senha-definida-no-1o-acesso' }),
    )
    expect(reset.status).toBe(200)
    expect(
      (
        await app.handle(
          post('/auth/login', {
            email: 'maria@example.com',
            password: 'senha-definida-no-1o-acesso',
          }),
        )
      ).status,
    ).toBe(200)
  })

  const ENSURE_BODY = {
    email: 'comprador@example.com',
    password: 'senha-dummy-do-funil-1234',
    firstName: 'Carlos',
    lastName: 'Lima',
    source: 'funnel',
  }

  test('POST /auth/internal/ensure-buyer exige o token interno', async () => {
    const { app } = buildApp()
    expect((await app.handle(post('/auth/internal/ensure-buyer', ENSURE_BODY))).status).toBe(401)
    expect(
      (
        await app.handle(
          post('/auth/internal/ensure-buyer', ENSURE_BODY, { 'x-internal-token': 'errado' }),
        )
      ).status,
    ).toBe(401)
  })

  test('POST /auth/internal/ensure-buyer cria (201) e é idempotente (200 com o MESMO userId)', async () => {
    const { app } = buildApp()

    // 1ª chamada: comprador novo → 201 + created:true + userId.
    const first = await app.handle(
      post('/auth/internal/ensure-buyer', ENSURE_BODY, { 'x-internal-token': INTERNAL_TOKEN }),
    )
    expect(first.status).toBe(201)
    const created = (await first.json()) as { userId: string; created: boolean }
    expect(created.created).toBe(true)
    expect(created.userId.length).toBeGreaterThan(0)

    // 2ª chamada (comprador RECORRENTE, mesmo e-mail) → 200 + created:false + MESMO userId.
    const second = await app.handle(
      post('/auth/internal/ensure-buyer', ENSURE_BODY, { 'x-internal-token': INTERNAL_TOKEN }),
    )
    expect(second.status).toBe(200)
    const reused = (await second.json()) as { userId: string; created: boolean }
    expect(reused.created).toBe(false)
    expect(reused.userId).toBe(created.userId)
  })

  test('ensure-buyer reaproveita um usuário pré-existente (e-mail já cadastrado via /auth/register)', async () => {
    const { app } = buildApp()
    const reg = await app.handle(post('/auth/register', REGISTER_BODY))
    const { user } = (await reg.json()) as { user: { id: string } }

    const res = await app.handle(
      post(
        '/auth/internal/ensure-buyer',
        { ...ENSURE_BODY, email: REGISTER_BODY.email },
        { 'x-internal-token': INTERNAL_TOKEN },
      ),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { userId: string; created: boolean }
    expect(body.created).toBe(false)
    expect(body.userId).toBe(user.id)
  })

  test('ensure-buyer faz backfill do telefone quando o usuário existia SEM telefone', async () => {
    const { app, users } = buildApp()
    // Conta pré-existente sem telefone (ex.: criada por convite do admin).
    const semTelefone = { ...REGISTER_BODY, phone: undefined }
    await app.handle(post('/auth/register', semTelefone))

    const res = await app.handle(
      post(
        '/auth/internal/ensure-buyer',
        { ...ENSURE_BODY, email: REGISTER_BODY.email, phone: '11999998888' },
        { 'x-internal-token': INTERNAL_TOKEN },
      ),
    )
    expect(res.status).toBe(200)
    const stored = await users.findByEmail(REGISTER_BODY.email)
    expect(stored?.phone).toBe('11999998888')
  })

  test('ensure-buyer NÃO sobrescreve telefone já cadastrado', async () => {
    const { app, users } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))

    const res = await app.handle(
      post(
        '/auth/internal/ensure-buyer',
        { ...ENSURE_BODY, email: REGISTER_BODY.email, phone: '11888887777' },
        { 'x-internal-token': INTERNAL_TOKEN },
      ),
    )
    expect(res.status).toBe(200)
    const stored = await users.findByEmail(REGISTER_BODY.email)
    expect(stored?.phone).toBe(REGISTER_BODY.phone)
  })
})

describe('Auth OTP (login passwordless + recuperação por código)', () => {
  type FakeMessaging = ReturnType<typeof buildApp>['messaging']
  type App = ReturnType<typeof buildApp>['app']

  /** Pede um OTP e extrai o código de 6 dígitos do envio capturado pelo messaging fake. */
  async function requestCode(
    app: App,
    messaging: FakeMessaging,
    email: string,
    purpose: 'sign_in' | 'password_reset',
  ): Promise<string | undefined> {
    const before = messaging.sent.length
    const res = await app.handle(post('/auth/otp/request', { email, purpose }))
    expect(res.status).toBe(200)
    const sent = messaging.sent.slice(before).find((s) => s.templateKey === 'otp')
    return sent?.variables.codigo
  }

  test('login por OTP: pede o código, verifica e emite tokens', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))

    const code = await requestCode(app, messaging, 'maria@example.com', 'sign_in')
    expect(code).toMatch(/^\d{6}$/)

    const res = await app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { user: UserView; tokens: Tokens }
    expect(body.user.email).toBe('maria@example.com')
    expect(body.tokens.accessToken.length).toBeGreaterThan(0)
    expect(body.tokens.refreshToken.length).toBeGreaterThan(0)
  })
  test('a senha é opcional: conta sem senha entra pelo código no Kids e na Comunidade adulta', async () => {
    const { app, messaging } = buildApp()
    expect(
      (
        await app.handle(
          post('/auth/internal/ensure-buyer', REGISTER_BODY, {
            'x-internal-token': INTERNAL_TOKEN,
          }),
        )
      ).status,
    ).toBe(201)
    expect(
      (
        await app.handle(
          post('/auth/otp/request', {
            email: 'maria@example.com',
            purpose: 'sign_in',
            platform: 'kids',
          }),
        )
      ).status,
    ).toBe(200)
    const code = messaging.sent.find((email) => email.templateKey === 'otp')?.variables.codigo
    expect(code).toMatch(/^\d{6}$/)
    const accepted = await app.handle(
      post('/auth/otp/verify', { email: 'maria@example.com', code, platform: 'kids' }),
    )
    expect(accepted.status).toBe(200)
    const body = (await accepted.json()) as { user: { passwordSet: boolean }; tokens: Tokens }
    // O antigo `platform: 'kids'` é ignorado: a sessão é regular (corte da área dos pais).
    expect(decodeJwt(body.tokens.accessToken).kids).toBeUndefined()
    // A tela de senha sabe que a conta ainda não tem uma ("Criar senha").
    expect(body.user.passwordSet).toBe(false)
    expect(
      (
        await app.handle(
          post('/auth/otp/verify', { email: 'maria@example.com', code, platform: 'kids' }),
        )
      ).status,
    ).toBe(401)

    // Na Comunidade adulta, o mesmo: um código novo entra sem senha definida.
    await app.handle(post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' }))
    const adulto = messaging.sent.filter((email) => email.templateKey === 'otp').at(-1)
      ?.variables.codigo
    expect(
      (
        await app.handle(
          post('/auth/otp/verify', { email: 'maria@example.com', code: adulto, platform: 'main' }),
        )
      ).status,
    ).toBe(200)
  })

  test('código de uso único: o mesmo código não loga duas vezes', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const code = await requestCode(app, messaging, 'maria@example.com', 'sign_in')

    expect(
      (await app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code }))).status,
    ).toBe(200)
    // Reuso → 401 (consumido).
    expect(
      (await app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code }))).status,
    ).toBe(401)
  })

  test('verificação OTP concorrente com o mesmo código → só uma sessão é emitida', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const code = await requestCode(app, messaging, 'maria@example.com', 'sign_in')

    const responses = await Promise.all([
      app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code })),
      app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code })),
    ])

    expect(responses.map((res) => res.status).sort((a, b) => a - b)).toEqual([200, 401])
  })

  test('código errado → 401; trava após o teto de tentativas (código certo deixa de valer)', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const code = await requestCode(app, messaging, 'maria@example.com', 'sign_in')

    for (let i = 0; i < 5; i++) {
      const res = await app.handle(
        post('/auth/otp/verify', { email: 'maria@example.com', code: '000000' }),
      )
      expect(res.status).toBe(401)
    }
    // Esgotou as tentativas → o código original também não vale mais.
    expect(
      (await app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code }))).status,
    ).toBe(401)
  })

  test('anti-enumeração: pedir OTP p/ e-mail inexistente → 200 e NÃO envia nada', async () => {
    const { app, messaging } = buildApp()
    const before = messaging.sent.length
    const res = await app.handle(
      post('/auth/otp/request', { email: 'ghost@example.com', purpose: 'sign_in' }),
    )
    expect(res.status).toBe(200)
    expect(messaging.sent.slice(before)).toHaveLength(0)
  })

  /** Conta de convite/compra que nunca definiu a senha (o gate do login por código). */
  function seedSemSenha(users: InMemoryUserRepository, email: string): void {
    const now = new Date()
    users.seed(
      UserAggregate.restore({
        id: crypto.randomUUID(),
        version: 0,
        email,
        passwordHash: 'hashed:x',
        firstName: 'Convidado',
        lastName: 'Teste',
        passwordSetAt: null,
        role: 'customer',
        status: 'active',
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      }),
    )
  }

  test('conta da EQUIPE sem senha não recebe código de login (precisa de senha para operar)', async () => {
    const { app, users, messaging } = buildApp()
    seedSemSenha(users, 'equipe@example.com')
    const conta = await users.findByEmail('equipe@example.com')
    if (!conta) throw new Error('sem conta')
    conta.changeRole('staff')
    await users.update(conta, 0)

    expect(await requestCode(app, messaging, 'equipe@example.com', 'sign_in')).toBeUndefined()
  })

  test('conta sem senha definida RECEBE código de LOGIN (a senha é opcional)', async () => {
    const { app, users, messaging } = buildApp()
    seedSemSenha(users, 'convidado@example.com')

    const code = await requestCode(app, messaging, 'convidado@example.com', 'sign_in')

    expect(code).toMatch(/^\d{6}$/)
  })

  test('conta sem senha definida RECEBE código de password_reset (caminho de criar a senha)', async () => {
    const { app, users, messaging } = buildApp()
    seedSemSenha(users, 'convidada@example.com')

    const code = await requestCode(app, messaging, 'convidada@example.com', 'password_reset')

    expect(code).toMatch(/^\d{6}$/)
  })

  test('recuperação por OTP: redefine a senha e o login passa com a nova', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const code = await requestCode(app, messaging, 'maria@example.com', 'password_reset')

    const reset = await app.handle(
      post('/auth/password/reset-otp', {
        email: 'maria@example.com',
        code,
        newPassword: 'nova-senha-por-otp-9999',
      }),
    )
    expect(reset.status).toBe(200)

    expect(
      (
        await app.handle(
          post('/auth/login', { email: 'maria@example.com', password: 'nova-senha-por-otp-9999' }),
        )
      ).status,
    ).toBe(200)
    // A senha antiga não vale mais.
    expect((await app.handle(post('/auth/login', REGISTER_BODY))).status).toBe(401)
  })

  test('reset por OTP concorrente com o mesmo código → só uma senha vence', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const code = await requestCode(app, messaging, 'maria@example.com', 'password_reset')

    const responses = await Promise.all([
      app.handle(
        post('/auth/password/reset-otp', {
          email: 'maria@example.com',
          code,
          newPassword: 'nova-senha-otp-race-a-123',
        }),
      ),
      app.handle(
        post('/auth/password/reset-otp', {
          email: 'maria@example.com',
          code,
          newPassword: 'nova-senha-otp-race-b-123',
        }),
      ),
    ])

    expect(responses.map((res) => res.status).sort((a, b) => a - b)).toEqual([200, 401])

    const loginStatuses = await Promise.all(
      ['nova-senha-otp-race-a-123', 'nova-senha-otp-race-b-123'].map(async (password) => {
        const res = await app.handle(post('/auth/login', { email: 'maria@example.com', password }))
        return res.status
      }),
    )
    expect(loginStatuses.filter((status) => status === 200)).toHaveLength(1)
    expect(loginStatuses.filter((status) => status === 401)).toHaveLength(1)
  })

  test('OTP de sign_in não serve p/ reset (finalidades isoladas)', async () => {
    const { app, messaging } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const code = await requestCode(app, messaging, 'maria@example.com', 'sign_in')

    const res = await app.handle(
      post('/auth/password/reset-otp', {
        email: 'maria@example.com',
        code,
        newPassword: 'tentando-com-codigo-de-login',
      }),
    )
    expect(res.status).toBe(401)
  })
})

describe('Auth admin routes (/auth/admin/users)', () => {
  const now = new Date()

  function seedUser(
    users: InMemoryUserRepository,
    over: Partial<{
      id: string
      email: string
      firstName: string
      lastName: string
      role: UserRole
      status: UserStatus
      version: number
    }> = {},
  ): string {
    const id = over.id ?? crypto.randomUUID()
    users.seed(
      UserAggregate.restore({
        id,
        version: over.version ?? 0,
        email: over.email ?? `u-${id}@example.com`,
        passwordHash: 'hashed:x',
        firstName: over.firstName ?? 'First',
        lastName: over.lastName ?? 'Last',
        passwordSetAt: null,
        role: over.role ?? 'customer',
        status: over.status ?? 'active',
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      }),
    )
    return id
  }

  // Simula o gateway: injeta o x-internal-token (prova de origem) + X-Auth-User-*.
  function actorHeaders(role: string): Record<string, string> {
    return {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': crypto.randomUUID(),
      'x-auth-user-role': role,
      'x-auth-user-status': 'active',
    }
  }

  function seedProfile(
    profilesRepo: InMemoryProfileRepository,
    over: Partial<{
      accountUserId: string
      name: string
      avatarUrl: string | null
      birthDate: string | null
      status: 'active' | 'archived'
    }> = {},
  ): string {
    const id = crypto.randomUUID()
    profilesRepo.byId.set(id, {
      id,
      accountUserId: over.accountUserId ?? crypto.randomUUID(),
      name: over.name ?? 'Criança Teste',
      avatarUrl: over.avatarUrl ?? null,
      whatsapp: null,
      birthDate: over.birthDate ?? null,
      publicProfileEnabled: false,
      voiceInputEnabled: false,
      voiceInputEnabledAt: null,
      status: over.status ?? 'active',
      admissionState: 'ready',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    return id
  }

  function getReq(path: string, headers: Record<string, string> = {}) {
    return new Request(`http://localhost${path}`, { headers })
  }
  function patchReq(path: string, body: unknown, headers: Record<string, string> = {}) {
    return new Request(`http://localhost${path}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  }

  test('GET /auth/admin/users sem identidade do gateway → 401', async () => {
    const { app } = buildApp()
    expect((await app.handle(getReq('/auth/admin/users'))).status).toBe(401)
  })

  test('GET /auth/admin/users com X-Auth-User-* forjados mas SEM x-internal-token → 401', async () => {
    // Anti-spoof: os X-Auth-User-* só valem acompanhados do token interno que o
    // gateway injeta — sem ele, headers forjados não viram identidade de admin.
    const { app } = buildApp()
    const { 'x-internal-token': _omitted, ...forged } = actorHeaders('superadmin')
    expect((await app.handle(getReq('/auth/admin/users', forged))).status).toBe(401)
    const wrong = { ...actorHeaders('superadmin'), 'x-internal-token': 'token-errado-qualquer' }
    expect((await app.handle(getReq('/auth/admin/users', wrong))).status).toBe(401)
  })

  test('GET /auth/admin/users como customer → 403', async () => {
    const { app } = buildApp()
    const res = await app.handle(getReq('/auth/admin/users', actorHeaders('customer')))
    expect(res.status).toBe(403)
  })

  test('GET /auth/admin/users como staff → 200 (leitura permitida)', async () => {
    const { app, users } = buildApp()
    seedUser(users, { role: 'customer' })
    const res = await app.handle(getReq('/auth/admin/users', actorHeaders('staff')))
    expect(res.status).toBe(200)
    const json = (await res.json()) as { items: UserView[]; total: number }
    expect(json.total).toBeGreaterThanOrEqual(1)
  })

  test('PATCH como staff → 403 (escrita exige admin/superadmin)', async () => {
    const { app, users } = buildApp()
    const id = seedUser(users, { role: 'customer' })
    const res = await app.handle(
      patchReq(`/auth/admin/users/${id}`, { status: 'suspended' }, actorHeaders('staff')),
    )
    expect(res.status).toBe(403)
  })

  test('PATCH admin edita customer → 200 + view atualizada', async () => {
    const { app, users } = buildApp()
    const id = seedUser(users, { role: 'customer', status: 'active' })
    const res = await app.handle(
      patchReq(
        `/auth/admin/users/${id}`,
        { status: 'blocked', firstName: 'Bloqueado' },
        actorHeaders('admin'),
      ),
    )
    expect(res.status).toBe(200)
    const { user } = (await res.json()) as { user: UserView & { version: number } }
    expect(user.status).toBe('blocked')
    expect(user.firstName).toBe('Bloqueado')
    expect(user.version).toBe(1)
  })

  test('PATCH admin promovendo a admin → 403 (guard hierárquico)', async () => {
    const { app, users } = buildApp()
    const id = seedUser(users, { role: 'customer' })
    const res = await app.handle(
      patchReq(`/auth/admin/users/${id}`, { role: 'admin' }, actorHeaders('admin')),
    )
    expect(res.status).toBe(403)
  })

  test('PATCH com version defasada → 409', async () => {
    const { app, users } = buildApp()
    const id = seedUser(users, { role: 'customer', version: 5 })
    const res = await app.handle(
      patchReq(
        `/auth/admin/users/${id}`,
        { status: 'suspended', version: 4 },
        actorHeaders('admin'),
      ),
    )
    expect(res.status).toBe(409)
  })

  test('PATCH alvo inexistente → 404', async () => {
    const { app } = buildApp()
    const res = await app.handle(
      patchReq(
        `/auth/admin/users/${crypto.randomUUID()}`,
        { status: 'suspended' },
        actorHeaders('admin'),
      ),
    )
    expect(res.status).toBe(404)
  })

  test('GET /auth/admin/teaching-people: só nome e papel da equipe e dos professores ativos', async () => {
    const { app, users } = buildApp()
    seedUser(users, {
      firstName: 'Bia',
      lastName: 'Prof',
      role: 'professor',
      email: 'bia@example.com',
    })
    seedUser(users, { firstName: 'Júlio', lastName: 'Prado', role: 'staff' })
    seedUser(users, {
      firstName: 'Fora',
      lastName: 'Inativo',
      role: 'professor',
      status: 'suspended',
    })
    seedUser(users, { firstName: 'Cliente', lastName: 'Final', role: 'customer' })
    const res = await app.handle(
      new Request('http://auth.test/auth/admin/teaching-people', {
        headers: actorHeaders('staff'),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { people: { userId: string; name: string; role: string }[] }
    expect(body.people.map((person) => [person.name, person.role])).toEqual([
      ['Bia Prof', 'professor'],
      ['Júlio Prado', 'staff'],
    ])
    // Sem e-mail nem outro dado da conta.
    expect(JSON.stringify(body)).not.toContain('bia@example.com')
    const professor = await app.handle(
      new Request('http://auth.test/auth/admin/teaching-people', {
        headers: actorHeaders('professor'),
      }),
    )
    expect(professor.status).toBe(403)
  })

  test('POST /auth/admin/users/batch hidrata por ids (ignora inexistentes); sem id → 401', async () => {
    const { app, users } = buildApp()
    const id1 = seedUser(users, { email: 'a@example.com' })
    const id2 = seedUser(users, { email: 'b@example.com' })

    expect((await app.handle(post('/auth/admin/users/batch', { ids: [id1] }))).status).toBe(401)

    const res = await app.handle(
      post(
        '/auth/admin/users/batch',
        { ids: [id1, id2, crypto.randomUUID()] },
        actorHeaders('staff'),
      ),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as { users: UserView[] }
    expect(json.users).toHaveLength(2)
    expect(json.users.map((u) => u.email).sort()).toEqual(['a@example.com', 'b@example.com'])
  })

  test('POST /auth/admin/profiles/batch hidrata perfis ativos e arquivados com a conta responsável', async () => {
    const { app, profilesRepo } = buildApp()
    const accountId = crypto.randomUUID()
    const activeId = crypto.randomUUID()
    const archivedId = crypto.randomUUID()
    const now = new Date('2026-08-15T12:00:00.000Z')
    profilesRepo.byId.set(activeId, {
      id: activeId,
      accountUserId: accountId,
      name: 'Nina',
      avatarUrl: 'https://cdn.example/nina.webp',
      whatsapp: '+5511999999999',
      birthDate: '2015-05-10',
      publicProfileEnabled: true,
      voiceInputEnabled: false,
      voiceInputEnabledAt: null,
      status: 'active',
      admissionState: 'ready',
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    })
    profilesRepo.byId.set(archivedId, {
      id: archivedId,
      accountUserId: accountId,
      name: 'Perfil arquivado',
      avatarUrl: null,
      whatsapp: null,
      birthDate: null,
      publicProfileEnabled: false,
      voiceInputEnabled: false,
      voiceInputEnabledAt: null,
      status: 'archived',
      admissionState: 'ready',
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    })

    expect((await app.handle(post('/auth/admin/profiles/batch', { ids: [activeId] }))).status).toBe(
      401,
    )
    const res = await app.handle(
      post(
        '/auth/admin/profiles/batch',
        { ids: [activeId, archivedId, crypto.randomUUID()] },
        actorHeaders('staff'),
      ),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      profiles: [
        {
          id: activeId,
          accountUserId: accountId,
          name: 'Nina',
          publicProfileEnabled: true,
        },
        {
          id: archivedId,
          accountUserId: accountId,
          name: 'Perfil arquivado',
          publicProfileEnabled: false,
        },
      ],
    })
  })

  test('GET /auth/admin/profiles — RBAC: sem ator → 401; customer → 403; staff lê (200)', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, { email: 'mae@example.com' })
    seedProfile(profilesRepo, { accountUserId: accountId, name: 'Miguel' })

    expect((await app.handle(getReq('/auth/admin/profiles'))).status).toBe(401)
    const { 'x-internal-token': _omitted, ...forged } = actorHeaders('superadmin')
    expect((await app.handle(getReq('/auth/admin/profiles', forged))).status).toBe(401)
    expect(
      (await app.handle(getReq('/auth/admin/profiles', actorHeaders('customer')))).status,
    ).toBe(403)
    expect((await app.handle(getReq('/auth/admin/profiles', actorHeaders('staff')))).status).toBe(
      200,
    )
  })

  test('GET /auth/admin/profiles?q=<nome da criança> acha o perfil com a conta responsável', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, { email: 'mae@example.com', firstName: 'Ana' })
    const profileId = seedProfile(profilesRepo, {
      accountUserId: accountId,
      name: 'Miguel',
      avatarUrl: 'https://cdn.example/miguel.webp',
      birthDate: '2016-03-09',
    })
    seedProfile(profilesRepo, { name: 'Outra Criança' })

    const res = await app.handle(getReq('/auth/admin/profiles?q=migu', actorHeaders('staff')))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      items: [
        {
          id: profileId,
          name: 'Criador(a)',
          fullName: 'Miguel',
          avatarUrl: 'https://cdn.example/miguel.webp',
          birthDate: '2016-03-09',
          accountUserId: accountId,
          account: {
            id: accountId,
            email: 'mae@example.com',
            firstName: 'Ana',
            lastName: 'Last',
          },
        },
      ],
      total: 1,
    })
  })

  test('vínculo de oficina exige token, perfil ativo e a família correta', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, { email: 'live-owner@example.com', firstName: 'Ana' })
    const otherId = seedUser(users, { email: 'live-other@example.com' })
    const blockedId = seedUser(users, { email: 'live-blocked@example.com', status: 'blocked' })
    const profileId = seedProfile(profilesRepo, { accountUserId: accountId, name: 'Alice' })
    const archivedId = seedProfile(profilesRepo, { accountUserId: accountId, status: 'archived' })
    const path = '/auth/internal/profiles/ownership'
    const headers = { 'x-internal-token': INTERNAL_TOKEN }
    expect((await app.handle(post(path, { accountId, profileId }))).status).toBe(401)
    // `name` é o nome público (as oficinas); `fullName`, o nome dos pais (lote 14, a inscrição).
    expect(await (await app.handle(post(path, { accountId, profileId }, headers))).json()).toEqual({
      valid: true,
      name: 'Criador(a)',
      fullName: 'Alice',
    })
    expect(
      await (await app.handle(post(path, { accountId: otherId, profileId }, headers))).json(),
    ).toEqual({ valid: false })
    expect(
      await (await app.handle(post(path, { accountId, profileId: archivedId }, headers))).json(),
    ).toEqual({ valid: false })
    expect(
      await (
        await app.handle(post(path, { accountId: blockedId, profileId: null }, headers))
      ).json(),
    ).toEqual({ valid: false })
    expect(
      await (await app.handle(post(path, { accountId, profileId: null }, headers))).json(),
    ).toEqual({ valid: true, name: 'Ana' })
    expect(
      (await app.handle(post(path, { accountId: 'invalid', profileId }, headers))).status,
    ).toBe(400)
  })

  test('faixa etária interna: só o members com token, sem data, e o filtro de perfis', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, { email: 'faixa@example.com', firstName: 'Ana' })
    const theo = seedProfile(profilesRepo, { accountUserId: accountId, birthDate: '2018-05-14' })
    const archived = seedProfile(profilesRepo, {
      accountUserId: accountId,
      birthDate: '2018-05-14',
      status: 'archived',
    })
    const path = '/auth/internal/profiles/age-bands'
    const members = { 'x-internal-token': INTERNAL_TOKEN, 'x-consumer-id': 'members' }
    const body = { profileIds: [theo, archived] }
    expect((await app.handle(post(path, body))).status).toBe(401)
    expect(
      (await app.handle(post(path, body, { 'x-internal-token': INTERNAL_TOKEN }))).status,
    ).toBe(401)
    expect(
      (await app.handle(post(path, body, { ...members, 'x-internal-token': 'errado' }))).status,
    ).toBe(401)
    expect(
      (await app.handle(post(path, body, { ...members, 'x-auth-user-id': accountId }))).status,
    ).toBe(401)
    expect(
      (await app.handle(post(path, body, { ...members, 'x-consumer-id': 'institutions' }))).status,
    ).toBe(401)
    const ok = await app.handle(post(path, body, members))
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    const result = (await ok.json()) as { bands: unknown }
    expect(result.bands).toEqual([
      { profileId: theo, band: expect.any(String) },
      { profileId: archived, band: null },
    ])
    expect(JSON.stringify(result)).not.toContain('05-14')
    for (const bad of [
      { profileIds: [] },
      { profileIds: Array.from({ length: 101 }, () => crypto.randomUUID()) },
      { profileIds: [theo], extra: true },
      { profileIds: ['nao-e-uuid'] },
    ])
      expect((await app.handle(post(path, bad, members))).status).toBe(400)
  })

  test('vínculo de oficina: o segundo responsável da família também escolhe a criança', async () => {
    const asked: string[] = []
    const { app, users, profilesRepo } = buildApp({
      familySelection: {
        async canSelectProfile(accountId, profileId) {
          asked.push(`${accountId}:${profileId}`)
          return accountId === guardianId
        },
      },
    })
    const ownerId = seedUser(users, { email: 'titular@example.com' })
    const guardianId = seedUser(users, { email: 'segundo@example.com' })
    const strangerId = seedUser(users, { email: 'outra@example.com' })
    const profileId = seedProfile(profilesRepo, { accountUserId: ownerId, name: 'Alice' })
    const path = '/auth/internal/profiles/ownership'
    const headers = { 'x-internal-token': INTERNAL_TOKEN }
    const family = (accountId: string) => ({ accountId, profileId, familyAdult: true })
    expect(await (await app.handle(post(path, family(guardianId), headers))).json()).toMatchObject({
      valid: true,
      fullName: 'Alice',
    })
    // Sem o pedido (o Institutions), o segundo responsável não passa: só a dona.
    expect(
      await (await app.handle(post(path, { accountId: guardianId, profileId }, headers))).json(),
    ).toEqual({ valid: false })
    expect(await (await app.handle(post(path, family(strangerId), headers))).json()).toEqual({
      valid: false,
    })
    // O titular não passa pela régua da família.
    expect(
      await (await app.handle(post(path, { accountId: ownerId, profileId }, headers))).json(),
    ).toMatchObject({ valid: true })
    expect(asked).toEqual([`${guardianId}:${profileId}`, `${strangerId}:${profileId}`])
  })

  test('diretório interno de recados exige token e exclui contas inativas, órfãos e perfis arquivados', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, {
      email: 'recados@example.com',
      firstName: 'Ana',
      lastName: 'Souza',
    })
    const blockedId = seedUser(users, { email: 'bloqueada@example.com', status: 'blocked' })
    const profileId = seedProfile(profilesRepo, { accountUserId: accountId, name: 'Alice' })
    seedProfile(profilesRepo, { accountUserId: blockedId, name: 'Bento' })
    seedProfile(profilesRepo, { accountUserId: accountId, name: 'Caio', status: 'archived' })
    seedProfile(profilesRepo, { name: 'Zoe' })
    const path = '/auth/internal/teacher-recipients'
    expect((await app.handle(getReq(path, {}))).status).toBe(401)
    const headers = { 'x-internal-token': INTERNAL_TOKEN }
    const response = await app.handle(getReq(path, headers))
    expect(response.status).toBe(200)
    const result = await response.json()
    expect(result).toEqual({
      total: 3,
      items: [
        {
          profileId,
          accountId,
          name: 'Criador(a)',
          accountName: 'Ana Souza',
          accountEmail: 'recados@example.com',
        },
      ],
    })
    const filtered = await app.handle(getReq(`${path}?q=recados&limit=1&offset=0`, headers))
    expect(await filtered.json()).toMatchObject({ total: 1, items: [{ profileId }] })
    const next = await app.handle(getReq(`${path}?limit=1&offset=1`, headers))
    expect(await next.json()).toEqual({ total: 3, items: [] })
    expect((await app.handle(getReq(`${path}?limit=201`, headers))).status).toBe(400)
  })

  test('GET /auth/admin/profiles busca pelo nome completo do responsável', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, {
      email: 'ana@example.com',
      firstName: 'Ana',
      lastName: 'Souza',
    })
    const profileId = seedProfile(profilesRepo, { accountUserId: accountId, name: 'Miguel' })
    seedProfile(profilesRepo, { name: 'Outra Criança' })

    const res = await app.handle(
      getReq(`/auth/admin/profiles?q=${encodeURIComponent('Ana Souza')}`, actorHeaders('staff')),
    )

    expect(res.status).toBe(200)
    const body = (await res.json()) as { items: { id: string }[]; total: number }
    expect(body.total).toBe(1)
    expect(body.items.map((item) => item.id)).toEqual([profileId])
  })

  test('q por e-mail do responsável acha os perfis da conta; conta apagada → account: null', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, { email: 'familia.souza@example.com' })
    const bento = seedProfile(profilesRepo, { accountUserId: accountId, name: 'Bento' })
    const alice = seedProfile(profilesRepo, { accountUserId: accountId, name: 'Alice' })
    // Perfil cuja conta não existe mais (exclusão física preservou o registro).
    const orphan = seedProfile(profilesRepo, { name: 'Zoe' })

    const res = await app.handle(
      getReq('/auth/admin/profiles?q=familia.souza', actorHeaders('staff')),
    )
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      items: { id: string; name: string; fullName: string }[]
      total: number
    }
    // Ordenação estável por nome asc: Alice antes de Bento; só os da família.
    expect(json.items.map((i) => [i.id, i.fullName])).toEqual([
      [alice, 'Alice'],
      [bento, 'Bento'],
    ])
    expect(json.total).toBe(2)

    // Sem q → lista TODOS os ativos; o órfão volta com account: null.
    const all = (await (
      await app.handle(getReq('/auth/admin/profiles', actorHeaders('staff')))
    ).json()) as { items: { id: string; account: unknown }[]; total: number }
    expect(all.total).toBe(3)
    expect(all.items.find((i) => i.id === orphan)?.account).toBeNull()
  })

  test('%/_ no q são LITERAIS (escape do ILIKE), não curingas', async () => {
    const { app, profilesRepo } = buildApp()
    seedProfile(profilesRepo, { name: 'Zeca' })
    const percent = seedProfile(profilesRepo, { name: 'Zé 100%' })
    const underscore = seedProfile(profilesRepo, { name: 'Ze_Under' })

    // '%' sem escape casaria TODO MUNDO; escapado casa só o nome com % literal.
    const wildcard = (await (
      await app.handle(
        getReq(`/auth/admin/profiles?q=${encodeURIComponent('%')}`, actorHeaders('staff')),
      )
    ).json()) as { items: { id: string }[]; total: number }
    expect(wildcard.total).toBe(1)
    expect(wildcard.items[0]?.id).toBe(percent)

    // '_' sem escape casaria qualquer caractere; escapado casa só o _ literal.
    const single = (await (
      await app.handle(
        getReq(`/auth/admin/profiles?q=${encodeURIComponent('_')}`, actorHeaders('staff')),
      )
    ).json()) as { items: { id: string }[]; total: number }
    expect(single.total).toBe(1)
    expect(single.items[0]?.id).toBe(underscore)
  })

  test('paginação: limit/offset com total do MESMO filtro; archived NÃO volta', async () => {
    const { app, users, profilesRepo } = buildApp()
    const accountId = seedUser(users, { email: 'pais@example.com' })
    seedProfile(profilesRepo, { accountUserId: accountId, name: 'Bruno' })
    seedProfile(profilesRepo, { accountUserId: accountId, name: 'Ana' })
    seedProfile(profilesRepo, { accountUserId: accountId, name: 'Caio' })
    seedProfile(profilesRepo, { accountUserId: accountId, name: 'Duda', status: 'archived' })

    const page1 = (await (
      await app.handle(getReq('/auth/admin/profiles?limit=2&offset=0', actorHeaders('staff')))
    ).json()) as { items: { name: string; fullName: string }[]; total: number }
    expect(page1.total).toBe(3) // Duda (archived) fica fora do total também
    expect(page1.items.map((i) => i.fullName)).toEqual(['Ana', 'Bruno'])

    const page2 = (await (
      await app.handle(getReq('/auth/admin/profiles?limit=2&offset=2', actorHeaders('staff')))
    ).json()) as { items: { name: string; fullName: string }[]; total: number }
    expect(page2.total).toBe(3)
    expect(page2.items.map((i) => i.fullName)).toEqual(['Caio'])
  })

  test(':id que não é uuid → 400 na borda (não 500 do banco)', async () => {
    const { app } = buildApp()
    expect(
      (await app.handle(getReq('/auth/admin/users/not-a-uuid', actorHeaders('staff')))).status,
    ).toBe(400)
    expect(
      (
        await app.handle(
          patchReq('/auth/admin/users/not-a-uuid', { status: 'suspended' }, actorHeaders('admin')),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await app.handle(
          post('/auth/admin/users/batch', { ids: ['not-a-uuid'] }, actorHeaders('staff')),
        )
      ).status,
    ).toBe(400)
  })
})

describe('Correções do full review (readyz / cooldown / 413)', () => {
  test('GET /readyz → 200 quando pronto; 503 quando o banco falha', async () => {
    const ok = buildApp()
    const readyRes = await ok.app.handle(new Request('http://localhost/readyz'))
    expect(readyRes.status).toBe(200)
    expect(((await readyRes.json()) as { checks: { db: string } }).checks.db).toBe('ok')

    const down = buildApp({ ready: false })
    const downRes = await down.app.handle(new Request('http://localhost/readyz'))
    expect(downRes.status).toBe(503)
  })

  test('idempotencyKey do OTP vem do uuid do REGISTRO, nunca do código', async () => {
    const { app, messaging, otpCodes } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    await app.handle(post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' }))

    const sent = messaging.sent.find((s) => s.templateKey === 'otp')
    expect(sent).toBeDefined()
    const [recordId] = [...otpCodes.byId.keys()]
    expect(sent?.idempotencyKey).toBe(`otp-${recordId}`)
    // E o uuid não é derivável do código (a chave antiga era sha256(código) truncado).
    expect(sent?.idempotencyKey).toMatch(/^otp-[0-9a-f]{8}-[0-9a-f-]{27}$/)
  })

  test('cooldown do OTP: re-pedido dentro da janela é no-op (não invalida o código vigente)', async () => {
    const { app, messaging, otpCodes } = buildApp({ otpCooldownSeconds: 60 })
    await app.handle(post('/auth/register', REGISTER_BODY))

    const first = await app.handle(
      post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' }),
    )
    expect(first.status).toBe(200)
    const code = messaging.sent.find((s) => s.templateKey === 'otp')?.variables.codigo

    // Dentro da janela: 200 (anti-enumeração) mas SEM novo e-mail nem novo código.
    const second = await app.handle(
      post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' }),
    )
    expect(second.status).toBe(200)
    expect(messaging.sent.filter((s) => s.templateKey === 'otp')).toHaveLength(1)

    // O código original continua valendo (não foi consumido pelo re-pedido).
    expect(
      (await app.handle(post('/auth/otp/verify', { email: 'maria@example.com', code }))).status,
    ).toBe(200)

    // Janela vencida → novo pedido emite de novo.
    for (const [id, at] of otpCodes.issuedAt) {
      otpCodes.issuedAt.set(id, new Date(at.getTime() - 61_000))
    }
    await app.handle(post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' }))
    expect(messaging.sent.filter((s) => s.templateKey === 'otp')).toHaveLength(2)
  })

  test('cooldown do OTP sob corrida: dois pedidos simultâneos emitem um único código', async () => {
    const { app, messaging } = buildApp({ otpCooldownSeconds: 60 })
    await app.handle(post('/auth/register', REGISTER_BODY))

    const responses = await Promise.all([
      app.handle(post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' })),
      app.handle(post('/auth/otp/request', { email: 'maria@example.com', purpose: 'sign_in' })),
    ])

    expect(responses.map((res) => res.status)).toEqual([200, 200])
    expect(messaging.sent.filter((s) => s.templateKey === 'otp')).toHaveLength(1)
  })

  test('cooldown do forgot-password: re-pedido na janela não re-envia nem invalida o token', async () => {
    const { app, messaging } = buildApp({ resetCooldownSeconds: 60 })
    await app.handle(post('/auth/register', REGISTER_BODY))

    expect(
      (await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))).status,
    ).toBe(200)
    const link = messaging.sent.find((s) => s.templateKey === 'password-reset')?.variables.link
    const token = new URL(String(link)).searchParams.get('token')

    expect(
      (await app.handle(post('/auth/forgot-password', { email: 'maria@example.com' }))).status,
    ).toBe(200)
    expect(messaging.sent.filter((s) => s.templateKey === 'password-reset')).toHaveLength(1)

    // O token do 1º e-mail continua utilizável (o re-pedido não o consumiu).
    const reset = await app.handle(
      post('/auth/reset-password', { token, newPassword: 'senha-nova-pos-cooldown-1' }),
    )
    expect(reset.status).toBe(200)
  })

  test('cooldown do forgot-password sob corrida: dois pedidos simultâneos enviam um único link', async () => {
    const { app, messaging } = buildApp({ resetCooldownSeconds: 60 })
    await app.handle(post('/auth/register', REGISTER_BODY))

    const responses = await Promise.all([
      app.handle(post('/auth/forgot-password', { email: 'maria@example.com' })),
      app.handle(post('/auth/forgot-password', { email: 'maria@example.com' })),
    ])

    expect(responses.map((res) => res.status)).toEqual([200, 200])
    expect(messaging.sent.filter((s) => s.templateKey === 'password-reset')).toHaveLength(1)
  })

  test('corpo acima do limite em /refresh e /logout → 413', async () => {
    const { app } = buildApp()
    const oversize = (path: string) => {
      const body = JSON.stringify({ refreshToken: 'x', junk: 'A'.repeat(20_000) })
      return new Request(`http://localhost${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          // O onParse decide pelo Content-Length declarado (como numa request real).
          'content-length': String(Buffer.byteLength(body, 'utf8')),
        },
        body,
      })
    }
    expect((await app.handle(oversize('/auth/refresh'))).status).toBe(413)
    expect((await app.handle(oversize('/auth/logout'))).status).toBe(413)
  })

  test('corpo acima do limite sem content-length → 413 (fallback no onParse/onTransform)', async () => {
    const { app } = buildApp()
    const body = JSON.stringify({
      refreshToken: 'x',
      junk: 'A'.repeat(20_000),
    })

    const res = await app.handle(
      new Request('http://localhost/auth/refresh', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      }),
    )

    expect(res.status).toBe(413)
  })
})

describe('Impersonação (rotas /auth/admin/users/:id/impersonate + /auth/impersonate/exchange)', () => {
  const now = new Date()

  function seedTarget(users: InMemoryUserRepository, role: UserRole = 'customer'): string {
    const id = crypto.randomUUID()
    users.seed(
      UserAggregate.restore({
        id,
        version: 0,
        email: `alvo-${id.slice(0, 8)}@example.com`,
        passwordHash: 'hashed:x',
        firstName: 'Alvo',
        lastName: 'Teste',
        passwordSetAt: null,
        role,
        status: 'active',
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      }),
    )
    return id
  }

  function actorHeaders(role: string, id = crypto.randomUUID()): Record<string, string> {
    return {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': id,
      'x-auth-user-role': role,
      'x-auth-user-status': 'active',
    }
  }

  test('staff não impersona (escrita exige admin/superadmin) → 403; sem gateway → 401', async () => {
    const { app, users } = buildApp()
    const targetId = seedTarget(users)
    expect(
      (
        await app.handle(
          post(`/auth/admin/users/${targetId}/impersonate`, {}, actorHeaders('staff')),
        )
      ).status,
    ).toBe(403)
    expect((await app.handle(post(`/auth/admin/users/${targetId}/impersonate`, {}))).status).toBe(
      401,
    )
  })

  test('motivo do "entrar como" (lote 10): opcional; sem corpo segue; fora de 10 a 500 → 400', async () => {
    const { app, users } = buildApp()
    const targetId = seedTarget(users)
    const path = `/auth/admin/users/${targetId}/impersonate`
    const noBody = await app.handle(
      new Request(`http://localhost${path}`, { method: 'POST', headers: actorHeaders('admin') }),
    )
    expect(noBody.status).toBe(201)
    expect(
      (
        await app.handle(
          post(path, { reason: 'Ajudar a família com o acesso' }, actorHeaders('admin')),
        )
      ).status,
    ).toBe(201)
    expect((await app.handle(post(path, { reason: 'curto' }, actorHeaders('admin')))).status).toBe(
      400,
    )
  })

  test('fluxo completo: admin emite handoff → exchange devolve sessão do alvo com act', async () => {
    const { app, users, tokenIssuer } = buildApp()
    const adminId = crypto.randomUUID()
    // O ATOR também existe no banco (o exchange o recarrega p/ montar a claim act).
    users.seed(
      UserAggregate.restore({
        id: adminId,
        version: 0,
        email: 'admin@example.com',
        passwordHash: 'hashed:x',
        firstName: 'Admin',
        lastName: 'Suporte',
        passwordSetAt: null,
        role: 'admin',
        status: 'active',
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      }),
    )
    const targetId = seedTarget(users)

    const created = await app.handle(
      post(`/auth/admin/users/${targetId}/impersonate`, {}, actorHeaders('admin', adminId)),
    )
    expect(created.status).toBe(201)
    const handoff = (await created.json()) as {
      token: string
      expiresAt: string
      communityUrl: string
    }
    expect(handoff.communityUrl).toBe(COMMUNITY_URL)
    expect(new Date(handoff.expiresAt).getTime()).toBeGreaterThan(Date.now())

    // `?platform=kids` → a URL devolvida é a do app kids (mesmo handoff/exchange).
    const kidsRes = await app.handle(
      post(
        `/auth/admin/users/${targetId}/impersonate?platform=kids`,
        {},
        actorHeaders('admin', adminId),
      ),
    )
    expect(kidsRes.status).toBe(201)
    expect(((await kidsRes.json()) as { communityUrl: string }).communityUrl).toBe(
      KIDS_COMMUNITY_URL,
    )

    const exchanged = await app.handle(post('/auth/impersonate/exchange', { token: handoff.token }))
    expect(exchanged.status).toBe(200)
    const session = (await exchanged.json()) as {
      user: UserView
      tokens: { accessToken: string; refreshToken: string; refreshExpiresIn: number }
    }
    expect(session.user.id).toBe(targetId)
    expect(session.tokens.refreshExpiresIn).toBe(60 * 60 * 2)

    const claims = await tokenIssuer.verifyAccessToken(session.tokens.accessToken)
    expect(claims?.sub).toBe(targetId)
    expect(claims?.act?.sub).toBe(adminId)
    expect(claims?.act?.mode).toBe('readonly')

    const readonlyBearer = { authorization: `Bearer ${session.tokens.accessToken}` }
    expect(
      (await app.handle(patch('/auth/me', { firstName: 'Não pode editar' }, readonlyBearer)))
        .status,
    ).toBe(403)

    const elevated = await app.handle(
      post('/auth/impersonate/mode', {
        refreshToken: session.tokens.refreshToken,
        mode: 'write',
      }),
    )
    expect(elevated.status).toBe(200)
    const elevatedBody = (await elevated.json()) as {
      tokens: { accessToken: string; refreshToken?: string }
    }
    const elevatedClaims = await tokenIssuer.verifyAccessToken(elevatedBody.tokens.accessToken)
    expect(elevatedClaims?.act).toMatchObject({ sub: adminId, mode: 'write' })
    expect(elevatedBody.tokens.refreshToken).toBeUndefined()

    const writeBearer = { authorization: `Bearer ${elevatedBody.tokens.accessToken}` }
    expect(
      (await app.handle(patch('/auth/me', { firstName: 'Editado' }, writeBearer))).status,
    ).toBe(200)
    expect(
      (
        await app.handle(
          post(
            '/auth/me/password',
            {
              currentPassword: 'qualquer-senha',
              newPassword: 'nova-senha-segura-123',
            },
            writeBearer,
          ),
        )
      ).status,
    ).toBe(403)

    // Retry da mesma intenção é idempotente e não consome o refresh.
    const retry = await app.handle(
      post('/auth/impersonate/mode', {
        refreshToken: session.tokens.refreshToken,
        mode: 'write',
      }),
    )
    expect(retry.status).toBe(200)

    // O refresh original continua válido e herda o modo canônico da família.
    const rotated = await app.handle(
      post('/auth/refresh', { refreshToken: session.tokens.refreshToken }),
    )
    expect(rotated.status).toBe(200)
    const rotatedBody = (await rotated.json()) as { tokens: { accessToken: string } }
    expect((await tokenIssuer.verifyAccessToken(rotatedBody.tokens.accessToken))?.act?.mode).toBe(
      'write',
    )

    // Single-use: o mesmo token de handoff não vale uma 2ª vez.
    expect(
      (await app.handle(post('/auth/impersonate/exchange', { token: handoff.token }))).status,
    ).toBe(401)
  })

  test('admin tentando impersonar admin → 403; alvo inexistente → 404; token lixo → 401', async () => {
    const { app, users } = buildApp()
    const otherAdmin = seedTarget(users, 'admin')
    expect(
      (
        await app.handle(
          post(`/auth/admin/users/${otherAdmin}/impersonate`, {}, actorHeaders('admin')),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await app.handle(
          post(`/auth/admin/users/${crypto.randomUUID()}/impersonate`, {}, actorHeaders('admin')),
        )
      ).status,
    ).toBe(404)
    expect(
      (await app.handle(post('/auth/impersonate/exchange', { token: 'token-invalido-123456' })))
        .status,
    ).toBe(401)
  })
})

describe('Auth — perfis (estilo Netflix)', () => {
  const ACCOUNT = '11111111-1111-4111-8111-111111111111'
  const OTHER = '22222222-2222-4222-8222-222222222222'

  function buildProfilesApp(journeyReady = true) {
    const built = buildApp({ journeyReady })
    for (const id of [ACCOUNT, OTHER]) {
      built.users.seed(
        UserAggregate.register({
          id,
          email: Email.create(`${id}@example.test`),
          passwordHash: 'unused-profile-fixture',
          firstName: 'Responsavel',
          lastName: 'Teste',
        }),
      )
    }
    return built
  }

  // Headers que o gateway injeta para uma conta de responsável (customer ativo) +
  // o token interno que prova a origem.
  function gw(accountId = ACCOUNT, extra: Record<string, string> = {}) {
    return {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': accountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      ...extra,
    }
  }
  function req(
    method: string,
    path: string,
    headers: Record<string, string>,
    body?: unknown,
  ): Request {
    return new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  }
  interface Profile {
    id: string
    admissionState: 'pending' | 'ready'
    name: string
    fullName: string
    avatarUrl: string | null
    whatsapp: string | null
    birthDate: string | null
    publicProfileEnabled: boolean
    sortOrder: number
  }

  test('identidade: apelido público separado, certificado privado com ownership e criança edita só o apelido', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 1
    const response = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        requestId: randomUUID(),
        birthDate: '2016-05-10',
        name: 'Maria Silva Santos',
        publicNickname: 'Fada Azul',
      }),
    )
    expect(response.status).toBe(201)
    const { profile } = (await response.json()) as {
      profile: Profile & { identityConfirmed: boolean }
    }
    expect(profile).toMatchObject({
      name: 'Fada Azul',
      fullName: 'Maria Silva Santos',
      identityConfirmed: true,
    })
    const privatePath = '/auth/internal/profiles/certificate-identity'
    const body = { accountId: ACCOUNT, profileId: profile.id }
    expect((await app.handle(req('POST', privatePath, {}, body))).status).toBe(401)
    const privateRes = await app.handle(
      req('POST', privatePath, { 'x-internal-token': INTERNAL_TOKEN }, body),
    )
    expect(privateRes.headers.get('cache-control')).toContain('no-store')
    expect(await privateRes.json()).toEqual({ fullName: 'Maria Silva Santos', confirmed: true })
    expect(
      (
        await app.handle(
          req(
            'POST',
            privatePath,
            { 'x-internal-token': INTERNAL_TOKEN },
            { ...body, accountId: OTHER },
          ),
        )
      ).status,
    ).toBe(404)
    const childList = await app.handle(
      req('GET', '/auth/profiles', gw(profile.id, { 'x-auth-account-id': ACCOUNT })),
    )
    expect(await childList.text()).not.toContain('Maria Silva Santos')
    const batch = await app.handle(
      req(
        'POST',
        '/auth/internal/profiles/batch',
        { 'x-internal-token': INTERNAL_TOKEN },
        { ids: [profile.id] },
      ),
    )
    expect(await batch.text()).not.toContain('Maria Silva Santos')
    const childHeaders = gw(profile.id, { 'x-auth-account-id': ACCOUNT })
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${profile.id}`, childHeaders, { name: 'Hackeado' }),
        )
      ).status,
    ).toBe(403)
    // A criança troca o próprio apelido (24/11/2026): vale na hora, o nome completo segue
    // privado e a identidade confirmada pelos pais continua confirmada (certificado intacto).
    const renamed = await app.handle(
      req('PATCH', `/auth/profiles/${profile.id}`, childHeaders, {
        publicNickname: '  Raio   Verde ',
      }),
    )
    expect(renamed.status).toBe(200)
    const renamedText = await renamed.text()
    expect(renamedText).not.toContain('Maria Silva Santos')
    expect(JSON.parse(renamedText).profile).toMatchObject({
      name: 'Raio Verde',
      publicNickname: 'Raio Verde',
    })
    const afterRename = await app.handle(
      req('POST', privatePath, { 'x-internal-token': INTERNAL_TOKEN }, body),
    )
    expect(await afterRename.json()).toEqual({ fullName: 'Maria Silva Santos', confirmed: true })
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${profile.id}`, childHeaders, { publicNickname: ' ' }),
        )
      ).status,
    ).toBeGreaterThanOrEqual(400)
  })

  test('admission: criação exige requestId estável e ausência não grava perfil', async () => {
    const { app, allowance, profilesRepo } = buildProfilesApp()
    allowance.maxProfiles = 2
    expect(
      (
        await app.handle(
          req('POST', '/auth/profiles', gw(), { birthDate: '2016-05-10', name: 'Sofia' }),
        )
      ).status,
    ).toBe(400)
    expect(profilesRepo.byId.size).toBe(0)
  })

  test('admission: pending aparece só na grade parental e não autoriza seleção, público ou ownership', async () => {
    const { app, allowance } = buildProfilesApp(false)
    allowance.maxProfiles = 2
    const response = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        birthDate: '2016-05-10',
        requestId: randomUUID(),
        name: 'Sofia',
        publicProfileEnabled: true,
      }),
    )
    expect(response.status).toBe(201)
    const { profile } = (await response.json()) as { profile: Profile }
    expect(profile.admissionState).toBe('pending')
    const grade = (await (await app.handle(req('GET', '/auth/profiles', gw()))).json()) as {
      profiles: Profile[]
    }
    expect(grade.profiles.map((p) => p.id)).toEqual([profile.id])
    const child = (await (
      await app.handle(
        req(
          'GET',
          '/auth/profiles',
          gw(profile.id, {
            'x-auth-account-id': ACCOUNT,
          }),
        ),
      )
    ).json()) as { profiles: Profile[] }
    expect(child.profiles).toEqual([])
    expect(
      (await app.handle(req('POST', `/auth/profiles/${profile.id}/select`, gw()))).status,
    ).toBe(404)
    expect(
      (await app.handle(req('GET', `/auth/internal/profiles/${profile.id}/public`, gw()))).status,
    ).toBe(404)
    const ownership = await (
      await app.handle(
        req(
          'POST',
          '/auth/internal/profiles/ownership',
          {
            'x-internal-token': INTERNAL_TOKEN,
          },
          { accountId: ACCOUNT, profileId: profile.id },
        ),
      )
    ).json()
    expect(ownership).toEqual({ valid: false })
  })

  test('o teto vem do members: maxProfiles=0 → 409 (a conta não comprou)', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 0
    const res = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        birthDate: '2016-05-10',
        requestId: randomUUID(),
        name: 'Sofia',
      }),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'PROFILE_LIMIT_REACHED',
    )
  })

  // Equipe interna (superadmin/admin/staff): perfis ILIMITADOS p/ testar/verificar o
  // Kids sem matrícula — bypassa o teto do members (e nem consulta o S2S).
  for (const role of ['superadmin', 'admin', 'staff'] as const) {
    test(`equipe (${role}): perfis ilimitados mesmo com allowance=0 (sem S2S)`, async () => {
      const { app, allowance } = buildProfilesApp()
      allowance.maxProfiles = 0 // a conta da equipe não tem matrícula kids
      const headers = gw(ACCOUNT, { 'x-auth-user-role': role })
      for (const name of ['Sofia', 'Théo', 'Bia']) {
        expect(
          (
            await app.handle(
              req('POST', '/auth/profiles', headers, {
                birthDate: '2016-05-10',
                requestId: randomUUID(),
                name,
              }),
            )
          ).status,
        ).toBe(201)
      }
      const list = (await (await app.handle(req('GET', '/auth/profiles', headers))).json()) as {
        profiles: Profile[]
      }
      expect(list.profiles.map((p) => p.fullName)).toEqual(['Sofia', 'Théo', 'Bia'])
      // Não chama o members p/ a equipe (teto resolvido na borda pelo papel).
      expect(allowance.calls).toBe(0)
    })
  }

  test('o pai decide o perfil público já na CRIAÇÃO (opt-in no POST; ausente → OFF)', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 2
    // Com o opt-in ligado no próprio create (tutorial de 1º acesso, 08/2026).
    const on = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(), {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          name: 'Sofia',
          publicProfileEnabled: true,
        }),
      )
    ).json()) as { profile: Profile }
    expect(on.profile.publicProfileEnabled).toBe(true)
    // Ausente → nasce DESLIGADO (o default seguro do agregado, opt-in de verdade).
    const off = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(), {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          name: 'Théo',
        }),
      )
    ).json()) as { profile: Profile }
    expect(off.profile.publicProfileEnabled).toBe(false)
  })

  test('cria até o teto e barra o excedente; a lista volta ordenada', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 2
    const a = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        birthDate: '2016-05-10',
        requestId: randomUUID(),
        name: 'Sofia',
      }),
    )
    expect(a.status).toBe(201)
    const b = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        birthDate: '2016-05-10',
        requestId: randomUUID(),
        name: 'Théo',
      }),
    )
    expect(b.status).toBe(201)
    const c = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        birthDate: '2016-05-10',
        requestId: randomUUID(),
        name: 'Extra',
      }),
    )
    expect(c.status).toBe(409)

    const list = (await (await app.handle(req('GET', '/auth/profiles', gw()))).json()) as {
      profiles: Profile[]
    }
    expect(list.profiles.map((p) => p.fullName)).toEqual(['Sofia', 'Théo'])
  })

  test('data de nascimento obrigatória: criar sem ela e apagá-la dão 400', async () => {
    const { app, allowance, profilesRepo } = buildProfilesApp()
    allowance.maxProfiles = 2
    for (const birthDate of [undefined, null, '']) {
      const res = await app.handle(
        req('POST', '/auth/profiles', gw(), { birthDate, requestId: randomUUID(), name: 'Sofia' }),
      )
      expect(res.status).toBe(400)
    }
    expect(profilesRepo.byId.size).toBe(0)

    const created = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(), {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          name: 'Sofia',
        }),
      )
    ).json()) as { profile: Profile }
    for (const birthDate of [null, '']) {
      const res = await app.handle(
        req('PATCH', `/auth/profiles/${created.profile.id}`, gw(), { birthDate }),
      )
      expect(res.status).toBe(400)
    }
    const list = (await (await app.handle(req('GET', '/auth/profiles', gw()))).json()) as {
      profiles: Profile[]
    }
    expect(list.profiles.map((p) => p.birthDate)).toEqual(['2016-05-10'])
  })

  test('editar e arquivar: arquivar libera um slot do teto', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 1
    const created = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(), {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          name: 'Sofia',
        }),
      )
    ).json()) as { profile: Profile }
    const id = created.profile.id

    // Editar nome + WhatsApp.
    const patched = (await (
      await app.handle(
        req('PATCH', `/auth/profiles/${id}`, gw(), { name: 'Sofia Maria', whatsapp: '+55319' }),
      )
    ).json()) as { profile: Profile }
    expect(patched.profile.fullName).toBe('Sofia Maria')
    expect(patched.profile.name).toBe('Criador(a)')
    expect(patched.profile.whatsapp).toBe('+55319')

    // No teto (1) — não cria outro.
    expect(
      (
        await app.handle(
          req('POST', '/auth/profiles', gw(), {
            birthDate: '2016-05-10',
            requestId: randomUUID(),
            name: 'Outro',
          }),
        )
      ).status,
    ).toBe(409)
    // Arquivar libera o slot.
    expect((await app.handle(req('DELETE', `/auth/profiles/${id}`, gw()))).status).toBe(200)
    const after = (await (await app.handle(req('GET', '/auth/profiles', gw()))).json()) as {
      profiles: Profile[]
    }
    expect(after.profiles).toHaveLength(0)
    expect(
      (
        await app.handle(
          req('POST', '/auth/profiles', gw(), {
            birthDate: '2016-05-10',
            requestId: randomUUID(),
            name: 'Novo',
          }),
        )
      ).status,
    ).toBe(201)
  })

  test('ownership: editar/arquivar perfil de OUTRA conta → 404 (não vaza)', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 1
    const created = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(ACCOUNT), {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          name: 'Sofia',
        }),
      )
    ).json()) as { profile: Profile }
    const id = created.profile.id
    expect(
      (await app.handle(req('PATCH', `/auth/profiles/${id}`, gw(OTHER), { name: 'Xyz' }))).status,
    ).toBe(404)
    expect((await app.handle(req('DELETE', `/auth/profiles/${id}`, gw(OTHER)))).status).toBe(404)
    // E a conta de outro não vê o perfil.
    const list = (await (await app.handle(req('GET', '/auth/profiles', gw(OTHER)))).json()) as {
      profiles: Profile[]
    }
    expect(list.profiles).toHaveLength(0)
  })

  test('foto inválida (não http(s)) → 400', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 2
    const res = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        birthDate: '2016-05-10',
        requestId: randomUUID(),
        name: 'Sofia',
        avatarUrl: 'javascript:alert(1)',
      }),
    )
    expect(res.status).toBe(400)
  })

  test('data de nascimento: a CONTA grava/edita; a sessão de PERFIL é barrada (403)', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 1
    // A conta (responsável) cria o perfil JÁ com a data de nascimento.
    const created = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(), {
          requestId: randomUUID(),
          name: 'Sofia',
          birthDate: '2015-04-10',
        }),
      )
    ).json()) as { profile: Profile }
    expect(created.profile.birthDate).toBe('2015-04-10')
    const id = created.profile.id

    // A conta edita a data de nascimento → ok.
    const patched = (await (
      await app.handle(req('PATCH', `/auth/profiles/${id}`, gw(), { birthDate: '2015-05-20' }))
    ).json()) as { profile: Profile }
    expect(patched.profile.birthDate).toBe('2015-05-20')

    // Sessão de PERFIL (a própria criança): o gateway injeta x-auth-account-id.
    const profileSession = { 'x-auth-user-id': id, 'x-auth-account-id': ACCOUNT }
    // Editar o próprio nome segue permitido (auto-serviço).
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${id}`, gw(id, profileSession), { name: 'Sofia S' }),
        )
      ).status,
    ).toBe(403)
    // Mas tentar mexer na data de nascimento → 403 (só os pais).
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${id}`, gw(id, profileSession), { birthDate: '2010-01-01' }),
        )
      ).status,
    ).toBe(403)

    // Data futura → 400 (sanidade do agregado).
    expect(
      (await app.handle(req('PATCH', `/auth/profiles/${id}`, gw(), { birthDate: '3000-01-01' })))
        .status,
    ).toBe(400)
  })

  test('cadastro com 25 anos completos → 400 PROFILE_AGE_RESTRICTED', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 1
    // ⚠️ O dia de referência é o CIVIL DE SÃO PAULO, a mesma régua do agregado
    // (`assertBirthDate` → `saoPauloDayKey`). Montar "25 anos exatos" a partir da
    // data UTC reprovava TODA noite entre 21h e meia-noite de Brasília (00:00–03:00
    // UTC): a data UTC já virou, a de São Paulo não, e o perfil saía com um dia a
    // MENOS de 25 anos — ou seja, permitido. Foi vermelho real no CI às 00:09 UTC.
    const [ano, mes, dia] = saoPauloDayKey(new Date()).split('-').map(Number)
    const exactlyTwentyFive = `${String((ano ?? 0) - 25).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

    const response = await app.handle(
      req('POST', '/auth/profiles', gw(), {
        requestId: randomUUID(),
        name: 'Pessoa adulta',
        birthDate: exactlyTwentyFive,
      }),
    )
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: {
        code: 'PROFILE_AGE_RESTRICTED',
        message: 'Novos alunos podem entrar no Kids até os 24 anos completos',
      },
    })
  })

  test('perfil público: a CONTA liga/desliga; a sessão de PERFIL é barrada (403); rota interna devolve nome+flag', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 1
    const created = (await (
      await app.handle(
        req('POST', '/auth/profiles', gw(), {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          name: 'Sofia',
        }),
      )
    ).json()) as { profile: Profile }
    const id = created.profile.id
    expect(created.profile.publicProfileEnabled).toBe(false) // nasce privado (opt-in)

    // Privado por padrão: a rota S2S também não devolve o nome.
    const privateProfile = await app.handle(
      req('GET', `/auth/internal/profiles/${id}/public`, gw()),
    )
    expect(privateProfile.status).toBe(404)

    // A conta (responsável) liga o perfil público → ok.
    const patched = (await (
      await app.handle(req('PATCH', `/auth/profiles/${id}`, gw(), { publicProfileEnabled: true }))
    ).json()) as { profile: Profile }
    expect(patched.profile.publicProfileEnabled).toBe(true)

    // Sessão de PERFIL (a criança): tentar mexer na visibilidade → 403 (só os pais).
    const profileSession = { 'x-auth-user-id': id, 'x-auth-account-id': ACCOUNT }
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${id}`, gw(id, profileSession), {
            publicProfileEnabled: false,
          }),
        )
      ).status,
    ).toBe(403)

    // Rota interna S2S: nome + flag somente com opt-in (sem PII); token errado → 401.
    const bad = await app.handle(
      req('GET', `/auth/internal/profiles/${id}/public`, { 'x-internal-token': 'errado' }),
    )
    expect(bad.status).toBe(401)
    const ok = (await (
      await app.handle(req('GET', `/auth/internal/profiles/${id}/public`, gw()))
    ).json()) as { name: string; publicProfileEnabled: boolean }
    expect(ok).toEqual({ name: 'Criador(a)', publicProfileEnabled: true })
  })

  test('guardas de origem: sem token interno → 401; sem identidade → 401', async () => {
    const { app, allowance } = buildProfilesApp()
    allowance.maxProfiles = 2
    // Sem x-internal-token (GET — sem schema de corpo, o guard de origem corre primeiro).
    const noToken = await app.handle(
      req('GET', '/auth/profiles', {
        'x-auth-user-id': ACCOUNT,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
      }),
    )
    expect(noToken.status).toBe(401)
    // Com token interno mas sem identidade do gateway.
    const noUser = await app.handle(
      req('GET', '/auth/profiles', { 'x-internal-token': INTERNAL_TOKEN }),
    )
    expect(noUser.status).toBe(401)
  })
})

describe('Auth — sessão de perfil (PR2)', () => {
  const PROFILE_ID = '33333333-3333-4333-8333-333333333333'

  function req(
    method: string,
    path: string,
    headers: Record<string, string>,
    body?: unknown,
  ): Request {
    return new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  }
  // Headers que o gateway injeta numa sessão da CONTA (sem x-auth-account-id).
  const gwAccount = (accountId: string) => ({
    'x-internal-token': INTERNAL_TOKEN,
    'x-auth-user-id': accountId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
  })
  // ...e numa sessão de PERFIL (sub = perfil; x-auth-account-id = conta).
  const gwProfile = (profileId: string, accountId: string) => ({
    ...gwAccount(profileId),
    'x-auth-account-id': accountId,
  })

  async function setup() {
    const built = buildApp()
    const reg = (await (await built.app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      user: { id: string }
    }
    const accountId = reg.user.id
    built.profilesRepo.seedReady(
      ProfileAggregate.create({
        birthDate: '2016-05-10',
        id: PROFILE_ID,
        accountUserId: accountId,
        name: 'Sofia',
      }),
    )
    return { ...built, accountId }
  }

  test('selecionar perfil → sessão de perfil (sub = perfil, claim pfl = {conta, nome})', async () => {
    const { app, accountId } = await setup()
    const res = await app.handle(
      req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(accountId)),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { tokens: { accessToken: string } }
    const payload = decodeJwt(body.tokens.accessToken)
    expect(payload.sub).toBe(PROFILE_ID)
    expect(payload.pfl).toEqual({ accountId, name: 'Criador(a)', pub: false })
  })

  test('irmãos (Arquipélago, fase3-12): só na sessão de perfil, só id e nome, sem ela mesma', async () => {
    const { app, accountId, profilesRepo } = await setup()
    const IRMAO = '00000000-0000-4000-8000-0000000000b2'
    const DE_OUTRA = '00000000-0000-4000-8000-0000000000c3'
    profilesRepo.seedReady(
      ProfileAggregate.create({
        birthDate: '2014-02-01',
        id: IRMAO,
        accountUserId: accountId,
        name: 'Tomás',
        whatsapp: '+5511999990000',
      }),
    )
    profilesRepo.seedReady(
      ProfileAggregate.create({
        birthDate: '2015-03-01',
        id: DE_OUTRA,
        accountUserId: '00000000-0000-4000-8000-0000000000d4',
        name: 'Outra',
      }),
    )
    const res = await app.handle(
      req('GET', '/auth/profile-session/siblings', gwProfile(PROFILE_ID, accountId)),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ siblings: [{ id: IRMAO, name: 'Criador(a)' }] })
    // Na sessão da conta (área dos pais) não existe: a grade completa é o /auth/profiles.
    const daConta = await app.handle(
      req('GET', '/auth/profile-session/siblings', gwAccount(accountId)),
    )
    expect(daConta.status).toBe(403)
    // Na sessão de estudo (sem conta), os irmãos vêm da família da guarda nova (a prova SQL está
    // em tests/db; o dublê não modela família e devolve a lista vazia).
    const doEstudo = await app.handle(
      req('GET', '/auth/profile-session/siblings', {
        ...gwAccount(PROFILE_ID),
        'x-auth-kids-context': 'student',
      }),
    )
    expect(doEstudo.status).toBe(200)
    expect(await doEstudo.json()).toEqual({ siblings: [] })
  })

  test('sessão de perfil: edita o PRÓPRIO perfil; NÃO cria/arquiva nem edita irmãos', async () => {
    const { app, accountId, profilesRepo } = await setup()
    const ph = gwProfile(PROFILE_ID, accountId)
    // O nome completo é exclusivo do responsável; apelido e telefone são auto-serviço.
    expect(
      (await app.handle(req('PATCH', `/auth/profiles/${PROFILE_ID}`, ph, { name: 'Sofia Maria' })))
        .status,
    ).toBe(403)
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${PROFILE_ID}`, ph, { publicNickname: 'Sofi Estrela' }),
        )
      ).status,
    ).toBe(200)
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${PROFILE_ID}`, ph, { whatsapp: '+5511999991111' }),
        )
      ).status,
    ).toBe(200)
    // Criar e arquivar seguem só na área dos pais (sessão da conta).
    expect(
      (
        await app.handle(
          req('POST', '/auth/profiles', ph, {
            birthDate: '2016-05-10',
            requestId: randomUUID(),
            name: 'Outro',
          }),
        )
      ).status,
    ).toBe(403)
    expect((await app.handle(req('DELETE', `/auth/profiles/${PROFILE_ID}`, ph))).status).toBe(403)
    // Editar o perfil de um IRMÃO (outro id) a partir da sessão de perfil → 403.
    const SIBLING = '55555555-5555-4555-8555-555555555555'
    profilesRepo.seedReady(
      ProfileAggregate.create({
        birthDate: '2016-05-10',
        id: SIBLING,
        accountUserId: accountId,
        name: 'Irmão',
      }),
    )
    expect(
      (await app.handle(req('PATCH', `/auth/profiles/${SIBLING}`, ph, { name: 'Hackeado' })))
        .status,
    ).toBe(403)
    // O apelido também é só do PRÓPRIO perfil: o do irmão segue fora de alcance.
    expect(
      (
        await app.handle(
          req('PATCH', `/auth/profiles/${SIBLING}`, ph, { publicNickname: 'Hackeado' }),
        )
      ).status,
    ).toBe(403)
    // Listar e selecionar seguem livres a partir de uma sessão de perfil.
    expect((await app.handle(req('GET', '/auth/profiles', ph))).status).toBe(200)
    expect((await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, ph))).status).toBe(
      200,
    )
  })

  test('sessão de perfil NÃO escreve na CONTA: PATCH /auth/me e /me/password → 403', async () => {
    const { app, accountId } = await setup()
    // Emite uma sessão de perfil (access token com a claim `pfl`).
    const sel = (await (
      await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(accountId)))
    ).json()) as { tokens: { accessToken: string } }
    const bearer = { authorization: `Bearer ${sel.tokens.accessToken}` }
    // /me é self-service da CONTA — a sessão de perfil é recusada (a criança edita o
    // perfil em /auth/profiles/:id; a conta fica na área dos pais). F1 do full review.
    expect((await app.handle(req('PATCH', '/auth/me', bearer, { firstName: 'Hack' }))).status).toBe(
      403,
    )
    expect(
      (
        await app.handle(
          req('POST', '/auth/me/password', bearer, {
            currentPassword: REGISTER_BODY.password,
            newPassword: 'outraSenhaForte10',
          }),
        )
      ).status,
    ).toBe(403)
  })

  test('nome do perfil: mínimo de 3 caracteres (DTO) — abaixo disso → 400', async () => {
    const { app, accountId } = await setup()
    const ph = gwProfile(PROFILE_ID, accountId)
    expect(
      (await app.handle(req('PATCH', `/auth/profiles/${PROFILE_ID}`, ph, { name: 'ab' }))).status,
    ).toBe(400)
  })

  test('sair do perfil: senha certa → sessão da conta (sem pfl); errada → 401; fora de perfil → 400', async () => {
    const { app, accountId } = await setup()
    const ph = gwProfile(PROFILE_ID, accountId)
    expect(
      (await app.handle(req('POST', '/auth/profile-session/exit', ph, { password: 'errada' })))
        .status,
    ).toBe(401)
    // Sessão da conta (sem x-auth-account-id) não está "num perfil" → 400.
    expect(
      (
        await app.handle(
          req('POST', '/auth/profile-session/exit', gwAccount(accountId), {
            password: REGISTER_BODY.password,
          }),
        )
      ).status,
    ).toBe(400)
    const ok = await app.handle(
      req('POST', '/auth/profile-session/exit', ph, { password: REGISTER_BODY.password }),
    )
    expect(ok.status).toBe(200)
    const payload = decodeJwt(
      ((await ok.json()) as { tokens: { accessToken: string } }).tokens.accessToken,
    )
    expect(payload.sub).toBe(accountId)
    expect(payload.pfl).toBeUndefined()
  })

  test('rotação re-deriva pfl; perfil ARQUIVADO encerra a sessão sem promover para conta', async () => {
    const { app, accountId, profilesRepo } = await setup()
    const sel = (await (
      await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(accountId)))
    ).json()) as { tokens: { refreshToken: string } }
    const r1 = (await (
      await app.handle(post('/auth/refresh', { refreshToken: sel.tokens.refreshToken }))
    ).json()) as { tokens: { accessToken: string; refreshToken: string } }
    expect(decodeJwt(r1.tokens.accessToken).sub).toBe(PROFILE_ID)
    expect(decodeJwt(r1.tokens.accessToken).pfl).toMatchObject({ accountId })

    // A regra vale também para as famílias antigas, sem contexto Kids.
    await profilesRepo.archiveOwned({ profileId: PROFILE_ID, accountUserId: accountId }, new Date())
    const r2 = await app.handle(post('/auth/refresh', { refreshToken: r1.tokens.refreshToken }))
    expect(r2.status).toBe(401)
    expect(await r2.json()).not.toHaveProperty('tokens')
  })

  test('ownership: selecionar perfil de OUTRA conta → 404', async () => {
    const { app } = await setup()
    const OTHER = '44444444-4444-4444-8444-444444444444'
    expect(
      (await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(OTHER))))
        .status,
    ).toBe(404)
  })

  test('impersonação: selecionar perfil PROPAGA o ator (claim act + TTL curto) — não lava a sessão', async () => {
    const { app, accountId, users, authTokens } = await setup()
    const actorId = '99999999-9999-4999-8999-999999999999'
    users.seed(
      UserAggregate.restore({
        id: actorId,
        version: 0,
        email: 'admin@example.com',
        passwordHash: 'hashed:x',
        firstName: 'Ana',
        lastName: 'Admin',
        passwordSetAt: null,
        role: 'admin',
        status: 'active',
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    )
    const account = await users.findById(accountId)
    const actor = await users.findById(actorId)
    if (!account || !actor) throw new Error('fixture de impersonação inválida')
    const current = await authTokens.issueForUser(account, {
      impersonation: {
        actorId,
        act: { sub: actorId, email: actor.email, name: actor.fullName, mode: 'write' },
      },
    })
    // O gateway injeta `x-auth-impersonator-id` (claim `act.sub`) numa sessão de suporte.
    const res = await app.handle(
      req(
        'POST',
        `/auth/profiles/${PROFILE_ID}/select`,
        {
          ...gwAccount(accountId),
          'x-auth-impersonator-id': actorId,
        },
        { refreshToken: current.refreshToken },
      ),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      tokens: { accessToken: string; refreshToken: string; refreshExpiresIn: number }
    }
    const payload = decodeJwt(body.tokens.accessToken)
    expect(payload.sub).toBe(PROFILE_ID)
    expect(payload.pfl).toMatchObject({ accountId })
    // A claim `act` SOBREVIVE ao select (o banner de impersonação segue ligado).
    expect(payload.act).toMatchObject({ sub: actorId, mode: 'readonly' })
    // TTL CURTO da impersonação (7200s) — não os 30 dias normais: a sessão de
    // suporte morre sozinha em vez de virar acesso longo e sem rastro do ator.
    expect(body.tokens.refreshExpiresIn).toBe(7200)

    const exited = await app.handle(
      req(
        'POST',
        '/auth/profile-session/exit',
        { ...gwProfile(PROFILE_ID, accountId), 'x-auth-impersonator-id': actorId },
        { password: REGISTER_BODY.password, refreshToken: body.tokens.refreshToken },
      ),
    )
    expect(exited.status).toBe(200)
    const exitPayload = decodeJwt(
      ((await exited.json()) as { tokens: { accessToken: string } }).tokens.accessToken,
    )
    expect(exitPayload.sub).toBe(accountId)
    expect(exitPayload.pfl).toBeUndefined()
    expect(exitPayload.act).toMatchObject({ sub: actorId, mode: 'readonly' })
  })

  test('impersonação: ator sumido/inativo no select → negado (403)', async () => {
    const { app, accountId } = await setup()
    const res = await app.handle(
      req('POST', `/auth/profiles/${PROFILE_ID}/select`, {
        ...gwAccount(accountId),
        'x-auth-impersonator-id': 'ffffffff-ffff-4fff-8fff-ffffffffffff', // não existe no repo
      }),
    )
    expect(res.status).toBe(403)
  })

  test('admin lista os perfis de uma conta (GET /auth/admin/users/:id/profiles)', async () => {
    const { app, accountId } = await setup() // seeds PROFILE_ID na conta
    const adminHeaders = {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': '99999999-9999-4999-8999-999999999999',
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
    const res = await app.handle(
      req('GET', `/auth/admin/users/${accountId}/profiles`, adminHeaders),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { profiles: { id: string; name: string }[] }
    expect(body.profiles.map((p) => p.id)).toContain(PROFILE_ID)
  })
})

describe('Auth audit log (/auth/internal/audit + /auth/admin/audit)', () => {
  const ACTOR = '00000000-0000-4000-8000-000000000aaa'
  const EVENT = {
    actorId: ACTOR,
    actorEmail: 'admin@example.com',
    actorRole: 'admin',
    action: 'members-admin-grant',
    method: 'POST',
    path: '/members/admin/entitlements',
    targetId: '00000000-0000-4000-8000-000000000bbb',
    status: 201,
    ip: '9.9.9.9',
    userAgent: 'jest',
    requestId: 'req-1',
  }
  function adminHeaders(role: string) {
    return {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': crypto.randomUUID(),
      'x-auth-user-role': role,
      'x-auth-user-status': 'active',
    }
  }
  function getReq(path: string, headers: Record<string, string> = {}) {
    return new Request(`http://localhost${path}`, { headers })
  }

  test('write S2S exige x-internal-token (ausente/errado → 401)', async () => {
    const { app } = buildApp()
    expect((await app.handle(post('/auth/internal/audit', EVENT))).status).toBe(401)
    expect(
      (await app.handle(post('/auth/internal/audit', EVENT, { 'x-internal-token': 'errado' })))
        .status,
    ).toBe(401)
  })

  test('write S2S grava e a leitura admin devolve o registro', async () => {
    const { app, auditLogs } = buildApp()
    const w = await app.handle(
      post('/auth/internal/audit', EVENT, { 'x-internal-token': INTERNAL_TOKEN }),
    )
    expect(w.status).toBe(201)
    expect(auditLogs.logs).toHaveLength(1)

    const r = await app.handle(getReq('/auth/admin/audit', adminHeaders('admin')))
    expect(r.status).toBe(200)
    const body = (await r.json()) as { items: { action: string; actorId: string }[]; total: number }
    expect(body.total).toBe(1)
    expect(body.items[0]?.action).toBe('members-admin-grant')
    expect(body.items[0]?.actorId).toBe(ACTOR)
  })

  test('leitura admin: staff → 403 (sensível, só admin+); filtro por actorId', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/internal/audit', EVENT, { 'x-internal-token': INTERNAL_TOKEN }))
    await app.handle(
      post(
        '/auth/internal/audit',
        { ...EVENT, actorId: '00000000-0000-4000-8000-000000000ccc', requestId: 'req-2' },
        { 'x-internal-token': INTERNAL_TOKEN },
      ),
    )
    expect((await app.handle(getReq('/auth/admin/audit', adminHeaders('staff')))).status).toBe(403)

    const r = await app.handle(getReq(`/auth/admin/audit?actorId=${ACTOR}`, adminHeaders('admin')))
    const body = (await r.json()) as { total: number }
    expect(body.total).toBe(1)
  })

  test('leitura admin: actorId inválido é 400 na borda', async () => {
    const { app } = buildApp()
    const r = await app.handle(
      getReq('/auth/admin/audit?actorId=not-a-uuid', adminHeaders('admin')),
    )
    expect(r.status).toBe(400)
  })
})

describe('Kids: sessão adulta curta, login recente nos dados sensíveis e fluxo antigo de perfis', () => {
  const PROFILE_ID = '66666666-6666-4666-8666-666666666666'
  const nowSeconds = () => Math.floor(Date.now() / 1000)
  function req(
    method: string,
    path: string,
    headers: Record<string, string>,
    body?: unknown,
  ): Request {
    return new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  }
  const gwAccount = (accountId: string, extra: Record<string, string> = {}) => ({
    'x-internal-token': INTERNAL_TOKEN,
    'x-auth-user-id': accountId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    ...extra,
  })
  // O que o Gateway injeta na sessão regular do responsável (SID e hora do login).
  const gwParent = (accountId: string, authenticatedAt: number) =>
    gwAccount(accountId, {
      'x-auth-regular-session-id': randomUUID(),
      'x-auth-session-auth-time': String(authenticatedAt),
    })
  async function setup() {
    const built = buildApp()
    const reg = (await (await built.app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      user: { id: string }
    }
    const accountId = reg.user.id
    built.profilesRepo.seedReady(
      ProfileAggregate.create({
        id: PROFILE_ID,
        accountUserId: accountId,
        name: 'Sofia',
        birthDate: '2016-05-01',
      }),
    )
    return { ...built, accountId }
  }
  async function code(res: Response) {
    return ((await res.json()) as { error?: { code?: string } }).error?.code
  }

  test('o antigo login Kids não tem mais o prazo de 12 horas: é a sessão regular (corte da área dos pais)', async () => {
    const { app } = buildApp()
    await app.handle(post('/auth/register', REGISTER_BODY))
    const login = async (platform: string) =>
      (
        (await (
          await app.handle(
            post('/auth/login', {
              email: REGISTER_BODY.email,
              password: REGISTER_BODY.password,
              platform,
            }),
          )
        ).json()) as { tokens: { refreshExpiresIn: number } }
      ).tokens
    expect((await login('kids')).refreshExpiresIn).toBeGreaterThan(24 * 60 * 60)
    expect((await login('main')).refreshExpiresIn).toBeGreaterThan(24 * 60 * 60)
  })

  test('arquivar perfil pede login recente do responsável', async () => {
    const { app, accountId } = await setup()
    const stale = await app.handle(
      req('DELETE', `/auth/profiles/${PROFILE_ID}`, gwParent(accountId, nowSeconds() - 16 * 60)),
    )
    expect(stale.status).toBe(403)
    expect(await code(stale)).toBe('PARENT_REAUTH_REQUIRED')
    expect(
      (
        await app.handle(
          req('DELETE', `/auth/profiles/${PROFILE_ID}`, gwParent(accountId, nowSeconds() - 60)),
        )
      ).status,
    ).toBe(200)
  })

  test('mudar nascimento ou perfil público pede login recente; reenviar o mesmo valor não pede', async () => {
    const { app, accountId } = await setup()
    const stale = gwParent(accountId, nowSeconds() - 16 * 60)
    const patch = (headers: Record<string, string>, body: unknown) =>
      app.handle(req('PATCH', `/auth/profiles/${PROFILE_ID}`, headers, body))
    // O formulário dos pais reenvia tudo ao trocar só o nome.
    expect(
      (
        await patch(stale, {
          name: 'Sofia Maria',
          birthDate: '2016-05-01',
          publicProfileEnabled: false,
        })
      ).status,
    ).toBe(200)
    const birth = await patch(stale, { birthDate: '2016-06-01' })
    expect(birth.status).toBe(403)
    expect(await code(birth)).toBe('PARENT_REAUTH_REQUIRED')
    const toggle = await patch(stale, { publicProfileEnabled: true })
    expect(toggle.status).toBe(403)
    expect(await code(toggle)).toBe('PARENT_REAUTH_REQUIRED')
    const recent = gwParent(accountId, nowSeconds() - 60)
    expect((await patch(recent, { publicProfileEnabled: true })).status).toBe(200)
    expect((await patch(recent, { birthDate: '2016-06-01' })).status).toBe(200)
    // Hora de login ilegível vale como antiga (falha fechada).
    expect((await patch(gwParent(accountId, 0), { birthDate: '2016-07-01' })).status).toBe(403)
    // Sem responsável declarado (sem SID regular) não há a exigência.
    expect((await patch(gwAccount(accountId), { birthDate: '2016-07-01' })).status).toBe(200)
  })

  test('seleção e saída antigas recusam qualquer sessão do Kids no próprio Auth', async () => {
    const { app, accountId, refreshTokens } = await setup()
    // `school` é a sessão do crachá (E5): também um contexto Kids, nunca a conta.
    for (const kind of ['student', 'school']) {
      const headers = gwAccount(accountId, { 'x-auth-kids-context': kind })
      const select = await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, headers))
      expect(select.status).toBe(403)
      expect(await code(select)).toBe('KIDS_CONTEXT_FORBIDDEN')
      const exit = await app.handle(
        req(
          'POST',
          '/auth/profile-session/exit',
          { ...headers, 'x-auth-account-id': accountId },
          { password: REGISTER_BODY.password },
        ),
      )
      expect(exit.status).toBe(403)
      expect(await code(exit)).toBe('KIDS_CONTEXT_FORBIDDEN')
    }
    // A sessão do crachá também não lista, cria nem arquiva perfis (o `x-auth-user-id` dela é o
    // perfil do aluno, sem conta).
    const school = gwAccount(accountId, {
      'x-auth-kids-context': 'school',
      'x-auth-kids-institution-id': crypto.randomUUID(),
    })
    for (const request of [
      req('GET', '/auth/profiles', school),
      req('POST', '/auth/profiles', school, {
        requestId: crypto.randomUUID(),
        name: 'Outra criança',
        birthDate: '2016-05-10',
      }),
      req('DELETE', `/auth/profiles/${PROFILE_ID}`, school),
    ]) {
      const refused = await app.handle(request)
      expect(refused.status).toBe(403)
      expect(await code(refused)).toBe('KIDS_CONTEXT_FORBIDDEN')
    }
    // Sem o header (Gateway antigo), o refresh da família Kids também denuncia o contexto.
    const refreshToken = 'refresh-de-uma-familia-kids'
    await refreshTokens.create({
      id: crypto.randomUUID(),
      userId: accountId,
      familyId: crypto.randomUUID(),
      tokenHash: sha256Hex(refreshToken),
      expiresAt: new Date(Date.now() + 3_600_000),
      kidsContext: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
    })
    const viaRefresh = await app.handle(
      req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(accountId), { refreshToken }),
    )
    expect(viaRefresh.status).toBe(403)
    expect(await code(viaRefresh)).toBe('KIDS_CONTEXT_FORBIDDEN')
  })

  test('GET /auth/me numa sessão de perfil devolve só o próprio perfil, sem a ficha do responsável', async () => {
    const { app, accountId } = await setup()
    const selected = (await (
      await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(accountId)))
    ).json()) as { tokens: { accessToken: string } }
    const me = await app.handle(
      req('GET', '/auth/me', { authorization: `Bearer ${selected.tokens.accessToken}` }),
    )
    expect(me.status).toBe(200)
    const body = (await me.json()) as Record<string, unknown>
    expect(body.user).toBeUndefined()
    expect((body.profile as Record<string, unknown>).fullName).toBeUndefined()
    expect(body.profile).toMatchObject({
      id: PROFILE_ID,
      name: 'Criador(a)',
      birthDate: '2016-05-01',
    })
    expect(JSON.stringify(body).toLowerCase()).not.toContain(REGISTER_BODY.email.toLowerCase())
  })
})

describe('Kids: fala da criança (voz → texto), consentimento dos pais por criança', () => {
  const PROFILE_ID = '77777777-7777-4777-8777-777777777777'
  const nowSeconds = () => Math.floor(Date.now() / 1000)
  function req(
    method: string,
    path: string,
    headers: Record<string, string>,
    body?: unknown,
  ): Request {
    return new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  }
  const gwAccount = (accountId: string, extra: Record<string, string> = {}) => ({
    'x-internal-token': INTERNAL_TOKEN,
    'x-auth-user-id': accountId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    ...extra,
  })
  // Responsável na sessão regular (o Gateway injeta o SID e a hora do login).
  const gwParent = (accountId: string, authenticatedAt: number) =>
    gwAccount(accountId, {
      'x-auth-regular-session-id': randomUUID(),
      'x-auth-session-auth-time': String(authenticatedAt),
    })
  // Suporte "entrando como" o responsável: o Gateway injeta o ator em `x-auth-impersonator-id`.
  const gwSupport = (accountId: string) =>
    gwAccount(accountId, { 'x-auth-impersonator-id': 'ffffffff-ffff-4fff-8fff-ffffffffffff' })
  // A própria criança (sessão de perfil): o Gateway injeta `x-auth-account-id`.
  const gwChild = (accountId: string) =>
    gwAccount(PROFILE_ID, { 'x-auth-account-id': accountId, 'x-auth-kids-context': 'student' })
  async function setup() {
    const built = buildApp()
    built.allowance.maxProfiles = 5
    const reg = (await (await built.app.handle(post('/auth/register', REGISTER_BODY))).json()) as {
      user: { id: string }
    }
    const accountId = reg.user.id
    built.profilesRepo.seedReady(
      ProfileAggregate.create({
        birthDate: '2016-05-10',
        id: PROFILE_ID,
        accountUserId: accountId,
        name: 'Sofia',
      }),
    )
    const patchProfile = (headers: Record<string, string>, body: unknown) =>
      built.app.handle(req('PATCH', `/auth/profiles/${PROFILE_ID}`, headers, body))
    const stored = () => built.profilesRepo.byId.get(PROFILE_ID)
    return { ...built, accountId, patchProfile, stored }
  }
  async function errorOf(res: Response) {
    return ((await res.json()) as { error?: { code?: string; message?: string } }).error
  }

  test('perfil antigo vem com a fala desligada; a lista e o /auth/me da criança devolvem o campo', async () => {
    const { app, accountId, patchProfile } = await setup()
    const list = (await (
      await app.handle(req('GET', '/auth/profiles', gwAccount(accountId)))
    ).json()) as { profiles: Array<Record<string, unknown>> }
    expect(list.profiles[0]?.voiceInputEnabled).toBe(false)
    // A data do consentimento nunca sai na view.
    expect(list.profiles[0]).not.toHaveProperty('voiceInputEnabledAt')

    // É pelo `GET /auth/me` da sessão da criança que o app Kids lê a preferência.
    const selected = (await (
      await app.handle(req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwAccount(accountId)))
    ).json()) as { tokens: { accessToken: string } }
    const me = async () =>
      (
        (await (
          await app.handle(
            req('GET', '/auth/me', { authorization: `Bearer ${selected.tokens.accessToken}` }),
          )
        ).json()) as { profile: Record<string, unknown> }
      ).profile
    expect((await me()).voiceInputEnabled).toBe(false)

    expect(
      (await patchProfile(gwParent(accountId, nowSeconds() - 60), { voiceInputEnabled: true }))
        .status,
    ).toBe(200)
    // O mesmo token já enxerga a mudança: o /me lê o perfil fresco do repositório.
    const after = await me()
    expect(after.voiceInputEnabled).toBe(true)
    expect(after).not.toHaveProperty('voiceInputEnabledAt')
  })

  test('a criança não liga nem desliga a própria fala (403 com mensagem clara)', async () => {
    const { accountId, patchProfile, stored } = await setup()
    for (const voiceInputEnabled of [true, false]) {
      const res = await patchProfile(gwChild(accountId), { voiceInputEnabled })
      expect(res.status).toBe(403)
      expect(await errorOf(res)).toEqual({
        code: 'FORBIDDEN',
        message: 'A fala da criança só pode ser alterada pelos responsáveis',
      })
    }
    expect(stored()?.voiceInputEnabled).toBe(false)
    // A identidade também é exclusiva do responsável.
    expect((await patchProfile(gwChild(accountId), { name: 'Sofia S' })).status).toBe(403)
  })

  test('o suporte nunca liga, mas pode desligar', async () => {
    const { accountId, patchProfile, stored, profilesRepo } = await setup()
    const denied = await patchProfile(gwSupport(accountId), { voiceInputEnabled: true })
    expect(denied.status).toBe(403)
    expect(await errorOf(denied)).toEqual({
      code: 'FORBIDDEN',
      message:
        'Só os responsáveis podem ligar a fala da criança. A equipe de suporte pode apenas desligar.',
    })
    expect(stored()?.voiceInputEnabled).toBe(false)

    // Os pais ligam; o suporte reenviar o mesmo valor (editando o nome) não é ligar.
    await patchProfile(gwParent(accountId, nowSeconds() - 60), { voiceInputEnabled: true })
    expect(
      (await patchProfile(gwSupport(accountId), { name: 'Sofia M', voiceInputEnabled: true }))
        .status,
    ).toBe(200)
    // E desligar pela equipe é permitido.
    const off = await patchProfile(gwSupport(accountId), { voiceInputEnabled: false })
    expect(off.status).toBe(200)
    expect(stored()?.voiceInputEnabled).toBe(false)

    // A trilha do consentimento: os pais ligaram, o suporte (ator real do header) desligou. A
    // recusa e o reenvio do mesmo valor não viraram linha.
    expect(profilesRepo.voiceInputEvents).toEqual([
      {
        profileId: PROFILE_ID,
        accountUserId: accountId,
        enabled: true,
        actor: 'parent',
        impersonatorId: null,
        at: expect.any(Date),
      },
      {
        profileId: PROFILE_ID,
        accountUserId: accountId,
        enabled: false,
        actor: 'support',
        impersonatorId: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        at: expect.any(Date),
      },
    ])
  })

  test('ligar pede login recente do responsável; desligar não pede', async () => {
    const { accountId, patchProfile, stored } = await setup()
    const stale = gwParent(accountId, nowSeconds() - 16 * 60)
    const turnOnStale = await patchProfile(stale, { voiceInputEnabled: true })
    expect(turnOnStale.status).toBe(403)
    expect((await errorOf(turnOnStale))?.code).toBe('PARENT_REAUTH_REQUIRED')
    // Hora de login ilegível vale como antiga (falha fechada).
    expect((await patchProfile(gwParent(accountId, 0), { voiceInputEnabled: true })).status).toBe(
      403,
    )
    expect(stored()?.voiceInputEnabled).toBe(false)

    const on = (await (
      await patchProfile(gwParent(accountId, nowSeconds() - 60), { voiceInputEnabled: true })
    ).json()) as { profile: { voiceInputEnabled: boolean } }
    expect(on.profile.voiceInputEnabled).toBe(true)
    expect(stored()?.voiceInputEnabledAt).toBeInstanceOf(Date)

    // Formulário dos pais reenviando tudo ao trocar só o nome: não pede login de novo.
    expect(
      (await patchProfile(stale, { name: 'Sofia Maria', voiceInputEnabled: true })).status,
    ).toBe(200)
    // Desligar com login antigo: livre (voltar à opção mais protetiva não tem obstáculo).
    const off = await patchProfile(stale, { voiceInputEnabled: false })
    expect(off.status).toBe(200)
    expect(stored()?.voiceInputEnabled).toBe(false)
    expect(stored()?.voiceInputEnabledAt).toBeNull()
  })

  test('o perfil público segue pedindo login recente nos DOIS sentidos (sem mudança)', async () => {
    const { accountId, patchProfile } = await setup()
    const recent = gwParent(accountId, nowSeconds() - 60)
    const stale = gwParent(accountId, nowSeconds() - 16 * 60)
    expect((await patchProfile(recent, { publicProfileEnabled: true })).status).toBe(200)
    const off = await patchProfile(stale, { publicProfileEnabled: false })
    expect(off.status).toBe(403)
    expect((await errorOf(off))?.code).toBe('PARENT_REAUTH_REQUIRED')
  })

  test('criar já com a fala ligada pede login recente e nunca vem do suporte', async () => {
    const { app, accountId, profilesRepo } = await setup()
    const create = (headers: Record<string, string>, body: Record<string, unknown>) =>
      app.handle(
        req('POST', '/auth/profiles', headers, {
          birthDate: '2016-05-10',
          requestId: randomUUID(),
          ...body,
        }),
      )
    const before = profilesRepo.byId.size

    const stale = await create(gwParent(accountId, nowSeconds() - 16 * 60), {
      name: 'Théo',
      voiceInputEnabled: true,
    })
    expect(stale.status).toBe(403)
    expect((await errorOf(stale))?.code).toBe('PARENT_REAUTH_REQUIRED')
    const support = await create(gwSupport(accountId), { name: 'Théo', voiceInputEnabled: true })
    expect(support.status).toBe(403)
    expect((await errorOf(support))?.code).toBe('FORBIDDEN')
    // Nenhum perfil foi criado pelas tentativas recusadas.
    expect(profilesRepo.byId.size).toBe(before)

    // Criar sem o campo ou com false não muda nada (nem com login antigo).
    for (const body of [{ name: 'Bia' }, { name: 'Lia', voiceInputEnabled: false }]) {
      const res = await create(gwParent(accountId, nowSeconds() - 16 * 60), body)
      expect(res.status).toBe(201)
      const created = (await res.json()) as { profile: { voiceInputEnabled: boolean } }
      expect(created.profile.voiceInputEnabled).toBe(false)
    }

    const ok = await create(gwParent(accountId, nowSeconds() - 60), {
      name: 'Théo',
      voiceInputEnabled: true,
    })
    expect(ok.status).toBe(201)
    const created = (await ok.json()) as { profile: { id: string; voiceInputEnabled: boolean } }
    expect(created.profile.voiceInputEnabled).toBe(true)
    expect(profilesRepo.byId.get(created.profile.id)?.voiceInputEnabledAt).toBeInstanceOf(Date)
  })
})

// Famílias e Escolas, lote 14: o serviço `institutions` cria o perfil da criança inscrita pelo
// código, depois do pagamento (`POST /auth/internal/profiles`, S2S pelo token interno).
describe('Auth — perfil criado pela inscrição do código (rota interna)', () => {
  const path = '/auth/internal/profiles'
  const internal = { 'x-internal-token': INTERNAL_TOKEN }

  function seed(
    users: InMemoryUserRepository,
    status: UserStatus = 'active',
    role: UserRole = 'customer',
  ) {
    const id = randomUUID()
    const now = new Date()
    users.seed(
      UserAggregate.restore({
        id,
        version: 0,
        email: `familia-${id}@example.com`,
        passwordHash: 'hashed:x',
        firstName: 'Paula',
        lastName: 'Lima',
        passwordSetAt: null,
        role,
        status,
        phone: null,
        signupSource: null,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      }),
    )
    return id
  }

  const body = (accountId: string, over: Record<string, unknown> = {}) => ({
    requestId: '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a',
    accountId,
    name: 'Theo Lima',
    birthDate: '2017-04-10',
    ...over,
  })

  async function code(res: Response): Promise<string | undefined> {
    return ((await res.json()) as { error?: { code?: string } }).error?.code
  }

  test('sem o token interno → 401; com ele, cria dentro do teto, com consentimentos desligados', async () => {
    const { app, users, allowance, profilesRepo } = buildApp()
    const accountId = seed(users)
    allowance.maxProfiles = 2
    expect((await app.handle(post(path, body(accountId)))).status).toBe(401)
    const res = await app.handle(post(path, body(accountId), internal))
    expect(res.status).toBe(201)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const { profile } = (await res.json()) as { profile: { id: string; name: string } }
    expect(profile.name).toBe('Theo Lima')
    const stored = profilesRepo.byId.get(profile.id)
    expect(stored).toMatchObject({
      accountUserId: accountId,
      name: 'Theo Lima',
      birthDate: '2017-04-10',
      publicProfileEnabled: false,
      voiceInputEnabled: false,
    })
  })

  test('repetir o mesmo requestId devolve o mesmo perfil (201); com outros dados → 409', async () => {
    const { app, users, allowance, profilesRepo } = buildApp()
    const accountId = seed(users)
    allowance.maxProfiles = 2
    const first = (await (await app.handle(post(path, body(accountId), internal))).json()) as {
      profile: { id: string }
    }
    const again = await app.handle(post(path, body(accountId), internal))
    expect(again.status).toBe(201)
    expect(((await again.json()) as { profile: { id: string } }).profile.id).toBe(first.profile.id)
    expect(
      [...profilesRepo.byId.values()].filter((p) => p.accountUserId === accountId),
    ).toHaveLength(1)
    const other = await app.handle(post(path, body(accountId, { name: 'Outro Nome' }), internal))
    expect([other.status, await code(other)]).toEqual([409, 'PROFILE_CREATION_CONFLICT'])
  })

  test('o teto do plano vale (também para conta da equipe: aqui não há privilégio)', async () => {
    const { app, users, allowance } = buildApp()
    const accountId = seed(users)
    allowance.maxProfiles = 1
    expect((await app.handle(post(path, body(accountId), internal))).status).toBe(201)
    const second = await app.handle(
      post(path, body(accountId, { requestId: randomUUID(), name: 'Lia Lima' }), internal),
    )
    expect([second.status, await code(second)]).toEqual([409, 'PROFILE_LIMIT_REACHED'])
    const staff = seed(users, 'active', 'admin')
    allowance.maxProfiles = 0
    const res = await app.handle(post(path, body(staff, { requestId: randomUUID() }), internal))
    expect([res.status, await code(res)]).toEqual([409, 'PROFILE_LIMIT_REACHED'])
  })

  test('conta inexistente → 404; conta inativa → 403', async () => {
    const { app, users, allowance } = buildApp()
    allowance.maxProfiles = 2
    const missing = await app.handle(post(path, body(randomUUID()), internal))
    expect([missing.status, await code(missing)]).toEqual([404, 'USER_NOT_FOUND'])
    const blocked = seed(users, 'blocked')
    const inativa = await app.handle(post(path, body(blocked), internal))
    expect([inativa.status, await code(inativa)]).toEqual([403, 'USER_NOT_ACTIVE'])
  })

  test('a mesma régua do cadastro de sempre: nome de 3 a 60, data real e menos de 18 anos', async () => {
    const { app, users, allowance } = buildApp()
    const accountId = seed(users)
    allowance.maxProfiles = 5
    for (const over of [
      { name: 'Lu' },
      { name: 'a'.repeat(61) },
      { requestId: 'nao-e-uuid' },
      { birthDate: '10/04/2017' },
      { birthDate: '2999-01-01' },
      { birthDate: null },
    ]) {
      const res = await app.handle(
        post(path, body(accountId, { requestId: randomUUID(), ...over }), internal),
      )
      expect(res.status).toBe(400)
    }
    const adult = await app.handle(
      post(path, body(accountId, { requestId: randomUUID(), birthDate: '1990-01-01' }), internal),
    )
    expect([adult.status, await code(adult)]).toEqual([400, 'PROFILE_AGE_RESTRICTED'])
  })
})

// E1 do Sistema Zero Escola (04/12/2026): a rota interna das idades dos perfis
// (`POST /auth/internal/profiles/ages`, da área de clínica e parceira, lote 19) saiu.
test('a rota interna das idades dos perfis saiu (E1)', async () => {
  const { app } = buildApp()
  const res = await app.handle(
    post(
      '/auth/internal/profiles/ages',
      { profileIds: [randomUUID()] },
      { 'x-internal-token': INTERNAL_TOKEN },
    ),
  )
  expect(res.status).toBe(404)
})

test('diretório atual da equipe está registrado no servidor com origem privada e serviço selecionado', async () => {
  let calls = 0
  const service = new ReadStaffRecipientDirectoryService({
      read: async () => {
        calls++
        throw new ForbiddenError('Ator de ensaio sem sessão real.')
      },
    }),
    { app } = buildApp({ staffRecipientDirectory: service }),
    path = '/auth/internal/staff-recipient-directory',
    body = {
      actor: { userId: randomUUID(), sessionId: randomUUID() },
      query: { kind: 'select', profileIds: [randomUUID()] },
    },
    headers = { 'x-internal-token': INTERNAL_TOKEN }
  expect((await app.handle(post(path, body))).status).toBe(401)
  expect(
    (await app.handle(post(path, body, { ...headers, authorization: 'Bearer browser' }))).status,
  ).toBe(401)
  expect((await app.handle(post(path, { ...body, privileged: true }, headers))).status).toBe(400)
  expect(calls).toBe(0)
  expect((await app.handle(post(path, body, headers))).status).toBe(403)
  expect(calls).toBe(1)
})

test('fatos de participante Pensa estão registrados com consumidor exclusivo antes do port', async () => {
  let calls = 0
  const service = new ReadPensaParticipantFactsService({
      read: async () => {
        calls++
        throw new PensaParticipantFactsUnavailableError()
      },
    }),
    { app } = buildApp({ pensaParticipantFacts: service }),
    path = '/auth/internal/pensa-participant-facts',
    now = Date.now(),
    body = {
      purpose: 'pensa_participant_facts_v1',
      operationId: randomUUID(),
      target: {
        identity: { kind: 'adult_account', accountId: randomUUID() },
        generationCreatedAt: '2020-01-01T00:00:00.123456Z',
      },
      window: {
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 2000).toISOString(),
      },
    },
    headers = { 'x-internal-token': INTERNAL_TOKEN, 'x-consumer-id': 'members' }
  expect((await app.handle(post(path, body))).status).toBe(401)
  expect((await app.handle(post(path, body, { ...headers, 'x-consumer-id': 'hub' }))).status).toBe(
    401,
  )
  expect((await app.handle(post(path, { ...body, role: 'admin' }, headers))).status).toBe(400)
  expect(calls).toBe(0)
  const reply = await app.handle(post(path, body, headers))
  expect(reply.status).toBe(503)
  expect(reply.headers.get('cache-control')).toContain('no-store')
  expect(calls).toBe(1)
})

test('estado de destinatários para entregas está registrado no servidor e traduz falha sem conferir aprovação de job', async () => {
  let calls = 0
  const service = new ReadConversationDeliveryLifecycleService({
      read: async () => {
        calls++
        throw new ConversationDeliveryLifecycleUnavailableError()
      },
    }),
    { app } = buildApp({ conversationDeliveryLifecycle: service }),
    path = '/auth/internal/conversation-delivery-lifecycle',
    body = {
      purpose: 'conversation_delivery',
      operationId: randomUUID(),
      profileIds: [randomUUID()],
    },
    headers = { 'x-internal-token': INTERNAL_TOKEN }
  expect((await app.handle(post(path, body))).status).toBe(401)
  expect(
    (await app.handle(post(path, body, { ...headers, authorization: 'Bearer browser' }))).status,
  ).toBe(401)
  expect((await app.handle(post(path, { ...body, allowDeleted: true }, headers))).status).toBe(400)
  expect(calls).toBe(0)
  expect((await app.handle(post(path, body, headers))).status).toBe(503)
  expect(calls).toBe(1)
})

test('casos da remoção adulta estão registrados no servidor com token/schema antes da aplicação', async () => {
  let calls = 0
  const unavailable = async () => {
      calls++
      throw new AdultRemovalCaseUnavailableError()
    },
    service = new AdultRemovalCaseService({
      capture: unavailable,
      cancel: unavailable,
      read: unavailable,
    }),
    { app } = buildApp({ adultRemovalCases: service }),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    capture = {
      actor,
      command: {
        id: randomUUID(),
        target: { kind: 'adult_account', accountId: randomUUID() },
        expectedAccountVersion: 0,
        expectedAccountCreatedAt: '2026-11-29T12:00:00.000000Z',
        reason: 'Análise administrativa sem executar a remoção.',
      },
    },
    cancel = {
      actor,
      command: {
        caseId: capture.command.id,
        expectedScopeHash: '0'.repeat(64),
        reason: 'Cancelamento administrativo sem remover identidades.',
      },
    },
    read = { actor, caseId: capture.command.id },
    headers = { 'x-internal-token': INTERNAL_TOKEN }
  for (const [action, body] of [
    ['capture', capture],
    ['cancel', cancel],
    ['read', read],
  ] as const) {
    const path = `/auth/internal/adult-removal-cases/${action}`
    expect((await app.handle(post(path, body))).status).toBe(401)
    expect((await app.handle(post(path, { ...body, approvedPurpose: true }, headers))).status).toBe(
      400,
    )
    const result = await app.handle(post(path, body, headers))
    expect(result.status).toBe(503)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(calls).toBe(3)
})

test('confirmação da remoção adulta V2 é privada, estrita e não aceita aprovação do navegador', async () => {
  let calls = 0
  const unavailable = async () => {
      calls++
      throw new AdultRemovalCaseUnavailableError()
    },
    service = new AdultRemovalOperationService({ confirm: unavailable, read: unavailable }),
    { app } = buildApp({ adultRemovalOperations: service }),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    confirm = {
      actor,
      command: {
        operationId: randomUUID(),
        caseId: randomUUID(),
        target: { kind: 'adult_account', accountId: randomUUID() },
        expectedCaptureHash: 'a'.repeat(64),
        expectedScopeHash: 'b'.repeat(64),
        reason: 'Pedido de remoção conferido pela equipe com a família.',
      },
    },
    read = { actor, operationId: confirm.command.operationId },
    headers = { 'x-internal-token': INTERNAL_TOKEN }
  for (const [action, body] of [
    ['confirm', confirm],
    ['read', read],
  ] as const) {
    const path = `/auth/internal/adult-removal-operations/${action}`
    expect((await app.handle(post(path, body))).status).toBe(401)
    expect(
      (await app.handle(post(path, body, { ...headers, authorization: 'Bearer x' }))).status,
    ).toBe(401)
    expect(
      (await app.handle(post(path, body, { ...headers, 'x-auth-user-id': actor.userId }))).status,
    ).toBe(401)
    expect((await app.handle(post(path, { ...body, approved: true }, headers))).status).toBe(400)
    const result = await app.handle(post(path, body, headers))
    expect(result.status).toBe(503)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
  }
  // Motivo curto não chega ao repositório.
  expect(
    (
      await app.handle(
        post(
          '/auth/internal/adult-removal-operations/confirm',
          { actor, command: { ...confirm.command, reason: 'curto' } },
          headers,
        ),
      )
    ).status,
  ).toBe(400)
  expect(calls).toBe(2)
})

test('painel da remoção V2 usa só a sessão regular própria da equipe e repassa o ator do Gateway', async () => {
  const seen: { userId: string; sessionId: string }[] = [],
    record = async (request: { actor: { userId: string; sessionId: string } }) => {
      seen.push(request.actor)
      throw new AdultRemovalCaseUnavailableError()
    },
    panel = {
      adultRemovalPreflight: new ReadAdultRemovalPreflightService({ read: record as never }),
      adultRemovalCases: new AdultRemovalCaseService({
        capture: record as never,
        cancel: record as never,
        read: record as never,
      }),
      adultRemovalOperations: new AdultRemovalOperationService({
        confirm: record as never,
        read: record as never,
      }),
      adultRemovalFinalizations: { read: async () => null },
      adultRemovalRecovery: new ReadAdultRemovalRecoveryService({
        read: async () => {
          throw new Error('Esta prova não deve consultar a recuperação.')
        },
      }),
    },
    { app } = buildApp(panel),
    userId = randomUUID(),
    sessionId = randomUUID(),
    headers = {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': userId,
      'x-auth-regular-session-id': sessionId,
    },
    path = '/auth/admin/adult-removal/preflight',
    body = { accountId: randomUUID() }
  expect((await app.handle(post(path, body, { 'x-auth-user-id': userId }))).status).toBe(401)
  expect(
    (await app.handle(post(path, body, { ...headers, 'x-auth-impersonator-id': randomUUID() })))
      .status,
  ).toBe(403)
  expect(
    (
      await app.handle(
        post(path, body, { 'x-internal-token': INTERNAL_TOKEN, 'x-auth-user-id': userId }),
      )
    ).status,
  ).toBe(401)
  expect((await app.handle(post(path, { ...body, approved: true }, headers))).status).toBe(400)
  const response = await app.handle(post(path, body, headers))
  expect(response.status).toBe(503)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const confirm = await app.handle(
    post(
      '/auth/admin/adult-removal/operations',
      {
        operationId: randomUUID(),
        caseId: randomUUID(),
        accountId: randomUUID(),
        expectedCaptureHash: 'a'.repeat(64),
        expectedScopeHash: 'b'.repeat(64),
        reason: 'Pedido de remoção conferido pela equipe com a família.',
      },
      headers,
    ),
  )
  // Execução pausada (o padrão): a confirmação é recusada antes do serviço, sem bloquear a conta.
  expect(confirm.status).toBe(409)
  expect(((await confirm.json()) as { error?: { code?: string } }).error?.code).toBe(
    'ADULT_REMOVAL_PAUSED',
  )
  expect(seen).toEqual([{ userId, sessionId }])
  // Ligada, a confirmação chega ao serviço com o ator do Gateway.
  const enabled = buildApp({ ...panel, adultRemovalExecutionState: 'enabled' })
  const allowed = await enabled.app.handle(
    post(
      '/auth/admin/adult-removal/operations',
      {
        operationId: randomUUID(),
        caseId: randomUUID(),
        accountId: randomUUID(),
        expectedCaptureHash: 'a'.repeat(64),
        expectedScopeHash: 'b'.repeat(64),
        reason: 'Pedido de remoção conferido pela equipe com a família.',
      },
      headers,
    ),
  )
  expect(allowed.status).toBe(503)
  expect(seen).toEqual([
    { userId, sessionId },
    { userId, sessionId },
  ])
})

test('consentimentos e cadastro canônico estão montados só para a sessão do responsável', async () => {
  const unexpected = async () => {
      throw new Error('Operação fora do recorte desta prova HTTP.')
    },
    seen: { userId: string; sessionId: string }[] = [],
    overviewSeen: { userId: string; sessionId: string; profileId: string }[] = [],
    supportSeen: { userId: string; impersonatorUserId: string }[] = [],
    { app } = buildApp({
      familyManagement: familyHttpManagement(),
      consents: new ConsentService({
        review: async (actor, selection) => {
          seen.push(actor)
          return ParentConsentReviewSchema.parse({
            selection,
            policy: null,
            ownDecision: null,
            effective: { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
            custody: 'family_account',
            blockedByGeneralDecision: false,
            reauthenticationRequired: false,
            canAllow: false,
          })
        },
        record: unexpected,
        reviewAsSupport: async (actor, selection) => {
          supportSeen.push(actor)
          return ParentConsentReviewSchema.parse({
            selection,
            policy: null,
            ownDecision: null,
            effective: { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
            custody: 'family_account',
            blockedByGeneralDecision: false,
            reauthenticationRequired: false,
            canAllow: false,
          })
        },
        recordAsSupport: unexpected,
        current: unexpected,
        changes: unexpected,
        overview: async (actor, profile) => {
          overviewSeen.push({ ...actor, profileId: profile })
          return ParentConsentOverviewSchema.parse({ profileId: profile, items: [] })
        },
      }),
      parentProfileDetails: new ParentProfileDetailsService({ read: unexpected, edit: unexpected }),
    }),
    userId = randomUUID(),
    sessionId = randomUUID(),
    profileId = randomUUID(),
    parent = {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': userId,
      'x-auth-user-email': 'responsavel@example.test',
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-regular-session-id': sessionId,
      'x-auth-session-auth-time': String(Math.floor(Date.now() / 1000)),
    },
    review = `/auth/profiles/${profileId}/consents/review?purpose=voice_messages&contextKind=platform`,
    request = (headers: Record<string, string>) =>
      app.handle(new Request(`http://localhost${review}`, { headers }))
  const response = await request(parent)
  expect(response.status).toBe(200)
  expect(ParentConsentReviewSchema.parse(await response.json()).selection.profileId).toBe(profileId)
  expect(seen).toEqual([{ userId, sessionId }])
  expect((await request({ ...parent, 'x-auth-impersonator-id': randomUUID() })).status).toBe(403)
  expect((await request({ ...parent, 'x-auth-account-id': randomUUID() })).status).toBe(403)
  // Suporte: sessão da conta inteira, sem contexto Kids nem SID parental.
  const operator = randomUUID(),
    {
      'x-auth-regular-session-id': _sid,
      'x-auth-session-auth-time': _authTime,
      ...accountOnly
    } = parent,
    support = { ...accountOnly, 'x-auth-impersonator-id': operator }
  expect((await request(support)).status).toBe(200)
  expect(supportSeen).toEqual([{ userId, impersonatorUserId: operator }])
  expect((await request({ ...support, 'x-auth-impersonator-id': 'nao-uuid' })).status).toBe(403)
  expect((await request({ ...support, 'x-auth-impersonator-id': userId })).status).toBe(403)
  expect((await request({ ...support, 'x-auth-kids-session-id': sessionId })).status).toBe(403)
  expect((await request({ ...support, 'x-auth-desktop-device-id': randomUUID() })).status).toBe(403)
  expect(supportSeen).toHaveLength(1)
  expect((await request({ ...parent, 'x-internal-token': 'outro' })).status).toBe(401)
  // Mesa da família, lote 3: a leitura agregada só para a sessão do responsável (nunca o suporte).
  const overview = (headers: Record<string, string>) =>
    app.handle(
      new Request(`http://localhost/auth/profiles/${profileId}/consents/overview`, { headers }),
    )
  const all = await overview(parent)
  expect(all.status).toBe(200)
  expect(all.headers.get('cache-control')).toBe('private, no-store')
  expect(ParentConsentOverviewSchema.parse(await all.json()).profileId).toBe(profileId)
  expect(overviewSeen).toEqual([{ userId, sessionId, profileId }])
  expect((await overview(support)).status).toBe(403)
  expect((await overview(accountOnly)).status).toBe(403)
  expect((await overview({ ...parent, 'x-auth-account-id': randomUUID() })).status).toBe(403)
  expect((await overview({ ...parent, 'x-internal-token': 'outro' })).status).toBe(401)
  expect(
    (
      await app.handle(
        new Request('http://localhost/auth/profiles/nao-uuid/consents/overview', {
          headers: parent,
        }),
      )
    ).status,
  ).toBe(400)
  expect(overviewSeen).toHaveLength(1)
  const extra = await app.handle(
    post(
      `/auth/profiles/${profileId}/consents`,
      {
        requestId: randomUUID(),
        purpose: 'voice_messages',
        context: { kind: 'platform' },
        decision: 'allow',
        expectedSequence: 0,
        replacesDecisionId: null,
        policyId: randomUUID(),
        profileId,
      },
      parent,
    ),
  )
  expect(extra.status).toBe(400)
  expect(seen).toHaveLength(1)
  // O cadastro canônico existe na borda privada (o resto é provado no SQL).
  const details = await app.handle(
    new Request(`http://localhost/auth/parents/profiles/${profileId}/details`, {
      headers: { 'x-auth-user-id': userId },
    }),
  )
  expect(details.status).toBe(401)
})

test('composição parental monta admissão, consentimentos e cadastro juntos; GET e PATCH preservam ator e alvo', async () => {
  const userId = randomUUID(),
    sessionId = randomUUID(),
    profileId = randomUUID(),
    policyId = randomUUID(),
    workshopId = randomUUID(),
    now = new Date(),
    actor = VerifiedActorSchema.parse({
      actorId: userId,
      sessionId,
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    }),
    detailsCalls: { actor: VerifiedActor; profileId: string; commandHash?: string }[] = [],
    consentCalls: { userId: string; sessionId: string; profileId: string }[] = [],
    directoryCalls: { actor: VerifiedActor; target: string }[] = [],
    directoryPage = ParentLearnerDirectoryPageSchema.parse({
      profiles: [
        {
          kind: 'guarded_profile',
          profile: {
            profileId,
            label: 'Perfil acompanhado',
            avatarUrl: null,
            admission: 'pending',
            custodyKind: 'family_account',
            guardian: {
              role: 'companion',
              permissions: ['read_progress'],
              authorizationVersion: 1,
            },
          },
        },
      ],
      nextCursor: null,
    })
  let live = true
  const { app } = buildApp({
    familyManagement: familyHttpManagement(async (id, sid) => {
      if (!live || id !== userId || sid !== sessionId) return null
      return {
        actor,
        authenticatedAt: Math.floor(now.getTime() / 1000),
        expiresAt: new Date(now.getTime() + 60000).toISOString(),
      }
    }),
    familyProfiles: {
      creation: new FamilyProfileCreationService(
        { prepare: unexpectedFamilyHttpCall },
        { change: unexpectedFamilyHttpCall, view: unexpectedFamilyHttpCall },
        () => now,
        silentLogger,
        { list: unexpectedFamilyHttpCall },
      ),
      terms: { current: unexpectedFamilyHttpCall },
    },
    consents: new ConsentService({
      review: unexpectedFamilyHttpCall,
      reviewAsSupport: unexpectedFamilyHttpCall,
      recordAsSupport: unexpectedFamilyHttpCall,
      current: unexpectedFamilyHttpCall,
      changes: unexpectedFamilyHttpCall,
      overview: unexpectedFamilyHttpCall,
      record: async (parent, command) => {
        consentCalls.push({ ...parent, profileId: command.profileId })
        return ConsentDecisionSchema.parse({
          id: command.requestId,
          profileId: command.profileId,
          userId: parent.userId,
          purpose: command.purpose,
          context: command.context,
          decision: command.decision,
          sequence: 1,
          guardianAuthorizationVersion: 1,
          authorityDecisionRef: policyId,
          policyId: command.policyId,
          policyVersion: 'fixture-v1',
          textVersion: 'fixture-v1',
          textSha256: 'a'.repeat(64),
          replacesDecisionId: null,
          createdAt: now.toISOString(),
          expiresAt: null,
        })
      },
    }),
    parentLearnerDirectory: new ParentLearnerDirectoryService({
      list: async (parent, page) => {
        expect(page).toEqual({ limit: 10, after: null })
        directoryCalls.push({ actor: parent, target: 'page' })
        return directoryPage
      },
      read: async (parent, id) => {
        directoryCalls.push({ actor: parent, target: id })
        return directoryPage.profiles[0] ?? null
      },
    }),
    parentProfileDetails: new ParentProfileDetailsService({
      read: async (parent, id) => {
        detailsCalls.push({ actor: parent, profileId: id })
        return ParentProfileDetailsSchema.parse({
          profileId: id,
          detailsVersion: 1,
          guardianAuthorizationVersion: 1,
          fullName: 'Perfil da prova',
          publicNickname: null,
          birthDate: null,
          avatarUrl: null,
          whatsapp: null,
          identityConfirmed: true,
        })
      },
      edit: async (parent, id, command, commandHash) => {
        detailsCalls.push({ actor: parent, profileId: id, commandHash })
        return ParentProfileDetailsReceiptSchema.parse({
          requestId: command.requestId,
          profileId: id,
          detailsVersion: 2,
        })
      },
    }),
  })
  const headers = {
    'x-internal-token': INTERNAL_TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-regular-session-id': sessionId,
    'x-auth-session-auth-time': String(Math.floor(now.getTime() / 1000)),
  }
  const recorded = await app.handle(
    post(
      `/auth/profiles/${profileId}/consents`,
      {
        requestId: randomUUID(),
        purpose: 'voice_messages',
        context: { kind: 'workshop_session', sessionId: workshopId },
        decision: 'deny',
        expectedSequence: 0,
        replacesDecisionId: null,
        policyId,
      },
      headers,
    ),
  )
  expect(recorded.status).toBe(201)
  expect(ConsentDecisionSchema.parse(await recorded.json())).toMatchObject({
    profileId,
    userId,
    purpose: 'voice_messages',
    context: { kind: 'workshop_session', sessionId: workshopId },
    decision: 'deny',
  })
  expect(consentCalls).toEqual([{ userId, sessionId, profileId }])
  const path = `/auth/parents/profiles/${profileId}/details`,
    response = await app.handle(new Request(`http://localhost${path}`, { headers }))
  expect(response.status).toBe(200)
  expect(ParentProfileDetailsSchema.parse(await response.json()).profileId).toBe(profileId)
  const command = {
      requestId: randomUUID(),
      expectedDetailsVersion: 1,
      expectedGuardianVersion: 1,
      changes: { name: 'Nome conferido' },
    },
    patch = post(path, command, headers)
  const changed = await app.handle(new Request(patch, { method: 'PATCH' }))
  expect(changed.status).toBe(200)
  expect(ParentProfileDetailsReceiptSchema.parse(await changed.json())).toEqual({
    requestId: command.requestId,
    profileId,
    detailsVersion: 2,
  })
  expect(detailsCalls).toEqual([
    { actor, profileId },
    { actor, profileId, commandHash: sha256Hex(JSON.stringify({ profileId, command })) },
  ])
  const directory = await app.handle(
    new Request('http://localhost/auth/parents/learners?limit=10', { headers }),
  )
  expect(directory.status).toBe(200)
  expect(directory.headers.get('cache-control')).toBe('private, no-store')
  expect(await directory.json()).toEqual(directoryPage)
  const selected = await app.handle(
    new Request(`http://localhost/auth/parents/learners/${profileId}`, { headers }),
  )
  expect(selected.status).toBe(200)
  expect(await selected.json()).toEqual(directoryPage.profiles[0])
  expect(directoryCalls).toEqual([
    { actor, target: 'page' },
    { actor, target: profileId },
  ])
  live = false
  expect((await app.handle(new Request(`http://localhost${path}`, { headers }))).status).toBe(401)
  expect(detailsCalls).toHaveLength(2)
  expect(
    (await app.handle(new Request('http://localhost/auth/parents/learners', { headers }))).status,
  ).toBe(401)
  expect(directoryCalls).toHaveLength(2)
})

test('fonte de propósito adulto está registrada e não aceita aprovação/identidade do navegador', async () => {
  let calls = 0
  const service = new ReadAdultRemovalPurposeService({
      read: async () => {
        calls++
        throw new AdultRemovalPurposeUnavailableError()
      },
    }),
    { app } = buildApp({ adultRemovalPurpose: service }),
    path = '/auth/internal/adult-removal-purpose',
    body = {
      purpose: 'adult_removal_purpose_v2',
      operationId: randomUUID(),
      target: { kind: 'adult_account', accountId: randomUUID() },
    },
    headers = { 'x-internal-token': INTERNAL_TOKEN }
  expect((await app.handle(post(path, body))).status).toBe(401)
  expect(
    (await app.handle(post(path, body, { ...headers, 'x-auth-user-id': randomUUID() }))).status,
  ).toBe(401)
  expect((await app.handle(post(path, { ...body, accepted: true }, headers))).status).toBe(400)
  expect(calls).toBe(0)
  const response = await app.handle(post(path, body, headers))
  expect(response.status).toBe(503)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toBe(1)
})

test('inventário da remoção adulta está registrado no servidor, privado e sem autorização de apagar', async () => {
  let calls = 0
  const service = new ReadAdultRemovalPreflightService({
      read: async () => {
        calls++
        throw new AdultRemovalPreflightUnavailableError()
      },
    }),
    { app } = buildApp({ adultRemovalPreflight: service }),
    path = '/auth/internal/adult-removal-preflight',
    body = {
      purpose: 'adult_removal_preflight',
      actor: { userId: randomUUID(), sessionId: randomUUID() },
      target: { kind: 'adult_account', accountId: randomUUID() },
    },
    headers = { 'x-internal-token': INTERNAL_TOKEN }
  expect((await app.handle(post(path, body))).status).toBe(401)
  expect(
    (await app.handle(post(path, body, { ...headers, 'x-auth-user-role': 'superadmin' }))).status,
  ).toBe(401)
  expect((await app.handle(post(path, { ...body, canDelete: true }, headers))).status).toBe(400)
  expect(calls).toBe(0)
  const unavailable = await app.handle(post(path, body, headers))
  expect(unavailable.status).toBe(503)
  expect(unavailable.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toBe(1)
})

test('aferição está registrada no servidor e recusa origem inválida antes do caso de uso', async () => {
  const { app } = buildApp()
  expect(
    (await app.handle(new Request('http://localhost/auth/admin/assurance-policies'))).status,
  ).toBe(401)
  expect(
    (
      await app.handle(
        post('/auth/internal/age-qualification', {
          subject: { kind: 'account', accountId: randomUUID() },
          purpose: 'educational_access',
        }),
      )
    ).status,
  ).toBe(401)
  expect(
    (
      await app.handle(
        new Request('http://localhost/auth/admin/assurance-policies', {
          headers: {
            'x-internal-token': INTERNAL_TOKEN,
            'x-auth-user-id': randomUUID(),
            'x-auth-user-role': 'customer',
            'x-auth-user-status': 'active',
          },
        }),
      )
    ).status,
  ).toBe(403)
})

test('política de responsabilidade está registrada e recusa origem não administrativa antes do domínio', async () => {
  const { app } = buildApp()
  const path = '/auth/admin/guardianship-policies'
  expect((await app.handle(new Request(`http://localhost${path}`))).status).toBe(401)
  const header = {
    'x-internal-token': INTERNAL_TOKEN,
    'x-auth-user-id': randomUUID(),
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
  }
  const rejectedContexts: Record<string, string>[] = [
    { 'x-auth-user-role': 'customer' },
    { 'x-auth-kids-context': 'parent' },
    { 'x-auth-kids-context': 'student' },
    { 'x-auth-impersonator-id': randomUUID() },
    { 'x-auth-desktop-device-id': randomUUID() },
  ]
  for (const invalid of rejectedContexts)
    expect(
      (
        await app.handle(
          new Request(`http://localhost${path}`, { headers: { ...header, ...invalid } }),
        )
      ).status,
    ).toBe(403)
})

test('as fontes próprias e a origem legada são compostas sem espalhar o guard privado para health ou login', async () => {
  let calls = 0
  const { app } = buildApp({
    learnerLegacyAccessOrigin: new ReadLearnerLegacyAccessOriginService({
      async read(request) {
        calls++
        return { state: 'denied', request }
      },
    }),
    ownRegularSession: new ReadOwnRegularSessionService({
      async read(request) {
        calls++
        return { state: 'denied', request }
      },
    }),
    ownParentSession: new ReadOwnParentSessionService({
      async read(request) {
        calls++
        return { state: 'denied', request }
      },
    }),
    learnerCertificateIdentity: new ReadLearnerCertificateIdentityService({
      async read(request) {
        calls++
        return { state: 'denied', request }
      },
    }),
  })
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    cases = [
      { path: 'own-regular-session', body: { purpose: 'own_regular_session', actor } },
      { path: 'own-parent-session', body: { purpose: 'own_parent_session', actor } },
      {
        path: 'learner-legacy-access-origin',
        body: {
          purpose: 'learner_legacy_access_origin',
          actor: { ...actor, profileId: randomUUID() },
        },
      },
      {
        path: 'learner-certificate-identity',
        body: {
          purpose: 'learner_certificate_identity',
          actor: { ...actor, profileId: randomUUID() },
        },
      },
    ]
  for (const item of cases) {
    const path = `/auth/internal/${item.path}`
    expect((await app.handle(post(path, item.body))).status).toBe(401)
    expect(
      (
        await app.handle(
          post(path, item.body, {
            'x-internal-token': INTERNAL_TOKEN,
            'x-auth-user-id': actor.userId,
          }),
        )
      ).status,
    ).toBe(401)
    const response = await app.handle(post(path, item.body, { 'x-internal-token': INTERNAL_TOKEN }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ state: 'denied', request: item.body })
  }
  expect(calls).toBe(4)
  expect((await app.handle(new Request('http://localhost/health'))).status).toBe(200)
  expect((await app.handle(post('/auth/login', {}))).status).toBe(400)
})

describe('Sessão regular como portadora do responsável: login recente nos perfis e confirmação de identidade', () => {
  const PROFILE_ID = '77777777-7777-4777-8777-777777777777'
  const nowSeconds = () => Math.floor(Date.now() / 1000)
  const req = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    new Request(`http://localhost${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  const code = async (res: Response) =>
    ((await res.json()) as { error?: { code?: string } }).error?.code
  // O que o Gateway injeta a partir de um access token de sessão regular (claims `sid` e
  // `auth_time`); `authTime` permite simular o token de uma sessão autenticada há mais tempo.
  const gwRegular = (accessToken: string, authTime?: number | null) => {
    const claims = decodeJwt(accessToken)
    const time = authTime === undefined ? claims.auth_time : authTime
    return {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': String(claims.sub),
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-regular-session-id': String(claims.sid),
      ...(time ? { 'x-auth-session-auth-time': String(time) } : {}),
    }
  }
  async function setup() {
    const built = buildApp()
    const registered = (await (
      await built.app.handle(post('/auth/register', REGISTER_BODY))
    ).json()) as { user: { id: string }; tokens: Tokens }
    built.profilesRepo.seedReady(
      ProfileAggregate.create({
        id: PROFILE_ID,
        accountUserId: registered.user.id,
        name: 'Sofia',
        birthDate: '2016-05-01',
      }),
    )
    return { ...built, accountId: registered.user.id, tokens: registered.tokens }
  }
  const stepUp = (app: ReturnType<typeof buildApp>['app'], accessToken: string, body: unknown) =>
    app.handle(post('/auth/session/step-up', body, { authorization: `Bearer ${accessToken}` }))

  test('cadastro e login no produto adulto emitem sid e auth_time; a renovação os preserva', async () => {
    const { app, tokens } = await setup()
    const first = decodeJwt(tokens.accessToken)
    expect(first.sid).toBeString()
    expect(Number(first.auth_time)).toBeGreaterThan(nowSeconds() - 5)
    const refreshed = (await (
      await app.handle(post('/auth/refresh', { refreshToken: tokens.refreshToken }))
    ).json()) as { tokens: Tokens }
    expect(decodeJwt(refreshed.tokens.accessToken)).toMatchObject({
      sid: first.sid,
      auth_time: first.auth_time,
    })
    const kids = (await (
      await app.handle(
        post('/auth/login', {
          email: REGISTER_BODY.email,
          password: REGISTER_BODY.password,
          platform: 'kids',
        }),
      )
    ).json()) as { tokens: Tokens }
    // O antigo `platform: 'kids'` também abre a sessão regular (corte da área dos pais do Kids).
    const kidsClaims = decodeJwt(kids.tokens.accessToken)
    expect(kidsClaims.sid).toBeString()
    expect(Number(kidsClaims.auth_time)).toBeGreaterThan(nowSeconds() - 5)
    expect(kidsClaims.kids).toBeUndefined()
  })

  test('arquivar, mudar nascimento ou perfil público pela sessão regular pede a autenticação de até 15 minutos', async () => {
    const { app, tokens } = await setup()
    const old = nowSeconds() - 16 * 60
    const change = (headers: Record<string, string>, body: unknown) =>
      app.handle(req('PATCH', `/auth/profiles/${PROFILE_ID}`, headers, body))
    // Hora antiga, ausente (NULL no banco) ou ilegível: mesma recusa do Kids.
    for (const headers of [
      gwRegular(tokens.accessToken, old),
      gwRegular(tokens.accessToken, null),
      { ...gwRegular(tokens.accessToken, null), 'x-auth-session-auth-time': 'agora' },
    ]) {
      const archive = await app.handle(req('DELETE', `/auth/profiles/${PROFILE_ID}`, headers))
      expect(archive.status).toBe(403)
      expect(await code(archive)).toBe('PARENT_REAUTH_REQUIRED')
      const birth = await change(headers, { birthDate: '2016-06-01' })
      expect(birth.status).toBe(403)
      expect(await code(birth)).toBe('PARENT_REAUTH_REQUIRED')
      const visibility = await change(headers, { publicProfileEnabled: true })
      expect(visibility.status).toBe(403)
      expect(await code(visibility)).toBe('PARENT_REAUTH_REQUIRED')
      // O que não é sensível continua livre (o formulário reenvia os mesmos valores).
      expect((await change(headers, { name: 'Sofia Maria', birthDate: '2016-05-01' })).status).toBe(
        200,
      )
    }
    // Declaração inválida do responsável (SID com contexto Kids, inclusive o `parent` antigo, ou
    // SID com suporte) falha fechada.
    const invalidDeclarations: Record<string, string>[] = [
      { 'x-auth-kids-context': 'parent', 'x-auth-kids-auth-time': String(nowSeconds()) },
      { 'x-auth-impersonator-id': crypto.randomUUID() },
    ]
    for (const extra of invalidDeclarations) {
      const mixed = await change(
        { ...gwRegular(tokens.accessToken), ...extra },
        {
          birthDate: '2016-06-01',
        },
      )
      expect(mixed.status).toBe(403)
      expect(await code(mixed)).toBe('PARENT_REAUTH_REQUIRED')
    }
    // Autenticação recente (o token do login de agora): passa.
    expect((await change(gwRegular(tokens.accessToken), { birthDate: '2016-06-01' })).status).toBe(
      200,
    )
    expect(
      (
        await app.handle(
          req('DELETE', `/auth/profiles/${PROFILE_ID}`, gwRegular(tokens.accessToken)),
        )
      ).status,
    ).toBe(200)
  })

  test('a criança no próprio perfil e o suporte seguem sem a exigência; só o responsável declarado a recebe', async () => {
    const { app, accountId } = await setup()
    const account = {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
    }
    // Sessão de perfil (a criança): edita o próprio apelido, sem login recente.
    const child = await app.handle(
      req(
        'PATCH',
        `/auth/profiles/${PROFILE_ID}`,
        { ...account, 'x-auth-user-id': PROFILE_ID, 'x-auth-account-id': accountId },
        { publicNickname: 'Fada Azul' },
      ),
    )
    expect(child.status).toBe(200)
    // Suporte em modo escrita: mesma semântica de antes (sem a exigência do responsável).
    const support = await app.handle(
      req(
        'PATCH',
        `/auth/profiles/${PROFILE_ID}`,
        { ...account, 'x-auth-user-id': accountId, 'x-auth-impersonator-id': crypto.randomUUID() },
        { birthDate: '2016-07-01' },
      ),
    )
    expect(support.status).toBe(200)
  })

  test('confirmação de identidade por HTTP: renova auth_time sem trocar o refresh e libera a ação sensível', async () => {
    const { app, tokens, refreshTokens, accountId } = await setup()
    const sid = String(decodeJwt(tokens.accessToken).sid)
    const family = refreshTokens.families.get(sid)
    if (!family) throw new Error('Família ausente.')
    // Sessão antiga: a hora gravada passou dos 15 minutos.
    const old = new Date(Date.now() - 20 * 60_000)
    family.authenticatedAt = old
    const renewed = (await (
      await app.handle(post('/auth/refresh', { refreshToken: tokens.refreshToken }))
    ).json()) as { tokens: Tokens }
    expect(decodeJwt(renewed.tokens.accessToken).auth_time).toBe(Math.floor(old.getTime() / 1000))
    const archiveWith = (accessToken: string) =>
      app.handle(req('DELETE', `/auth/profiles/${PROFILE_ID}`, gwRegular(accessToken)))
    const stale = await archiveWith(renewed.tokens.accessToken)
    expect(stale.status).toBe(403)
    expect(await code(stale)).toBe('PARENT_REAUTH_REQUIRED')

    // Sem Bearer, com as duas provas, sem prova ou com senha errada: nada muda.
    expect((await app.handle(post('/auth/session/step-up', { password: 'x' }))).status).toBe(401)
    for (const invalid of [{}, { password: REGISTER_BODY.password, code: '123456' }])
      expect((await stepUp(app, renewed.tokens.accessToken, invalid)).status).toBe(400)
    const wrong = await stepUp(app, renewed.tokens.accessToken, { password: 'senha-errada' })
    expect(wrong.status).toBe(401)
    expect(await code(wrong)).toBe('INVALID_CREDENTIALS')
    expect(refreshTokens.families.get(sid)?.authenticatedAt).toEqual(old)

    const liveBefore = [...refreshTokens.byId.values()].map((token) => ({ ...token }))
    const confirmed = await stepUp(app, renewed.tokens.accessToken, {
      password: REGISTER_BODY.password,
    })
    expect(confirmed.status).toBe(200)
    expect(confirmed.headers.get('cache-control')).toBe('private, no-store')
    const body = (await confirmed.json()) as { tokens: Record<string, unknown> }
    expect(Object.keys(body.tokens).sort()).toEqual([
      'accessToken',
      'expiresIn',
      'refreshExpiresIn',
      'tokenType',
    ])
    const fresh = decodeJwt(String(body.tokens.accessToken))
    expect(fresh).toMatchObject({ sid, sub: accountId })
    expect(Number(fresh.auth_time)).toBeGreaterThan(nowSeconds() - 5)
    expect([...refreshTokens.byId.values()]).toEqual(liveBefore)
    // O refresh de antes continua valendo e leva a nova hora adiante.
    const after = (await (
      await app.handle(post('/auth/refresh', { refreshToken: renewed.tokens.refreshToken }))
    ).json()) as { tokens: Tokens }
    expect(decodeJwt(after.tokens.accessToken).auth_time).toBe(fresh.auth_time)
    expect((await archiveWith(String(body.tokens.accessToken))).status).toBe(200)
  })

  test('confirmação por código vai ao e-mail do dono; a rota pública não emite step_up; perfil, suporte e Kids são recusados', async () => {
    const { app, tokens, messaging, users, accountId, impersonationTokens } = await setup()
    // A rota pública recusa a finalidade na borda (400) e não envia nada.
    const publicRequest = await app.handle(
      post('/auth/otp/request', { email: REGISTER_BODY.email, purpose: 'step_up' }),
    )
    expect(publicRequest.status).toBe(400)
    expect(messaging.sent).toEqual([])

    const requested = await app.handle(
      post('/auth/session/step-up/request', {}, { authorization: `Bearer ${tokens.accessToken}` }),
    )
    expect(requested.status).toBe(200)
    expect(requested.headers.get('cache-control')).toBe('private, no-store')
    expect(await requested.json()).toEqual({ ok: true, sent: true })
    expect(messaging.sent).toHaveLength(1)
    expect(messaging.sent[0]?.recipient.email).toBe(REGISTER_BODY.email.toLowerCase())
    const otp = String(messaging.sent[0]?.variables.codigo)
    // O código de confirmação não abre sessão no login por código.
    expect(
      (await app.handle(post('/auth/otp/verify', { email: REGISTER_BODY.email, code: otp })))
        .status,
    ).toBe(401)
    const viaCode = await stepUp(app, tokens.accessToken, { code: otp })
    expect(viaCode.status).toBe(200)
    expect((await stepUp(app, tokens.accessToken, { code: otp })).status).toBe(401)

    // Sessão de perfil (a criança no navegador do responsável) não confirma a identidade.
    const profileSession = (await (
      await app.handle(
        req('POST', `/auth/profiles/${PROFILE_ID}/select`, gwRegular(tokens.accessToken)),
      )
    ).json()) as { tokens: Tokens }
    const fromProfile = await stepUp(app, profileSession.tokens.accessToken, {
      password: REGISTER_BODY.password,
    })
    expect(fromProfile.status).toBe(403)
    expect(await code(fromProfile)).toBe('STEP_UP_SESSION_REQUIRED')
    // Sessão de suporte ("entrar como"), mesmo conhecendo a senha do alvo.
    const admin = UserAggregate.register({
      id: crypto.randomUUID(),
      email: Email.create('suporte-step-up@example.com'),
      passwordHash: await fakeHasher.hash('senha-do-suporte'),
      firstName: 'Suporte',
      lastName: 'Teste',
      role: 'superadmin',
      passwordSet: true,
    })
    await users.create(admin)
    const handoff = 'handoff-step-up-token-de-teste-0001'
    await impersonationTokens.create({
      id: crypto.randomUUID(),
      actorId: admin.id,
      targetUserId: accountId,
      tokenHash: sha256Hex(handoff),
      expiresAt: new Date(Date.now() + 60_000),
    })
    const support = (await (
      await app.handle(post('/auth/impersonate/exchange', { token: handoff }))
    ).json()) as { tokens: Tokens }
    expect(decodeJwt(support.tokens.accessToken).act).toBeDefined()
    for (const proof of [{ password: REGISTER_BODY.password }, { code: otp }]) {
      const fromSupport = await stepUp(app, support.tokens.accessToken, proof)
      expect(fromSupport.status).toBe(403)
      expect(await code(fromSupport)).toBe('STEP_UP_SESSION_REQUIRED')
    }
    expect(
      (
        await app.handle(
          post(
            '/auth/session/step-up/request',
            {},
            {
              authorization: `Bearer ${support.tokens.accessToken}`,
            },
          ),
        )
      ).status,
    ).toBe(403)
    expect(messaging.sent).toHaveLength(1)
  })
})

describe('Mesa da família, lote 6 (16/12/2026)', () => {
  const now = new Date()
  const userId = randomUUID(),
    sessionId = randomUUID(),
    profileId = randomUUID()
  const actor = {
    actorId: userId,
    sessionId,
    familyId: null,
    kind: 'adult' as const,
    effectiveProfileId: null,
    supportCaseId: null,
    authorizationVersion: 1,
  }
  const parent = {
    'x-internal-token': INTERNAL_TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-email': 'responsavel@example.test',
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-regular-session-id': sessionId,
    'x-auth-session-auth-time': String(Math.floor(now.getTime() / 1000)),
  }
  const management = () =>
    familyHttpManagement(async (id, sid) =>
      id === userId && sid === sessionId
        ? {
            actor,
            authenticatedAt: Math.floor(now.getTime() / 1000),
            expiresAt: new Date(now.getTime() + 60_000).toISOString(),
          }
        : null,
    )

  test('visitas da equipe: só a sessão do responsável lê, com a criança pedida e até 5', async () => {
    const calls: { actorId: string; profileId: string; limit: number }[] = []
    const supportChildView = new SupportChildViewService({
      authority: { allowed: unexpectedFamilyHttpCall, guardedChildren: unexpectedFamilyHttpCall },
      log: {
        record: unexpectedFamilyHttpCall,
        recentForParent: async (parentActor, id, limit) => {
          calls.push({ actorId: parentActor.actorId, profileId: id, limit })
          return {
            profileId: id,
            views: [
              {
                at: '2026-12-16T12:00:00.000Z',
                until: '2026-12-16T12:30:00.000Z',
                staffName: 'Ana',
              },
            ],
          }
        },
      },
      users: {} as never,
      profiles: {} as never,
      impersonationSessions: {} as never,
      refreshTokens: {} as never,
      authTokens: {} as never,
      logger: silentLogger,
    })
    const { app } = buildApp({ familyManagement: management(), supportChildView })
    const path = `/auth/parents/profiles/${profileId}/support-views`
    const read = (headers: Record<string, string>, target = path) =>
      app.handle(new Request(`http://localhost${target}`, { headers }))
    const ok = await read(parent)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual({
      profileId,
      views: [
        { at: '2026-12-16T12:00:00.000Z', until: '2026-12-16T12:30:00.000Z', staffName: 'Ana' },
      ],
    })
    expect(calls).toEqual([{ actorId: userId, profileId, limit: 5 }])
    const { 'x-internal-token': _token, ...withoutToken } = parent
    expect((await read(withoutToken)).status).toBe(401)
    expect((await read({ ...parent, 'x-auth-impersonator-id': randomUUID() })).status).toBe(403)
    expect((await read({ ...parent, 'x-auth-account-id': randomUUID() })).status).toBe(403)
    expect((await read({ ...parent, 'x-auth-regular-session-id': randomUUID() })).status).toBe(401)
    expect((await read(parent, '/auth/parents/profiles/nao-uuid/support-views')).status).toBe(400)
    expect(calls).toHaveLength(1)
  })

  test('boas-vindas: a lista em ordem chega ao serviço; valor fora da lista ou repetido é 400', async () => {
    const saved: unknown[] = []
    const repository = {
      savePublicIdentity: async (_actor: unknown, command: Record<string, unknown>) => {
        saved.push(command)
        return {
          outcome: 'saved' as const,
          view: {
            nickname: 'Mari Criadora',
            welcomeAudience: 'me_and_child_now' as const,
            welcomePurposes: ['criar', 'acompanhar'] as const,
            nicknameModerated: false,
            version: 1,
          },
        }
      },
    }
    const membership = new FamilyMembershipService(repository as never, new FakeMessagingClient(), {
      familiaUrl: 'https://familia.example.invalid',
      newId: randomUUID,
    })
    const { app } = buildApp({ familyManagement: { ...management(), membership } })
    const put = (body: unknown) =>
      app.handle(
        new Request('http://localhost/auth/me/public-identity', {
          method: 'PUT',
          headers: { ...parent, 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    const base = { expectedVersion: 0, requestId: randomUUID() }
    const ok = await put({ ...base, welcomePurposes: ['criar', 'acompanhar'] })
    expect(ok.status).toBe(200)
    expect(((await ok.json()) as { welcomePurposes?: unknown }).welcomePurposes).toEqual([
      'criar',
      'acompanhar',
    ])
    expect(saved).toEqual([
      expect.objectContaining({ userId, welcomePurposes: ['criar', 'acompanhar'] }),
    ])
    // Só a resposta antiga (o Família de antes) continua aceita.
    expect((await put({ ...base, welcomeAudience: 'just_me' })).status).toBe(200)
    expect(saved[1]).not.toHaveProperty('welcomePurposes')
    for (const body of [
      { ...base, welcomePurposes: ['jogar'] },
      { ...base, welcomePurposes: ['criar', 'criar'] },
      { ...base, welcomePurposes: [] },
      { ...base, welcomePurposes: ['criar'], welcomeAudience: 'me_and_child_now' },
    ])
      expect((await put(body)).status).toBe(400)
    expect(saved).toHaveLength(2)
  })
})
