import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'

test('P1-05: entrega e crédito só para o consumer funnel por HMAC', () => {
  for (const [method, path, service] of [
    ['POST', '/members/internal/commerce/fulfillments', 'members'],
    ['POST', '/members/internal/commerce/profile-selections', 'members'],
    ['POST', '/members/internal/commerce/subscription-ends', 'members'],
    ['POST', '/members/internal/commerce/standalone-courses', 'members'],
    ['GET', '/payments/credit-applications/balance', 'payments'],
    ['POST', '/payments/credit-applications', 'payments'],
    ['POST', `/payments/credit-applications/${ID}/apply`, 'payments'],
    ['POST', `/payments/credit-applications/${ID}/release`, 'payments'],
    ['POST', '/payments/course-credits/sources', 'payments'],
    ['POST', '/payments/course-credits', 'payments'],
    ['POST', `/payments/course-credits/${ID}/start`, 'payments'],
    ['POST', `/payments/course-credits/${ID}/apply`, 'payments'],
    ['POST', `/payments/course-credits/${ID}/release`, 'payments'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.service).toBe(service)
    expect(route?.auth).toMatchObject({
      required: true,
      strategies: ['hmac'],
      allowedConsumers: ['funnel'],
    })
  }
  expect(registry.resolve('GET', '/members/internal/commerce/fulfillments', 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', `/payments/credit-applications/${ID}`, 'v1')).toBeUndefined()
})
