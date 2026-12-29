import { expect, test } from 'bun:test'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { activityPlayerGatewayRoutes } from '../../src/infrastructure/config/activity-player-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('89: páginas de convites conservam JWT/status e política infantil da rota existente', () => {
  const profileId = crypto.randomUUID(),
    id = crypto.randomUUID()
  const cursor = JSON.stringify({
    kind: 'learner_sessions',
    profileId,
    createdAt: '2026-12-05T00:00:00.000001Z',
    id,
  })
  const path = `/members/shared-learning-sessions/mine?limit=20&after=${encodeURIComponent(cursor)}`
  const registry = new RouteRegistry(
    activityPlayerGatewayRoutes(undefined).map((route) => routeConfigSchema.parse(route)),
  )
  const route = registry.resolve('GET', '/members/shared-learning-sessions/mine', 'v1')?.route
  const student = {
    kind: 'student' as const,
    sessionId: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    grantId: crypto.randomUUID(),
  }
  expect(route?.id).toBe('members-shared-learning-mine')
  expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
  expect(route?.authorize).toEqual({ statuses: ['active'] })
  expect(kidsMayAccess(student, path, 'GET', profileId)).toBe(true)
  expect(
    kidsMayAccess(
      student,
      `/members/parents/children/${profileId}/shared-learning-sessions?limit=20`,
      'GET',
      profileId,
    ),
  ).toBe(false)
})
