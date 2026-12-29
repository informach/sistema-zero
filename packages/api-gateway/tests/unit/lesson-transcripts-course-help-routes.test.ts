import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

// Mesa da família, lote 4 (16/12/2026): a transcrição da aula e a dúvida sobre o curso inteiro,
// pensadas para a área adulta. A política do Kids não mudou: o aluno alcança `/members/*` (quem
// recusa a criança na dúvida do curso é o Members), o suporte só lê e o crachá não alcança nada.

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TRANSCRIPTS = `/members/courses/curso-de-teste/lessons/${ID}/transcripts`
const COURSE_HELP = '/members/courses/curso-de-teste/course-help'
type Claim = Parameters<typeof kidsMayAccess>[0]
const student = { kind: 'student' } as Claim
const support = { kind: 'support' } as Claim
const school = { kind: 'school' } as Claim
const lessonRead = registry.resolve('GET', `/members/courses/curso-de-teste/lessons/${ID}`, 'v1')
const sectionHelp = registry.resolve('POST', `/members/lessons/${ID}/section-help`, 'v1')

test('a transcrição: GET próprio, JWT de conta ativa, sem papel, token interno do Members', () => {
  const route = registry.resolve('GET', TRANSCRIPTS, 'v1')?.route
  expect(route?.id).toBe('members-lesson-transcripts')
  expect(route).toMatchObject({
    service: 'members',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    rateLimit: { max: 60, by: 'principal' },
  })
  expect(route?.authorize?.roles).toBeUndefined()
  expect(route?.transforms).toEqual(lessonRead?.route.transforms)
  // A leitura da aula continua a sua rota (a transcrição não pesa nela).
  expect(lessonRead?.route.id).toBe('members-lesson-detail')
  for (const method of ['POST', 'PUT', 'DELETE'] as const)
    expect(registry.resolve(method, TRANSCRIPTS, 'v1')).toBeUndefined()
})

test('a dúvida do curso: POST com corpo pequeno e o mesmo teto da dúvida da parte', () => {
  const route = registry.resolve('POST', COURSE_HELP, 'v1')?.route
  expect(route?.id).toBe('members-course-help')
  expect(route).toMatchObject({
    service: 'members',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    rateLimit: { max: 10, by: 'principal' },
  })
  expect(route?.authorize?.roles).toBeUndefined()
  expect(route?.transforms).toEqual(sectionHelp?.route.transforms)
  expect(route?.maxBodyBytes).toBe(sectionHelp?.route.maxBodyBytes)
  expect(registry.resolve('GET', COURSE_HELP, 'v1')).toBeUndefined()
})

test('o Kids: o aluno pela regra de /members, o suporte só lê, o crachá nada', () => {
  expect(kidsMayAccess(student, TRANSCRIPTS, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(student, COURSE_HELP, 'POST', ID)).toBe(true)
  expect(kidsMayAccess(support, TRANSCRIPTS, 'GET', ID)).toBe(true)
  expect(kidsMayAccess(support, COURSE_HELP, 'POST', ID)).toBe(false)
  expect(kidsMayAccess(school, TRANSCRIPTS, 'GET', ID)).toBe(false)
  expect(kidsMayAccess(school, COURSE_HELP, 'POST', ID)).toBe(false)
})
