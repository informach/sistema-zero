import { expect, test } from 'bun:test'
import { arquipelagoGateway } from '../../src/infrastructure/config/arquipelago-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const transforms = [
  { type: 'header-inject' as const, options: { headers: { 'x-internal-token': 'x'.repeat(24) } } },
]
const jogo = arquipelagoGateway({
  url: 'http://jogo.local',
  transforms,
  resilience: { timeoutMs: 15000 },
})
const registry = new RouteRegistry(jogo.routes.map((route) => routeConfigSchema.parse(route)))
const JOGADOR = '11111111-1111-4111-8111-111111111111'
const DESAFIO = '22222222-2222-4222-8222-222222222222'
const TEAM = ['superadmin', 'admin', 'staff']

test('revisão humana da Lenda: a equipe toda lê a fila, abre e responde', () => {
  const fila = registry.resolve('GET', '/arquipelago/admin/revisoes', 'v1')?.route
  expect(fila?.service).toBe('arquipelago')
  expect(fila?.authorize?.roles).toEqual(TEAM)
  const item = `/arquipelago/admin/revisoes/${JOGADOR}/${DESAFIO}`
  expect(registry.resolve('GET', item, 'v1')?.route.authorize?.roles).toEqual(TEAM)
  const responder = registry.resolve('POST', item, 'v1')?.route
  expect(responder?.authorize?.roles).toEqual(TEAM)
  expect(responder?.audit).toBeDefined()
  expect(responder?.maxBodyBytes).toBeGreaterThan(0)
  expect(registry.resolve('DELETE', item, 'v1')).toBeUndefined()
})
