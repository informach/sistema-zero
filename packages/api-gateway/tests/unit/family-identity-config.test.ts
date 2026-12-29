import { expect, test } from 'bun:test'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('família e guardiões: rotas reais exigem JWT e ficam fechadas ao aluno', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const profileId = '11111111-1111-4111-8111-111111111111'
  const userId = '22222222-2222-4222-8222-222222222222'
  const child: KidsSessionClaim = {
    kind: 'student',
    sessionId: userId,
    deviceId: userId,
    grantId: userId,
  }
  for (const [method, path, routeId] of [
    ['GET', '/auth/families', 'auth-family-list'],
    ['POST', '/auth/families', 'auth-family-create'],
    ['GET', '/auth/parents/guarded-profiles', 'auth-guarded-profile-list'],
    ['GET', '/auth/parents/learners', 'auth-parent-learner-directory'],
    ['GET', `/auth/parents/learners/${profileId}`, 'auth-parent-learner-directory-read'],
    ['GET', `/auth/profiles/${profileId}/guardian-management`, 'auth-guardian-management'],
    ['DELETE', `/auth/profiles/${profileId}/guardians/${userId}`, 'auth-guardian-revoke'],
    [
      'PATCH',
      `/auth/profiles/${profileId}/guardians/${userId}`,
      'auth-guardian-permissions-update',
    ],
    ['POST', '/auth/profile-guardian-invitations', 'auth-guardian-invitation-issue'],
    [
      'POST',
      `/auth/profile-guardian-invitations/${profileId}/withdraw`,
      'auth-guardian-invitation-withdraw',
    ],
    ['POST', '/auth/profile-guardian-invitations/preview', 'auth-guardian-invitation-preview'],
    ['POST', '/auth/profile-guardian-invitations/accept', 'auth-guardian-invitation-accept'],
    ['GET', '/auth/parents/profile-creation-terms', 'auth-profile-creation-terms'],
    ['GET', '/auth/parents/profile-creation-families', 'auth-profile-creation-families'],
    ['GET', '/auth/parents/profile-requests', 'auth-profile-request-list'],
    ['GET', `/auth/parents/profile-requests/create/${userId}`, 'auth-profile-request-read'],
    [
      'POST',
      `/auth/parents/profile-requests/create/${userId}/close-if-uncommitted`,
      'auth-profile-request-close',
    ],
    [
      'POST',
      `/auth/parents/profile-requests/change/${userId}/acknowledgement`,
      'auth-profile-request-acknowledge',
    ],
    ['POST', `/auth/families/${userId}/profiles`, 'auth-family-profile-create'],
    ['GET', `/auth/profiles/${profileId}/admission`, 'auth-profile-admission-read'],
    ['POST', `/auth/profiles/${profileId}/admission/changes`, 'auth-profile-admission-change'],
    ['GET', `/auth/profiles/${profileId}/consents/review`, 'auth-profile-consent-review'],
    ['GET', `/auth/profiles/${profileId}/consents/changes`, 'auth-profile-consent-changes'],
    ['GET', `/auth/profiles/${profileId}/consents/overview`, 'auth-profile-consent-overview'],
    ['POST', `/auth/profiles/${profileId}/consents`, 'auth-profile-consent-record'],
    ['GET', `/auth/parents/profiles/${profileId}/details`, 'auth-parent-profile-details-read'],
    ['PATCH', `/auth/parents/profiles/${profileId}/details`, 'auth-parent-profile-details-edit'],
    [
      'GET',
      `/auth/parents/profiles/${profileId}/age-declaration`,
      'auth-parent-age-declaration-review',
    ],
    [
      'POST',
      `/auth/parents/profiles/${profileId}/age-declaration`,
      'auth-parent-age-declaration-record',
    ],
    ['GET', `/auth/parents/profiles/${profileId}/support-views`, 'auth-parent-support-views'],
    ['GET', '/auth/parents/removals', 'auth-learner-removal-list'],
    ['GET', `/auth/parents/profiles/${profileId}/removal`, 'auth-learner-removal-read'],
    ['POST', `/auth/parents/profiles/${profileId}/removal`, 'auth-learner-removal-request'],
    [
      'POST',
      `/auth/parents/profiles/${profileId}/removal/${profileId}/cancel`,
      'auth-learner-removal-cancel',
    ],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(kidsMayAccess(child, path, method, profileId)).toBe(false)
  }
  expect(
    registry.resolve('GET', `/auth/profiles/${profileId}/guardians/${userId}`, 'v1'),
  ).toBeUndefined()
})

test('Mesa da família, lote 6: a entrada da equipe na área da criança é auditada na borda', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const profileId = '11111111-1111-4111-8111-111111111111'
  const view = registry.resolve('POST', `/auth/support/children/${profileId}/view`, 'v1')
  expect(view?.route.id).toBe('auth-support-child-view')
  expect(view?.route.audit).toEqual({})
  expect(view?.params).toEqual({ id: profileId })
  const visits = registry.resolve('GET', `/auth/parents/profiles/${profileId}/support-views`, 'v1')
  expect(visits?.route).toMatchObject({
    id: 'auth-parent-support-views',
    service: 'auth',
    rateLimit: { max: 60, by: 'principal' },
  })
  expect(visits?.route.audit).toBeUndefined()
  expect(registry.resolve('POST', `/auth/parents/profiles/${profileId}/support-views`, 'v1')).toBe(
    undefined,
  )
})

