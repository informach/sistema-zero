import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']
const ADMIN = ['superadmin', 'admin']

test('filas da Caixa: a equipe lê, registra ausência e passa itens; configurar fila é da administração', () => {
  for (const [method, path, roles, audited] of [
    ['GET', 'members', TEAM, false],
    ['PUT', `members/${ID}`, ADMIN, true],
    ['GET', 'queues', TEAM, false],
    ['PUT', 'queues/recados', ADMIN, true],
    ['GET', 'absences', TEAM, false],
    ['POST', 'absences', TEAM, true],
    ['DELETE', `absences/${ID}`, TEAM, true],
    ['POST', 'assignments/lookup', TEAM, false],
    ['PUT', 'assignments', TEAM, true],
    ['POST', 'assignments/clear', TEAM, true],
    ['GET', 'settings', TEAM, false],
    ['PUT', 'settings', ADMIN, true],
    ['GET', 'weekly-reviews/2026-11-30', TEAM, false],
    ['POST', 'weekly-reviews/2026-11-30/agreements', TEAM, true],
    ['POST', 'weekly-reviews/2026-11-30/learnings', TEAM, true],
    ['POST', 'weekly-reviews/2026-11-30/close', TEAM, true],
    ['PATCH', `weekly-agreements/${ID}`, TEAM, true],
    ['GET', 'hours', TEAM, false],
    ['PUT', 'hours/2026-11-30', TEAM, true],
  ] as const) {
    const route = registry.resolve(method, `/helpdesk/team/${path}`, 'v1')?.route
    expect([path, route?.id.startsWith('helpdesk-team-')]).toEqual([path, true])
    expect(route?.service).toBe('helpdesk')
    expect(route?.auth).toMatchObject({
      required: true,
      strategies: path.endsWith('/close') ? ['jwt', 'hmac'] : ['jwt'],
    })
    expect(route?.authorize?.roles).toEqual([...roles])
    expect(route?.authorize?.statuses).toEqual(['active'])
    if (audited) expect(route?.audit).toBeDefined()
    else expect(route?.audit).toBeUndefined()
  }
  // A consulta aceita as 300 chaves de 300 caracteres que o contrato do core permite.
  const lookup = registry.resolve('POST', '/helpdesk/team/assignments/lookup', 'v1')?.route
  expect(lookup?.maxBodyBytes ?? 0).toBeGreaterThanOrEqual(300 * 303 + 32)
})

test('o fechamento exige simultaneamente o humano e o produtor admin-bff autenticados', () => {
  const route = registry.resolve(
    'POST',
    '/helpdesk/team/weekly-reviews/2026-11-30/close',
    'v1',
  )?.route
  expect(route?.auth).toEqual({
    required: true,
    mode: 'all',
    strategies: ['jwt', 'hmac'],
    allowedConsumers: ['admin-bff'],
  })
  expect(route?.transforms?.at(-1)).toEqual({
    type: 'header-inject',
    options: { headers: { 'x-consumer-id': 'admin-bff' } },
  })
})

test('a criança nunca alcança a operação da equipe', () => {
  const sessionId = crypto.randomUUID()
  for (const path of [
    '/helpdesk/team/queues',
    '/helpdesk/team/absences',
    '/helpdesk/team/settings',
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

test('Professor alcança somente horas pessoais, sem identidade livre na URL', () => {
  for (const [method, path] of [
    ['GET', 'hours/mine'],
    ['PUT', 'hours/mine/2026-11-30'],
  ] as const) {
    const route = registry.resolve(method, `/helpdesk/team/${path}`, 'v1')?.route
    expect(route?.id.startsWith('helpdesk-team-own-hours')).toBe(true)
    expect(route?.authorize?.roles).toContain('professor')
    expect(route?.auth).toMatchObject({ strategies: ['jwt'] })
  }
  for (const path of ['hours', 'members', 'queues', 'settings', 'absences'])
    expect(
      registry.resolve('GET', `/helpdesk/team/${path}`, 'v1')?.route.authorize?.roles,
    ).not.toContain('professor')
  expect(
    registry.resolve('PUT', '/helpdesk/team/assignments', 'v1')?.route.authorize?.roles,
  ).not.toContain('professor')
})
