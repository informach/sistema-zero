import { describe, expect, test } from 'bun:test'
import { importJWK, jwtVerify, SignJWT } from 'jose'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import type { Env } from '../../src/infrastructure/config/env'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { loadSigningMaterial } from '../../src/infrastructure/security/keys'
import { hs256Signing, TEST_AUDIENCE, TEST_HS256_SECRET, TEST_ISSUER } from '../helpers'

function makeUser() {
  return UserAggregate.register({
    id: crypto.randomUUID(),
    email: Email.create('joao@example.com'),
    passwordHash: 'irrelevante',
    firstName: 'João',
    lastName: 'Souza',
    phone: '+5511999',
    signupSource: 'web',
  })
}

describe('TokenIssuer (HS256)', () => {
  const issuer = createJoseTokenIssuer({
    signing: hs256Signing(),
    issuer: TEST_ISSUER,
    audience: TEST_AUDIENCE,
    accessTtlSeconds: 900,
  })

  test('issue + verify roundtrip carrega as claims de identidade', async () => {
    const user = makeUser()
    const { token, expiresInSeconds } = await issuer.issueAccessToken(user)
    expect(expiresInSeconds).toBe(900)

    const claims = await issuer.verifyAccessToken(token)
    expect(claims?.sub).toBe(user.id)
    expect(claims?.email).toBe('joao@example.com')
    expect(claims?.firstName).toBe('João')
    expect(claims?.role).toBe('customer')
    expect(claims?.status).toBe('active')
    expect(claims?.phone).toBe('+5511999')
    expect(claims?.signupSource).toBe('web')
  })

  test('token de ALUNO: só o mínimo, e a equipe conserva o papel', async () => {
    const kidsIssuer = createJoseTokenIssuer({
      signing: hs256Signing(),
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 900,
      validateKidsSession: async () => true,
    })
    const student = {
      kind: 'student' as const,
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    for (const [role, expected] of [
      ['customer', 'customer'],
      ['staff', 'staff'],
      ['admin', 'admin'],
      ['superadmin', 'superadmin'],
    ] as const) {
      const user = UserAggregate.register({
        id: crypto.randomUUID(),
        email: Email.create('responsavel@example.com'),
        passwordHash: 'irrelevante',
        firstName: 'Responsável',
        lastName: 'Teste',
        phone: '+5511988887777',
        signupSource: 'funnel',
        role,
      })
      const profileId = crypto.randomUUID()
      const { token } = await kidsIssuer.issueAccessToken(user, {
        kids: student,
        profile: {
          profileId,
          accountId: user.id,
          name: 'Ana Maria Santos',
          nickname: 'Ana',
          pub: false,
        },
      })
      const raw = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString())
      expect(raw.role).toBe(expected)
      expect(JSON.stringify(raw)).not.toContain('Ana Maria Santos')
      expect(raw.pfl.nickname).toBe('Ana')
      for (const field of ['email', 'firstName', 'lastName', 'phone', 'signupSource'])
        expect(raw[field]).toBeUndefined()
      const claims = await kidsIssuer.verifyAccessToken(token)
      expect(claims?.sub).toBe(profileId)
      expect(claims?.email).toBe('')
      expect(claims?.pfl?.name).toBe('Ana')
    }
    // Sem contexto de aluno, faltar e-mail continua invalidando o token.
    const adult = await new SignJWT({ role: 'customer', status: 'active', typ: 'access' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(crypto.randomUUID())
      .setIssuer(TEST_ISSUER)
      .setAudience(TEST_AUDIENCE)
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode(TEST_HS256_SECRET))
    expect(await kidsIssuer.verifyAccessToken(adult)).toBeNull()
  })

  test('token adulterado → null', async () => {
    const { token } = await issuer.issueAccessToken(makeUser())
    expect(await issuer.verifyAccessToken(`${token}x`)).toBeNull()
  })
  test('falha do banco ao conferir sessão Kids não se transforma em token inválido', async () => {
    const databaseFailure = new Error('database temporarily unavailable')
    const issuer = createJoseTokenIssuer({
      signing: hs256Signing(),
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 900,
      validateKidsSession: async () => {
        throw databaseFailure
      },
    })
    const user = makeUser()
    const { token } = await issuer.issueAccessToken(user, {
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
      profile: { profileId: crypto.randomUUID(), accountId: user.id },
    })
    const failure = await issuer.verifyAccessToken(token).then(
      () => null,
      (error: unknown) => error,
    )
    expect(failure === databaseFailure).toBe(true)
  })

  test('lixo → null', async () => {
    expect(await issuer.verifyAccessToken('not.a.jwt')).toBeNull()
  })

  test('typ pinado: JWT da MESMA chave sem typ access → null (anti confusão de tipos)', async () => {
    // Simula um token futuro (ex.: verificação de e-mail) assinado pela mesma
    // chave/iss/aud, mas com outro `typ` — NÃO pode valer como access token.
    const secret = new TextEncoder().encode(TEST_HS256_SECRET)
    const baseClaims = {
      email: 'joao@example.com',
      firstName: 'João',
      lastName: 'Souza',
      role: 'customer',
      status: 'active',
    }
    const sign = (claims: Record<string, unknown>) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(crypto.randomUUID())
        .setIssuer(TEST_ISSUER)
        .setAudience(TEST_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime('15m')
        .sign(secret)

    const semTyp = await sign(baseClaims)
    expect(await issuer.verifyAccessToken(semTyp)).toBeNull()

    const typErrado = await sign({ ...baseClaims, typ: 'email_verification' })
    expect(await issuer.verifyAccessToken(typErrado)).toBeNull()

    const typCerto = await sign({ ...baseClaims, typ: 'access' })
    expect((await issuer.verifyAccessToken(typCerto))?.email).toBe('joao@example.com')
  })

  test('jwks vazio em HS256', () => {
    expect(issuer.jwks()).toEqual({ keys: [] })
  })
})

describe('TokenIssuer (RS256 + JWKS)', () => {
  test('token é verificável pela chave pública da JWKS (caminho do gateway)', async () => {
    const env = {
      JWT_ALG: 'RS256',
      JWT_ISSUER: TEST_ISSUER,
      JWT_AUDIENCE: TEST_AUDIENCE,
      JWT_KID: 'auth-key-1',
      NODE_ENV: 'test',
    } as unknown as Env
    const signing = await loadSigningMaterial(env)
    const issuer = createJoseTokenIssuer({
      signing,
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 900,
    })

    const { token } = await issuer.issueAccessToken(makeUser())
    const jwks = issuer.jwks()
    expect(jwks.keys.length).toBe(1)

    // Verifica com a chave pública exportada (como o gateway faria via JWKS).
    const [jwk] = jwks.keys
    const publicKey = await importJWK(jwk as Record<string, unknown>, 'RS256')
    const { payload } = await jwtVerify(token, publicKey, {
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
    })
    expect(payload.sub).toBeTruthy()
    expect(payload.role).toBe('customer')

    // E o próprio emissor também verifica.
    expect((await issuer.verifyAccessToken(token))?.role).toBe('customer')
  })
})
