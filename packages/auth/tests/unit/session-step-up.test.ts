import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import { parseKidsSessionClaim, sha256Hex } from '@sistemazero/core/security'
import { decodeJwt, SignJWT } from 'jose'
import { ImpersonationSessionValidator } from '../../src/application/impersonation/impersonation-session-validator'
import { LoginService } from '../../src/application/login/login.service'
import { RequestOtpService } from '../../src/application/otp/request-otp.service'
import { VerifyOtpService } from '../../src/application/otp/verify-otp.service'
import { RefreshService } from '../../src/application/refresh/refresh.service'
import { RegisterService } from '../../src/application/register/register.service'
import { SessionStepUpService } from '../../src/application/session/session-step-up.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import { newParentKidsSession } from '../../src/domain/study-access/policy'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import {
  FakeMessagingClient,
  fakeHasher,
  InMemoryOtpCodeRepository,
  InMemoryProfileRepository,
  InMemoryRefreshTokenRepository,
  InMemoryRegularSessionStepUpRepository,
  InMemoryUserRepository,
  silentLogger,
} from '../fakes/in-memory'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER, testTokenIssuer } from '../helpers'

const PASSWORD = 'senha-correta-do-adulto'
const MINUTE = 60_000

async function fixture(
  opts: { passwordSet?: boolean; role?: 'customer' | 'admin'; cooldownSeconds?: number } = {},
) {
  let now = new Date('2026-12-03T12:00:00.000Z')
  const users = new InMemoryUserRepository()
  const refresh = new InMemoryRefreshTokenRepository()
  const otpCodes = new InMemoryOtpCodeRepository()
  const messaging = new FakeMessagingClient()
  const issuer = testTokenIssuer()
  const tokens = new AuthTokenService(issuer, refresh, {
    refreshTtlDays: 30,
    impersonationRefreshTtlSeconds: 7200,
  })
  const warnings: { event: string; fields: unknown }[] = []
  const logger: Logger = {
    ...silentLogger,
    warn: (event, fields) => {
      warnings.push({ event, fields })
    },
  }
  const requestOtp = new RequestOtpService(
    users,
    otpCodes,
    messaging,
    { ttlMinutes: 10, cooldownSeconds: opts.cooldownSeconds ?? 0 },
    silentLogger,
  )
  const user = UserAggregate.register({
    id: randomUUID(),
    email: Email.create(`step-up-${randomUUID()}@example.test`),
    passwordHash: await fakeHasher.hash(PASSWORD),
    firstName: 'Responsável',
    lastName: 'Teste',
    role: opts.role ?? 'customer',
    passwordSet: opts.passwordSet ?? true,
  })
  await users.create(user)
  const stepUp = new SessionStepUpService(
    users,
    fakeHasher,
    otpCodes,
    new InMemoryRegularSessionStepUpRepository(refresh, users),
    tokens,
    requestOtp,
    { otpMaxAttempts: 3 },
    logger,
    () => now,
  )
  const claimsOf = async (accessToken: string) => {
    const claims = await issuer.verifyAccessToken(accessToken)
    if (!claims) throw new Error('Token de teste recusado.')
    return claims
  }
  const lastCode = () => String(messaging.sent.at(-1)?.variables.codigo)
  return {
    users,
    refresh,
    otpCodes,
    messaging,
    issuer,
    tokens,
    requestOtp,
    stepUp,
    user,
    warnings,
    claimsOf,
    lastCode,
    login: new LoginService(users, fakeHasher, tokens, {}),
    verifyOtp: new VerifyOtpService(users, otpCodes, tokens, { maxAttempts: 5 }),
    register: new RegisterService(
      users,
      fakeHasher,
      tokens,
      { passwordMinLength: 10 },
      silentLogger,
    ),
    rotate: new RefreshService(
      users,
      refresh,
      tokens,
      new InMemoryProfileRepository(users),
      new ImpersonationSessionValidator(users),
      silentLogger,
    ),
    advance: (ms: number) => {
      now = new Date(now.getTime() + ms)
    },
    now: () => now,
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

describe('hora da autenticação na sessão regular (authenticated_at / auth_time)', () => {
  test('senha, código e cadastro gravam a hora; o access token leva auth_time em segundos', async () => {
    const f = await fixture()
    const before = Math.floor(Date.now() / 1000)
    const byPassword = await f.login.execute({ email: f.user.email, password: PASSWORD })
    await f.requestOtp.execute({ email: f.user.email, purpose: 'sign_in' })
    const byCode = await f.verifyOtp.execute({ email: f.user.email, code: f.lastCode() })
    const registered = await f.register.execute({
      email: `nova-${randomUUID()}@example.test`,
      password: 'senha-nova-bem-longa',
      firstName: 'Nova',
      lastName: 'Conta',
    })
    for (const issued of [byPassword, byCode, registered]) {
      const payload = decodeJwt(issued.tokens.accessToken)
      const family = f.refresh.families.get(String(payload.sid))
      expect(family?.authenticatedAt).toBeInstanceOf(Date)
      expect(payload.auth_time).toBe(Math.floor((family?.authenticatedAt?.getTime() ?? 0) / 1000))
      expect(Number(payload.auth_time)).toBeGreaterThanOrEqual(before)
      expect((await f.claimsOf(issued.tokens.accessToken)).authTime).toBe(Number(payload.auth_time))
    }
  })

  test('Kids, suporte, perfil e família aberta sem autenticação não gravam a hora nem levam auth_time', async () => {
    const f = await fixture()
    const actorId = randomUUID()
    const requested = new Date()
    const issued = {
      kidsLogin: (
        await f.login.execute({ platform: 'kids', email: f.user.email, password: PASSWORD })
      ).tokens,
      kids: await f.tokens.issueForUser(f.user, {
        ...newParentKidsSession(),
        authenticatedAt: requested,
      }),
      support: await f.tokens.issueForUser(f.user, {
        impersonation: { actorId, act: { sub: actorId, mode: 'write' } },
        authenticatedAt: requested,
      }),
      profile: await f.tokens.issueForUser(f.user, {
        profile: { profileId: randomUUID(), claim: { accountId: f.user.id } },
        authenticatedAt: requested,
      }),
      unauthenticated: await f.tokens.issueForUser(f.user),
    }
    for (const [label, tokens] of Object.entries(issued)) {
      const record = await f.refresh.findByHash(sha256Hex(tokens.refreshToken))
      expect({ label, at: record?.familyAuthenticatedAt }).toEqual({ label, at: null })
      expect({ label, claim: decodeJwt(tokens.accessToken).auth_time }).toEqual({
        label,
        claim: undefined,
      })
    }
    // Reemissão avulsa (sem família regular identificada) nunca leva a hora.
    const unbound = await f.tokens.issueAccessForUser(f.user, { authenticatedAt: requested })
    expect(decodeJwt(unbound.accessToken).auth_time).toBeUndefined()
    expect(decodeJwt(unbound.accessToken).sid).toBeUndefined()
    // A sessão adulta do Kids continua com a hora na própria claim.
    expect(decodeJwt(issued.kidsLogin.accessToken).kids).toMatchObject({ kind: 'parent' })
  })

  test('rotação preserva a hora da família (conhecida ou desconhecida) e nunca a renova', async () => {
    const f = await fixture()
    const known = await f.login.execute({ email: f.user.email, password: PASSWORD })
    const sid = String(decodeJwt(known.tokens.accessToken).sid)
    const original = f.refresh.families.get(sid)?.authenticatedAt
    const authTime = decodeJwt(known.tokens.accessToken).auth_time
    let refreshToken = known.tokens.refreshToken
    for (let round = 0; round < 3; round++) {
      const rotated = await f.rotate.execute({ refreshToken })
      expect(decodeJwt(rotated.accessToken).sid).toBe(sid)
      expect(decodeJwt(rotated.accessToken).auth_time).toBe(authTime)
      expect(f.refresh.families.get(sid)?.authenticatedAt).toBe(original)
      refreshToken = rotated.refreshToken
    }
    const unknown = await f.tokens.issueForUser(f.user)
    const rotatedUnknown = await f.rotate.execute({ refreshToken: unknown.refreshToken })
    expect(decodeJwt(rotatedUnknown.accessToken).auth_time).toBeUndefined()
    // Quem rotaciona não consegue plantar a hora numa família que já existe.
    const unknownSid = String(decodeJwt(unknown.accessToken).sid)
    const forced = await f.tokens.rotate(f.user, unknownSid, { authenticatedAt: new Date() })
    expect(f.refresh.families.get(unknownSid)?.authenticatedAt).toBeNull()
    expect(forced.refreshToken).toBeString()
  })

  test('emissor e verificador: auth_time só existe ao lado do sid regular e em forma estrita', async () => {
    const f = await fixture()
    const sid = randomUUID()
    await expect(
      f.issuer.issueAccessToken(f.user, { regularAuthTime: 1_796_300_000 }),
    ).rejects.toThrow()
    for (const regularAuthTime of [0, -1, 1.5, Number.NaN])
      await expect(
        f.issuer.issueAccessToken(f.user, { regularSessionId: sid, regularAuthTime }),
      ).rejects.toThrow()
    const actor = randomUUID()
    await expect(
      f.issuer.issueAccessToken(f.user, {
        regularSessionId: sid,
        regularAuthTime: 1_796_300_000,
        act: { sub: actor },
      }),
    ).rejects.toThrow()

    const good = await f.issuer.issueAccessToken(f.user, {
      regularSessionId: sid,
      regularAuthTime: 1_796_300_000,
    })
    const payload = decodeJwt(good.token)
    expect(await f.issuer.verifyAccessToken(good.token)).toMatchObject({
      sid,
      authTime: 1_796_300_000,
    })
    const sign = (claims: Record<string, unknown>) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(f.user.id)
        .setIssuer(TEST_ISSUER)
        .setAudience(TEST_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime('5m')
        .sign(hs256Signing().signKey)
    // Token assinado com auth_time fora do contrato é recusado inteiro.
    for (const patch of [
      { sid: undefined },
      { auth_time: '1796300000' },
      { auth_time: 0 },
      { auth_time: -5 },
      { auth_time: 1.5 },
      { auth_time: null },
      { sid: undefined, kids: { kind: 'parent', sessionId: sid, authenticatedAt: 1_796_300_000 } },
      { sid: undefined, act: { sub: actor } },
      { sid: undefined, pfl: { accountId: f.user.id } },
    ])
      expect(await f.issuer.verifyAccessToken(await sign({ ...payload, ...patch }))).toBeNull()
    expect(await f.issuer.verifyAccessToken(await sign({ ...payload }))).not.toBeNull()
  })
})

describe('confirmação de identidade da sessão regular (step-up)', () => {
  test('senha certa renova a hora e devolve só o access da mesma família; senha errada não muda nada', async () => {
    const f = await fixture()
    const session = await f.login.execute({ email: f.user.email, password: PASSWORD })
    const claims = await f.claimsOf(session.tokens.accessToken)
    const sid = String(claims.sid)
    const family = f.refresh.families.get(sid)
    if (!family) throw new Error('Família ausente.')
    const storedAt = () => f.refresh.families.get(sid)?.authenticatedAt
    family.authenticatedAt = null
    const tokensBefore = [...f.refresh.byId.values()].map((token) => ({ ...token }))

    expect(
      await rejectionOf(() =>
        f.stepUp.confirm(claims, { password: 'senha-errada' }, { ip: '203.0.113.9' }),
      ),
    ).toMatchObject({ code: 'INVALID_CREDENTIALS' })
    expect(storedAt()).toBeNull()
    expect(f.warnings).toEqual([
      {
        event: 'auth.session.step_up.failed',
        fields: { userId: f.user.id, ip: '203.0.113.9', method: 'password' },
      },
    ])

    const confirmed = await f.stepUp.confirm(claims, { password: PASSWORD })
    expect(Object.keys(confirmed).sort()).toEqual([
      'accessToken',
      'expiresIn',
      'refreshExpiresIn',
      'tokenType',
    ])
    expect(storedAt()).toEqual(f.now())
    const payload = decodeJwt(confirmed.accessToken)
    expect(payload.sid).toBe(sid)
    expect(payload.auth_time).toBe(Math.floor(f.now().getTime() / 1000))
    // O refresh não é rotacionado, trocado nem invalidado.
    expect([...f.refresh.byId.values()]).toEqual(tokensBefore)
    const rotated = await f.rotate.execute({ refreshToken: session.tokens.refreshToken })
    expect(decodeJwt(rotated.accessToken).auth_time).toBe(payload.auth_time)
  })

  test('código: só para o dono, uso único, tentativas limitadas e nunca pela rota pública', async () => {
    const f = await fixture({ passwordSet: false })
    await f.requestOtp.execute({ email: f.user.email, purpose: 'sign_in' })
    const session = await f.verifyOtp.execute({ email: f.user.email, code: f.lastCode() })
    const claims = await f.claimsOf(session.tokens.accessToken)
    const family = f.refresh.families.get(String(claims.sid))
    if (!family) throw new Error('Família ausente.')
    const storedAt = () => f.refresh.families.get(String(claims.sid))?.authenticatedAt
    family.authenticatedAt = null

    // Cliente sem senha definida só confirma por código.
    expect(await rejectionOf(() => f.stepUp.confirm(claims, { password: PASSWORD }))).toMatchObject(
      {
        code: 'INVALID_CREDENTIALS',
      },
    )
    // A rota pública não emite `step_up`, nem para o e-mail certo.
    const sent = f.messaging.sent.length
    await f.requestOtp.execute({ email: f.user.email, purpose: 'step_up' as never })
    expect(f.messaging.sent).toHaveLength(sent)
    expect([...f.otpCodes.byId.values()].filter((code) => code.purpose === 'step_up')).toEqual([])

    expect(await f.stepUp.requestCode(claims)).toEqual({ sent: true })
    expect(f.messaging.sent.at(-1)?.recipient.email).toBe(f.user.email)
    const code = f.lastCode()
    const stored = [...f.otpCodes.byId.values()].find((item) => item.purpose === 'step_up')
    expect(stored?.codeHash).toBe(sha256Hex(code))
    const wrong = code === '111111' ? '222222' : '111111'
    expect(await rejectionOf(() => f.stepUp.confirm(claims, { code: wrong }))).toMatchObject({
      code: 'INVALID_OTP',
    })
    expect(storedAt()).toBeNull()
    await f.stepUp.confirm(claims, { code })
    expect(storedAt()).toEqual(f.now())
    family.authenticatedAt = null
    expect(await rejectionOf(() => f.stepUp.confirm(claims, { code }))).toMatchObject({
      code: 'INVALID_OTP',
    })

    await f.stepUp.requestCode(claims)
    const second = f.lastCode()
    const guess = second === '111111' ? '222222' : '111111'
    for (let attempt = 0; attempt < 3; attempt++)
      await rejectionOf(() => f.stepUp.confirm(claims, { code: guess }))
    expect(await rejectionOf(() => f.stepUp.confirm(claims, { code: second }))).toMatchObject({
      code: 'INVALID_OTP',
    })
    expect(storedAt()).toBeNull()
    expect(f.warnings.every((entry) => entry.event === 'auth.session.step_up.failed')).toBe(true)
    expect(JSON.stringify(f.warnings)).not.toContain(f.user.email)
  })

  test('cooldown do código vale por conta; equipe sem senha não recebe nem usa código', async () => {
    const cooled = await fixture({ cooldownSeconds: 60 })
    const session = await cooled.login.execute({ email: cooled.user.email, password: PASSWORD })
    const claims = await cooled.claimsOf(session.tokens.accessToken)
    expect(await cooled.stepUp.requestCode(claims)).toEqual({ sent: true })
    expect(await cooled.stepUp.requestCode(claims)).toEqual({ sent: false })
    expect(cooled.messaging.sent).toHaveLength(1)

    const staff = await fixture({ role: 'admin', passwordSet: false })
    const issued = await staff.tokens.issueForUser(staff.user, { authenticatedAt: new Date() })
    const staffClaims = await staff.claimsOf(issued.accessToken)
    expect(await staff.stepUp.requestCode(staffClaims)).toEqual({ sent: false })
    expect(
      await rejectionOf(() => staff.stepUp.confirm(staffClaims, { code: '123456' })),
    ).toMatchObject({ code: 'PASSWORD_NOT_SET' })
  })

  test('só a sessão regular própria e viva: suporte, perfil, Kids, desktop, sem SID, revogada e conta inativa são recusados', async () => {
    const f = await fixture()
    const actorId = randomUUID()
    const kids = await f.login.execute({
      platform: 'kids',
      email: f.user.email,
      password: PASSWORD,
    })
    const support = await f.tokens.issueForUser(f.user, {
      impersonation: { actorId, act: { sub: actorId, mode: 'write' } },
    })
    const readonlySupport = await f.tokens.issueForUser(f.user, {
      impersonation: { actorId, act: { sub: actorId, mode: 'readonly' } },
    })
    const profile = await f.tokens.issueForUser(f.user, {
      profile: { profileId: randomUUID(), claim: { accountId: f.user.id } },
    })
    const regular = await f.login.execute({ email: f.user.email, password: PASSWORD })
    const regularClaims = await f.claimsOf(regular.tokens.accessToken)
    const kidsPayload = decodeJwt(kids.tokens.accessToken).kids
    if (!kidsPayload || typeof kidsPayload !== 'object') throw new Error('Claim Kids ausente.')
    const refused: AccessTokenClaims[] = [
      // A sessão adulta do Kids reautentica pelo login do Kids, nunca por aqui.
      {
        ...regularClaims,
        sid: undefined,
        authTime: undefined,
        kids: parseKidsSessionClaim(kidsPayload) ?? undefined,
      },
      await f.claimsOf(support.accessToken),
      await f.claimsOf(readonlySupport.accessToken),
      await f.claimsOf(profile.accessToken),
      { ...regularClaims, sid: undefined },
      {
        ...regularClaims,
        sid: undefined,
        desktop: { app: 'marketing' as const, deviceId: randomUUID(), sessionId: randomUUID() },
      },
    ]
    expect(refused[0]?.kids?.kind).toBe('parent')
    for (const claims of refused) {
      expect(
        await rejectionOf(() => f.stepUp.confirm(claims, { password: PASSWORD })),
      ).toMatchObject({ code: 'STEP_UP_SESSION_REQUIRED' })
      expect(await rejectionOf(() => f.stepUp.requestCode(claims))).toMatchObject({
        code: 'STEP_UP_SESSION_REQUIRED',
      })
    }
    expect(f.messaging.sent).toEqual([])
    for (const family of f.refresh.families.values())
      if (family.kidsContext || family.impersonatorUserId) expect(family.authenticatedAt).toBeNull()

    // SID de família que não é de quem chama.
    const other = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`outro-${randomUUID()}@example.test`),
      passwordHash: await fakeHasher.hash(PASSWORD),
      firstName: 'Outro',
      lastName: 'Adulto',
      passwordSet: true,
    })
    await f.users.create(other)
    expect(
      await rejectionOf(() =>
        f.stepUp.confirm({ ...regularClaims, sub: other.id }, { password: PASSWORD }),
      ),
    ).toMatchObject({ message: 'Entre novamente para continuar.' })

    // Sessão revogada: a prova certa não reabre nada.
    const before = f.refresh.families.get(String(regularClaims.sid))?.authenticatedAt
    await f.refresh.revokeFamily(String(regularClaims.sid))
    f.advance(MINUTE)
    expect(
      await rejectionOf(() => f.stepUp.confirm(regularClaims, { password: PASSWORD })),
    ).toMatchObject({ message: 'Entre novamente para continuar.' })
    expect(f.refresh.families.get(String(regularClaims.sid))?.authenticatedAt).toBe(before)
  })
})
