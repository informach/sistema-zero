import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
} from '@sistemazero/core/security'
import {
  type GuardianSessionFacts,
  guardianSessionFromClaims,
  resolveGuardianSessionCarrier,
} from '../../src/domain/guardian-session/guardian-session-carrier'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import { verifyGuardianSessionRow } from '../../src/infrastructure/persistence/drizzle/parent-session-state'
import {
  resolveGatewayGuardianAuthRecent,
  resolveGatewayGuardianSession,
} from '../../src/interfaces/http/auth'

const sid = '71d3df1b-b2b1-4eaf-ab91-cc4b4b76d900'
const authTime = 1_796_300_000
const none: GuardianSessionFacts = {
  kidsPresent: false,
  kidsParent: null,
  regularSessionId: undefined,
  regularAuthenticatedAt: undefined,
  profile: false,
  impersonation: false,
  desktop: false,
}
const base: AccessTokenClaims = {
  sub: randomUUID(),
  email: 'responsavel@example.test',
  firstName: 'Responsável',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}

describe('portador da sessão do responsável: a regra única', () => {
  test('sessão adulta do Kids porta com a hora da própria claim', () => {
    expect(
      resolveGuardianSessionCarrier({
        ...none,
        kidsPresent: true,
        kidsParent: { sessionId: sid, authenticatedAt: authTime },
      }),
    ).toEqual({ carrier: 'kids_parent', sessionId: sid, authenticatedAt: authTime })
  })

  test('sessão regular porta com a hora conhecida; desconhecida ou ilegível vira 0 (nunca recente)', () => {
    expect(
      resolveGuardianSessionCarrier({
        ...none,
        regularSessionId: sid.toUpperCase(),
        regularAuthenticatedAt: authTime,
      }),
    ).toEqual({ carrier: 'regular', sessionId: sid, authenticatedAt: authTime })
    for (const unknown of [undefined, null, 0, -1, 1.5, '1796300000', Number.NaN, {}])
      expect(
        resolveGuardianSessionCarrier({
          ...none,
          regularSessionId: sid,
          regularAuthenticatedAt: unknown,
        }),
      ).toEqual({ carrier: 'regular', sessionId: sid, authenticatedAt: 0 })
  })

  test('perfil, suporte e desktop nunca portam, com qualquer um dos dois contextos', () => {
    for (const blocked of [{ profile: true }, { impersonation: true }, { desktop: true }]) {
      expect(
        resolveGuardianSessionCarrier({ ...none, regularSessionId: sid, ...blocked }),
      ).toBeNull()
      expect(
        resolveGuardianSessionCarrier({
          ...none,
          kidsPresent: true,
          kidsParent: { sessionId: sid, authenticatedAt: authTime },
          ...blocked,
        }),
      ).toBeNull()
    }
  })

  test('nunca os dois portadores juntos; aluno e contexto Kids ilegível não portam; sem SID não há portador', () => {
    expect(
      resolveGuardianSessionCarrier({
        ...none,
        kidsPresent: true,
        kidsParent: { sessionId: sid, authenticatedAt: authTime },
        regularSessionId: sid,
      }),
    ).toBeNull()
    // Contexto Kids presente que não é do responsável (aluno/ilegível) não cai para o regular.
    expect(
      resolveGuardianSessionCarrier({ ...none, kidsPresent: true, regularSessionId: sid }),
    ).toBeNull()
    expect(resolveGuardianSessionCarrier({ ...none, kidsPresent: true })).toBeNull()
    expect(resolveGuardianSessionCarrier(none)).toBeNull()
    for (const invalid of ['', 'abc', 10, {}, null])
      expect(resolveGuardianSessionCarrier({ ...none, regularSessionId: invalid })).toBeNull()
  })
})

