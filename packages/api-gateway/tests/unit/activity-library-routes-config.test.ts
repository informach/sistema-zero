import { expect, test } from 'bun:test'
import {
  ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
} from '@sistemazero/core/activity-manifests'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'
const TEAM = ['superadmin', 'admin', 'staff']
const ADMIN = ['superadmin', 'admin']

test('bibliotecas (P1-10): a equipe lê a autoria; escrever, revisar e publicar é da administração', () => {
  for (const [method, path, roles] of [
    ['GET', 'activity-libraries', TEAM],
    ['GET', `activity-libraries/${ID}`, TEAM],
    ['GET', `activity-libraries/${ID}/activities`, TEAM],
    ['GET', `activity-libraries/${ID}/activities/${ID}`, TEAM],
    ['GET', `activity-libraries/${ID}/manifest`, TEAM],
    ['GET', `library-activities/${ID}/manifest`, TEAM],
    ['POST', 'activity-manifests/preview', TEAM],
    ['POST', 'activity-manifests/apply', ADMIN],
    ['POST', 'activity-track-import/preview', TEAM],
    ['POST', 'activity-track-import/apply', ADMIN],
    ['GET', 'activity-materials', TEAM],
    ['GET', `activity-drafts/${ID}`, TEAM],
    ['GET', `activity-drafts/${ID}/previews`, TEAM],
    ['GET', `activity-previews/${ID}`, TEAM],
    ['GET', `activity-previews/${ID}/reviews`, TEAM],
    ['GET', `library-activities/${ID}/revisions`, TEAM],
    ['GET', `library-activities/${ID}/assessment-results`, TEAM],
    ['POST', 'activity-libraries', ADMIN],
    ['PATCH', `activity-libraries/${ID}`, ADMIN],
    ['POST', `activity-libraries/${ID}/state`, ADMIN],
    ['POST', 'activity-materials/reserve', ADMIN],
    ['POST', 'activity-drafts', ADMIN],
    ['PUT', `activity-drafts/${ID}`, ADMIN],
    ['POST', `activity-drafts/${ID}/previews`, ADMIN],
    ['POST', `activity-drafts/${ID}/publish`, ADMIN],
    ['POST', `activity-previews/${ID}/reviews`, ADMIN],
    ['POST', `activity-revisions/${ID}/withdraw`, ADMIN],
  ] as const) {
    const route = registry.resolve(method, `/members/admin/${path}`, 'v1')?.route
    expect(route?.id.startsWith('members-admin-activity-libraries-')).toBe(true)
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual([...roles])
    if (method === 'GET') expect(route?.audit).toBeUndefined()
    else {
      expect(route?.audit).toBeDefined()
      expect(route?.maxBodyBytes).toBeGreaterThan(0)
    }
  }
  expect(
    registry.resolve('DELETE', `/members/admin/activity-libraries/${ID}`, 'v1'),
  ).toBeUndefined()
  expect(registry.resolve('PATCH', `/members/admin/activity-revisions/${ID}`, 'v1')).toBeUndefined()
  // O rascunho e a revisão inteiros cabem; o resto fica nos limites pequenos.
  expect(
    registry.resolve('PUT', `/members/admin/activity-drafts/${ID}`, 'v1')?.route.maxBodyBytes,
  ).toBe(1_048_576)
})

test('manifestos: limite compartilhado, conta ativa e aplicação sem retry automático', () => {
  for (const operation of ['preview', 'apply']) {
    const route = registry.resolve(
      'POST',
      `/members/admin/activity-manifests/${operation}`,
      'v1',
    )?.route
    expect(route?.maxBodyBytes).toBe(ACTIVITY_MANIFEST_COMMAND_MAX_BYTES)
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.rateLimit?.by).toBe('principal')
    expect(route?.retries).toBe(0)
    expect(route?.timeoutMs).toBe(45_000)
  }
  const student = {
    kind: 'student' as const,
    sessionId: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    grantId: crypto.randomUUID(),
  }
  for (const [method, path] of [
    ['POST', '/members/admin/activity-manifests/preview'],
    ['POST', '/members/admin/activity-manifests/apply'],
    ['GET', `/members/admin/activity-libraries/${ID}/manifest`],
    ['GET', `/members/admin/library-activities/${ID}/manifest`],
  ] as const)
    expect(kidsMayAccess(student, path, method, ID)).toBe(false)
})

test('rotas internas: confirmação só pelo Admin, diretório só pelo funil; a criança não alcança', () => {
  const confirm = registry.resolve(
    'POST',
    '/members/internal/activity-libraries/materials/confirm',
    'v1',
  )
  expect(confirm?.route.auth).toMatchObject({
    strategies: ['hmac'],
    allowedConsumers: ['admin-bff'],
  })
  const published = registry.resolve('POST', '/members/internal/activity-libraries/published', 'v1')
  expect(published?.route.auth).toMatchObject({
    strategies: ['hmac'],
    allowedConsumers: ['funnel'],
  })
  const sessionId = crypto.randomUUID()
  const student = {
    kind: 'student' as const,
    sessionId,
    deviceId: crypto.randomUUID(),
    grantId: crypto.randomUUID(),
  }
  for (const path of [
    '/members/admin/activity-libraries',
    '/members/internal/activity-libraries/published',
  ])
    expect(kidsMayAccess(student, path, 'GET', ID)).toBe(false)
})

test('trilhas: limite do índice, autoria normal e aplicação sem retry automático', () => {
  for (const operation of ['preview', 'apply']) {
    const route = registry.resolve(
      'POST',
      `/members/admin/activity-track-import/${operation}`,
      'v1',
    )?.route
    expect(route?.maxBodyBytes).toBe(ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536)
    expect(route?.retries).toBe(0)
    expect(route?.timeoutMs).toBe(45_000)
    expect(route?.audit).toBeDefined()
  }
})
