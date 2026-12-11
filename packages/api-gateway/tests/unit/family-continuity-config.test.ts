import { expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('continuidade própria: rotas explícitas JWT, sem dar gestão ao Kids, HMAC ou papel por transporte', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const id = crypto.randomUUID(),
    other = crypto.randomUUID()
  const child: KidsSessionClaim = { kind: 'student', sessionId: id, deviceId: id, grantId: id }
  const cases: readonly [string, string][] = [
    ['GET', '/own'],
    ['GET', '/directory'],
    ['GET', `/profiles/${id}/preferences`],
    ['GET', `/profiles/${id}/study-grants`],
    ['DELETE', `/profiles/${id}/study-grants/${other}`],
    ['POST', '/preview'],
    ['POST', '/invitations'],
    ['POST', '/invitations/withdraw'],
    ['POST', '/claim'],
    ['PUT', '/delegations'],
    ['POST', '/study-codes'],
    ['POST', '/consents/review'],
    ['POST', '/consents'],
    ['GET', `/profiles/${id}/removal`],
    ['POST', `/profiles/${id}/removal`],
    ['POST', `/profiles/${id}/removal/${other}/cancel`],
  ]
  for (const [method, suffix] of cases) {
    const path = `/auth/family-continuity${suffix}`,
      route = registry.resolve(method, path, 'v1')?.route
    expect(route).toMatchObject({
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
    })
    expect(kidsMayAccess(child, path, method, route?.id ?? '')).toBe(false)
    expect(route?.rateLimit?.by).toBe('principal')
    if (method !== 'GET') {
      expect(route?.audit).toEqual({})
      expect(route?.maxBodyBytes).toBe(2048)
    }
  }
  expect(
    registry.resolve('PATCH', `/auth/family-continuity/profiles/${id}/preferences`, 'v1'),
  ).toBeUndefined()
})
