import { expect, test } from 'bun:test'
import { TEAM_OPERATION_AUTHORITY_PATH } from '@sistemazero/core/team-operations/authority'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
test('fonte Auth da equipe só aceita Helpdesk HMAC; resolver de donos exige humano TEAM ativo', () => {
  const source = registry.resolve('POST', TEAM_OPERATION_AUTHORITY_PATH, 'v1')?.route
  expect(source?.id).toBe('auth-team-operation-authority')
  expect(source?.auth).toEqual({
    required: true,
    mode: 'any',
    strategies: ['hmac'],
    allowedConsumers: ['helpdesk'],
  })
  expect(source?.telemetry).toBe('protected')
  const resolver = registry.resolve('POST', '/helpdesk/team/owners/resolve', 'v1')?.route
  expect(resolver?.id).toBe('helpdesk-team-owners-resolve')
  expect(resolver?.authorize).toMatchObject({
    roles: ['superadmin', 'admin', 'staff'],
    statuses: ['active'],
  })
  expect(resolver?.maxBodyBytes).toBeGreaterThanOrEqual(300 * 303 + 32)
})
