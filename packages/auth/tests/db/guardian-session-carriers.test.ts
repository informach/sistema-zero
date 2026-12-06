import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { ProfileGuardianPermission, VerifiedActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
  sha256Hex,
} from '@sistemazero/core/security'
import { and, eq, isNull } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { decodeJwt } from 'jose'
import postgres from 'postgres'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { ImpersonationSessionValidator } from '../../src/application/impersonation/impersonation-session-validator'
import { LoginService } from '../../src/application/login/login.service'
import { RequestOtpService } from '../../src/application/otp/request-otp.service'
import { VerifyOtpService } from '../../src/application/otp/verify-otp.service'
import { RefreshService } from '../../src/application/refresh/refresh.service'
import { RegisterService } from '../../src/application/register/register.service'
import { SessionStepUpService } from '../../src/application/session/session-step-up.service'
import { StudyAccessService } from '../../src/application/study-access/study-access.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import { newParentKidsSession } from '../../src/domain/study-access/policy'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { DrizzleAccessIdentityRepository } from '../../src/infrastructure/persistence/drizzle/access-identity.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/family-authority.repository'
import { DrizzleGuardianAuthorizationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleGuardianInvitationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleOtpCodeRepository } from '../../src/infrastructure/persistence/drizzle/otp-code.repository'
import { DrizzleOwnParentSessionRepository } from '../../src/infrastructure/persistence/drizzle/own-parent-session.repository'
import {
  readCurrentParentSession,
  readGuardianSession,
} from '../../src/infrastructure/persistence/drizzle/parent-session-state'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import { readCurrentRegularSession } from '../../src/infrastructure/persistence/drizzle/regular-session-state'
import { DrizzleRegularSessionStepUpRepository } from '../../src/infrastructure/persistence/drizzle/regular-session-step-up.repository'
import {
  guardianInvitations,
  otpCodes,
  profiles,
  refreshTokenFamilies,
  refreshTokens,
  studyCodes,
  userDeletionReceipts,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudyAccessRepository } from '../../src/infrastructure/persistence/drizzle/study-access.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardianManagementRoutes } from '../../src/interfaces/http/routes/guardian-management.routes'
import { guardiansRoutes } from '../../src/interfaces/http/routes/guardians.routes'
import { sessionStepUpRoutes } from '../../src/interfaces/http/routes/session-step-up.routes'
import { FakeMessagingClient, fakeHasher, silentLogger } from '../fakes/in-memory'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'

/**
 * Prova SQL dos DOIS portadores da sessão do responsável: a família adulta do Kids (regra de
 * sempre) e a sessão regular própria do adulto. Banco descartável próprio, migrations
 * oficiais, repositórios e serviços de produção. A guarda continua em `profile_guardians`:
 * o portador só prova quem age e quando se autenticou.
 */
const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória nesta bateria SQL.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('A prova dos portadores exige PostgreSQL local descartável identificado.')
}

const databaseName = `guardian_carriers_auth_${randomUUID().replaceAll('-', '')}`
const INTERNAL_TOKEN = 'guardian-carriers-internal-token'
const PASSWORD = 'senha-correta-do-adulto'
const MINUTE = 60_000
const ALL_PERMISSIONS: ProfileGuardianPermission[] = [
  'read_progress',
  'communicate',
  'organize_activities',
  'manage_consents',
]
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let databaseCreated = false

function current() {
  if (!connection) throw new Error('Banco da prova não foi preparado.')
  return connection
}

async function rejectionOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action()
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}

