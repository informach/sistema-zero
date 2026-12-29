import { expect, test } from 'bun:test'
import { familyIdentityGatewayRoutes } from '../../src/infrastructure/config/family-identity-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('FAM56 é uma rota JWT literal e limitada; criação geral permanece separada', () => {
  const transforms = [
    { type: 'header-inject', options: { headers: { 'x-internal-token': 'synthetic-test' } } },
  ]
  const routes = familyIdentityGatewayRoutes(transforms).map((r) => routeConfigSchema.parse(r)),
    registry = new RouteRegistry(routes)
  const prepared = registry.resolve('POST', '/auth/families/initial', 'v1')?.route
  expect(prepared?.id).toBe('auth-family-initial-prepare')
  expect(prepared?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
  expect(prepared?.authorize?.statuses).toEqual(['active'])
  expect(prepared?.rateLimit).toMatchObject({ max: 10, by: 'principal' })
  expect(prepared?.maxBodyBytes).toBe(8192)
  expect(prepared?.transforms).toEqual(transforms)
  expect(registry.resolve('POST', '/auth/families', 'v1')?.route.id).toBe('auth-family-create')
  expect(registry.resolve('GET', '/auth/families/initial', 'v1')).toBeUndefined()
  expect(registry.resolve('POST', '/auth/families/initial/extra', 'v1')).toBeUndefined()
})