describe('portador a partir das claims do access token', () => {
  test('regular (sid) e Kids do responsável portam; cada um com a sua hora', () => {
    expect(guardianSessionFromClaims({ ...base, sid, authTime })).toEqual({
      carrier: 'regular',
      sessionId: sid,
      authenticatedAt: authTime,
    })
    expect(guardianSessionFromClaims({ ...base, sid })).toEqual({
      carrier: 'regular',
      sessionId: sid,
      authenticatedAt: 0,
    })
    expect(
      guardianSessionFromClaims({
        ...base,
        kids: { kind: 'parent', sessionId: sid, authenticatedAt: authTime },
      }),
    ).toEqual({ carrier: 'kids_parent', sessionId: sid, authenticatedAt: authTime })
  })

  test('aluno, perfil, suporte, desktop, token sem SID e mistura de contextos não portam', () => {
    const id = randomUUID()
    const refused: Partial<AccessTokenClaims>[] = [
      {},
      {
        kids: { kind: 'student', sessionId: sid, deviceId: id, grantId: id },
        pfl: { accountId: id },
      },
      { sid, pfl: { accountId: id } },
      { sid, act: { sub: id, mode: 'write' } },
      { sid, act: { sub: id } },
      { sid, desktop: { app: 'marketing', deviceId: id, sessionId: id } },
      { sid, kids: { kind: 'parent', sessionId: sid, authenticatedAt: authTime } },
      {
        kids: { kind: 'parent', sessionId: sid, authenticatedAt: authTime },
        pfl: { accountId: id },
      },
      { kids: { kind: 'parent', sessionId: sid, authenticatedAt: authTime }, act: { sub: id } },
    ]
    for (const patch of refused) expect(guardianSessionFromClaims({ ...base, ...patch })).toBeNull()
  })
})

describe('portador a partir dos headers do Gateway', () => {
  const identity = { 'x-auth-user-id': base.sub, 'x-auth-user-role': 'customer' }
  const regular = { ...identity, [REGULAR_SESSION_HEADER]: sid }
  const kids = {
    ...identity,
    [KIDS_IDENTITY_HEADERS.context]: 'parent',
    [KIDS_IDENTITY_HEADERS.sessionId]: sid,
    [KIDS_IDENTITY_HEADERS.authTime]: String(authTime),
  }

  test('lê a sessão regular com a hora do header novo; ausente ou ilegível vale 0', () => {
    expect(
      resolveGatewayGuardianSession({
        ...regular,
        [REGULAR_SESSION_AUTH_TIME_HEADER]: `${authTime}`,
      }),
    ).toEqual({ carrier: 'regular', sessionId: sid, authenticatedAt: authTime })
    for (const value of [undefined, '', '0', '-5', '1.5', ' 1796300000', 'abc', '01796300000'])
      expect(
        resolveGatewayGuardianSession({ ...regular, [REGULAR_SESSION_AUTH_TIME_HEADER]: value }),
      ).toEqual({ carrier: 'regular', sessionId: sid, authenticatedAt: 0 })
  })

  test('lê a sessão adulta do Kids exatamente como antes (hora ilegível vale 0)', () => {
    expect(resolveGatewayGuardianSession(kids)).toEqual({
      carrier: 'kids_parent',
      sessionId: sid,
      authenticatedAt: authTime,
    })
    expect(
      resolveGatewayGuardianSession({ ...kids, [KIDS_IDENTITY_HEADERS.authTime]: 'x' }),
    ).toEqual({ carrier: 'kids_parent', sessionId: sid, authenticatedAt: 0 })
    // A hora da sessão REGULAR nunca é emprestada à sessão Kids.
    expect(
      resolveGatewayGuardianSession({
        ...kids,
        [KIDS_IDENTITY_HEADERS.authTime]: undefined,
        [REGULAR_SESSION_AUTH_TIME_HEADER]: String(authTime),
      }),
    ).toEqual({ carrier: 'kids_parent', sessionId: sid, authenticatedAt: 0 })
  })

  test('nunca os dois, nunca perfil, aluno, suporte ou desktop, nunca SID ilegível', () => {
    for (const headers of [
      { ...regular, ...kids },
      { ...regular, [KIDS_IDENTITY_HEADERS.context]: 'student' },
      { ...regular, [KIDS_IDENTITY_HEADERS.sessionId]: sid },
      { ...regular, 'x-auth-account-id': randomUUID() },
      { ...regular, 'x-auth-impersonator-id': randomUUID() },
      { ...regular, 'x-auth-desktop-device-id': randomUUID() },
      { ...kids, 'x-auth-account-id': randomUUID() },
      { ...kids, 'x-auth-impersonator-id': randomUUID() },
      { ...kids, [KIDS_IDENTITY_HEADERS.context]: 'student' },
      { ...identity, [REGULAR_SESSION_HEADER]: 'nao-e-uuid' },
      { ...identity, [REGULAR_SESSION_AUTH_TIME_HEADER]: String(authTime) },
      identity,
    ])
      expect(resolveGatewayGuardianSession(headers)).toBeNull()
  })

  test('login recente: os dois portadores seguem os 15 minutos; sem responsável declarado não há exigência; declaração inválida falha fechada', () => {
    const now = new Date(authTime * 1000 + 60_000)
    const late = new Date(authTime * 1000 + 15 * 60_000 + 1_000)
    const withTime = { ...regular, [REGULAR_SESSION_AUTH_TIME_HEADER]: String(authTime) }
    expect(resolveGatewayGuardianAuthRecent(withTime, now)).toBe(true)
    expect(resolveGatewayGuardianAuthRecent(withTime, late)).toBe(false)
    expect(resolveGatewayGuardianAuthRecent(regular, now)).toBe(false)
    expect(resolveGatewayGuardianAuthRecent(kids, now)).toBe(true)
    expect(resolveGatewayGuardianAuthRecent(kids, late)).toBe(false)
    // Perfil (a criança), suporte, desktop e chamada sem SID: sem exigência, como sempre.
    for (const headers of [
      identity,
      { ...identity, 'x-auth-account-id': randomUUID() },
      { ...identity, 'x-auth-impersonator-id': randomUUID() },
      { ...identity, 'x-auth-desktop-device-id': randomUUID() },
      {
        ...identity,
        'x-auth-account-id': randomUUID(),
        [KIDS_IDENTITY_HEADERS.context]: 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: sid,
      },
    ])
      expect(resolveGatewayGuardianAuthRecent(headers, now)).toBeUndefined()
    // Declara o responsável mas não forma um portador: vale como login antigo.
    for (const headers of [
      { ...withTime, ...kids },
      { ...withTime, 'x-auth-account-id': randomUUID() },
      { ...withTime, 'x-auth-impersonator-id': randomUUID() },
      { ...kids, 'x-auth-account-id': randomUUID() },
      { ...identity, [REGULAR_SESSION_HEADER]: 'nao-e-uuid' },
    ])
      expect(resolveGatewayGuardianAuthRecent(headers, now)).toBe(false)
  })
})

