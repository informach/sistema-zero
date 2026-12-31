import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
test('a indicação do Família exige conta ativa e fica fora da sessão do Kids', () => {
  const path = '/referrals/me/family-origin'
  for (const method of ['GET', 'POST'] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.service).toBe('referrals')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(
      kidsMayAccess(
        {
          kind: 'student',
          sessionId: ID,
          deviceId: crypto.randomUUID(),
          grantId: crypto.randomUUID(),
        },
        path,
        method,
        ID,
      ),
    ).toBe(false)
  }
})
