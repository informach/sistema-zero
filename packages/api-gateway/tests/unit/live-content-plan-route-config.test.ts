import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const SESSION = '11111111-1111-4111-8111-111111111111'
const PATH = `/members/admin/live/sessions/${SESSION}/content-plan`

test('plano do encontro: a equipe lê, só a administração revisa, com auditoria', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const write = registry.resolve('POST', PATH, 'v1')?.route
  expect(write?.id).toBe('members-admin-live-content-plan')
  expect(write?.service).toBe('members')
  expect(write?.authorize?.roles).not.toContain('staff')
  expect(write?.authorize?.roles).toContain('admin')
  expect(write?.audit).toBeDefined()
  const read = registry.resolve('GET', PATH, 'v1')?.route
  expect(read?.id).toBe('members-admin-live-read')
  expect(read?.authorize?.roles).toContain('staff')
})
