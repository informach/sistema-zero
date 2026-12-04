import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']

test('Publicação: a equipe lê e trabalha a esteira, no Members, com auditoria nas escritas', () => {
  for (const [method, path] of [
    ['GET', '/members/admin/editorial/items'],
    ['POST', '/members/admin/editorial/items'],
    ['GET', `/members/admin/editorial/items/${ID}`],
    ['PATCH', `/members/admin/editorial/items/${ID}`],
    ['PUT', `/members/admin/editorial/items/${ID}/checks/revisao_final`],
    ['GET', '/members/admin/content-roles'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id.startsWith('members-editorial-')]).toEqual([method, path, true])
    expect(route?.service).toBe('members')
    expect(route?.authorize?.roles).toEqual(TEAM)
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.audit !== undefined).toBe(method !== 'GET')
  }
  // Apagar não existe: o item publicado fica como registro.
  expect(registry.resolve('DELETE', `/members/admin/editorial/items/${ID}`, 'v1')).toBeUndefined()
})

test('quem faz e quem revisa só a administração muda', () => {
  const route = registry.resolve('PUT', '/members/admin/content-roles', 'v1')?.route
  expect(route?.id).toBe('members-editorial-content-roles-write')
  expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
})

test('trilhas: a equipe lê, a administração monta e qualquer conta ativa lê a vitrine', () => {
  for (const [method, path, roles] of [
    ['GET', '/members/admin/editorial/tracks', TEAM],
    ['POST', '/members/admin/editorial/tracks', ['superadmin', 'admin']],
    ['PATCH', `/members/admin/editorial/tracks/${ID}`, ['superadmin', 'admin']],
    ['PUT', '/members/admin/editorial/track-order', ['superadmin', 'admin']],
    ['GET', `/members/admin/editorial/tracks/${ID}/stats`, TEAM],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id.startsWith('members-editorial-track')]).toEqual([
      method,
      path,
      true,
    ])
    expect(route?.authorize?.roles).toEqual([...roles])
  }
  const vitrine = registry.resolve('GET', '/members/tracks', 'v1')?.route
  expect(vitrine?.id).toBe('members-editorial-tracks-published')
  expect(vitrine?.authorize).toEqual({ statuses: ['active'] })
  expect(vitrine?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
  expect(registry.resolve('POST', '/members/tracks', 'v1')).toBeUndefined()
})

test('a criança e a sessão dos pais não alcançam a Publicação', () => {
  const sessionId = crypto.randomUUID()
  for (const path of [
    '/members/admin/editorial/items',
    '/members/admin/content-roles',
    '/members/admin/editorial/tracks',
  ]) {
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

test('dúvidas das aulas: a triagem inteira é da equipe, com auditoria nas escritas', () => {
  for (const [method, path] of [
    ['GET', '/members/admin/lesson-questions/lessons'],
    ['GET', `/members/admin/lesson-questions/lessons/${ID}`],
    ['POST', '/members/admin/lesson-question-groups'],
    ['PATCH', `/members/admin/lesson-question-groups/${ID}`],
    ['POST', `/members/admin/lesson-question-groups/${ID}/decision`],
    ['POST', `/members/admin/lesson-question-groups/${ID}/item`],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id.startsWith('members-editorial-lesson-question')]).toEqual([
      method,
      path,
      true,
    ])
    expect(route?.authorize?.roles).toEqual(TEAM)
    expect(route?.audit !== undefined).toBe(method !== 'GET')
  }
})

test('Saúde do curso: só leitura, da equipe', () => {
  const route = registry.resolve('GET', `/members/admin/course-health/${ID}`, 'v1')?.route
  expect(route?.id).toBe('members-editorial-course-health')
  expect(route?.authorize?.roles).toEqual(TEAM)
  expect(registry.resolve('POST', `/members/admin/course-health/${ID}`, 'v1')).toBeUndefined()
})

test('Indicadores de aprendizagem: só leitura, da equipe', () => {
  const route = registry.resolve('GET', '/members/admin/indicators/learning', 'v1')?.route
  expect(route?.id).toBe('members-editorial-learning-indicators')
  expect(route?.authorize?.roles).toEqual(TEAM)
  expect(registry.resolve('POST', '/members/admin/indicators/learning', 'v1')).toBeUndefined()
})
