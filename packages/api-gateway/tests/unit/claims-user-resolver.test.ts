import { describe, expect, test } from 'bun:test'
import type { Principal } from '../../src/application/auth/auth-strategy.port'
import { createClaimsUserResolver } from '../../src/application/auth/claims-user-resolver'

const resolver = createClaimsUserResolver()
const baseClaims = {
  email: 'pai@example.com',
  firstName: 'Pai',
  lastName: 'Silva',
  role: 'customer',
  status: 'active',
}
const jwt = (subject: string, claims: Record<string, unknown>): Principal => ({
  kind: 'jwt',
  subject,
  claims,
})

describe('createClaimsUserResolver — sessão de perfil (claim pfl)', () => {
  test('pfl.accountId/name → user.accountId/profileName; o sub continua sendo o PERFIL', async () => {
    const user = await resolver.resolve(
      jwt('profile-1', {
        ...baseClaims,
        pfl: { accountId: 'conta-1', name: 'Sofia Silva Santos', nickname: 'Fada Azul' },
      }),
    )
    expect(user?.id).toBe('profile-1')
    expect(user?.accountId).toBe('conta-1')
    expect(user?.profileName).toBe('Fada Azul')
  })

  test('token antigo nunca usa o nome privado como apelido', async () => {
    const user = await resolver.resolve(
      jwt('profile-1', {
        ...baseClaims,
        pfl: { accountId: 'conta-1', name: 'Sofia Silva Santos' },
      }),
    )
    expect(user?.profileName).toBe('Criador(a)')
  })

  test('sessão normal da conta (sem pfl) → accountId/profileName ausentes', async () => {
    const user = await resolver.resolve(jwt('conta-1', baseClaims))
    expect(user?.id).toBe('conta-1')
    expect(user?.accountId).toBeUndefined()
    expect(user?.profileName).toBeUndefined()
  })

  test('pfl malformado (sem accountId) → ignorado', async () => {
    const user = await resolver.resolve(jwt('profile-1', { ...baseClaims, pfl: { name: 'x' } }))
    expect(user?.accountId).toBeUndefined()
  })
})

describe('createClaimsUserResolver — sessão de impersonação (claim act)', () => {
  test('act.sub/mode → impersonador e modo; o sub continua sendo o ALVO', async () => {
    const user = await resolver.resolve(
      jwt('aluno-1', {
        ...baseClaims,
        act: { sub: 'admin-9', email: 'a@x.com', name: 'Admin', mode: 'write' },
      }),
    )
    expect(user?.id).toBe('aluno-1')
    expect(user?.impersonatorId).toBe('admin-9')
    expect(user?.impersonationMode).toBe('write')
  })

  test('claim antiga ou mode desconhecido permanece readonly', async () => {
    const old = await resolver.resolve(
      jwt('aluno-1', { ...baseClaims, act: { sub: 'admin-9', email: 'a@x.com' } }),
    )
    const malformed = await resolver.resolve(
      jwt('aluno-1', { ...baseClaims, act: { sub: 'admin-9', mode: 'anything' } }),
    )
    expect(old?.impersonationMode).toBe('readonly')
    expect(malformed?.impersonationMode).toBe('readonly')
  })

  test('sessão normal (sem act) → impersonatorId ausente', async () => {
    const user = await resolver.resolve(jwt('conta-1', baseClaims))
    expect(user?.impersonatorId).toBeUndefined()
    expect(user?.impersonationMode).toBeUndefined()
  })

  test('act malformado (sem sub) → ignorado', async () => {
    const user = await resolver.resolve(jwt('aluno-1', { ...baseClaims, act: { name: 'x' } }))
    expect(user?.impersonatorId).toBeUndefined()
  })
})

test('validade original vem do JWT verificado e não é renovada a partir da sessão ou do relógio', async () => {
  const exp = 1796256000,
    valid = new Date(exp * 1000).toISOString()
  expect((await resolver.resolve(jwt('account-1', { ...baseClaims, exp })))?.sessionExpiresAt).toBe(
    valid,
  )
  for (const invalid of [undefined, '1796256000', -1, 1.5, Infinity, NaN, 8640000000001])
    expect(
      (await resolver.resolve(jwt('account-1', { ...baseClaims, exp: invalid })))?.sessionExpiresAt,
    ).toBeUndefined()
  expect(
    (
      await resolver.resolve({
        kind: 'session',
        subject: 'account-1',
        claims: { ...baseClaims, exp },
      })
    )?.sessionExpiresAt,
  ).toBeUndefined()
})