describe.skipIf(!configuredUrl)('sessão do responsável: dois portadores no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const base = new URL(configuredUrl)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^guardian_carriers_auth_[0-9a-f]{32}$/.test(databaseName))
      throw new Error('Nome inválido.')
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

  // ── Serviços reais sobre o banco da prova ────────────────────────────────────────────
  function stack(opts: { clock?: () => Date; otpCooldownSeconds?: number; logger?: Logger } = {}) {
    const db = current().db
    const clock = opts.clock ?? (() => new Date())
    const people = new DrizzleUserRepository(db)
    const refreshRepo = new DrizzleRefreshTokenRepository(db)
    const studies = new DrizzleStudyAccessRepository(db, { clock })
    const profileRepo = new DrizzleProfileRepository(db)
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
    const tokens = new AuthTokenService(issuer, refreshRepo, {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
    })
    const messaging = new FakeMessagingClient()
    const otpRepo = new DrizzleOtpCodeRepository(db)
    const requestOtp = new RequestOtpService(
      people,
      otpRepo,
      messaging,
      { ttlMinutes: 10, cooldownSeconds: opts.otpCooldownSeconds ?? 0 },
      silentLogger,
    )
    const guardianAuthority = new DrizzleGuardianAuthorizationRepository(db)
    return {
      people,
      refreshRepo,
      studies,
      issuer,
      tokens,
      messaging,
      otpRepo,
      requestOtp,
      guardianAuthority,
      login: new LoginService(people, fakeHasher, tokens, {}),
      verifyOtp: new VerifyOtpService(people, otpRepo, tokens, { maxAttempts: 5 }),
      register: new RegisterService(
        people,
        fakeHasher,
        tokens,
        { passwordMinLength: 10 },
        silentLogger,
      ),
      refresh: new RefreshService(
        people,
        refreshRepo,
        tokens,
        profileRepo,
        new ImpersonationSessionValidator(people),
        silentLogger,
        studies,
      ),
      study: new StudyAccessService(studies, profileRepo, people, tokens, guardianAuthority),
      stepUp: new SessionStepUpService(
        people,
        fakeHasher,
        otpRepo,
        new DrizzleRegularSessionStepUpRepository(db),
        tokens,
        requestOtp,
        { otpMaxAttempts: 3 },
        opts.logger ?? silentLogger,
        clock,
      ),
      guardians: new GuardianService(new DrizzleFamilyRepository(db, randomUUID, clock), clock),
      invitations: new GuardianInvitationService(
        new DrizzleGuardianInvitationRepository(db, randomUUID, clock),
        clock,
        randomUUID,
      ),
    }
  }

  async function adult(
    opts: { passwordSet?: boolean; role?: 'customer' | 'admin' | 'superadmin' } = {},
  ) {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`portador-${randomUUID()}@example.invalid`),
      passwordHash: await fakeHasher.hash(PASSWORD),
      firstName: 'Responsável',
      lastName: 'Teste',
      role: opts.role ?? 'customer',
      passwordSet: opts.passwordSet ?? true,
    })
    await new DrizzleUserRepository(current().db).create(user)
    return { id: user.id, email: user.email }
  }

  /** Perfil legado do adulto, já com família, guarda principal e prova confirmada. */
  async function household(ownerId: string, profileId: string = randomUUID()) {
    const at = new Date()
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: ownerId,
      name: 'Criança Teste',
      admissionState: 'ready',
      birthDate: '2018-01-10',
      createdAt: at,
      updatedAt: at,
    })
    const family = await new DrizzleFamilyRepository(current().db, randomUUID).preserveLegacyOwner(
      ownerId,
      profileId,
      at,
    )
    if (!family) throw new Error('Família não preservada.')
    return { profileId, familyId: family.id }
  }

  async function verified(token: string): Promise<AccessTokenClaims> {
    const claims = await stack().issuer.verifyAccessToken(token)
    if (!claims) throw new Error('Token de teste não foi aceito.')
    return claims
  }

  /** Login REAL no produto adulto: família regular com `authenticated_at` de agora. */
  async function regularSession(person: { email: string }) {
    const { tokens } = await stack().login.execute({ email: person.email, password: PASSWORD })
    const claims = await verified(tokens.accessToken)
    if (!claims.sid) throw new Error('Sessão regular sem SID.')
    return { sid: claims.sid, claims, tokens }
  }

  /**
   * Sessão adulta ANTIGA do Kids (claim `kids.parent`, 12 h). O login não a emite mais desde o
   * corte da área dos pais; as famílias que sobraram ainda passam pela mesma conferência.
   */
  async function kidsParentSession(person: { email: string }) {
    const s = stack(),
      user = await s.people.findByEmail(person.email)
    if (!user) throw new Error('Responsável ausente.')
    const tokens = await s.tokens.issueForUser(user, newParentKidsSession())
    const claims = await verified(tokens.accessToken)
    if (claims.kids?.kind !== 'parent') throw new Error('Sessão Kids do responsável ausente.')
    return { sid: claims.kids.sessionId, claims, tokens }
  }

  async function familyRow(sid: string) {
    const [row] = await current()
      .db.select()
      .from(refreshTokenFamilies)
      .where(eq(refreshTokenFamilies.id, sid))
    if (!row) throw new Error('Família de refresh ausente.')
    return row
  }

  async function setAuthenticatedAt(sid: string, value: Date | null) {
    await current()
      .db.update(refreshTokenFamilies)
      .set({ authenticatedAt: value })
      .where(eq(refreshTokenFamilies.id, sid))
  }

  function adultActor(userId: string, sessionId: string): VerifiedActor {
    return {
      actorId: userId,
      sessionId,
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    }
  }

  /** Todas as leituras de autoridade que aceitam o responsável, para um par conta/SID. */
  async function authority(
    userId: string,
    sid: string,
    target: { profileId: string; familyId: string },
    at = new Date(),
  ) {
    const db = current().db
    const actor = { userId, sessionId: sid }
    const guardian = await Promise.all(
      ALL_PERMISSIONS.map((permission) =>
        new DrizzleGuardianAuthorizationRepository(db).authorize(
          { actor, profileId: target.profileId, permission },
          at,
        ),
      ),
    )
    const family = await new DrizzleFamilyAuthorityRepository(db).authorize(
      { actor, familyId: target.familyId, permission: 'manage_family' },
      at,
    )
    const identity = new DrizzleAccessIdentityRepository(db, new DrizzleStudyAccessRepository(db))
    const access = await Promise.all(
      (['read', 'export', 'assist', 'manage'] as const).map((action) =>
        identity.scope({ actor: adultActor(userId, sid), profileId: target.profileId, action }, at),
      ),
    )
    const own = await new DrizzleOwnParentSessionRepository(db, () => at).read({
      purpose: 'own_parent_session',
      actor,
    })
    return {
      session: (await readCurrentParentSession(db, userId, sid, at)) !== null,
      ownParentSession: own.state === 'resolved',
      guardian: guardian.map((decision) => decision.allowed),
      guardianVersions: guardian.map((decision) => decision.authorizationVersion),
      family: family.allowed,
      familyVersion: family.familyVersion,
      access: access.map((scope) => scope.actorAllowed),
      accessVersions: access.map((scope) => scope.authorizationVersion),
    }
  }

  const NOTHING = {
    session: false,
    ownParentSession: false,
    guardian: [false, false, false, false],
    guardianVersions: [null, null, null, null],
    family: false,
    familyVersion: null,
    access: [false, false, false, false],
  }

  function codeCommand(profileId: string) {
    return { profileId, label: 'Tablet da sala', durationDays: 7, mode: 'code' as const }
  }

  async function invitationCommand(profileId: string) {
    const recipient = await adult()
    return {
      profileId,
      recipientEmail: recipient.email,
      permissions: ['read_progress' as const],
      requestId: randomUUID(),
      replaces: null,
    }
  }

  // ── 1. Regular com guarda = Kids com guarda ──────────────────────────────────────────
  test('sessão regular própria com guarda confirmada vale como a sessão adulta do Kids em toda leitura de autoridade', async () => {
    const parent = await adult()
    const home = await household(parent.id)
    const regular = await regularSession(parent)
    const kids = await kidsParentSession(parent)

    const viaRegular = await authority(parent.id, regular.sid, home)
    const viaKids = await authority(parent.id, kids.sid, home)
    expect(viaRegular).toMatchObject({
      session: true,
      ownParentSession: true,
      guardian: [true, true, true, true],
      family: true,
      access: [true, true, true, true],
    })
    // Mesmas decisões e as MESMAS versões de autorização: a guarda não depende do portador.
    expect(viaRegular).toEqual(viaKids)
    expect(viaRegular.guardianVersions.every((version) => version !== null)).toBe(true)
    expect(viaRegular.familyVersion).not.toBeNull()

    // `mediate` segue fora do adulto nos dois portadores.
    const identity = new DrizzleAccessIdentityRepository(
      current().db,
      new DrizzleStudyAccessRepository(current().db),
    )
    for (const sid of [regular.sid, kids.sid])
      expect(
        (
          await identity.scope(
            { actor: adultActor(parent.id, sid), profileId: home.profileId, action: 'mediate' },
            new Date(),
          )
        ).actorAllowed,
      ).toBe(false)

    // Diretório por guarda e famílias: mesmo conteúdo pelos dois portadores.
    const s = stack()
    const lists = []
    for (const sid of [regular.sid, kids.sid]) {
      const resolved = await s.guardians.resolveParentSession(parent.id, sid)
      expect(resolved.recentAuthentication).toBe(true)
      const guarded = await s.guardians.listGuardedProfiles(resolved.actor)
      const families = await s.guardians.listFamilies(resolved.actor)
      expect(guarded.profiles.map((profile) => profile.profileId)).toEqual([home.profileId])
      expect(families.families.map((family) => family.id)).toEqual([home.familyId])
      lists.push({ guarded: guarded.profiles, families: families.families })
    }
    expect(lists[0]).toEqual(lists[1])

    // Gestão dos aparelhos (estudo): lista e cria com o token regular, como com o Kids.
    expect(await s.study.list(regular.claims, home.profileId)).toEqual({ grants: [] })
    expect(await s.study.list(kids.claims, home.profileId)).toEqual({ grants: [] })
    const created = await s.study.create(regular.claims, codeCommand(home.profileId))
    expect(created).toHaveProperty('code')
    const [code] = await current()
      .db.select({ accountUserId: studyCodes.accountUserId })
      .from(studyCodes)
      .where(eq(studyCodes.profileId, home.profileId))
    expect(code?.accountUserId).toBe(parent.id)
  })

  test('acompanhante com permissão restrita enxerga só o que a guarda dá, igual nos dois portadores', async () => {
    const principal = await adult()
    const home = await household(principal.id)
    const companion = await adult()
    // Convite real: o principal emite com a sessão regular recém-autenticada; o acompanhante
    // aceita com a própria sessão regular.
    const s = stack()
    const principalSession = await regularSession(principal)
    const principalActor = await s.guardians.resolveParentSession(
      principal.id,
      principalSession.sid,
    )
    const issued = await s.invitations.issue(
      principalActor.actor,
      {
        profileId: home.profileId,
        recipientEmail: companion.email,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      principalActor.recentAuthentication,
    )
    if (!issued.delivery) throw new Error('Convite sem segredo.')
    const companionRegular = await regularSession(companion)
    const companionActor = await s.guardians.resolveParentSession(
      companion.id,
      companionRegular.sid,
    )
    await s.invitations.accept(
      companionActor.actor,
      issued.delivery.token,
      randomUUID(),
      companionActor.recentAuthentication,
    )

    const companionKids = await kidsParentSession(companion)
    const viaRegular = await authority(companion.id, companionRegular.sid, home)
    expect(viaRegular).toEqual(await authority(companion.id, companionKids.sid, home))
    // Só `read_progress`: lê e exporta; não comunica, não organiza, não gere a família.
    expect(viaRegular.guardian).toEqual([true, false, false, false])
    expect(viaRegular.access).toEqual([true, true, false, false])
    expect(viaRegular.family).toBe(false)
    expect(
      await rejectionOf(() => s.study.list(companionRegular.claims, home.profileId)),
    ).toMatchObject({ code: 'STUDY_ACCESS_REQUIRED' })
  })

  // ── 2. Regular sem guarda não alcança criança nenhuma ────────────────────────────────
  test('adulto sem guarda não lê nem faz nada sobre criança alheia, inclusive quando o perfil tem o mesmo UUID da conta', async () => {
    const owner = await adult()
    const home = await household(owner.id)
    // Caso legado do mesmo UUID: o id do perfil da criança é igual ao id da conta do estranho.
    const strangerWithCustodyTwin = await adult()
    const custodyTwin = await household(owner.id, strangerWithCustodyTwin.id)
    const strangerWithLegacyTwin = await adult()
    await current().db.insert(profiles).values({
      id: strangerWithLegacyTwin.id,
      accountUserId: owner.id,
      name: 'Criança legada',
      admissionState: 'ready',
      birthDate: '2017-05-20',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    const legacyTwin = { profileId: strangerWithLegacyTwin.id, familyId: home.familyId }

    const s = stack()
    const cases = [
      { stranger: strangerWithCustodyTwin, targets: [home, custodyTwin] },
      { stranger: strangerWithLegacyTwin, targets: [home, legacyTwin] },
    ]
    for (const { stranger, targets } of cases) {
      const regular = await regularSession(stranger)
      const kids = await kidsParentSession(stranger)
      // A sessão é válida e recém-autenticada; o que falta é a GUARDA.
      const resolved = await s.guardians.resolveParentSession(stranger.id, regular.sid)
      expect(resolved.recentAuthentication).toBe(true)
      expect((await s.guardians.listGuardedProfiles(resolved.actor)).profiles).toEqual([])
      expect((await s.guardians.listFamilies(resolved.actor)).families).toEqual([])

      for (const target of targets) {
        for (const sid of [regular.sid, kids.sid])
          expect(await authority(stranger.id, sid, target)).toMatchObject({
            ...NOTHING,
            session: true,
            ownParentSession: true,
          })
        for (const claims of [regular.claims, kids.claims]) {
          expect(await rejectionOf(() => s.study.list(claims, target.profileId))).toMatchObject({
            code: 'STUDY_ACCESS_REQUIRED',
          })
          expect(
            await rejectionOf(() => s.study.create(claims, codeCommand(target.profileId))),
          ).toMatchObject({ code: 'STUDY_ACCESS_REQUIRED' })
        }
        const command = await invitationCommand(target.profileId)
        expect(
          await rejectionOf(() => s.invitations.issue(resolved.actor, command, true)),
        ).toMatchObject({ message: 'Não foi possível emitir o convite.' })
        expect(
          await rejectionOf(() =>
            s.guardians.readManagement(resolved.actor, { profileId: target.profileId, limit: 5 }),
          ),
        ).toBeInstanceOf(Error)
        // Nada foi gravado em nome do estranho.
        expect(
          await current()
            .db.select({ id: studyCodes.id })
            .from(studyCodes)
            .where(eq(studyCodes.accountUserId, stranger.id)),
        ).toEqual([])
        expect(
          await current()
            .db.select({ id: guardianInvitations.id })
            .from(guardianInvitations)
            .where(eq(guardianInvitations.profileId, target.profileId)),
        ).toEqual([])
      }
    }
    // Controle: o dono, com a sessão regular, alcança os três perfis.
    const ownerRegular = await regularSession(owner)
    for (const target of [home, custodyTwin, legacyTwin])
      expect((await authority(owner.id, ownerRegular.sid, target)).guardian).toEqual([
        true,
        true,
        true,
        true,
      ])
  })

  // ── 3. O que NÃO porta o responsável ─────────────────────────────────────────────────
  test('não portam o responsável: suporte (leitura e escrita), desktop, perfil ativo, aluno, revogada, vencida, sem refresh vivo, conta bloqueada ou removida e SID de outra pessoa', async () => {
    const parent = await adult()
    const home = await household(parent.id)
    const operator = await adult({ role: 'superadmin' })
    const s = stack()
    const db = current().db
    const account = await s.people.findById(parent.id)
    if (!account) throw new Error('Conta ausente.')
    const familyOf = async (refreshToken: string) => {
      const record = await s.refreshRepo.findByHash(sha256Hex(refreshToken))
      if (!record) throw new Error('Refresh ausente.')
      return record.familyId
    }
    const refused = async (label: string, sid: string, userId = parent.id) => {
      expect({ label, ...(await authority(userId, sid, home)) }).toMatchObject({
        label,
        ...NOTHING,
      })
      expect(await readGuardianSession(db, userId, sid, new Date())).toBeNull()
    }

    // Controle: a sessão regular própria porta.
    const control = await regularSession(parent)
    expect((await authority(parent.id, control.sid, home)).guardian).toEqual([
      true,
      true,
      true,
      true,
    ])

    for (const mode of ['readonly', 'write'] as const) {
      const support = await s.tokens.issueForUser(account, {
        impersonation: { actorId: operator.id, act: { sub: operator.id, mode } },
        authenticatedAt: new Date(),
      })
      const sid = await familyOf(support.refreshToken)
      expect((await familyRow(sid)).impersonatorUserId).toBe(operator.id)
      expect((await familyRow(sid)).impersonationWritable).toBe(mode === 'write')
      // Mesmo pedindo, a família de suporte nunca guarda a hora de autenticação.
      expect((await familyRow(sid)).authenticatedAt).toBeNull()
      await refused(`suporte ${mode}`, sid)
    }

    const desktopSid = randomUUID()
    await db.insert(refreshTokenFamilies).values({
      id: desktopSid,
      userId: parent.id,
      desktopContext: { app: 'marketing', deviceId: randomUUID(), sessionId: desktopSid },
      authenticatedAt: new Date(),
      expiresAt: new Date(Date.now() + 60 * MINUTE),
    })
    await db.insert(refreshTokens).values({
      id: randomUUID(),
      userId: parent.id,
      familyId: desktopSid,
      tokenHash: sha256Hex(randomUUID()),
      expiresAt: new Date(Date.now() + 60 * MINUTE),
    })
    await refused('desktop', desktopSid)

    const profileSession = await s.tokens.issueForUser(account, {
      profile: { profileId: home.profileId, claim: { accountId: parent.id } },
      authenticatedAt: new Date(),
    })
    const profileSid = await familyOf(profileSession.refreshToken)
    expect((await familyRow(profileSid)).authenticatedAt).toBeNull()
    await refused('sessão de perfil', profileSid)

    // Família regular em que um refresh vivo ganhou perfil ativo: deixa de portar.
    const mixed = await regularSession(parent)
    await db.insert(refreshTokens).values({
      id: randomUUID(),
      userId: parent.id,
      familyId: mixed.sid,
      tokenHash: sha256Hex(randomUUID()),
      expiresAt: new Date(Date.now() + 60 * MINUTE),
      activeProfileId: home.profileId,
    })
    await refused('refresh vivo com perfil ativo', mixed.sid)

    const studentSid = randomUUID()
    await db.insert(refreshTokenFamilies).values({
      id: studentSid,
      userId: parent.id,
      kidsContext: {
        kind: 'student',
        sessionId: studentSid,
        deviceId: randomUUID(),
        grantId: randomUUID(),
      },
      expiresAt: new Date(Date.now() + 60 * MINUTE),
    })
    await refused('aluno do Kids', studentSid)

    const revoked = await regularSession(parent)
    await s.refreshRepo.revokeFamily(revoked.sid)
    await refused('revogada', revoked.sid)

    const expired = await regularSession(parent)
    await db
      .update(refreshTokenFamilies)
      .set({ expiresAt: new Date(Date.now() - MINUTE) })
      .where(eq(refreshTokenFamilies.id, expired.sid))
    await refused('família vencida', expired.sid)

    const refreshExpired = await regularSession(parent)
    await db
      .update(refreshTokens)
      .set({ expiresAt: new Date(Date.now() - MINUTE) })
      .where(eq(refreshTokens.familyId, refreshExpired.sid))
    await refused('refresh vencido', refreshExpired.sid)

    const rotatedAway = await regularSession(parent)
    await db
      .update(refreshTokens)
      .set({ rotatedAt: new Date(), revokedAt: new Date() })
      .where(eq(refreshTokens.familyId, rotatedAway.sid))
    await refused('sem refresh vivo', rotatedAway.sid)

    // SID válido de OUTRA pessoa não serve a quem o apresenta.
    const other = await adult()
    await refused('SID de outra conta', control.sid, other.id)

    // Sessão Kids do responsável com hora no futuro ou família que não é a da claim.
    const kids = await kidsParentSession(parent)
    const borrowedSid = randomUUID()
    await db.insert(refreshTokenFamilies).values({
      id: borrowedSid,
      userId: parent.id,
      kidsContext: { kind: 'parent', sessionId: kids.sid, authenticatedAt: 1_796_000_000 },
      expiresAt: new Date(Date.now() + 60 * MINUTE),
    })
    await refused('claim Kids de outra família', borrowedSid)

    // Conta com recibo de exclusão: nenhum portador (regular ou Kids) continua valendo.
    await db.insert(userDeletionReceipts).values({ userId: parent.id, profileIds: [] })
    await refused('conta com recibo de exclusão (regular)', control.sid)
    await refused('conta com recibo de exclusão (Kids)', kids.sid)
    await db.delete(userDeletionReceipts).where(eq(userDeletionReceipts.userId, parent.id))
    expect((await authority(parent.id, control.sid, home)).session).toBe(true)

    // Conta bloqueada: idem.
    await db.update(users).set({ status: 'blocked' }).where(eq(users.id, parent.id))
    await refused('conta bloqueada (regular)', control.sid)
    await refused('conta bloqueada (Kids)', kids.sid)
    await db.update(users).set({ status: 'active' }).where(eq(users.id, parent.id))
    expect((await authority(parent.id, kids.sid, home)).session).toBe(true)
  })

  // ── 4. Login recente e confirmação de identidade ─────────────────────────────────────
  test('hora desconhecida ou antiga recusa o comando sensível; a confirmação por senha libera; 15 minutos depois volta a recusar', async () => {
    const parent = await adult()
    const home = await household(parent.id)
    const session = await regularSession(parent)
    const warnings: { event: string; fields: unknown }[] = []
    const logger: Logger = {
      ...silentLogger,
      warn: (event, fields) => {
        warnings.push({ event, fields })
      },
    }
    const s = stack({ logger })
    const db = current().db
    const liveTokens = () =>
      db
        .select({ id: refreshTokens.id, hash: refreshTokens.tokenHash })
        .from(refreshTokens)
        .where(and(eq(refreshTokens.familyId, session.sid), isNull(refreshTokens.revokedAt)))
    const tokensBefore = await liveTokens()
    expect(tokensBefore).toHaveLength(1)

    for (const stale of [null, new Date(Date.now() - 16 * MINUTE)]) {
      await setAuthenticatedAt(session.sid, stale)
      // A sessão continua valendo para LER (a guarda é a mesma)...
      const resolved = await s.guardians.resolveParentSession(parent.id, session.sid)
      expect(resolved.recentAuthentication).toBe(false)
      expect((await authority(parent.id, session.sid, home)).guardian).toEqual([
        true,
        true,
        true,
        true,
      ])
      expect((await s.guardians.listGuardedProfiles(resolved.actor)).profiles).toHaveLength(1)
      // ...mas todo comando que pede login recente é recusado, na borda E no banco.
      const command = await invitationCommand(home.profileId)
      expect(
        await rejectionOf(() =>
          s.invitations.issue(resolved.actor, command, resolved.recentAuthentication),
        ),
      ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
      // Mesmo que a borda afirmasse "recente", o repositório relê a família e recusa.
      expect(
        await rejectionOf(() => s.invitations.issue(resolved.actor, command, true)),
      ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
      const staleAccess = await verified(
        (
          await s.tokens.issueAccessForUser((await s.people.findById(parent.id)) as UserAggregate, {
            regularSessionId: session.sid,
            authenticatedAt: stale,
          })
        ).accessToken,
      )
      expect(
        await rejectionOf(() => s.study.create(staleAccess, codeCommand(home.profileId))),
      ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
      // Token que ainda afirma login recente (emitido antes): o repositório relê e recusa.
      expect(
        await rejectionOf(() => s.study.create(session.claims, codeCommand(home.profileId))),
      ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
      expect(
        await db
          .select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.profileId, home.profileId)),
      ).toEqual([])
      expect(
        await db.select().from(studyCodes).where(eq(studyCodes.profileId, home.profileId)),
      ).toEqual([])
    }

    // Senha errada: erro genérico, trilha sem PII e `authenticated_at` intacto.
    const staleValue = (await familyRow(session.sid)).authenticatedAt
    expect(
      await rejectionOf(() =>
        s.stepUp.confirm(session.claims, { password: 'senha-errada' }, { ip: '203.0.113.9' }),
      ),
    ).toMatchObject({ code: 'INVALID_CREDENTIALS', message: 'Credenciais inválidas' })
    expect((await familyRow(session.sid)).authenticatedAt).toEqual(staleValue)
    expect(warnings).toEqual([
      {
        event: 'auth.session.step_up.failed',
        fields: { userId: parent.id, ip: '203.0.113.9', method: 'password' },
      },
    ])

    // Confirmação por senha: grava a hora, devolve SÓ access novo da mesma família.
    const before = Date.now()
    const confirmed = await s.stepUp.confirm(session.claims, { password: PASSWORD })
    expect(Object.keys(confirmed).sort()).toEqual([
      'accessToken',
      'expiresIn',
      'refreshExpiresIn',
      'tokenType',
    ])
    const stored = (await familyRow(session.sid)).authenticatedAt
    if (!stored) throw new Error('A confirmação não gravou a hora.')
    expect(stored.getTime()).toBeGreaterThanOrEqual(before)
    const fresh = await verified(confirmed.accessToken)
    expect(fresh.sid).toBe(session.sid)
    expect(fresh.authTime).toBe(Math.floor(stored.getTime() / 1000))
    expect(decodeJwt(confirmed.accessToken).auth_time).toBe(fresh.authTime)
    // O refresh não foi rotacionado nem invalidado.
    expect(await liveTokens()).toEqual(tokensBefore)

    const resolved = await s.guardians.resolveParentSession(parent.id, session.sid)
    expect(resolved.recentAuthentication).toBe(true)
    const command = await invitationCommand(home.profileId)
    const issued = await s.invitations.issue(resolved.actor, command, resolved.recentAuthentication)
    expect(issued.delivery?.token).toBeString()
    expect(await s.study.create(fresh, codeCommand(home.profileId))).toHaveProperty('code')

    // 15 minutos depois (relógio dos serviços adiantado): volta a pedir a confirmação.
    const later = stack({ clock: () => new Date(Date.now() + 15 * MINUTE + 2_000) })
    const lateSession = await later.guardians.resolveParentSession(parent.id, session.sid)
    expect(lateSession.recentAuthentication).toBe(false)
    const lateCommand = await invitationCommand(home.profileId)
    for (const claimedRecent of [false, true])
      expect(
        await rejectionOf(() =>
          later.invitations.issue(lateSession.actor, lateCommand, claimedRecent),
        ),
      ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })
    expect(
      await rejectionOf(() =>
        later.studies.createAsParent(
          {
            actor: { userId: parent.id, sessionId: session.sid },
            profileId: home.profileId,
            permission: 'organize_activities',
            allowed: true,
            authorizationVersion: 1,
            validUntil: new Date(Date.now() + 15 * MINUTE + 3_000).toISOString(),
          },
          {
            kind: 'code',
            code: {
              id: randomUUID(),
              codeHash: sha256Hex(randomUUID()),
              accountUserId: parent.id,
              profileId: home.profileId,
              label: 'Tablet tardio',
              durationDays: 7,
              expiresAt: new Date(Date.now() + 30 * MINUTE),
            },
          },
        ),
      ),
    ).toMatchObject({ code: 'PARENT_REAUTH_REQUIRED' })

    // O refresh original segue válido e a rotação PRESERVA a hora da família.
    const rotated = await s.refresh.execute({ refreshToken: session.tokens.refreshToken })
    expect((await verified(rotated.accessToken)).authTime).toBe(fresh.authTime)
    expect((await familyRow(session.sid)).authenticatedAt).toEqual(stored)
  })

  test('confirmação por código: só o dono recebe, uso único, código errado não renova e o limite de tentativas trava', async () => {
    const parent = await adult({ passwordSet: false })
    const home = await household(parent.id)
    const s = stack()
    const db = current().db
    // Conta sem senha entra por código: a sessão regular nasce com a hora da autenticação.
    await s.requestOtp.execute({ email: parent.email, purpose: 'sign_in' })
    const signInCode = String(s.messaging.sent.at(-1)?.variables.codigo)
    const signedIn = await s.verifyOtp.execute({ email: parent.email, code: signInCode })
    const claims = await verified(signedIn.tokens.accessToken)
    if (!claims.sid) throw new Error('Sessão regular sem SID.')
    const sid = claims.sid
    expect((await familyRow(sid)).authenticatedAt).not.toBeNull()
    expect(claims.authTime).toBeNumber()

    await setAuthenticatedAt(sid, null)
    const stale = await s.guardians.resolveParentSession(parent.id, sid)
    const command = await invitationCommand(home.profileId)
    expect(await rejectionOf(() => s.invitations.issue(stale.actor, command, true))).toMatchObject({
      code: 'PARENT_REAUTH_REQUIRED',
    })

    // Cliente sem senha definida NÃO confirma por senha (nem com o valor do hash de fábrica).
    expect(await rejectionOf(() => s.stepUp.confirm(claims, { password: PASSWORD }))).toMatchObject(
      { code: 'INVALID_CREDENTIALS' },
    )
    expect((await familyRow(sid)).authenticatedAt).toBeNull()

    // A rota pública de código não emite `step_up` para e-mail nenhum.
    const sentBefore = s.messaging.sent.length
    await s.requestOtp.execute({ email: parent.email, purpose: 'step_up' as never })
    expect(s.messaging.sent).toHaveLength(sentBefore)
    expect(
      await db
        .select({ id: otpCodes.id })
        .from(otpCodes)
        .where(and(eq(otpCodes.userId, parent.id), eq(otpCodes.purpose, 'step_up'))),
    ).toEqual([])
    // Sem código emitido, qualquer código é recusado.
    expect(await rejectionOf(() => s.stepUp.confirm(claims, { code: '000000' }))).toMatchObject({
      code: 'INVALID_OTP',
    })
    // O código de LOGIN não confirma a identidade (finalidade diferente).
    await s.requestOtp.execute({ email: parent.email, purpose: 'sign_in' })
    const otherPurpose = String(s.messaging.sent.at(-1)?.variables.codigo)
    expect(await rejectionOf(() => s.stepUp.confirm(claims, { code: otherPurpose }))).toMatchObject(
      { code: 'INVALID_OTP' },
    )

    // Pedido autenticado: vai ao e-mail do DONO e só o hash fica no banco.
    expect(await s.stepUp.requestCode(claims)).toEqual({ sent: true })
    const mail = s.messaging.sent.at(-1)
    expect(mail?.recipient.email).toBe(parent.email)
    const code = String(mail?.variables.codigo)
    const [storedCode] = await db
      .select()
      .from(otpCodes)
      .where(and(eq(otpCodes.userId, parent.id), eq(otpCodes.purpose, 'step_up')))
    expect(storedCode?.codeHash).toBe(sha256Hex(code))
    expect(JSON.stringify(storedCode)).not.toContain(code)

    // Código errado: recusa, conta a tentativa e NÃO renova a hora.
    const wrong = code === '111111' ? '222222' : '111111'
    expect(await rejectionOf(() => s.stepUp.confirm(claims, { code: wrong }))).toMatchObject({
      code: 'INVALID_OTP',
    })
    expect((await familyRow(sid)).authenticatedAt).toBeNull()
    const [afterWrong] = await db
      .select()
      .from(otpCodes)
      .where(eq(otpCodes.id, storedCode?.id ?? ''))
    expect(afterWrong).toMatchObject({ attempts: 1, consumedAt: null })

    // Código certo: confirma, consome e libera o comando sensível.
    const confirmed = await s.stepUp.confirm(claims, { code })
    const fresh = await verified(confirmed.accessToken)
    const stored = (await familyRow(sid)).authenticatedAt
    expect(fresh.sid).toBe(sid)
    expect(fresh.authTime).toBe(Math.floor((stored?.getTime() ?? 0) / 1000))
    const recent = await s.guardians.resolveParentSession(parent.id, sid)
    expect(recent.recentAuthentication).toBe(true)
    expect(
      (await s.invitations.issue(recent.actor, command, recent.recentAuthentication)).delivery
        ?.token,
    ).toBeString()
    expect(await s.study.create(fresh, codeCommand(home.profileId))).toHaveProperty('code')

    // Uso único: o mesmo código não confirma de novo.
    await setAuthenticatedAt(sid, null)
    expect(await rejectionOf(() => s.stepUp.confirm(claims, { code }))).toMatchObject({
      code: 'INVALID_OTP',
    })
    expect((await familyRow(sid)).authenticatedAt).toBeNull()

    // Limite de tentativas (3 nesta prova): o código trava e nem o valor certo passa depois.
    expect(await s.stepUp.requestCode(claims)).toEqual({ sent: true })
    const second = String(s.messaging.sent.at(-1)?.variables.codigo)
    const guess = second === '111111' ? '222222' : '111111'
    for (let attempt = 0; attempt < 3; attempt++)
      expect(await rejectionOf(() => s.stepUp.confirm(claims, { code: guess }))).toMatchObject({
        code: 'INVALID_OTP',
      })
    expect(await rejectionOf(() => s.stepUp.confirm(claims, { code: second }))).toMatchObject({
      code: 'INVALID_OTP',
    })
    expect((await familyRow(sid)).authenticatedAt).toBeNull()

    // Cooldown por conta: um segundo pedido dentro da janela não emite outro código.
    const cooled = stack({ otpCooldownSeconds: 60 })
    expect(await cooled.stepUp.requestCode(claims)).toEqual({ sent: false })
    expect(cooled.messaging.sent).toEqual([])
  })

  test('confirmação só existe na sessão regular própria: suporte, perfil, Kids, desktop e sessão encerrada são recusados e nada é gravado', async () => {
    const parent = await adult()
    const home = await household(parent.id)
    const operator = await adult({ role: 'superadmin' })
    const s = stack()
    const db = current().db
    const account = (await s.people.findById(parent.id)) as UserAggregate
    const repo = new DrizzleRegularSessionStepUpRepository(db)
    const familyOf = async (refreshToken: string) =>
      (await s.refreshRepo.findByHash(sha256Hex(refreshToken)))?.familyId ?? ''

    const kids = await kidsParentSession(parent)
    const support = await s.tokens.issueForUser(account, {
      impersonation: { actorId: operator.id, act: { sub: operator.id, mode: 'write' } },
    })
    const profile = await s.tokens.issueForUser(account, {
      profile: { profileId: home.profileId, claim: { accountId: parent.id } },
    })
    const regular = await regularSession(parent)
    const desktopClaims: AccessTokenClaims = {
      ...regular.claims,
      sid: undefined,
      authTime: undefined,
      desktop: { app: 'marketing', deviceId: randomUUID(), sessionId: randomUUID() },
    }
    const foreign: [string, AccessTokenClaims][] = [
      ['Kids do responsável', kids.claims],
      ['suporte', await verified(support.accessToken)],
      ['perfil', await verified(profile.accessToken)],
      ['desktop', desktopClaims],
      // Token sem SID (ex.: sessão de navegador da equipe) não tem família para confirmar.
      ['sem SID', { ...regular.claims, sid: undefined, authTime: undefined }],
      // SID regular "emprestado" a um token com outro contexto nunca vale.
      ['SID com claim de suporte', { ...regular.claims, act: { sub: operator.id } }],
      ['SID com claim de perfil', { ...regular.claims, pfl: { accountId: parent.id } }],
    ]
    for (const [label, claims] of foreign) {
      expect({
        label,
        error: await rejectionOf(() => s.stepUp.confirm(claims, { password: PASSWORD })),
      }).toMatchObject({ label, error: { code: 'STEP_UP_SESSION_REQUIRED' } })
      expect({ label, error: await rejectionOf(() => s.stepUp.requestCode(claims)) }).toMatchObject(
        { label, error: { code: 'STEP_UP_SESSION_REQUIRED' } },
      )
    }
    expect(s.messaging.sent).toEqual([])

    // No banco: a confirmação só grava na família regular própria viva.
    const at = new Date()
    const closed = await regularSession(parent)
    await s.refreshRepo.revokeFamily(closed.sid)
    const other = await adult()
    const refusedFamilies: [string, string, string][] = [
      ['Kids do responsável', parent.id, kids.sid],
      ['suporte', parent.id, await familyOf(support.refreshToken)],
      ['perfil', parent.id, await familyOf(profile.refreshToken)],
      ['revogada', parent.id, closed.sid],
      ['SID de outra conta', other.id, regular.sid],
      ['família inexistente', parent.id, randomUUID()],
    ]
    for (const [label, userId, sessionId] of refusedFamilies) {
      expect({ label, result: await repo.confirm({ userId, sessionId }, at) }).toEqual({
        label,
        result: null,
      })
      expect({ label, current: await repo.isCurrent({ userId, sessionId }, at) }).toEqual({
        label,
        current: false,
      })
    }
    for (const sid of [
      kids.sid,
      await familyOf(support.refreshToken),
      await familyOf(profile.refreshToken),
    ])
      expect((await familyRow(sid)).authenticatedAt).toBeNull()

    // Sessão regular revogada: a prova certa não basta (o token ainda verifica a assinatura).
    expect(
      await rejectionOf(() => s.stepUp.confirm(closed.claims, { password: PASSWORD })),
    ).toMatchObject({ message: 'Entre novamente para continuar.' })
    // Conta bloqueada depois do login: idem.
    await db.update(users).set({ status: 'blocked' }).where(eq(users.id, parent.id))
    expect(
      await rejectionOf(() => s.stepUp.confirm(regular.claims, { password: PASSWORD })),
    ).toMatchObject({ message: 'Entre novamente para continuar.' })
    await db.update(users).set({ status: 'active' }).where(eq(users.id, parent.id))

    // A hora nunca anda para trás e o relógio inválido não grava.
    const own = { userId: parent.id, sessionId: regular.sid }
    const first = await repo.confirm(own, new Date())
    const backwards = await repo.confirm(own, new Date(Date.now() - 5 * MINUTE))
    expect(backwards?.authenticatedAt).toEqual(first?.authenticatedAt)
    expect(await repo.confirm(own, new Date(Number.NaN))).toBeNull()
    expect((await familyRow(regular.sid)).authenticatedAt).toEqual(first?.authenticatedAt ?? null)
  })

  // ── 5. Quem grava a hora na emissão ──────────────────────────────────────────────────
  test('authenticated_at nasce só da autenticação real do dono na sessão regular e a rotação o preserva', async () => {
    const s = stack()
    const db = current().db
    const before = Date.now()

    // Senha (produto adulto).
    const person = await adult()
    const byPassword = await regularSession(person)
    const passwordFamily = await familyRow(byPassword.sid)
    expect(passwordFamily.authenticatedAt?.getTime()).toBeGreaterThanOrEqual(before)
    expect(passwordFamily.kidsContext).toBeNull()
    expect(byPassword.claims.authTime).toBe(
      Math.floor((passwordFamily.authenticatedAt?.getTime() ?? 0) / 1000),
    )

    // Código por e-mail.
    await s.requestOtp.execute({ email: person.email, purpose: 'sign_in' })
    const byCode = await s.verifyOtp.execute({
      email: person.email,
      code: String(s.messaging.sent.at(-1)?.variables.codigo),
    })
    const codeClaims = await verified(byCode.tokens.accessToken)
    expect((await familyRow(codeClaims.sid ?? '')).authenticatedAt).not.toBeNull()
    expect(codeClaims.authTime).toBeNumber()

    // Cadastro público.
    const registered = await s.register.execute({
      email: `cadastro-${randomUUID()}@example.invalid`,
      password: 'senha-nova-bem-longa',
      firstName: 'Nova',
      lastName: 'Conta',
    })
    const registeredClaims = await verified(registered.tokens.accessToken)
    expect((await familyRow(registeredClaims.sid ?? '')).authenticatedAt).not.toBeNull()
    expect(registeredClaims.authTime).toBeNumber()

    // Kids do responsável: a hora continua na claim; a coluna fica NULL e não há `auth_time`.
    const kids = await kidsParentSession(person)
    expect((await familyRow(kids.sid)).authenticatedAt).toBeNull()
    expect(kids.claims.authTime).toBeUndefined()
    expect(kids.claims.sid).toBeUndefined()
    expect(decodeJwt(kids.tokens.accessToken).auth_time).toBeUndefined()

    // Família regular aberta sem autenticação (ex.: saída de perfil, troca de sessão): NULL.
    const account = (await s.people.findById(person.id)) as UserAggregate
    const unauthenticated = await s.tokens.issueForUser(account)
    const unauthenticatedClaims = await verified(unauthenticated.accessToken)
    expect((await familyRow(unauthenticatedClaims.sid ?? '')).authenticatedAt).toBeNull()
    expect(unauthenticatedClaims.authTime).toBeUndefined()
    expect(decodeJwt(unauthenticated.accessToken).auth_time).toBeUndefined()
    // Hora desconhecida: lê como portador, com `authenticatedAt` 0 (nunca recente).
    expect(
      await readGuardianSession(db, person.id, unauthenticatedClaims.sid ?? '', new Date()),
    ).toMatchObject({ carrier: 'regular', authenticatedAt: 0 })
    expect(
      (
        await readCurrentRegularSession(
          db,
          { actor: { userId: person.id, sessionId: unauthenticatedClaims.sid ?? '' } },
          new Date(),
        )
      )?.authenticatedAt,
    ).toBeNull()

    // Rotação: preserva a hora conhecida E a desconhecida; nunca a inventa nem a renova.
    const rotated = await s.refresh.execute({ refreshToken: byPassword.tokens.refreshToken })
    expect((await verified(rotated.accessToken)).authTime).toBe(byPassword.claims.authTime)
    expect((await familyRow(byPassword.sid)).authenticatedAt).toEqual(
      passwordFamily.authenticatedAt,
    )
    const rotatedAgain = await s.refresh.execute({ refreshToken: rotated.refreshToken })
    expect((await verified(rotatedAgain.accessToken)).authTime).toBe(byPassword.claims.authTime)
    const rotatedUnknown = await s.refresh.execute({ refreshToken: unauthenticated.refreshToken })
    expect((await verified(rotatedUnknown.accessToken)).authTime).toBeUndefined()
    expect((await familyRow(unauthenticatedClaims.sid ?? '')).authenticatedAt).toBeNull()
    // Rotação do Kids: claim e prazo intactos, sem `auth_time`.
    const rotatedKids = await s.refresh.execute({ refreshToken: kids.tokens.refreshToken })
    const rotatedKidsClaims = await verified(rotatedKids.accessToken)
    expect(rotatedKidsClaims.kids).toEqual(kids.claims.kids)
    expect(rotatedKidsClaims.authTime).toBeUndefined()

    // A claim Kids só é sustentada pela família Kids: um SID regular nunca a valida.
    expect(
      await s.studies.validateSession(
        {
          kind: 'parent',
          sessionId: byPassword.sid,
          authenticatedAt: byPassword.claims.authTime ?? 1,
        },
        person.id,
        null,
        new Date(),
      ),
    ).toBe(false)
    if (kids.claims.kids?.kind !== 'parent') throw new Error('Claim Kids ausente.')
    expect(await s.studies.validateSession(kids.claims.kids, person.id, null, new Date())).toBe(
      true,
    )
  })

  // ── 6. As rotas reais com os headers do Gateway ──────────────────────────────────────
  test('rotas da área dos responsáveis aceitam os headers da sessão regular e a confirmação por HTTP libera o comando', async () => {
    const parent = await adult()
    const home = await household(parent.id)
    const session = await regularSession(parent)
    const kids = await kidsParentSession(parent)
    const s = stack()
    const logger = silentLogger
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(guardiansRoutes({ service: s.guardians, internalToken: INTERNAL_TOKEN }))
      .use(
        guardianManagementRoutes({
          guardians: s.guardians,
          invitations: s.invitations,
          internalToken: INTERNAL_TOKEN,
        }),
      )
      .use(
        sessionStepUpRoutes({
          service: s.stepUp,
          tokenIssuer: s.issuer,
          trustProxy: false,
          trustedProxyHops: 1,
        }),
      )
    const base = {
      'x-internal-token': INTERNAL_TOKEN,
      'x-auth-user-id': parent.id,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'content-type': 'application/json',
    }
    const regularHeaders = (authTime?: number) => ({
      ...base,
      [REGULAR_SESSION_HEADER]: session.sid,
      ...(authTime ? { [REGULAR_SESSION_AUTH_TIME_HEADER]: String(authTime) } : {}),
    })
    const kidsHeaders = {
      ...base,
      [KIDS_IDENTITY_HEADERS.context]: 'parent',
      [KIDS_IDENTITY_HEADERS.authTime]: String(Math.floor(Date.now() / 1000)),
      [KIDS_IDENTITY_HEADERS.sessionId]: kids.sid,
    }
    const guarded = (headers: Record<string, string>) =>
      app.handle(new Request('http://auth/auth/parents/guarded-profiles', { headers }))
    const invite = async (headers: Record<string, string>) =>
      app.handle(
        new Request('http://auth/auth/profile-guardian-invitations', {
          method: 'POST',
          headers,
          body: JSON.stringify(await invitationCommand(home.profileId)),
        }),
      )

    // Os dois portadores leem o mesmo diretório.
    const viaRegular = await guarded(regularHeaders(session.claims.authTime))
    const viaKids = await guarded(kidsHeaders)
    expect(viaRegular.status).toBe(200)
    expect(viaRegular.headers.get('cache-control')).toBe('private, no-store')
    expect(await viaRegular.json()).toEqual(await viaKids.json())

    // Nunca os dois juntos, nunca perfil/suporte/desktop, nunca sem a origem interna.
    for (const headers of [
      { ...regularHeaders(), ...kidsHeaders },
      { ...regularHeaders(), [KIDS_IDENTITY_HEADERS.context]: 'student' },
      { ...regularHeaders(), 'x-auth-account-id': parent.id },
      { ...regularHeaders(), 'x-auth-impersonator-id': randomUUID() },
      { ...regularHeaders(), 'x-auth-desktop-device-id': randomUUID() },
      { ...base },
      { ...base, [REGULAR_SESSION_HEADER]: 'nao-e-uuid' },
    ])
      expect((await guarded(headers)).status).toBe(403)
    expect((await guarded({ ...regularHeaders(), 'x-internal-token': 'errado' })).status).toBe(401)
    // SID regular que não é de quem chama: a família relida no banco não confirma.
    const other = await adult()
    expect((await guarded({ ...regularHeaders(), 'x-auth-user-id': other.id })).status).toBe(401)

    // Hora antiga no banco: o header "recente" forjado não vale; o repositório recusa.
    await setAuthenticatedAt(session.sid, new Date(Date.now() - 20 * MINUTE))
    const staleInvite = await invite(regularHeaders(Math.floor(Date.now() / 1000)))
    expect(staleInvite.status).toBe(403)
    expect(await staleInvite.json()).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
    await setAuthenticatedAt(session.sid, null)
    expect((await invite(regularHeaders())).status).toBe(403)

    // Confirmação por HTTP: exatamente uma prova, Bearer da própria sessão.
    const stepUp = (body: unknown, authorization?: string) =>
      app.handle(
        new Request('http://auth/auth/session/step-up', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            ...(authorization ? { authorization } : {}),
          },
          body: JSON.stringify(body),
        }),
      )
    const bearer = `Bearer ${session.tokens.accessToken}`
    expect((await stepUp({ password: PASSWORD })).status).toBe(401)
    expect((await stepUp({ password: PASSWORD }, 'Bearer invalido')).status).toBe(401)
    for (const invalid of [
      {},
      { password: PASSWORD, code: '123456' },
      { email: parent.email },
      { password: '' },
      { code: '1' },
    ])
      expect((await stepUp(invalid, bearer)).status).toBe(400)
    const kidsStepUp = await stepUp({ password: PASSWORD }, `Bearer ${kids.tokens.accessToken}`)
    expect(kidsStepUp.status).toBe(403)
    expect(await kidsStepUp.json()).toMatchObject({ error: { code: 'STEP_UP_SESSION_REQUIRED' } })
    // Campo desconhecido (ex.: e-mail de outra conta) é descartado: a conta é a do Bearer.
    const wrong = await stepUp({ password: 'senha-errada', email: other.email }, bearer)
    expect(wrong.status).toBe(401)
    expect(await wrong.json()).toMatchObject({ error: { code: 'INVALID_CREDENTIALS' } })
    expect((await familyRow(session.sid)).authenticatedAt).toBeNull()

    const ok = await stepUp({ password: PASSWORD }, bearer)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    const body = (await ok.json()) as { tokens: Record<string, unknown> }
    expect(Object.keys(body)).toEqual(['tokens'])
    expect(Object.keys(body.tokens).sort()).toEqual([
      'accessToken',
      'expiresIn',
      'refreshExpiresIn',
      'tokenType',
    ])
    const fresh = await verified(String(body.tokens.accessToken))
    expect(fresh.sid).toBe(session.sid)
    const issued = await invite(regularHeaders(fresh.authTime))
    expect(issued.status).toBe(200)
    expect(((await issued.json()) as { delivery: { token: string } }).delivery.token).toBeString()

    // Pedido do código pela rota autenticada: sem corpo, sempre ao e-mail do dono.
    const requested = await app.handle(
      new Request('http://auth/auth/session/step-up/request', {
        method: 'POST',
        headers: { authorization: bearer },
      }),
    )
    expect(requested.status).toBe(200)
    expect(requested.headers.get('cache-control')).toBe('private, no-store')
    expect(await requested.json()).toEqual({ ok: true, sent: true })
    expect(s.messaging.sent.at(-1)?.recipient.email).toBe(parent.email)
    const viaCode = await stepUp(
      { code: String(s.messaging.sent.at(-1)?.variables.codigo) },
      bearer,
    )
    expect(viaCode.status).toBe(200)
    expect(
      (
        await app.handle(
          new Request('http://auth/auth/session/step-up/request', { method: 'POST' }),
        )
      ).status,
    ).toBe(401)
    // Nenhum segredo de sessão nos corpos: o refresh não aparece na confirmação.
    expect(JSON.stringify(body)).not.toContain(session.tokens.refreshToken)
  })
})
