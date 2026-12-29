import { describe, expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'

const subject = '11111111-1111-4111-8111-111111111111'
const school: KidsSessionClaim = {
  kind: 'school',
  sessionId: '22222222-2222-4222-8222-222222222222',
  institutionId: '33333333-3333-4333-8333-333333333333',
  deviceId: '44444444-4444-4444-8444-444444444444',
  badgeId: '55555555-5555-4555-8555-555555555555',
}

describe('allowlist escolar da preferência do próprio perfil', () => {
  test('abre somente GET e PUT do caminho canônico existente', () => {
    for (const method of ['GET', 'PUT'])
      expect(kidsMayAccess(school, '/members/preferences', method, subject)).toBe(true)
    for (const method of ['POST', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])
      expect(kidsMayAccess(school, '/members/preferences', method, subject)).toBe(false)
  })

  test('não abre sufixos, dono na URL, caminho ambíguo ou outros recursos da plataforma', () => {
    for (const path of [
      '/members/preferences/other',
      `/members/preferences/${subject}`,
      '/members/preferences-extra',
      '/members/preferences%2fadmin',
      '/members/preferences/../parents',
      '/members/creations',
      '/members/parents/controls',
      '/members/studio/free-runtime',
      '/members/ai-credits',
      '/hub/showcase',
    ])
      for (const method of ['GET', 'PUT'])
        expect({ path, method, allowed: kidsMayAccess(school, path, method, subject) }).toEqual({
          path,
          method,
          allowed: false,
        })
  })

  test('a nova entrada escolar não abre escrita da sessão de suporte', () => {
    const support: KidsSessionClaim = { kind: 'support', sessionId: school.sessionId }
    expect(kidsMayAccess(support, '/members/preferences', 'GET', subject)).toBe(true)
    expect(kidsMayAccess(support, '/members/preferences', 'PUT', subject)).toBe(false)
  })
})
