import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
test('catálogo familiar: escrita e leitura da fonte exigem gestão ativa por JWT', () => {
  for (const [method, path] of [
    ['GET', 'source'],
    ['POST', 'source/library'],
    ['POST', 'libraries/search'],
    ['GET', 'prepared'],
    ['GET', 'state'],
    ['POST', 'activate-staging'],
    ['POST', 'prepare'],
    ['POST', 'revisions'],
    ['POST', 'revisions/11111111-1111-4111-8111-111111111111/publish'],
    ['POST', 'revisions/11111111-1111-4111-8111-111111111111/withdraw'],
    ['POST', 'approvals'],
    ['POST', 'approvals/11111111-1111-4111-8111-111111111111/revoke'],
  ] as const) {
    const route = registry.resolve(method, `/catalog/admin/family-prices/${path}`, 'v1')?.route
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route?.authorize?.statuses).toEqual(['active'])
    if (method === 'POST') expect(route?.audit).toBeDefined()
  }
})
test('cotações e reserva usam HMAC exclusivo do funil; não há curinga administrativo', () => {
  for (const path of [
    'quotes',
    'quotes/11111111-1111-4111-8111-111111111111/claim',
    'quotes/11111111-1111-4111-8111-111111111111/scope',
  ]) {
    const route = registry.resolve('POST', `/catalog/internal/family-prices/${path}`, 'v1')?.route
    expect(route?.auth).toMatchObject({
      required: true,
      strategies: ['hmac'],
      allowedConsumers: ['funnel'],
    })
    expect(route?.service).toBe('catalog')
  }
  expect(
    registry.resolve(
      'DELETE',
      '/catalog/admin/family-prices/revisions/11111111-1111-4111-8111-111111111111',
      'v1',
    ),
  ).toBeUndefined()
})
test('vitrine das bibliotecas: POST assinado limitado só do funil; GET aposentado', () => {
  const route = registry.resolve('POST', '/catalog/internal/family-prices/libraries', 'v1')?.route
  expect(route).toMatchObject({
    id: 'catalog-family-price-libraries',
    service: 'catalog',
    auth: { required: true, strategies: ['hmac'], allowedConsumers: ['funnel'] },
  })
  expect(registry.resolve('GET', '/catalog/internal/family-prices/libraries', 'v1')).toBeUndefined()
  const lookup = registry.resolve(
    'POST',
    '/catalog/internal/family-prices/libraries/lookup',
    'v1',
  )?.route
  expect(lookup).toMatchObject({
    service: 'catalog',
    auth: { required: true, strategies: ['hmac'], allowedConsumers: ['funnel'] },
    maxBodyBytes: 2048,
  })
  expect(route?.maxBodyBytes).toBe(2048)
})
