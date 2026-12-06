import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS,
  type GuardianSessionFacts,
  gatewayKidsContextFromHeaders,
  guardianSessionFromGatewayHeaders,
  isRecentGuardianAuth,
  resolveGuardianSessionCarrier,
} from './guardian-session-carrier'
import { KIDS_IDENTITY_HEADERS } from './kids-session'
import { REGULAR_SESSION_AUTH_TIME_HEADER, REGULAR_SESSION_HEADER } from './regular-session'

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

describe('portador a partir dos headers do Gateway', () => {
  const identity = { 'x-auth-user-id': randomUUID(), 'x-auth-user-role': 'customer' }
  const regular = { ...identity, [REGULAR_SESSION_HEADER]: sid }
  const kids = {
    ...identity,
    [KIDS_IDENTITY_HEADERS.context]: 'parent',
    [KIDS_IDENTITY_HEADERS.sessionId]: sid,
    [KIDS_IDENTITY_HEADERS.authTime]: String(authTime),
  }

  test('lê a sessão regular com a hora do header novo; ausente ou ilegível vale 0', () => {
    expect(
      guardianSessionFromGatewayHeaders({
        ...regular,
        [REGULAR_SESSION_AUTH_TIME_HEADER]: `${authTime}`,
      }),
    ).toEqual({ carrier: 'regular', sessionId: sid, authenticatedAt: authTime })
    for (const value of [undefined, '', '0', '-5', '1.5', ' 1796300000', 'abc', '01796300000'])
      expect(
        guardianSessionFromGatewayHeaders({
          ...regular,
          [REGULAR_SESSION_AUTH_TIME_HEADER]: value,
        }),
      ).toEqual({ carrier: 'regular', sessionId: sid, authenticatedAt: 0 })
  })

  test('lê a sessão adulta do Kids exatamente como antes (hora ilegível vale 0)', () => {
    expect(guardianSessionFromGatewayHeaders(kids)).toEqual({
      carrier: 'kids_parent',
      sessionId: sid,
      authenticatedAt: authTime,
    })
    expect(
      guardianSessionFromGatewayHeaders({ ...kids, [KIDS_IDENTITY_HEADERS.authTime]: 'x' }),
    ).toEqual({ carrier: 'kids_parent', sessionId: sid, authenticatedAt: 0 })
    // A hora da sessão REGULAR nunca é emprestada à sessão Kids.
    expect(
      guardianSessionFromGatewayHeaders({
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
      expect(guardianSessionFromGatewayHeaders(headers)).toBeNull()
  })
})

describe('contexto Kids dos headers do Gateway', () => {
  test('aluno, responsável (hora ilegível = 0) e ausente', () => {
    expect(gatewayKidsContextFromHeaders({ [KIDS_IDENTITY_HEADERS.context]: 'student' })).toEqual({
      kind: 'student',
    })
    expect(
      gatewayKidsContextFromHeaders({
        [KIDS_IDENTITY_HEADERS.context]: 'parent',
        [KIDS_IDENTITY_HEADERS.authTime]: String(authTime),
      }),
    ).toEqual({ kind: 'parent', authenticatedAt: authTime })
    expect(
      gatewayKidsContextFromHeaders({
        [KIDS_IDENTITY_HEADERS.context]: 'parent',
        [KIDS_IDENTITY_HEADERS.authTime]: 'x',
      }),
    ).toEqual({ kind: 'parent', authenticatedAt: 0 })
    expect(gatewayKidsContextFromHeaders({})).toBeNull()
    expect(gatewayKidsContextFromHeaders({ [KIDS_IDENTITY_HEADERS.context]: 'outro' })).toBeNull()
  })

  test('a sessão do crachá da escola é um contexto Kids (nunca a sessão de um adulto)', () => {
    const institutionId = randomUUID()
    expect(
      gatewayKidsContextFromHeaders({
        [KIDS_IDENTITY_HEADERS.context]: 'school',
        [KIDS_IDENTITY_HEADERS.institutionId]: institutionId.toUpperCase(),
      }),
    ).toEqual({ kind: 'school', institutionId })
    expect(gatewayKidsContextFromHeaders({ [KIDS_IDENTITY_HEADERS.context]: 'school' })).toEqual({
      kind: 'school',
      institutionId: null,
    })
    // Também não porta o responsável, nem com o SID regular junto.
    expect(
      guardianSessionFromGatewayHeaders({
        [KIDS_IDENTITY_HEADERS.context]: 'school',
        [REGULAR_SESSION_HEADER]: sid,
      }),
    ).toBeNull()
  })
})

describe('login recente do responsável', () => {
  test('15 minutos, nunca a hora desconhecida nem o futuro distante', () => {
    const now = new Date('2026-12-04T12:00:00.000Z')
    const at = (seconds: number) => Math.floor(now.getTime() / 1000) - seconds
    expect(GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS).toBe(900)
    expect(isRecentGuardianAuth(at(0), now)).toBe(true)
    expect(isRecentGuardianAuth(at(900), now)).toBe(true)
    expect(isRecentGuardianAuth(at(901), now)).toBe(false)
    expect(isRecentGuardianAuth(0, now)).toBe(false)
    expect(isRecentGuardianAuth(at(-30), now)).toBe(true)
    expect(isRecentGuardianAuth(at(-120), now)).toBe(false)
  })
})
