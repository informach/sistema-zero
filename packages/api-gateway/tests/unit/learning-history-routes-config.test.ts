import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const base = '/members/admin/learning-history'

test('histórico de aulas (P1-02): só a administração lê e decide, com auditoria nas escritas', () => {
  for (const [method, path, id] of [
    ['GET', '/coverage', 'members-admin-learning-history-coverage'],
    ['POST', '/plans', 'members-admin-learning-history-plan-capture'],
    ['GET', `/plans/${ID}`, 'members-admin-learning-history-plan'],
    ['GET', `/plans/${ID}/preview`, 'members-admin-learning-history-plan-preview'],
    ['POST', '/decisions', 'members-admin-learning-history-decisions'],
  ] as const) {
    const route = registry.resolve(method, `${base}${path}`, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.rateLimit?.by).toBe('principal')
    if (method === 'GET') expect(route?.audit).toBeUndefined()
    else {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBeGreaterThan(0)
    }
  }
  expect(registry.resolve('POST', `${base}/decisions`, 'v1')?.route.maxBodyBytes).toBe(1_048_576)
  expect(registry.resolve('POST', `${base}/plans`, 'v1')?.route.maxBodyBytes).toBe(4_096)
  expect(registry.resolve('POST', `${base}/decisions`, 'v1')?.route.timeoutMs).toBe(120_000)
  for (const [method, path] of [
    ['DELETE', `/plans/${ID}`],
    ['PATCH', `/plans/${ID}`],
    ['GET', '/decisions'],
    ['POST', `/plans/${ID}/preview`],
  ] as const)
    expect(registry.resolve(method, `${base}${path}`, 'v1')).toBeUndefined()
})

test('histórico de aulas: nem responsável nem aluno alcançam pela sessão do Kids', () => {
  const sessionId = crypto.randomUUID()
  for (const path of [`${base}/coverage`, `${base}/decisions`]) {
    expect(kidsMayAccess({ kind: 'parent', sessionId, authenticatedAt: 1 }, path, 'GET', ID)).toBe(
      false,
    )
    expect(
      kidsMayAccess(
        { kind: 'student', sessionId, deviceId: crypto.randomUUID(), grantId: crypto.randomUUID() },
        path,
        'POST',
        ID,
      ),
    ).toBe(false)
  }
})
