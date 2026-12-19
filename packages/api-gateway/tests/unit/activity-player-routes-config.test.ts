import { expect, test } from 'bun:test'
import { ACTIVITY_INTERACTION_REQUEST_MAX_BYTES } from '@sistemazero/core/activity-interactions'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const SHA = 'a'.repeat(64)
const student = () =>
  ({
    kind: 'student',
    sessionId: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    grantId: crypto.randomUUID(),
  }) as const

test('player (P1-11): rotas da criança com sessão ativa, corpo limitado e fora da área dos pais', () => {
  for (const [method, path, id] of [
    ['GET', '/members/activity-libraries', 'members-activity-libraries'],
    ['GET', `/members/activity-libraries/${ID}/access`, 'members-activity-library-access'],
    ['GET', `/members/activity-libraries/${ID}/progress`, 'members-activity-library-progress'],
    ['GET', `/members/activity-libraries/${ID}/activities`, 'members-activity-library-activities'],
    ['GET', `/members/activities/${ID}/revisions/${OTHER}`, 'members-activity-revision'],
    ['GET', '/members/activity-attempts', 'members-activity-attempts-list'],
    ['POST', '/members/activity-attempts', 'members-activity-attempts-start'],
    ['GET', `/members/activity-attempts/${ID}`, 'members-activity-attempt'],
    ['POST', `/members/activity-attempts/${ID}/complete`, 'members-activity-attempt-action'],
    ['POST', `/members/activity-attempts/${ID}/verifications`, 'members-activity-attempt-action'],
    ['POST', `/members/activity-attempts/${ID}/measurements`, 'members-activity-attempt-action'],
    [
      'POST',
      `/members/activity-attempts/${ID}/interactions`,
      'members-activity-attempt-interactions',
    ],
    ['GET', '/members/activity-learning', 'members-activity-learning'],
    ['GET', '/members/activity-assessments', 'members-activity-assessments'],
    [
      'GET',
      `/members/activity-attempts/${ID}/projects/${OTHER}`,
      'members-activity-attempt-project',
    ],
    [
      'GET',
      `/members/activity-attempts/${ID}/projects/${OTHER}/key/${SHA}`,
      'members-activity-attempt-project-key',
    ],
    [
      'POST',
      `/members/activity-attempts/${ID}/projects/${OTHER}`,
      'members-activity-attempt-project-commit',
    ],
    ['GET', `/members/activity-attempts/${ID}/materials/m-1`, 'members-activity-attempt-material'],
    ['POST', '/members/journey-executions', 'members-journey-executions-resolve'],
    ['GET', `/members/journey-executions/${ID}`, 'members-journey-execution'],
    ['GET', '/members/shared-learning-sessions/mine', 'members-shared-learning-mine'],
    ['POST', `/members/shared-learning-sessions/${ID}/join`, 'members-shared-learning-join'],
    ['GET', '/members/activity-suggestions/mine', 'members-activity-suggestions-mine'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    if (method === 'POST') expect(route?.maxBodyBytes).toBeGreaterThan(0)
    expect(kidsMayAccess(student(), path, method, ID)).toBe(true)
  }
  // Só a conferência leva o texto do projeto; o resto é comando pequeno.
  expect(
    registry.resolve('POST', '/members/activity-attempts', 'v1')?.route.maxBodyBytes,
  ).toBeLessThanOrEqual(8 * 1024)
  expect(registry.resolve('DELETE', `/members/activity-attempts/${ID}`, 'v1')).toBeUndefined()
})

test('resposta interativa recebe teto próprio e as outras ações conservam seus limites', () => {
  expect(
    registry.resolve('POST', `/members/activity-attempts/${ID}/interactions`, 'v1')?.route
      .maxBodyBytes,
  ).toBe(ACTIVITY_INTERACTION_REQUEST_MAX_BYTES)
  expect(
    registry.resolve('POST', `/members/activity-attempts/${ID}/complete`, 'v1')?.route.maxBodyBytes,
  ).toBe(2 * 1024 * 1024 + 64 * 1024)
})

test('dupla: o responsável monta e retira com auditoria; a criança não alcança essas rotas', () => {
  for (const [method, path] of [
    ['GET', `/members/parents/shared-learning-options?profileIds=${ID},${OTHER}`],
    ['POST', '/members/parents/shared-learning-sessions'],
    ['POST', `/members/parents/shared-learning-sessions/${ID}/participants/${OTHER}/withdraw`],
    ['GET', `/members/parents/children/${ID}/shared-learning-sessions`],
    ['GET', `/members/parents/children/${ID}/activity-learning`],
  ] as const) {
    const bare = path.split('?')[0] ?? path
    const route = registry.resolve(method, bare, 'v1')?.route
    expect(route?.service).toBe('members')
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    if (method === 'POST') expect(route?.audit).toBeDefined()
    expect(kidsMayAccess(student(), bare, method, ID)).toBe(false)
  }
})

test('bibliotecas no Família: catálogo, guia e sugestões do responsável; a criança não alcança', () => {
  for (const [method, path, id] of [
    [
      'GET',
      `/members/parents/children/${ID}/activity-libraries`,
      'members-parents-child-activity-libraries',
    ],
    [
      'GET',
      `/members/parents/children/${ID}/activity-libraries/${OTHER}/activities/${ID}/guide`,
      'members-parents-child-activity-guide',
    ],
    [
      'GET',
      `/members/parents/children/${ID}/activity-suggestions`,
      'members-parents-child-activity-suggestions',
    ],
    [
      'POST',
      `/members/parents/children/${ID}/activity-suggestions`,
      'members-parents-child-activity-suggest',
    ],
    [
      'POST',
      `/members/parents/children/${ID}/activity-suggestions/${OTHER}/withdraw`,
      'members-parents-child-activity-suggestion-withdraw',
    ],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.service).toBe('members')
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    if (method === 'POST') {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBeLessThanOrEqual(8 * 1024)
    }
    expect(kidsMayAccess(student(), path, method, ID)).toBe(false)
  }
  expect(
    registry.resolve('DELETE', `/members/parents/children/${ID}/activity-suggestions`, 'v1'),
  ).toBeUndefined()
})

test('experimentar como adulto: demonstração do responsável, escritas auditadas; a criança não alcança', () => {
  const demo = `/members/parents/children/${ID}/activity-demos`
  for (const [method, path, id] of [
    ['POST', demo, 'members-parents-child-activity-demo-open'],
    ['GET', `${demo}/${OTHER}`, 'members-parents-child-activity-demo'],
    ['GET', `${demo}/${OTHER}/projects/${ID}`, 'members-parents-child-activity-demo-project'],
    [
      'GET',
      `${demo}/${OTHER}/projects/${ID}/key/${SHA}`,
      'members-parents-child-activity-demo-project-key',
    ],
    [
      'POST',
      `${demo}/${OTHER}/projects/${ID}`,
      'members-parents-child-activity-demo-project-commit',
    ],
    ['GET', `${demo}/${OTHER}/materials/m-1`, 'members-parents-child-activity-demo-material'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    if (method === 'POST') {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBeLessThanOrEqual(8 * 1024)
    }
    expect(kidsMayAccess(student(), path, method, ID)).toBe(false)
  }
  expect(registry.resolve('DELETE', `${demo}/${OTHER}`, 'v1')).toBeUndefined()
})

test('acompanhamento familiar não amplia o escopo do crachá escolar', () => {
  const school = {
    kind: 'school' as const,
    sessionId: ID,
    deviceId: OTHER,
    institutionId: ID,
    badgeId: OTHER,
  }
  for (const path of [
    '/members/activity-learning',
    '/members/activity-assessments',
    `/members/parents/children/${ID}/activity-learning`,
  ])
    expect(kidsMayAccess(school, path, 'GET', ID)).toBe(false)
})

test('a nota do item c: só o responsável, PUT pequeno, auditado; a criança não alcança', () => {
  const path = `/members/parents/children/${ID}/activity-assessments/${OTHER}/grades/${ID}`
  const route = registry.resolve('PUT', path, 'v1')?.route
  expect(route?.id).toBe('members-parents-child-activity-assessment-grade')
  expect(route?.service).toBe('members')
  expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
  expect(route?.authorize).toEqual({ statuses: ['active'] })
  expect(route?.audit).toBeDefined()
  expect(route?.maxBodyBytes).toBeLessThanOrEqual(1024)
  expect(route?.rateLimit).toMatchObject({ by: 'principal' })
  expect(kidsMayAccess(student(), path, 'PUT', ID)).toBe(false)
  expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
  expect(registry.resolve('DELETE', path, 'v1')).toBeUndefined()
})

test('Realizador: o resumo, o link e a sondagem da pessoa; a página pública sem login', () => {
  for (const [method, path, id, audit] of [
    ['GET', `/members/activity-attempts/${ID}/summary`, 'members-activity-attempt-summary', false],
    [
      'GET',
      `/members/activity-attempts/${ID}/share-links`,
      'members-activity-attempt-share-links',
      false,
    ],
    [
      'POST',
      `/members/activity-attempts/${ID}/share-links`,
      'members-activity-attempt-share-link-create',
      true,
    ],
    [
      'DELETE',
      `/members/activity-attempts/${ID}/share-links/${OTHER}`,
      'members-activity-attempt-share-link-revoke',
      true,
    ],
    ['GET', '/members/realizador/placement', 'members-realizador-placement', false],
    ['PUT', '/members/realizador/placement', 'members-realizador-placement-save', false],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    expect(!!route?.audit).toBe(audit)
    if (method === 'POST' || method === 'PUT') expect(route?.maxBodyBytes).toBe(1024)
    expect(kidsMayAccess(student(), path, method, ID)).toBe(true)
  }
  // A página pública: o token no corpo (o caminho vai para o log), limite por IP.
  const pub = registry.resolve('POST', '/members/public/assessment-shares/lookup', 'v1')?.route
  expect(pub?.id).toBe('members-public-assessment-share')
  expect(pub?.auth).toBe('public')
  expect(pub?.rateLimit).toMatchObject({ max: 30, by: 'ip' })
  expect(pub?.maxBodyBytes).toBe(1024)
  expect(
    registry.resolve('GET', `/members/public/assessment-shares/${'A'.repeat(43)}`, 'v1'),
  ).toBeUndefined()
})
