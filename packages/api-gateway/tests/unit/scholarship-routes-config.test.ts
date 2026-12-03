import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']
const ADMIN = ['superadmin', 'admin']

test('bolsas (P1-09): a equipe lê, indica e retira a indicação; o resto é da administração', () => {
  for (const [method, path, roles] of [
    ['GET', 'scholarship-libraries', ADMIN],
    ['GET', 'scholarship-programs', TEAM],
    ['GET', 'scholarship-awards', TEAM],
    ['GET', `scholarship-awards/${ID}/history`, TEAM],
    ['GET', 'scholarship-finance', TEAM],
    ['POST', 'scholarship-awards', TEAM],
    ['POST', `scholarship-awards/${ID}/cancel`, TEAM],
    ['POST', 'scholarship-programs', ADMIN],
    ['PATCH', `scholarship-programs/${ID}`, ADMIN],
    ['POST', `scholarship-programs/${ID}/state`, ADMIN],
    ['POST', `scholarship-programs/${ID}/budgets`, ADMIN],
    ['PATCH', `scholarship-budgets/${ID}`, ADMIN],
    ['POST', `scholarship-awards/${ID}/approve`, ADMIN],
    ['POST', `scholarship-awards/${ID}/reject`, ADMIN],
    ['POST', `scholarship-awards/${ID}/revoke`, ADMIN],
    ['POST', `scholarship-awards/${ID}/renew`, ADMIN],
    ['GET', `scholarship-awards/${ID}/restricted`, ADMIN],
  ] as const) {
    const route = registry.resolve(method, `/members/admin/${path}`, 'v1')?.route
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual([...roles])
    if (method === 'GET') expect(route?.audit).toBeUndefined()
    else {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBeGreaterThan(0)
    }
  }
  expect(
    registry.resolve('DELETE', `/members/admin/scholarship-awards/${ID}`, 'v1'),
  ).toBeUndefined()
  expect(
    registry.resolve('DELETE', `/members/admin/scholarship-programs/${ID}`, 'v1'),
  ).toBeUndefined()
})

test('bolsas da família: só o responsável na área dos pais, nunca a criança', () => {
  const path = `/members/parents/families/${ID}/scholarships`
  const route = registry.resolve('GET', path, 'v1')?.route
  expect(route?.id).toBe('members-parents-family-scholarships')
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
