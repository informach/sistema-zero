import { expect, test } from 'bun:test'
import {
  FAMILY_PAUSE_FUNDING_PATH,
  FAMILY_PAUSE_RETURN_PATH,
} from '@sistemazero/core/family-commerce/pause-return'
import config from '../../gateway.config'
import { familyPauseGatewayRoutes } from '../../src/infrastructure/config/family-pause-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('FAM24: folhas privadas montadas, consumidores específicos e sem aliases humanos', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const funding = registry.resolve('POST', FAMILY_PAUSE_FUNDING_PATH, 'v1')?.route
  const presence = registry.resolve('POST', FAMILY_PAUSE_RETURN_PATH, 'v1')?.route
  expect(funding).toMatchObject({
    service: 'payments',
    upstreamAuth: 'resign',
    maxBodyBytes: 65536,
    auth: { required: true, strategies: ['hmac'], allowedConsumers: ['funnel'] },
  })
  expect(presence).toMatchObject({
    service: 'funnel',
    maxBodyBytes: 4096,
    auth: { required: true, strategies: ['hmac'], allowedConsumers: ['payments'] },
  })
  expect(funding?.authorize).toBeUndefined()
  for (const path of [FAMILY_PAUSE_FUNDING_PATH, FAMILY_PAUSE_RETURN_PATH])
    expect(registry.resolve('GET', path, 'v1')).toBeUndefined()
  const scoped = familyPauseGatewayRoutes({
    funnelInternalToken: 'funnel-token',
    payments: [
      { type: 'header-inject', options: { headers: { 'x-internal-token': 'payments-token' } } },
    ],
  })
  expect(scoped[1]?.transforms).toContainEqual({
    type: 'header-inject',
    options: { headers: { 'x-payments-funding-source': 'funnel' } },
  })
  expect(scoped[0]?.transforms).toContainEqual({
    type: 'header-inject',
    options: {
      headers: { 'x-internal-token': 'funnel-token', 'x-funnel-internal-consumer': 'payments' },
    },
  })
})
