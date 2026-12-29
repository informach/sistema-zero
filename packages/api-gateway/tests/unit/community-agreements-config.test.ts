import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { communityAgreementsGatewayRoutes } from '../../src/infrastructure/config/community-agreements-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('aceite tem apenas GET/POST autenticados e preserva token de fronteira', () => {
  const transforms = [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': 'synthetic-test-token' } },
      },
    ],
    routes = communityAgreementsGatewayRoutes(transforms)
  expect(routes).toHaveLength(1)
  expect(routes[0]?.pathPattern).toBe('/hub/community-agreements')
  expect(routes[0]?.methods).toEqual(['GET', 'POST'])
  expect(routes[0]?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
  expect(routes[0]?.authorize).toEqual({ statuses: ['active'] })
  expect(routes[0]?.transforms).toEqual(transforms)
})

test('config real publica só os métodos fechados e nenhuma rota interna', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  for (const method of ['GET', 'POST'])
    expect(registry.resolve(method, '/hub/community-agreements', 'v1')?.route.id).toBe(
      'hub-community-agreements',
    )
  for (const method of ['PUT', 'PATCH', 'DELETE'])
    expect(registry.resolve(method, '/hub/community-agreements', 'v1')).toBeUndefined()
  expect(registry.resolve('POST', '/hub/internal/community-agreements', 'v1')).toBeUndefined()
})
