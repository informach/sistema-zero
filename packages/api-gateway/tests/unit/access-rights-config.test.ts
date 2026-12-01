import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'

test('direitos (P1-03): a equipe lê; só a administração concede e revoga, com auditoria', () => {
  for (const [method, path] of [
    ['GET', `profiles/${ID}`],
    ['POST', 'coverage'],
    ['GET', 'shadow'],
    ['GET', 'legacy-inventory'],
  ] as const) {
    const route = registry.resolve(method, `/members/admin/access-rights/${path}`, 'v1')?.route
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin', 'staff'])
    expect(route?.audit).toBeUndefined()
  }
  for (const path of ['manual-grants', `manual-grants/${ID}/revoke`]) {
    const route = registry.resolve('POST', `/members/admin/access-rights/${path}`, 'v1')?.route
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route?.audit).toBeDefined()
  }
  expect(
    registry.resolve('DELETE', `/members/admin/access-rights/manual-grants/${ID}`, 'v1'),
  ).toBeUndefined()
})

test('as rotas privadas dos direitos não existem na borda', () => {
  for (const path of ['decisions', 'sources', 'allocations', 'work-starts', 'guardian-coverage'])
    expect(registry.resolve('POST', `/members/internal/access/${path}`, 'v1')).toBeUndefined()
})

test('o responsável lê a cobertura na área dos pais; a criança não', () => {
  const route = registry.resolve('GET', '/members/parents/family-access', 'v1')?.route
  expect(route?.service).toBe('members')
  expect(route?.authorize?.statuses).toEqual(['active'])
  const sessionId = crypto.randomUUID()
  const path = '/members/parents/family-access'
  expect(kidsMayAccess({ kind: 'parent', sessionId, authenticatedAt: 1 }, path, 'GET', ID)).toBe(
    true,
  )
  expect(
    kidsMayAccess(
      { kind: 'student', sessionId, deviceId: crypto.randomUUID(), grantId: crypto.randomUUID() },
      path,
      'GET',
      ID,
    ),
  ).toBe(false)
})

test('fontes da família para criar perfil: só o responsável, nunca a criança', () => {
  const path = `/members/parents/families/${ID}/profile-sources`
  const route = registry.resolve('GET', path, 'v1')?.route
  expect(route?.id).toBe('members-parents-family-profile-sources')
  expect(route?.authorize?.statuses).toEqual(['active'])
  const sessionId = crypto.randomUUID()
  expect(kidsMayAccess({ kind: 'parent', sessionId, authenticatedAt: 1 }, path, 'GET', ID)).toBe(
    true,
  )
  expect(
    kidsMayAccess(
      { kind: 'student', sessionId, deviceId: crypto.randomUUID(), grantId: crypto.randomUUID() },
      path,
      'GET',
      ID,
    ),
  ).toBe(false)
})
