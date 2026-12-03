import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const base = '/members/admin/conversation-history'

test('conversas históricas: caminhos exatos exigem administração ativa, auditoria e limites', () => {
  for (const [method, path] of [
    ['GET', ''],
    ['POST', '/plans'],
    ['GET', `/plans/${crypto.randomUUID()}`],
    ['POST', '/cases/inspect'],
    ['POST', '/decisions'],
    ['POST', '/backups'],
    ['POST', '/imports'],
    ['POST', '/reconciliations'],
    ['POST', '/source/freeze'],
    ['POST', '/source/activate'],
  ] as const) {
    const route = registry.resolve(method, `${base}${path}`, 'v1')?.route
    expect(route?.id).toStartWith('members-admin-conversation-history-')
    expect(route?.authorize).toEqual({ roles: ['superadmin', 'admin'], statuses: ['active'] })
    expect(route?.rateLimit?.by).toBe('principal')
    if (method === 'POST') {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBeGreaterThan(0)
    }
  }
  expect(registry.resolve('DELETE', `${base}/source/activate`, 'v1')).toBeUndefined()
})

test('nenhum caminho administrativo do corte abre em sessão de aluno ou responsável Kids', () => {
  for (const kind of ['student', 'parent'] as const)
    for (const [method, path] of [
      ['GET', ''],
      ['POST', '/source/activate'],
    ] as const)
      expect(
        kidsMayAccess(
          kind === 'parent'
            ? { kind, sessionId: crypto.randomUUID(), authenticatedAt: 1 }
            : {
                kind,
                sessionId: crypto.randomUUID(),
                deviceId: crypto.randomUUID(),
                grantId: crypto.randomUUID(),
              },
          `${base}${path}`,
          method,
          crypto.randomUUID(),
        ),
      ).toBe(false)
})
