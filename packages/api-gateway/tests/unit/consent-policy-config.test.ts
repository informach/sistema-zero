import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const id = '11111111-1111-4111-8111-111111111111'
test('políticas de autorização têm cinco rotas explícitas, JWT e gestão ativa', () => {
  for (const [method, path] of [
    ['GET', ''],
    ['POST', ''],
    ['GET', `/${id}`],
    ['POST', `/${id}/publish`],
    ['POST', `/${id}/withdraw`],
  ] as const) {
    const route = registry.resolve(method, `/auth/admin/consent-policies${path}`, 'v1')?.route
    expect(route?.id).toStartWith('auth-consent-policy-')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route?.authorize?.statuses).toEqual(['active'])
    if (method === 'POST') {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBe(128 * 1024)
    }
  }
})
test('consulta interna não é publicada e não há curinga de exclusão ou edição de texto', () => {
  expect(registry.resolve('POST', '/auth/internal/consent-state', 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', `/auth/admin/consent-policies/${id}`, 'v1')).toBeUndefined()
  expect(registry.resolve('PUT', `/auth/admin/consent-policies/${id}`, 'v1')).toBeUndefined()
})
