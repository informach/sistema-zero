import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const student = () =>
  ({
    kind: 'student',
    sessionId: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    grantId: crypto.randomUUID(),
  }) as const
const parent = () =>
  ({ kind: 'parent', sessionId: crypto.randomUUID(), authenticatedAt: 1 }) as const

test('ajuda da criança (P1-14): sessão ativa, corpo limitado e só a criança no Kids', () => {
  for (const [method, path, id] of [
    ['GET', '/members/help-requests', 'members-help-requests-read'],
    ['POST', '/members/help-requests', 'members-help-requests-create'],
    ['POST', `/members/help-requests/${ID}/retry`, 'members-help-requests-change'],
    ['POST', `/members/help-requests/${ID}/cancel`, 'members-help-requests-change'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    if (method === 'POST') expect(route?.maxBodyBytes).toBeGreaterThan(0)
    expect(kidsMayAccess(student(), path, method, ID)).toBe(true)
    // A área dos pais não pede ajuda em nome da criança.
    expect(kidsMayAccess(parent(), path, method, ID)).toBe(false)
  }
  expect(registry.resolve('DELETE', `/members/help-requests/${ID}`, 'v1')).toBeUndefined()
})

test('recados do filho: só o responsável na área dos pais, nunca a criança', () => {
  for (const [method, path] of [
    ['GET', `/members/parents/children/${ID}/conversations`],
    ['GET', `/members/parents/children/${ID}/conversations/${OTHER}`],
    ['GET', `/members/parents/children/${ID}/help-requests`],
    ['POST', `/members/parents/children/${ID}/help-requests/${OTHER}/cancel`],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.service).toBe('members')
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.authorize?.statuses).toEqual(['active'])
    if (method === 'POST') expect(route?.audit).toBeDefined()
    expect(kidsMayAccess(parent(), path, method, ID)).toBe(true)
    expect(kidsMayAccess(student(), path, method, ID)).toBe(false)
  }
})

test('equipe: rota do recado no curinga dos recados e resumo da fila só para a equipe', () => {
  const team = ['superadmin', 'admin', 'staff']
  for (const path of [
    `/members/admin/teacher-threads/${ID}/route`,
    '/members/admin/help-routing/summary',
  ]) {
    const route = registry.resolve('GET', path, 'v1')?.route
    expect(route?.authorize?.roles).toEqual(team)
    expect(kidsMayAccess(student(), path, 'GET', ID)).toBe(false)
    expect(kidsMayAccess(parent(), path, 'GET', ID)).toBe(false)
  }
})
