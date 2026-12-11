import { expect, test } from 'bun:test'
import {
  FAMILY_RENEWAL_CANCEL_PATH,
  FAMILY_RENEWAL_FACTS_PATH,
} from '@sistemazero/core/commerce/family-renewal'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('renovação familiar: somente Funil por HMAC, sem aliases JWT ou métodos alternativos', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  for (const path of [FAMILY_RENEWAL_FACTS_PATH, FAMILY_RENEWAL_CANCEL_PATH]) {
    const route = registry.resolve('POST', path, 'v1')?.route
    expect(route).toMatchObject({
      service: 'payments',
      upstreamAuth: 'resign',
      auth: { required: true, strategies: ['hmac'], allowedConsumers: ['funnel'] },
    })
    expect(route?.transforms).toContainEqual({
      type: 'header-inject',
      options: { headers: { 'x-payments-renewal-source': 'funnel' } },
    })
    expect(registry.resolve('GET', path, 'v1')).toBeUndefined()
    expect(registry.resolve('DELETE', path, 'v1')).toBeUndefined()
  }
})
