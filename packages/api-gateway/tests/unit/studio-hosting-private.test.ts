import { expect, test } from 'bun:test'
import realConfig from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('proveniência e política financeira de hospedagem não têm rota pública na borda', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  for (const path of [
    '/members/internal/authorize-execution',
    '/hub/internal/studio-publication-provenance',
  ])
    for (const method of ['GET', 'POST', 'PUT', 'DELETE'])
      expect(registry.resolve(method, path, 'v1')).toBeUndefined()
})
