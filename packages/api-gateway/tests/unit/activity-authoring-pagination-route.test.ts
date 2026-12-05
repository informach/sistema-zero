import { expect, test } from 'bun:test'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { activityLibraryGatewayRoutes } from '../../src/infrastructure/config/activity-library-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('FAM27 point summary preserves staff-only authoring routing and never exposes file reads', () => {
  const registry = new RouteRegistry(
    activityLibraryGatewayRoutes(undefined).map((route) => routeConfigSchema.parse(route)),
  )
  const id = crypto.randomUUID(),
    path = `/members/admin/activity-libraries/${id}/activities/${crypto.randomUUID()}`
  const route = registry.resolve('GET', path, 'v1')?.route
  expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
  expect(route?.authorize).toEqual({
    roles: ['superadmin', 'admin', 'staff'],
    statuses: ['active'],
  })
  expect(route?.rateLimit).toMatchObject({ max: 120, by: 'principal' })
  expect(route?.audit).toBeUndefined()
  expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
  expect(registry.resolve('GET', `${path}/materials`, 'v1')).toBeUndefined()
  expect(
    kidsMayAccess({ kind: 'parent', sessionId: id, authenticatedAt: 1 }, path, 'GET', id),
  ).toBe(false)
  expect(
    kidsMayAccess({ kind: 'student', sessionId: id, deviceId: id, grantId: id }, path, 'GET', id),
  ).toBe(false)
})

test('a medição agregada do Jogo de Treino é só leitura da equipe', () => {
  const registry = new RouteRegistry(
    activityLibraryGatewayRoutes(undefined).map((route) => routeConfigSchema.parse(route)),
  )
  const id = crypto.randomUUID(),
    path = `/members/admin/library-activities/${id}/measurements`
  const route = registry.resolve('GET', path, 'v1')?.route
  expect(route?.id).toBe('members-admin-activity-libraries-measurements')
  expect(route?.authorize).toEqual({
    roles: ['superadmin', 'admin', 'staff'],
    statuses: ['active'],
  })
  expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
  expect(
    kidsMayAccess({ kind: 'student', sessionId: id, deviceId: id, grantId: id }, path, 'GET', id),
  ).toBe(false)
})
