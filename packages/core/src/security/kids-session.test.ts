import { describe, expect, test } from 'bun:test'
import {
  type KidsSessionClaim,
  normalizePolicyPath,
  parseKidsSessionClaim,
  sameKidsSession,
} from './kids-session'

const sessionId = '71d3df1b-b2b1-4eaf-ab91-cc4b4b76d900'
const deviceId = '2c6a1a52-6d51-4f63-9a3e-0f1e8d0a7b11'
const grantId = '9a0e2f4c-3b1d-4c5e-8f7a-6b5c4d3e2f10'

describe('claim kids: suporte na área da criança', () => {
  test('aceita só o suporte sem aparelho, grant ou escola', () => {
    expect(parseKidsSessionClaim({ kind: 'support', sessionId, role: 'admin' })).toEqual({
      kind: 'support',
      sessionId,
    })
    for (const value of [
      { kind: 'support' },
      { kind: 'support', sessionId: 'abc' },
      { kind: 'support', sessionId, deviceId },
      { kind: 'support', sessionId, grantId },
      { kind: 'support', sessionId, institutionId: deviceId },
      { kind: 'support', sessionId, badgeId: deviceId },
    ])
      expect(parseKidsSessionClaim(value)).toBeNull()
  })

  test('o suporte só casa com o mesmo suporte, nunca com o aluno', () => {
    const support: KidsSessionClaim = { kind: 'support', sessionId }
    expect(sameKidsSession(support, { kind: 'support', sessionId })).toBe(true)
    expect(sameKidsSession(support, { kind: 'support', sessionId: deviceId })).toBe(false)
    expect(sameKidsSession(support, { kind: 'student', sessionId, deviceId, grantId })).toBe(false)
  })
})

describe('claim kids: leitura estrita', () => {
  test('aceita o aluno completo e devolve só os campos do contrato', () => {
    expect(
      parseKidsSessionClaim({ kind: 'student', sessionId, deviceId, grantId, role: 'admin' }),
    ).toEqual({ kind: 'student', sessionId, deviceId, grantId })
  })

  test('recusa a claim antiga do responsável (corte da área dos pais), forma incompleta, ids que não são uuid e mistura de públicos', () => {
    for (const value of [
      null,
      'parent',
      { kind: 'parent', sessionId, authenticatedAt: 1_700_000_000 },
      { kind: 'parent' },
      { kind: 'parent', sessionId: 'abc', authenticatedAt: 10 },
      { kind: 'parent', sessionId },
      { kind: 'parent', sessionId, authenticatedAt: 0 },
      { kind: 'parent', sessionId, authenticatedAt: 1.5 },
      { kind: 'parent', sessionId, authenticatedAt: '10' },
      { kind: 'parent', sessionId, authenticatedAt: 10, deviceId },
      { kind: 'parent', sessionId, authenticatedAt: 10, grantId },
      { kind: 'student', sessionId, deviceId },
      { kind: 'student', sessionId, grantId },
      { kind: 'student', sessionId, deviceId: 'x', grantId },
      { kind: 'teacher', sessionId, authenticatedAt: 10 },
    ])
      expect(parseKidsSessionClaim(value)).toBeNull()
  })
})

describe('mesma sessão Kids', () => {
  const school: KidsSessionClaim = {
    kind: 'school',
    sessionId,
    deviceId,
    institutionId: grantId,
    badgeId: deviceId,
  }
  const student: KidsSessionClaim = { kind: 'student', sessionId, deviceId, grantId }

  test('ausência só casa com ausência', () => {
    expect(sameKidsSession(null, undefined)).toBe(true)
    expect(sameKidsSession(school, null)).toBe(false)
    expect(sameKidsSession(undefined, student)).toBe(false)
  })

  test('cada campo do contexto participa da comparação', () => {
    expect(sameKidsSession(school, { ...school })).toBe(true)
    expect(sameKidsSession(student, { ...student })).toBe(true)
    expect(sameKidsSession(school, { ...school, badgeId: grantId })).toBe(false)
    expect(sameKidsSession(school, { ...school, sessionId: grantId })).toBe(false)
    expect(sameKidsSession(student, { ...student, deviceId: grantId })).toBe(false)
    expect(sameKidsSession(student, { ...student, grantId: deviceId })).toBe(false)
    expect(sameKidsSession(school, student)).toBe(false)
  })
})

describe('claim kids da escola (E5)', () => {
  const institutionId = '5b9f6a0e-1c2d-4e3f-8a9b-0c1d2e3f4a5b'
  const badgeId = '6c0a7b1f-2d3e-4f50-9b0c-1d2e3f4a5b6c'
  const school: KidsSessionClaim = { kind: 'school', sessionId, deviceId, institutionId, badgeId }

  test('aceita a sessão do crachá completa e devolve só os campos do contrato', () => {
    expect(parseKidsSessionClaim({ ...school, role: 'admin', profileId: grantId })).toEqual(school)
  })

  test('recusa a escola incompleta, misturada com outro público ou com id que não é uuid', () => {
    for (const value of [
      { kind: 'school', sessionId, deviceId, institutionId },
      { kind: 'school', sessionId, deviceId, badgeId },
      { kind: 'school', sessionId, institutionId, badgeId },
      { ...school, institutionId: 'escola-a' },
      { ...school, badgeId: 'x' },
      { ...school, deviceId: '' },
      { ...school, grantId },
      { ...school, authenticatedAt: 10 },
      { kind: 'student', sessionId, deviceId, grantId, institutionId },
      { kind: 'student', sessionId, deviceId, grantId, badgeId },
      { kind: 'parent', sessionId, authenticatedAt: 10, institutionId },
      { kind: 'parent', sessionId, authenticatedAt: 10, badgeId },
    ])
      expect(parseKidsSessionClaim(value)).toBeNull()
  })

  test('cada campo da escola participa da comparação e não casa com o aluno da família', () => {
    const student: KidsSessionClaim = { kind: 'student', sessionId, deviceId, grantId }
    expect(sameKidsSession(school, { ...school })).toBe(true)
    expect(sameKidsSession(school, { ...school, deviceId: grantId })).toBe(false)
    expect(sameKidsSession(school, { ...school, institutionId: grantId })).toBe(false)
    expect(sameKidsSession(school, { ...school, badgeId: grantId })).toBe(false)
    expect(sameKidsSession(school, student)).toBe(false)
  })
})

describe('caminho canônico das políticas', () => {
  test('junta barras, ignora query e decodifica os segmentos', () => {
    expect(normalizePolicyPath('/members//parents/report-prefs')).toBe(
      '/members/parents/report-prefs',
    )
    expect(normalizePolicyPath('//members///parents/?x=1#y')).toBe('/members/parents')
    expect(normalizePolicyPath('/members/%70arents/x')).toBe('/members/parents/x')
    expect(normalizePolicyPath('/')).toBe('/')
  })

  test('nega caminho ambíguo', () => {
    for (const path of [
      'members/parents',
      '/members/../parents',
      '/members/./parents',
      '/members/%2e%2e/parents',
      '/members/..%2fparents',
      '/members/parents%5cx',
      '/members/%zz',
      '/members/%00x',
    ])
      expect(normalizePolicyPath(path)).toBeNull()
  })
})
