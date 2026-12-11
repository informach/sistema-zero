import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

// O que a criança conta na aula (11/12/2026): a criança lê e grava os registros da aula; o
// responsável lê os recentes pelo acompanhamento do Família; o crachá da escola não alcança nada.

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const NOTES = `/members/lessons/${ID}/learner-notes`
const PARENT = `/members/parents/children/${ID}/lesson-notes`
type Claim = Parameters<typeof kidsMayAccess>[0]
const student = { kind: 'student' } as Claim
const support = { kind: 'support' } as Claim
const school = { kind: 'school' } as Claim
const section = registry.resolve('POST', `/members/lessons/${ID}/section-help`, 'v1')?.route

test('as rotas da aula: JWT ativo, token interno das outras rotas do aluno e corpo pequeno', () => {
  for (const [method, id] of [
    ['GET', 'members-lesson-learner-notes-get'],
    ['PUT', 'members-lesson-learner-notes-put'],
  ] as const) {
    const route = registry.resolve(method, NOTES, 'v1')?.route
    expect([method, route?.id]).toEqual([method, id])
    expect(route).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { by: 'principal' },
    })
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.transforms).toEqual(section?.transforms)
  }
  expect(registry.resolve('PUT', NOTES, 'v1')?.route.maxBodyBytes).toBeLessThanOrEqual(64 * 1024)
  expect(registry.resolve('POST', NOTES, 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', NOTES, 'v1')).toBeUndefined()
})

test('a criança alcança as rotas da aula; o suporte só lê; o crachá da escola nada', () => {
  expect(kidsMayAccess(student, NOTES, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, NOTES, 'PUT', ID)).toBe(true)
  expect(kidsMayAccess(support, NOTES, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, NOTES, 'PUT', ID)).toBe(false)
  expect(kidsMayAccess(school, NOTES, 'GET', ID)).toBe(false)
  expect(kidsMayAccess(school, NOTES, 'PUT', ID)).toBe(false)
})

test('a leitura do responsável: só a sessão adulta, nunca o perfil da criança', () => {
  const route = registry.resolve('GET', PARENT, 'v1')?.route
  expect(route?.id).toBe('members-guardian-lesson-notes')
  expect(route).toMatchObject({
    service: 'members',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
  })
  expect(route?.transforms).toEqual(section?.transforms)
  expect(registry.resolve('PUT', PARENT, 'v1')).toBeUndefined()
  for (const claim of [student, support, school])
    expect(kidsMayAccess(claim, PARENT, 'GET', ID)).toBe(false)
  // O caminho torto não passa por cima da regra da área dos pais.
  expect(kidsMayAccess(student, `/members//parents/children/${ID}/lesson-notes`, 'GET', ID)).toBe(
    false,
  )
})

// O desenho como resposta (Explorador, 11/12/2026): as mesmas regras, com a leitura do responsável.
const DRAWING = `/members/lessons/${ID}/learner-drawing`
const PARENT_DRAWINGS = `/members/parents/children/${ID}/lesson-drawings`

test('o desenho da aula: JWT ativo, token interno, corpo pequeno; a criança lê e grava', () => {
  for (const [method, id] of [
    ['GET', 'members-lesson-learner-drawing-get'],
    ['PUT', 'members-lesson-learner-drawing-put'],
  ] as const) {
    const route = registry.resolve(method, DRAWING, 'v1')?.route
    expect([method, route?.id]).toEqual([method, id])
    expect(route).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { by: 'principal' },
    })
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.transforms).toEqual(section?.transforms)
  }
  expect(registry.resolve('PUT', DRAWING, 'v1')?.route.maxBodyBytes).toBeLessThanOrEqual(64 * 1024)
  expect(registry.resolve('DELETE', DRAWING, 'v1')).toBeUndefined()
  expect(kidsMayAccess(student, DRAWING, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, DRAWING, 'PUT', ID)).toBe(true)
  expect(kidsMayAccess(support, DRAWING, 'PUT', ID)).toBe(false)
  expect(kidsMayAccess(school, DRAWING, 'GET', ID)).toBe(false)
  expect(kidsMayAccess(school, DRAWING, 'PUT', ID)).toBe(false)
})

test('os desenhos no acompanhamento: só a sessão adulta', () => {
  const route = registry.resolve('GET', PARENT_DRAWINGS, 'v1')?.route
  expect(route?.id).toBe('members-guardian-lesson-drawings')
  expect(route?.transforms).toEqual(section?.transforms)
  expect(registry.resolve('PUT', PARENT_DRAWINGS, 'v1')).toBeUndefined()
  for (const claim of [student, support, school])
    expect(kidsMayAccess(claim, PARENT_DRAWINGS, 'GET', ID)).toBe(false)
})

// O diário de testes do Inventor (11/12/2026): a criança lê os testes da aula, grava um pelo id da
// tela e lê os recentes do perfil todo; o responsável lê os recentes no acompanhamento.
const INVESTIGATIONS = `/members/lessons/${ID}/investigations`
const INVESTIGATION = `${INVESTIGATIONS}/${ID}`
const RECENT = '/members/learner-investigations/recent'
const PARENT_INVESTIGATIONS = `/members/parents/children/${ID}/investigations`

test('o diário de testes: JWT ativo, token interno, corpo pequeno; a criança lê e grava', () => {
  for (const [method, path, id] of [
    ['GET', INVESTIGATIONS, 'members-lesson-investigations-get'],
    ['PUT', INVESTIGATION, 'members-lesson-investigation-put'],
    ['GET', RECENT, 'members-learner-investigations-recent'],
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
  expect(registry.resolve('PUT', INVESTIGATION, 'v1')?.route.maxBodyBytes).toBeLessThanOrEqual(
    64 * 1024,
  )
  expect(registry.resolve('PUT', INVESTIGATIONS, 'v1')).toBeUndefined()
  expect(registry.resolve('GET', INVESTIGATION, 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', INVESTIGATION, 'v1')).toBeUndefined()
  expect(registry.resolve('PUT', RECENT, 'v1')).toBeUndefined()
  expect(kidsMayAccess(student, INVESTIGATIONS, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, INVESTIGATION, 'PUT', ID)).toBe(true)
  expect(kidsMayAccess(student, RECENT, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, INVESTIGATIONS, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, RECENT, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, INVESTIGATION, 'PUT', ID)).toBe(false)
  for (const [method, path] of [
    ['GET', INVESTIGATIONS],
    ['PUT', INVESTIGATION],
    ['GET', RECENT],
  ] as const)
    expect(kidsMayAccess(school, path, method, ID)).toBe(false)
})

test('o diário de testes no acompanhamento: só a sessão adulta', () => {
  const route = registry.resolve('GET', PARENT_INVESTIGATIONS, 'v1')?.route
  expect(route?.id).toBe('members-guardian-lesson-investigations')
  expect(route).toMatchObject({
    service: 'members',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
  })
  expect(route?.transforms).toEqual(section?.transforms)
  expect(registry.resolve('PUT', PARENT_INVESTIGATIONS, 'v1')).toBeUndefined()
  for (const claim of [student, support, school])
    expect(kidsMayAccess(claim, PARENT_INVESTIGATIONS, 'GET', ID)).toBe(false)
  expect(kidsMayAccess(student, `/members//parents/children/${ID}/investigations`, 'GET', ID)).toBe(
    false,
  )
})
