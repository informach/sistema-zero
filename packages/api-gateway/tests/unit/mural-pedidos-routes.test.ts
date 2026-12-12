import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

// "Mostrar uma criação" no Mural do Explorador (11/12/2026): a criança pede, lê os pedidos e a
// publicação do Estúdio confere e fecha o pedido aprovado; o responsável lê os pendentes e decide
// pelo Família; o crachá da escola não alcança nada.

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const PEDIDOS = '/members/mural/pedidos'
const LIBERACAO = '/members/mural/pedidos/liberacao'
const PUBLICADO = `/members/mural/pedidos/${ID}/publicado`
const PARENT = `/members/parents/children/${ID}/mural-pedidos`
const DECISAO = `${PARENT}/${ID}/decisao`
type Claim = Parameters<typeof kidsMayAccess>[0]
const student = { kind: 'student' } as Claim
const support = { kind: 'support' } as Claim
const school = { kind: 'school' } as Claim
const section = registry.resolve('POST', `/members/lessons/${ID}/section-help`, 'v1')?.route

test('as rotas da criança: JWT ativo, token interno das outras rotas do aluno e corpo pequeno', () => {
  for (const [method, path, id] of [
    ['GET', PEDIDOS, 'members-mural-pedidos-get'],
    ['POST', PEDIDOS, 'members-mural-pedidos-post'],
    ['GET', LIBERACAO, 'members-mural-pedidos-liberacao'],
    ['POST', PUBLICADO, 'members-mural-pedidos-publicado'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect([method, path, route?.id]).toEqual([method, path, id])
    expect(route).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { by: 'principal' },
    })
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.transforms).toEqual(section?.transforms)
  }
  for (const path of [PEDIDOS, PUBLICADO])
    expect(registry.resolve('POST', path, 'v1')?.route.maxBodyBytes).toBeLessThanOrEqual(64 * 1024)
  expect(registry.resolve('DELETE', PEDIDOS, 'v1')).toBeUndefined()
  expect(registry.resolve('PUT', PEDIDOS, 'v1')).toBeUndefined()
  expect(registry.resolve('POST', LIBERACAO, 'v1')).toBeUndefined()
})

test('a criança alcança as rotas dela; o suporte só lê; o crachá da escola nada', () => {
  expect(kidsMayAccess(student, PEDIDOS, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, PEDIDOS, 'POST', ID)).toBe(true)
  expect(kidsMayAccess(student, LIBERACAO, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, PUBLICADO, 'POST', ID)).toBe(true)
  expect(kidsMayAccess(support, PEDIDOS, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, PEDIDOS, 'POST', ID)).toBe(false)
  expect(kidsMayAccess(support, PUBLICADO, 'POST', ID)).toBe(false)
  for (const [path, method] of [
    [PEDIDOS, 'GET'],
    [PEDIDOS, 'POST'],
    [LIBERACAO, 'GET'],
    [PUBLICADO, 'POST'],
  ] as const)
    expect(kidsMayAccess(school, path, method, ID)).toBe(false)
})

test('o responsável: só a sessão adulta lê e decide, nunca o perfil da criança', () => {
  for (const [method, path, id] of [
    ['GET', PARENT, 'members-guardian-mural-pedidos'],
    ['POST', DECISAO, 'members-guardian-mural-pedidos-decisao'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
    })
    expect(route?.transforms).toEqual(section?.transforms)
    for (const claim of [student, support, school])
      expect(kidsMayAccess(claim, path, method, ID)).toBe(false)
  }
  expect(registry.resolve('POST', DECISAO, 'v1')?.route.maxBodyBytes).toBeLessThanOrEqual(64 * 1024)
  expect(registry.resolve('POST', PARENT, 'v1')).toBeUndefined()
  // O caminho torto não passa por cima da regra da área dos pais.
  expect(kidsMayAccess(student, `/members//parents/children/${ID}/mural-pedidos`, 'GET', ID)).toBe(
    false,
  )
})
