import { expect, test } from 'bun:test'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { activityPlayerGatewayRoutes } from '../../src/infrastructure/config/activity-player-routes'

test('point library access uses the existing activity JWT/current-status/principal bucket', () => {
  const routes = activityPlayerGatewayRoutes(undefined)
  const point = routes.find((route) => route.id === 'members-activity-library-access')
  const list = routes.find((route) => route.id === 'members-activity-libraries')
  expect(point?.pathPattern).toBe('/members/activity-libraries/:libraryId/access')
  expect(point?.auth).toEqual(list?.auth)
  expect(point?.authorize).toEqual(list?.authorize)
  expect(point?.rateLimit).toEqual(list?.rateLimit)
  expect(point?.methods).toEqual(['GET'])
  const id = crypto.randomUUID(),
    path = `/members/activity-libraries/${id}/access`
  expect(
    kidsMayAccess(
      {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
      path,
      'GET',
      id,
    ),
  ).toBe(true)
  expect(
    kidsMayAccess(
      { kind: 'parent', sessionId: crypto.randomUUID(), authenticatedAt: 1 },
      path,
      'GET',
      id,
    ),
  ).toBe(false)
})
