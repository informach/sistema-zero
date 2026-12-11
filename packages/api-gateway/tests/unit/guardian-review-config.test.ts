import { expect, test } from 'bun:test'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('casos de responsáveis atravessam a borda com JWT, limites e administração da equipe explícitos', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const id = '11111111-1111-4111-8111-111111111111'
  const child: KidsSessionClaim = { kind: 'student', sessionId: id, deviceId: id, grantId: id }
  for (const [method, path, routeId, team] of [
    ['GET', '/auth/admin/guardian-review-lookup', 'auth-guardian-review-lookup', true],
    ['GET', '/auth/admin/guardian-review-preview', 'auth-guardian-review-preview', true],
    ['GET', '/auth/guardian-review-cases', 'auth-guardian-review-own-page', false],
    ['POST', `/auth/profiles/${id}/guardian-disputes`, 'auth-guardian-review-dispute', false],
    ['POST', `/auth/profiles/${id}/guardian-recoveries`, 'auth-guardian-review-recovery', false],
    ['GET', `/auth/guardian-review-cases/${id}`, 'auth-guardian-review-own', false],
    ['POST', `/auth/guardian-review-cases/${id}/accept`, 'auth-guardian-review-accept', false],
    ['GET', '/auth/admin/guardian-review-cases', 'auth-guardian-review-queue', true],
    ['POST', '/auth/admin/guardian-review-cases', 'auth-guardian-review-prepare', true],
    ['GET', `/auth/admin/guardian-review-cases/${id}`, 'auth-guardian-review-inspect', true],
    [
      'POST',
      `/auth/admin/guardian-review-cases/${id}/decision`,
      'auth-guardian-review-decide',
      true,
    ],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.service).toBe('auth')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.authorize?.roles ?? null).toEqual(team ? [...TEAM_ADMIN_ROLES] : null)
    expect(route?.rateLimit).toMatchObject({ windowMs: 60_000, by: 'principal' })
    if (method === 'POST') {
      expect(route?.maxBodyBytes).toBe(8192)
      expect(Boolean(route?.audit)).toBe(true)
    }
    expect(kidsMayAccess(child, path, method, id)).toBe(false)
    expect(registry.resolve('DELETE', path, 'v1')).toBeUndefined()
  }
})
