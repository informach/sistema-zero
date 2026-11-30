import { expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const id = '11111111-1111-4111-8111-111111111111'
test('política de responsabilidade tem cinco rotas exatas administrativas e nenhuma gestão parental implícita', () => {
  const routes: ['GET' | 'POST', string][] = [
    ['GET', '/auth/admin/guardianship-policies'],
    ['POST', '/auth/admin/guardianship-policies'],
    ['GET', `/auth/admin/guardianship-policies/${id}`],
    ['POST', `/auth/admin/guardianship-policies/${id}/publish`],
    ['POST', `/auth/admin/guardianship-policies/${id}/withdraw`],
  ]
  for (const [method, path] of routes) {
    const route = registry.resolve(method, path, 'v1')?.route
    if (!route || route.auth === 'public')
      throw new Error('Rota administrativa autenticada ausente.')
    expect(route.auth.strategies).toEqual(['jwt'])
    expect(route.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route.authorize?.statuses).toEqual(['active'])
    expect(route.transforms).toEqual(
      routeConfigSchema.parse(
        config.routes.find((route) => route.id === 'auth-consent-policy-draft'),
      ).transforms,
    )
    expect(route.rateLimit?.by).toBe('principal')
    if (method === 'POST') {
      expect(route.maxBodyBytes).toBe(32768)
      expect(route.audit).toEqual({})
    }
    const contexts: KidsSessionClaim[] = [
      { kind: 'parent', sessionId: id, authenticatedAt: 1 },
      { kind: 'student', sessionId: id, deviceId: id, grantId: id },
    ]
    for (const ctx of contexts)
      expect(
        kidsMayAccess(ctx, path, method, ctx.kind === 'parent' ? 'responsavel' : 'aluno'),
      ).toBe(false)
  }
  expect(
    registry.resolve('DELETE', `/auth/admin/guardianship-policies/${id}`, 'v1'),
  ).toBeUndefined()
  expect(registry.resolve('PATCH', `/auth/admin/guardianship-policies/${id}`, 'v1')).toBeUndefined()
})
