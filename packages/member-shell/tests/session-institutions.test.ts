import { describe, expect, mock, test } from 'bun:test'
import { SignJWT } from 'jose'

// `server-only` lança fora do React Server: neutraliza para ler a sessão em teste.
mock.module('server-only', () => ({}))
const { getEnv } = await import('../src/lib/env')
const { verifyAccessTokenLocally } = await import('../src/server/session')

const ESCOLA = '11111111-1111-4111-8111-111111111111'
const CLINICA = '22222222-2222-4222-8222-222222222222'

async function token(extra: Record<string, unknown>) {
  const env = getEnv()
  let jwt = new SignJWT({
    email: 'professora@example.test',
    firstName: 'Ana',
    lastName: 'Souza',
    role: 'customer',
    status: 'active',
    typ: 'access',
    ...extra,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('33333333-3333-4333-8333-333333333333')
    .setIssuedAt()
    .setExpirationTime('15m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}

describe('sessão: vínculos com instituições (claim inst, lote 10)', () => {
  test('a sessão expõe os vínculos da claim, no formato do core', async () => {
    const verdict = await verifyAccessTokenLocally(
      await token({
        inst: [
          { i: ESCOLA, k: 'escola', r: 'professor' },
          { i: CLINICA, k: 'clinica', r: 'diretor' },
        ],
      }),
    )
    expect(verdict.ok).toBe(true)
    if (!verdict.ok) return
    expect(verdict.user.institutions).toEqual([{ i: ESCOLA, k: 'escola', r: 'professor' }])
  })

  test('sem a claim (ou com ela quebrada), lista vazia e a sessão segue valendo', async () => {
    for (const extra of [{}, { inst: 'lixo' }]) {
      const verdict = await verifyAccessTokenLocally(await token(extra))
      expect(verdict.ok).toBe(true)
      if (!verdict.ok) return
      expect(verdict.user.institutions).toEqual([])
    }
  })
})
