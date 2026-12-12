import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']
const ADMIN = ['superadmin', 'admin']

test('trilhas por faixa (T5): a equipe lê a autoria, a administração muda', () => {
  for (const [method, path, roles] of [
    ['GET', '/members/admin/age-bands', TEAM],
    ['PATCH', '/members/admin/age-bands/explorador', ADMIN],
    ['GET', '/members/admin/age-band-tools', TEAM],
    ['PUT', '/members/admin/age-bands/explorador/tools', ADMIN],
    ['POST', '/members/admin/learning-areas', ADMIN],
    ['PATCH', '/members/admin/learning-areas/ciencias', ADMIN],
    ['GET', `/members/admin/courses/${ID}/band-markings`, TEAM],
    ['PUT', `/members/admin/courses/${ID}/band-markings`, ADMIN],
    ['GET', '/members/admin/band-tracks', TEAM],
    ['POST', '/members/admin/band-tracks', ADMIN],
    ['GET', `/members/admin/band-tracks/${ID}`, TEAM],
    ['PATCH', `/members/admin/band-tracks/${ID}`, ADMIN],
    ['GET', `/members/admin/band-tracks/${ID}/stats`, TEAM],
    ['GET', '/members/admin/band-coverage/explorador', TEAM],
  ] as const) {
    // A rota de "quem já começou" é a dela, não a da trilha engolindo o `/stats`.
    if (path.endsWith('/stats'))
      expect(registry.resolve(method, path, 'v1')?.route.id).toBe('members-band-band-track-stats')
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id.startsWith('members-band-')]).toEqual([method, path, true])
    expect(route?.service).toBe('members')
    expect(route?.authorize?.roles).toEqual([...roles])
    expect(route?.audit !== undefined).toBe(method !== 'GET')
  }
  // Área não se apaga (arquiva); a faixa não se cria nem apaga.
  expect(registry.resolve('DELETE', '/members/admin/learning-areas/ciencias', 'v1')).toBeUndefined()
  expect(registry.resolve('POST', '/members/admin/age-bands', 'v1')).toBeUndefined()
  // Trilha não se apaga: arquiva.
  expect(registry.resolve('DELETE', `/members/admin/band-tracks/${ID}`, 'v1')).toBeUndefined()
  // Quem já começou a trilha (lote FE): só leitura.
  expect(registry.resolve('PUT', `/members/admin/band-tracks/${ID}/stats`, 'v1')).toBeUndefined()
})

test('as faixas para as telas: qualquer conta ativa, também a criança; a autoria nunca', () => {
  const route = registry.resolve('GET', '/members/age-bands', 'v1')?.route
  expect(route?.id).toBe('members-band-age-bands-public')
  expect(route?.authorize).toEqual({ statuses: ['active'] })
  const student = { kind: 'student' } as Parameters<typeof kidsMayAccess>[0]
  expect(kidsMayAccess(student, '/members/age-bands', 'GET', ID)).toBe(true)
  // Trilhas por faixa (T6b): as trilhas de quem aprende, também da criança.
  for (const path of ['/members/band-tracks', `/members/band-tracks/${ID}`]) {
    const learner = registry.resolve('GET', path, 'v1')?.route
    expect(learner?.id.startsWith('members-band-learner-track')).toBe(true)
    expect(learner?.authorize).toEqual({ statuses: ['active'] })
    expect(kidsMayAccess(student, path, 'GET', ID)).toBe(true)
  }
  expect(kidsMayAccess(student, '/members/admin/age-bands', 'GET', ID)).toBe(false)
})

test('Marco B (B5): o baú da unidade da trilha é da criança, só POST', () => {
  const student = {
    kind: 'student',
    sessionId: ID,
    deviceId: ID,
    grantId: ID,
  } as const
  const support = { kind: 'support', sessionId: ID } as const
  const path = `/members/band-tracks/${ID}/units/${ID}/chest/claim`
  const route = registry.resolve('POST', path, 'v1')?.route
  expect([route?.id, route?.service]).toEqual(['members-band-track-unit-chest-claim', 'members'])
  expect(route?.authorize).toEqual({ statuses: ['active'] })
  expect(registry.resolve('GET', path, 'v1')).toBeUndefined()
  expect(kidsMayAccess(student, path, 'POST', ID)).toBe(true)
  // O suporte na área da criança só lê.
  expect(kidsMayAccess(support, path, 'POST', ID)).toBe(false)
  // Os baús do B4 (da etapa e do fim da trilha) saíram.
  expect(registry.resolve('POST', '/members/courses/a/chest/claim', 'v1')).toBeUndefined()
  expect(registry.resolve('POST', `/members/band-tracks/${ID}/chest/claim`, 'v1')).toBeUndefined()
  expect(
    registry.resolve('POST', `/members/courses/a-chave-do-farol/units/${ID}/chest/claim`, 'v1')
      ?.route.id,
  ).toBe('members-unit-chest-claim')
})