describe('createClaimsUserResolver — hora da autenticação da sessão regular (claim auth_time)', () => {
  const sid = '71d3df1b-b2b1-4eaf-ab91-cc4b4b76d900'
  const authTime = 1_796_300_000

  test('sessão regular com sid: auth_time vira regularSessionAuthTime', async () => {
    const user = await resolver.resolve(jwt('conta-1', { ...baseClaims, sid, auth_time: authTime }))
    expect(user?.regularSessionId).toBe(sid)
    expect(user?.regularSessionAuthTime).toBe(authTime)
  })

  test('sem auth_time a sessão regular segue válida, com a hora ausente (desconhecida)', async () => {
    const user = await resolver.resolve(jwt('conta-1', { ...baseClaims, sid }))
    expect(user?.regularSessionId).toBe(sid)
    expect(user?.regularSessionAuthTime).toBeUndefined()
  })

  test('auth_time fora do formato é descartado, nunca aproximado', async () => {
    for (const invalid of [0, -1, 1.5, '1796300000', null, Infinity, NaN, {}, 253_402_300_800]) {
      const user = await resolver.resolve(
        jwt('conta-1', { ...baseClaims, sid, auth_time: invalid }),
      )
      expect(user?.regularSessionId).toBe(sid)
      expect(user?.regularSessionAuthTime).toBeUndefined()
    }
  })

  test('sem sid regular a hora nunca é lida: sid ausente/ilegível, Kids, suporte, perfil e desktop', async () => {
    const deviceId = '2c6a1a52-6d51-4f63-9a3e-0f1e8d0a7b11'
    for (const patch of [
      { sid: undefined },
      { sid: 'invalido' },
      {
        kids: { kind: 'student', sessionId: sid, deviceId, grantId: deviceId },
        pfl: { accountId: 'conta-1', nickname: 'Fada' },
      },
      { act: { sub: 'admin-9', mode: 'write' } },
      { act: { sub: 'admin-9' } },
      { pfl: { accountId: 'conta-1' } },
      { desktop: { app: 'marketing', deviceId, sessionId: sid } },
    ]) {
      const user = await resolver.resolve(
        jwt('conta-1', { ...baseClaims, sid, auth_time: authTime, ...patch }),
      )
      expect(user).not.toBeNull()
      expect(user?.regularSessionAuthTime).toBeUndefined()
    }
  })

  test('a sessão adulta antiga do Kids e a claim kids ilegível não resolvem usuário (corte da área dos pais)', async () => {
    for (const kids of [
      { kind: 'parent', sessionId: sid, authenticatedAt: authTime },
      { kind: 'outro', sessionId: sid },
      'parent',
    ])
      expect(await resolver.resolve(jwt('conta-1', { ...baseClaims, sid, kids }))).toBeNull()
  })

  test('principal que não é JWT de usuário não ganha a hora', async () => {
    expect(await resolver.resolve({ kind: 'hmac', subject: 'funnel' })).toBeNull()
  })
})

describe('createClaimsUserResolver — suporte na área da criança (kids.support)', () => {
  const sid = '71d3df1b-b2b1-4eaf-ab91-cc4b4b76d900'
  const child = { role: 'customer', status: 'active' }
  const support = {
    ...child,
    kids: { kind: 'support', sessionId: sid },
    pfl: { accountId: 'conta-1', name: 'Bia', nickname: 'Bia' },
    act: { sub: 'admin-1', mode: 'readonly' },
  }
  test('vira contexto support com a conta, o ator e o modo leitura, sem e-mail do adulto', async () => {
    const user = await resolver.resolve(jwt('perfil-1', support))
    expect(user).toMatchObject({
      id: 'perfil-1',
      kidsContext: 'support',
      kidsSessionId: sid,
      accountId: 'conta-1',
      impersonatorId: 'admin-1',
      impersonationMode: 'readonly',
    })
    expect(user?.regularSessionId).toBeUndefined()
  })
  test('sem perfil, sem ator ou com o ator em escrita, recusa', async () => {
    const { pfl: _pfl, ...noProfile } = support
    const { act: _act, ...noActor } = support
    expect(await resolver.resolve(jwt('perfil-1', noProfile))).toBeNull()
    expect(await resolver.resolve(jwt('perfil-1', noActor))).toBeNull()
    expect(
      await resolver.resolve(
        jwt('perfil-1', { ...support, act: { sub: 'admin-1', mode: 'write' } }),
      ),
    ).toBeNull()
  })
})
