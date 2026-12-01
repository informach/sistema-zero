import { expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('família e guardiões: rotas reais exigem JWT e ficam fechadas ao aluno', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const profileId = '11111111-1111-4111-8111-111111111111'
  const userId = '22222222-2222-4222-8222-222222222222'
  const parent: KidsSessionClaim = {
    kind: 'parent',
    sessionId: userId,
    authenticatedAt: 1_795_968_000,
  }
  const child: KidsSessionClaim = {
    kind: 'student',
    sessionId: userId,
    deviceId: userId,
    grantId: userId,
  }
  for (const [method, path, routeId] of [
    ['GET', '/auth/families', 'auth-family-list'],
    ['POST', '/auth/families', 'auth-family-create'],
    ['GET', '/auth/parents/guarded-profiles', 'auth-guarded-profile-list'],
    ['GET', `/auth/profiles/${profileId}/guardian-management`, 'auth-guardian-management'],
    ['DELETE', `/auth/profiles/${profileId}/guardians/${userId}`, 'auth-guardian-revoke'],
    ['POST', '/auth/profile-guardian-invitations', 'auth-guardian-invitation-issue'],
    [
      'POST',
      `/auth/profile-guardian-invitations/${profileId}/withdraw`,
      'auth-guardian-invitation-withdraw',
    ],
    ['POST', '/auth/profile-guardian-invitations/preview', 'auth-guardian-invitation-preview'],
    ['POST', '/auth/profile-guardian-invitations/accept', 'auth-guardian-invitation-accept'],
    ['GET', '/auth/parents/profile-creation-terms', 'auth-profile-creation-terms'],
    ['POST', `/auth/families/${userId}/profiles`, 'auth-family-profile-create'],
    ['GET', `/auth/profiles/${profileId}/admission`, 'auth-profile-admission-read'],
    ['POST', `/auth/profiles/${profileId}/admission/changes`, 'auth-profile-admission-change'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(kidsMayAccess(parent, path, method, userId)).toBe(true)
    expect(kidsMayAccess(child, path, method, profileId)).toBe(false)
  }
  expect(
    registry.resolve('GET', `/auth/profiles/${profileId}/guardians/${userId}`, 'v1'),
  ).toBeUndefined()
})

test('autoridade familiar do comércio: só o funnel, por HMAC, nunca JWT nem criança', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const route = registry.resolve('POST', '/auth/internal/family-commerce-authority', 'v1')?.route
  expect(route?.id).toBe('auth-internal-family-commerce-authority')
  expect(route?.auth).toMatchObject({ strategies: ['hmac'], allowedConsumers: ['funnel'] })
  const userId = '22222222-2222-4222-8222-222222222222'
  expect(
    kidsMayAccess(
      { kind: 'parent', sessionId: userId, authenticatedAt: 1 },
      '/auth/internal/family-commerce-authority',
      'POST',
      userId,
    ),
  ).toBe(false)
})
