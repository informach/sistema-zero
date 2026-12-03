import { expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const id = '11111111-1111-4111-8111-111111111111'
test('políticas e avaliações humanas têm oito rotas exatas administrativas, token e auditoria de mutação', () => {
  const endpoints: ['GET' | 'POST', string][] = [
    ['GET', '/auth/admin/assurance-policies'],
    ['POST', '/auth/admin/assurance-policies'],
    ['GET', `/auth/admin/assurance-policies/${id}`],
    ['POST', `/auth/admin/assurance-policies/${id}/publish`],
    ['POST', `/auth/admin/assurance-policies/${id}/withdraw`],
    ['POST', '/auth/admin/age-assessments'],
    ['GET', '/auth/admin/age-assessments/review'],
    ['POST', `/auth/admin/age-assessments/${id}/revoke`],
  ]
  for (const [method, path] of endpoints) {
    const route = registry.resolve(method, path, 'v1')?.route
    if (!route || route.auth === 'public')
      throw new Error('A rota exige autenticação administrativa.')
    expect(route?.id.startsWith('auth-assurance-')).toBe(true)
    expect(route?.auth.strategies).toEqual(['jwt'])
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.transforms).toEqual(
      routeConfigSchema.parse(
        config.routes.find((route) => route.id === 'auth-consent-policy-draft'),
      ).transforms,
    )
    expect(route?.rateLimit?.by).toBe('principal')
    if (method === 'POST') {
      expect(route?.maxBodyBytes).toBe(32768)
      expect(route?.audit).toEqual({})
    }
  }
})
test('leitura etária privada e comandos inesperados não são publicados por curinga', () => {
  expect(registry.resolve('POST', '/auth/internal/age-qualification', 'v1')).toBeUndefined()
  for (const path of [
    `/auth/admin/assurance-policies/${id}`,
    `/auth/admin/age-assessments/${id}`,
  ]) {
    expect(registry.resolve('DELETE', path, 'v1')).toBeUndefined()
    expect(registry.resolve('PATCH', path, 'v1')).toBeUndefined()
  }
  for (const path of [
    '/auth/admin/assurance-policies',
    '/auth/admin/age-assessments',
    '/auth/admin/age-assessments/review',
    '/auth/internal/age-qualification',
  ]) {
    const contexts: KidsSessionClaim[] = [
      { kind: 'parent', sessionId: id, authenticatedAt: 1 },
      { kind: 'student', sessionId: id, deviceId: id, grantId: id },
    ]
    for (const context of contexts)
      for (const method of ['GET', 'POST'])
        expect(
          kidsMayAccess(context, path, method, context.kind === 'parent' ? 'responsavel' : 'aluno'),
        ).toBe(false)
  }
})
