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
  }
  expect(registry.resolve('DELETE', `/members/help-requests/${ID}`, 'v1')).toBeUndefined()
})

test('recados do filho: só o responsável na área dos pais, nunca a criança', () => {
  for (const [method, path] of [
    ['GET', `/members/parents/children/${ID}/conversations`],
    ['GET', `/members/parents/children/${ID}/conversations/${OTHER}`],
    ['GET', `/members/parents/children/${ID}/help-requests`],
    ['POST', `/members/parents/children/${ID}/help-requests/${OTHER}/cancel`],
    ['POST', `/members/parents/children/${ID}/conversations/${OTHER}/withdraw`],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.service).toBe('members')
    expect(route?.authorize?.roles).toBeUndefined()
    expect(route?.authorize?.statuses).toEqual(['active'])
    if (method === 'POST') expect(route?.audit).toBeDefined()
    expect(kidsMayAccess(student(), path, method, ID)).toBe(false)
  }
  // Mesa da família, lote 6: o cancelamento do pedido entregue tem rota própria, auditada.
  const withdraw = registry.resolve(
    'POST',
    `/members/parents/children/${ID}/conversations/${OTHER}/withdraw`,
    'v1',
  )?.route
  expect(withdraw?.id).toBe('members-parents-child-conversation-withdraw')
  expect(withdraw?.maxBodyBytes).toBe(1_024)
  expect(withdraw?.audit).toBeDefined()
  expect(
    registry.resolve(
      'GET',
      `/members/parents/children/${ID}/conversations/${OTHER}/withdraw`,
      'v1',
    ),
  ).toBeUndefined()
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
  }
})

test('atendimento: relato protegido só da criança; afastar do caso só a administração', () => {
  const report = registry.resolve('POST', '/helpdesk/learner/protected-reports', 'v1')?.route
  expect(report?.id).toBe('helpdesk-learner-protected-report')
  expect(report?.service).toBe('helpdesk')
  expect(report?.maxBodyBytes).toBeGreaterThan(0)
  expect(kidsMayAccess(student(), '/helpdesk/learner/protected-reports', 'POST', ID)).toBe(true)
  // A criança continua sem o portal adulto e sem a fila da equipe.
  for (const [method, path] of [
    ['GET', '/helpdesk/learner/protected-reports'],
    ['POST', '/helpdesk/portal/tickets'],
    ['GET', '/helpdesk/portal/tickets'],
    ['GET', '/helpdesk/tickets'],
  ] as const)
    expect(kidsMayAccess(student(), path, method, ID)).toBe(false)
  const exclusion = registry.resolve('POST', `/helpdesk/tickets/${ID}/exclusions`, 'v1')?.route
  expect(exclusion?.id).toBe('helpdesk-ticket-exclusions')
  expect(exclusion?.authorize?.roles).toEqual(['superadmin', 'admin'])
  expect(exclusion?.audit).toBeDefined()
})

test('denúncia de conteúdo segue só para Atendimento; fonte privada não aceita JWT nem outro consumidor', () => {
  for (const path of [
    `/hub/threads/${ID}/report`,
    `/hub/comments/${ID}/report`,
    '/helpdesk/protected-hub-reports',
  ]) {
    const route = registry.resolve('POST', path, 'v1')?.route
    expect(route?.service).toBe('helpdesk')
    expect(route?.auth).toMatchObject({ strategies: ['jwt'] })
    expect(kidsMayAccess(student(), path, 'POST', ID)).toBe(true)
  }
  const source = registry.resolve('POST', '/hub/internal/protected-report-target', 'v1')?.route
  expect(source?.service).toBe('hub')
  expect(source?.auth).toMatchObject({ strategies: ['hmac'], allowedConsumers: ['helpdesk'] })
  expect(kidsMayAccess(student(), '/helpdesk/protected-hub-reports', 'GET', ID)).toBe(false)
  expect(kidsMayAccess(student(), '/hub/internal/protected-report-target', 'POST', ID)).toBe(false)
})

test('todo Helpdesk é protegido, inclusive rotas compartilhadas; outras rotas preservam política', () => {
  const support = config.routes.filter((route) => route.service === 'helpdesk')
  expect(support.length).toBeGreaterThan(0)
  for (const route of support) expect(route.telemetry).toBe('protected')
  expect(
    registry.resolve('POST', '/hub/internal/protected-report-target', 'v1')?.route.telemetry,
  ).toBe('protected')
  // Relatos históricos têm rotas próprias; o retorno pessoal compartilha conteúdo sensível.
  for (const [method, path] of [
    ['GET', '/hub/admin/reports'],
    ['POST', `/hub/admin/reports/${ID}/resolve`],
    ['GET', '/hub/my-moderation'],
    ['POST', '/hub/my-moderation/seen'],
  ] as const)
    expect(registry.resolve(method, path, 'v1')?.route.telemetry).toBe('protected')
  expect(registry.resolve('POST', '/hub/admin/spaces', 'v1')?.route.telemetry).toBeUndefined()
  expect(registry.resolve('POST', '/payments', 'v1')?.route.telemetry).toBeUndefined()
})
