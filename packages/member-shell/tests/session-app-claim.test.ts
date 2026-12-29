import { describe, expect, mock, test } from 'bun:test'
import { SignJWT } from 'jose'

// `server-only` lança fora do React Server: neutraliza para ler a sessão em teste.
mock.module('server-only', () => ({}))
const { getEnv } = await import('../src/lib/env')
const { verifyAccessTokenLocally } = await import('../src/server/session')

async function token(extra: Record<string, unknown>) {
  const env = getEnv()
  let jwt = new SignJWT({
    email: 'gestao@example.test',
    firstName: 'Renata',
    lastName: 'Lima',
    role: 'customer',
    status: 'active',
    typ: 'access',
    ...extra,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('44444444-4444-4444-8444-444444444444')
    .setIssuedAt()
    .setExpirationTime('15m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}

async function appOf(extra: Record<string, unknown>) {
  const verdict = await verifyAccessTokenLocally(await token(extra))
  expect(verdict.ok).toBe(true)
  return verdict.ok ? verdict.user.app : 'recusada'
}

/**
 * A1 do Sistema Zero Escola: a sessão expõe o app atestado pelo Auth (claim `app`, J4b) para o BFF
 * do Escola recusar a sessão que não foi aberta por ele. A régua é a do core.
 */
describe('sessão: o app da sessão (claim app, J4b)', () => {
  test('a sessão regular aberta pelo Escola é do Escola', async () => {
    expect(await appOf({ app: 'escola' })).toBe('escola')
  })

  test('sem a claim, ou com valor fora da lista, a sessão regular é do Família', async () => {
    expect(await appOf({})).toBe('familia')
    expect(await appOf({ app: 'admin' })).toBe('familia')
    // `kids` não é app de sessão regular: só o contexto do token faz uma sessão ser do Kids.
    expect(await appOf({ app: 'kids' })).toBe('familia')
  })

  test('a sessão de perfil é do Kids, mesmo que a claim diga Escola', async () => {
    const pfl = { accountId: '55555555-5555-4555-8555-555555555555', nickname: 'Theo' }
    expect(await appOf({ app: 'escola', pfl })).toBe('kids')
  })
})

/**
 * Revisão da 5.4: o token do convidado gratuito (claim `guest`) só vale na borda, para o próprio
 * perfil, o convite e a sala. Nunca vira sessão de app: o BFF autoriza sozinho rotas (Pinta, mídia,
 * cenários) que chegam aos serviços só por HMAC, e lá a regra do convidado não valeria.
 */
describe('sessão: o token do convidado gratuito não é sessão de app', () => {
  test('com a claim guest, a sessão é recusada', async () => {
    const verdict = await verifyAccessTokenLocally(
      await token({
        guest: {
          sessionId: '55555555-5555-4555-8555-555555555555',
          accountId: '66666666-6666-4666-8666-666666666666',
          nickname: 'Raposa Roxa 14',
        },
      }),
    )
    expect(verdict.ok).toBe(false)
  })
})
