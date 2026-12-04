import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/** Leituras de negócio (melhoria do admin, Lote 12) na borda. */
const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']
const ADMIN = ['superadmin', 'admin']

test('contas de teste: a equipe lê, a administração marca e desmarca, com auditoria', () => {
  for (const [method, path, roles] of [
    ['GET', '/payments/admin/metrics-exclusions', TEAM],
    ['POST', '/payments/admin/metrics-exclusions', ADMIN],
    ['DELETE', `/payments/admin/metrics-exclusions/${ID}`, ADMIN],
    ['GET', '/payments/admin/stats/business', TEAM],
    // Só os ids (Lote 16): a leitura de aprendizagem do professor.
    ['GET', '/payments/admin/metrics-exclusions/account-ids', [...TEAM, 'professor']],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id.startsWith('payments-business-')]).toEqual([method, path, true])
    expect(route?.service).toBe('payments')
    expect(route?.authorize?.roles).toEqual([...roles])
    expect(route?.audit !== undefined).toBe(method !== 'GET')
  }
})

test('visitas por origem: só a assinatura do BFF do Admin, com o token interno do funil', () => {
  const route = registry.resolve('POST', '/funnel/internal/campaign-conversion', 'v1')?.route
  expect(route?.id).toBe('funnel-campaign-conversion')
  expect(route?.service).toBe('funnel')
  expect(route?.auth).toMatchObject({ strategies: ['hmac'], allowedConsumers: ['admin-bff'] })
  expect(registry.resolve('GET', '/funnel/internal/campaign-conversion', 'v1')).toBeUndefined()
})
