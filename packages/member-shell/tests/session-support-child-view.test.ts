import { describe, expect, mock, test } from 'bun:test'
import { SignJWT } from 'jose'

mock.module('server-only', () => ({}))
const { getEnv } = await import('../src/lib/env')
const { verifyAccessTokenLocally } = await import('../src/server/session')

const SESSION = '71d3df1b-b2b1-4eaf-ab91-cc4b4b76d900'

async function token(extra: Record<string, unknown>) {
  const env = getEnv()
  let jwt = new SignJWT({ role: 'customer', status: 'active', typ: 'access', ...extra })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('33333333-3333-4333-8333-333333333333')
    .setIssuedAt()
    .setExpirationTime('15m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}

const support = {
  kids: { kind: 'support', sessionId: SESSION },
  pfl: { accountId: '11111111-1111-4111-8111-111111111111', name: 'Bia', nickname: 'Bia' },
  act: { sub: '22222222-2222-4222-8222-222222222222', mode: 'readonly' },
}

describe('sessão: suporte na área da criança (kids.support)', () => {
  test('vira a sessão da criança com o ator do suporte em leitura, sem SID regular', async () => {
    const verdict = await verifyAccessTokenLocally(await token({ ...support, sid: SESSION }))
    expect(verdict.ok).toBe(true)
    if (!verdict.ok) return
    expect(verdict.user.kids).toEqual({ kind: 'support', sessionId: SESSION })
    expect(verdict.user.act?.mode).toBe('readonly')
    expect(verdict.user.regularSessionId).toBeUndefined()
  })

  test('sem perfil, sem ator ou com o ator em escrita, não vira sessão', async () => {
    const { pfl: _pfl, ...noProfile } = support
    const { act: _act, ...noActor } = support
    for (const extra of [
      noProfile,
      noActor,
      { ...support, act: { sub: '22222222-2222-4222-8222-222222222222', mode: 'write' } },
    ])
      expect((await verifyAccessTokenLocally(await token(extra))).ok).toBe(false)
  })
})
