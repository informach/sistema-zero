/**
 * Virada, lote V7a: a rota privada dos bytes da importação das criações (claim e measure) existe só
 * no Members, na rede privada, para o trabalhador que o operador roda no contêiner do app com o R2.
 * A borda pública nunca a alcança: o gateway injetaria o token interno.
 */
import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))

test('os bytes da importação das criações não existem na borda', () => {
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const)
    for (const path of ['claim', 'measure', 'outro'])
      expect(
        registry.resolve(method, `/members/internal/creation-source-cut/objects/${path}`, 'v1'),
      ).toBeUndefined()
  expect(
    config.routes.some((route) =>
      String(route.pathPattern).startsWith('/members/internal/creation-source-cut'),
    ),
  ).toBe(false)
})