// Mesa da família, lote 6: o Payments também lê a família (cobrança da família) e os contatos
// dos adultos (avisos e histórico). Nenhum outro consumidor, nunca JWT.
test('autoridade familiar do comércio: só funnel e payments, por HMAC, nunca JWT nem criança', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const route = registry.resolve('POST', '/auth/internal/family-commerce-authority', 'v1')?.route
  expect(route?.id).toBe('auth-internal-family-commerce-authority')
  expect(route?.auth).toMatchObject({ strategies: ['hmac'] })
  const auth = route?.auth
  expect(auth && auth !== 'public' ? [...(auth.allowedConsumers ?? [])].sort() : []).toEqual([
    'funnel',
    'payments',
  ])
})

test('contatos de quem comprou (avisos do plano de 12 meses e da família): funnel e payments, por HMAC', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const route = registry.resolve('POST', '/auth/internal/users/emails', 'v1')?.route
  expect(route?.id).toBe('auth-internal-users-emails')
  expect(route?.auth).toMatchObject({ strategies: ['hmac'] })
  const auth = route?.auth
  expect(auth && auth !== 'public' ? [...(auth.allowedConsumers ?? [])].sort() : []).toEqual([
    'funnel',
    'payments',
  ])
  expect(registry.resolve('GET', '/auth/internal/users/emails', 'v1')).toBeUndefined()
})

test('remoção adulta V2 no painel: só superadmin por JWT, escritas auditadas, nunca Kids', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const id = '33333333-3333-4333-8333-333333333333'
  for (const [method, path, routeId, audited] of [
    ['POST', '/auth/admin/adult-removal/preflight', 'auth-admin-adult-removal-preflight', true],
    [
      'GET',
      `/auth/admin/adult-removal/targets/${id}/recovery`,
      'auth-admin-adult-removal-recovery',
      false,
    ],
    ['POST', '/auth/admin/adult-removal/cases', 'auth-admin-adult-removal-case-capture', true],
    ['GET', `/auth/admin/adult-removal/cases/${id}`, 'auth-admin-adult-removal-case-read', false],
    [
      'POST',
      `/auth/admin/adult-removal/cases/${id}/cancel`,
      'auth-admin-adult-removal-case-cancel',
      true,
    ],
    ['POST', '/auth/admin/adult-removal/operations', 'auth-admin-adult-removal-confirm', true],
    [
      'GET',
      `/auth/admin/adult-removal/operations/${id}`,
      'auth-admin-adult-removal-operation-read',
      false,
    ],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize).toMatchObject({ roles: ['superadmin'], statuses: ['active'] })
    expect(Boolean(route?.audit)).toBe(audited)
  }
  // O protocolo interno (sem sessão de navegador) segue fora da borda.
  expect(
    registry.resolve('POST', '/auth/internal/adult-removal-operations/confirm', 'v1'),
  ).toBeUndefined()
})

test('pertença adulta à família: JWT de adulto ativo, equipe para moderação, nunca o aluno', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const familyId = '33333333-3333-4333-8333-333333333333'
  const userId = '22222222-2222-4222-8222-222222222222'
  const child: KidsSessionClaim = {
    kind: 'student',
    sessionId: userId,
    deviceId: userId,
    grantId: userId,
  }
  for (const [method, path, routeId] of [
    ['GET', '/auth/me/public-identity', 'auth-public-identity-read'],
    ['PUT', '/auth/me/public-identity', 'auth-public-identity-save'],
    ['GET', `/auth/families/${familyId}/membership`, 'auth-family-membership-read'],
    ['POST', `/auth/families/${familyId}/adult-invitations`, 'auth-family-adult-invitation-issue'],
    [
      'POST',
      `/auth/families/${familyId}/adult-invitations/${userId}/withdraw`,
      'auth-family-adult-invitation-withdraw',
    ],
    ['POST', '/auth/family-adult-invitations/preview', 'auth-family-adult-invitation-preview'],
    ['POST', '/auth/family-adult-invitations/accept', 'auth-family-adult-invitation-accept'],
    ['POST', `/auth/families/${familyId}/membership/leave`, 'auth-family-membership-leave'],
    ['DELETE', `/auth/families/${familyId}/adults/${userId}`, 'auth-family-adult-remove'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.authorize?.roles).toBeUndefined()
    expect(kidsMayAccess(child, path, method, userId)).toBe(false)
  }
  for (const [path, routeId] of [
    [`/auth/admin/families/${familyId}/exits/${userId}/review`, 'auth-admin-family-exit-review'],
    [
      `/auth/admin/adult-public-identities/${userId}/nickname-moderation`,
      'auth-admin-adult-nickname-moderation',
    ],
  ] as const) {
    const route = registry.resolve('POST', path, 'v1')?.route
    expect(route?.id).toBe(routeId)
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
  }
  // A consulta de apelidos do Hub é interna: não existe na borda.
  expect(
    registry.resolve('POST', '/auth/internal/adult-public-identities', 'v1')?.route.id,
  ).not.toBe('auth-internal-adult-public-identities')
})
