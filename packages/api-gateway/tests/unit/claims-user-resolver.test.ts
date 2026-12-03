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