describe('portador a partir da família lida no banco', () => {
  const row = {
    id: sid,
    kidsContext: null,
    impersonatorUserId: null,
    desktopContext: null,
    authenticatedAt: new Date(authTime * 1000 + 999),
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  }

  test('família regular: hora em segundos inteiros; NULL vira 0', () => {
    expect(verifyGuardianSessionRow(row)).toEqual({
      carrier: 'regular',
      sessionId: sid,
      authenticatedAt: authTime,
      expiresAt: row.expiresAt,
    })
    expect(verifyGuardianSessionRow({ ...row, authenticatedAt: null })?.authenticatedAt).toBe(0)
  })

  test('família Kids: claim estrita e presa ao id; a coluna da hora regular é ignorada', () => {
    const kidsContext = { kind: 'parent', sessionId: sid, authenticatedAt: authTime - 50 }
    expect(verifyGuardianSessionRow({ ...row, kidsContext })).toMatchObject({
      carrier: 'kids_parent',
      authenticatedAt: authTime - 50,
    })
    for (const invalid of [
      { ...kidsContext, sessionId: randomUUID() },
      { ...kidsContext, authenticatedAt: 0 },
      { kind: 'parent', sessionId: sid },
      { kind: 'student', sessionId: sid, deviceId: randomUUID(), grantId: randomUUID() },
      {},
      'parent',
    ])
      expect(verifyGuardianSessionRow({ ...row, kidsContext: invalid })).toBeNull()
  })

  test('linha de suporte ou desktop nunca vira portador, mesmo se a consulta a devolvesse', () => {
    expect(verifyGuardianSessionRow({ ...row, impersonatorUserId: randomUUID() })).toBeNull()
    expect(
      verifyGuardianSessionRow({
        ...row,
        desktopContext: { app: 'marketing', deviceId: randomUUID(), sessionId: sid },
      }),
    ).toBeNull()
  })
})
