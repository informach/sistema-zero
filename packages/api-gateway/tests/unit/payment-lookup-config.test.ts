import { expect, test } from 'bun:test'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('consulta canônica de pagamento exige HMAC do funil e rota exata, sem acesso Kids', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  expect(registry.resolve('POST', '/payments/lookup', 'v1')?.route).toMatchObject({
    id: 'payments-lookup',
    service: 'payments',
    methods: ['POST'],
    auth: { required: true, strategies: ['hmac'], allowedConsumers: ['funnel'] },
    upstreamAuth: 'resign',
  })
  expect(registry.resolve('POST', '/payments/lookup/extra', 'v1')).toBeUndefined()
  expect(
    kidsMayAccess(
      { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 },
      '/payments/lookup',
      'POST',
      'parent',
    ),
  ).toBe(false)
  expect(
    kidsMayAccess(
      { kind: 'student', sessionId: 'qa', deviceId: 'qa', grantId: 'qa' },
      '/payments/lookup',
      'POST',
      'student',
    ),
  ).toBe(false)
})
