import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

// A imagem que a criança baixou do Pinta (o Meu acervo do Construtor, 11/12/2026): o Pinta registra
// e o acervo lê; o suporte só lê; o crachá da escola não alcança.

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const EXPORTACOES = '/members/creation-exports'
type Claim = Parameters<typeof kidsMayAccess>[0]
const student = { kind: 'student' } as Claim
const support = { kind: 'support' } as Claim
const school = { kind: 'school' } as Claim
const section = registry.resolve('POST', `/members/lessons/${ID}/section-help`, 'v1')?.route

test('as rotas da criança: JWT ativo, token interno das outras rotas do aluno e corpo pequeno', () => {
  for (const [method, id] of [
    ['GET', 'members-creation-exports-get'],
    ['POST', 'members-creation-exports-post'],
  ] as const) {
    const route = registry.resolve(method, EXPORTACOES, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { by: 'principal' },
    })
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.transforms).toEqual(section?.transforms)
  }
  expect(registry.resolve('POST', EXPORTACOES, 'v1')?.route.maxBodyBytes).toBeLessThanOrEqual(
    64 * 1024,
  )
  expect(registry.resolve('DELETE', EXPORTACOES, 'v1')).toBeUndefined()
  expect(registry.resolve('PUT', EXPORTACOES, 'v1')).toBeUndefined()
})

test('a criança registra e lê; o suporte só lê; o crachá da escola nada', () => {
  expect(kidsMayAccess(student, EXPORTACOES, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, EXPORTACOES, 'POST', ID)).toBe(true)
  expect(kidsMayAccess(support, EXPORTACOES, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, EXPORTACOES, 'POST', ID)).toBe(false)
  expect(kidsMayAccess(school, EXPORTACOES, 'GET', ID)).toBe(false)
  expect(kidsMayAccess(school, EXPORTACOES, 'POST', ID)).toBe(false)
})
