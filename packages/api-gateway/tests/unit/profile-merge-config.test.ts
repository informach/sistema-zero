import { expect, test } from 'bun:test'
import { SUPERADMIN_ONLY } from '@sistemazero/core/identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { profileMergeInstitutionsRoutes } from '../../src/infrastructure/config/profile-merge-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

// Lote M do Sistema Zero Escola: as rotas da junção do perfil da escola no da família.

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const profileId = '11111111-1111-4111-8111-111111111111'
const runId = '22222222-2222-4222-8222-222222222222'
const child: KidsSessionClaim = {
  kind: 'student',
  sessionId: runId,
  deviceId: runId,
  grantId: runId,
}

test('o responsável começa, lê e consente com o JWT de conta ativa; o aluno nunca alcança', () => {
  for (const [method, path, routeId] of [
    [
      'GET',
      `/auth/parents/profiles/${profileId}/merge-candidates`,
      'auth-profile-merge-candidates',
    ],
    ['POST', '/auth/parents/profile-merges', 'auth-profile-merge-start'],
    ['GET', `/auth/parents/profile-merges/${runId}`, 'auth-profile-merge-read'],
    ['POST', `/auth/parents/profile-merges/${runId}/consent`, 'auth-profile-merge-consent'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.service).toBe('auth')
    expect(route?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
    expect(route?.authorize).toEqual({ statuses: ['active'] })
    expect(kidsMayAccess(child, path, method, routeId)).toBe(false)
  }
})

test('só o superadmin desfaz uma junção pronta, com trilha', () => {
  const route = registry.resolve('POST', `/auth/admin/profile-merges/${runId}/revert`, 'v1')?.route
  expect(route?.id).toBe('auth-admin-profile-merge-revert')
  expect(route?.authorize?.roles).toEqual([...SUPERADMIN_ONLY])
  expect(route?.audit).toEqual({})
})

test('o propósito é só do HMAC do serviço das escolas', () => {
  const [route] = profileMergeInstitutionsRoutes([])
  expect(route?.id).toBe('auth-internal-profile-merge-purpose')
  expect(route?.auth).toEqual({
    required: true,
    mode: 'any',
    strategies: ['hmac'],
    allowedConsumers: ['institutions'],
  })
  // Sem o serviço das escolas configurado, a rota não existe na borda.
  expect(registry.resolve('POST', '/auth/internal/profile-merge-purpose', 'v1')?.route.id).not.toBe(
    'auth-internal-profile-merge-purpose',
  )
})
