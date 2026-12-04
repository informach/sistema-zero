import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']

test('família para a equipe: só leituras, da equipe ativa, cada uma no serviço dono', () => {
  for (const [path, service] of [
    ['/auth/admin/families', 'auth'],
    [`/auth/admin/families/${ID}`, 'auth'],
    [`/auth/admin/users/${ID}/family`, 'auth'],
    [`/members/admin/access-rights/families/${ID}`, 'members'],
    [`/payments/admin/credits/accounts/${ID}`, 'payments'],
  ] as const) {
    const route = registry.resolve('GET', path, 'v1')?.route
    expect([path, route?.id.startsWith('family-directory-')]).toEqual([path, true])
    expect(route?.service).toBe(service)
    expect(route?.authorize?.roles).toEqual(TEAM)
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.audit).toBeUndefined()
    // Nada aqui escreve.
    expect(registry.resolve('POST', path, 'v1')?.route.id.startsWith('family-directory-')).not.toBe(
      true,
    )
  }
})

test('a criança e a sessão dos pais não alcançam a leitura da equipe', () => {
  const sessionId = crypto.randomUUID()
  for (const path of ['/auth/admin/families', `/payments/admin/credits/accounts/${ID}`]) {
    expect(
      kidsMayAccess(
        { kind: 'student', sessionId, deviceId: crypto.randomUUID(), grantId: crypto.randomUUID() },
        path,
        'GET',
        ID,
      ),
    ).toBe(false)
    expect(kidsMayAccess({ kind: 'parent', sessionId, authenticatedAt: 1 }, path, 'GET', ID)).toBe(
      false,
    )
  }
})
