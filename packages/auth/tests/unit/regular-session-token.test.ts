import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { decodeJwt, SignJWT } from 'jose'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { InMemoryRefreshTokenRepository } from '../fakes/in-memory'
import { hs256Signing, testTokenIssuer } from '../helpers'

function fixture() {
  const issuer = testTokenIssuer(),
    refresh = new InMemoryRefreshTokenRepository(),
    tokens = new AuthTokenService(issuer, refresh, {
      refreshTtlDays: 30,
      impersonationRefreshTtlSeconds: 7200,
    }),
    user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create('admin-session@example.test'),
      passwordHash: 'fixture',
      firstName: 'Equipe',
      lastName: 'Teste',
      role: 'admin',
    })
  return { issuer, refresh, tokens, user }
}

test('JWT regular identifica a família persistida e conserva o SID na rotação', async () => {
  const f = fixture(),
    issued = await f.tokens.issueForUser(f.user),
    first = decodeJwt(issued.accessToken),
    familyId = [...f.refresh.families.keys()][0]
  expect(first.sid).toBe(familyId)
  expect((await f.issuer.verifyAccessToken(issued.accessToken))?.sid).toBe(familyId)
  const rotated = await f.tokens.rotate(f.user, familyId ?? '')
  expect(decodeJwt(rotated.accessToken).sid).toBe(familyId)
  expect(f.refresh.families.size).toBe(1)
  const unbound = await f.tokens.issueAccessForUser(f.user)
  expect(decodeJwt(unbound.accessToken).sid).toBeUndefined()
})

test('emissão de suporte ou perfil não recebe SID regular', async () => {
  const f = fixture(),
    actorId = randomUUID(),
    support = await f.tokens.issueForUser(f.user, {
      impersonation: { actorId, act: { sub: actorId, mode: 'write' } },
    }),
    profile = await f.tokens.issueForUser(f.user, {
      profile: { profileId: randomUUID(), claim: { accountId: f.user.id } },
    })
  expect(decodeJwt(support.accessToken).sid).toBeUndefined()
  expect(decodeJwt(profile.accessToken).sid).toBeUndefined()
})

test('verificador rejeita SID malformado e SID regular misturado com outros contextos', async () => {
  const f = fixture(),
    base = decodeJwt((await f.tokens.issueForUser(f.user)).accessToken)
  for (const patch of [
    { sid: 'invalid' },
    { sid: null },
    { sid: randomUUID(), act: { sub: randomUUID() } },
    { sid: randomUUID(), pfl: { accountId: f.user.id } },
    {
      sid: randomUUID(),
      kids: {
        kind: 'student',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        grantId: randomUUID(),
      },
    },
    {
      sid: randomUUID(),
      desktop: { app: 'marketing', deviceId: randomUUID(), sessionId: randomUUID() },
    },
  ]) {
    const signed = await new SignJWT({ ...base, ...patch })
      .setProtectedHeader({ alg: 'HS256' })
      .sign(hs256Signing().signKey)
    expect(await f.issuer.verifyAccessToken(signed)).toBeNull()
  }
})

test('suporte na área da criança: token da criança com o ator em leitura, nunca em escrita nem sem perfil', async () => {
  const f = fixture(),
    actorId = randomUUID(),
    profileId = randomUUID(),
    sessionId = randomUUID(),
    issued = await f.tokens.issueForUser(f.user, {
      kids: { kind: 'support', sessionId },
      profile: { profileId, claim: { accountId: f.user.id, name: 'Bia', nickname: 'Bia' } },
      impersonation: { actorId, act: { sub: actorId, mode: 'readonly' } },
    }),
    claims = decodeJwt(issued.accessToken)
  expect(claims.kids).toEqual({ kind: 'support', sessionId })
  expect(claims.sub).toBe(profileId)
  expect(claims.act).toMatchObject({ sub: actorId, mode: 'readonly' })
  // O token fica no navegador como o da criança: sem e-mail nem nome do adulto, sem SID regular.
  expect(claims.email).toBeUndefined()
  expect(claims.sid).toBeUndefined()
  expect(f.refresh.families.get(sessionId)).toBeDefined()
  await expect(
    f.issuer.issueAccessToken(f.user, {
      kids: { kind: 'support', sessionId },
      profile: { profileId, accountId: f.user.id },
      act: { sub: actorId, mode: 'write' },
    }),
  ).rejects.toThrow('Suporte na área da criança')
  await expect(
    f.issuer.issueAccessToken(f.user, {
      kids: { kind: 'support', sessionId },
      act: { sub: actorId, mode: 'readonly' },
    }),
  ).rejects.toThrow('Suporte na área da criança')
})
