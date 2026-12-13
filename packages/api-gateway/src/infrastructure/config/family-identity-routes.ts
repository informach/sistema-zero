import { SUPERADMIN_ONLY } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

/** These are parent JWT APIs; Auth revalidates the current own SID and each child's authority. */
export function familyIdentityGatewayRoutes(transforms: Route['transforms']): Route[] {
  const route = (
    id: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    pathPattern: string,
    max: number,
  ): Route => ({
    id,
    methods: [method],
    pathPattern,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes: 8192 }),
  })
  return [
    route('auth-family-list', 'GET', '/auth/families', 120),
    route('auth-family-create', 'POST', '/auth/families', 10),
    route('auth-family-initial-prepare', 'POST', '/auth/families/initial', 10),
    route('auth-guarded-profile-list', 'GET', '/auth/parents/guarded-profiles', 120),
    route('auth-parent-learner-directory', 'GET', '/auth/parents/learners', 120),
    route('auth-parent-learner-directory-read', 'GET', '/auth/parents/learners/:id', 120),
    route('auth-guardian-management', 'GET', '/auth/profiles/:id/guardian-management', 120),
    route('auth-guardian-governance', 'GET', '/auth/profiles/:id/guardian-governance', 120),
    route('auth-guardian-removal-request', 'POST', '/auth/profiles/:id/guardian-removals', 10),
    route(
      'auth-guardian-permissions-request',
      'POST',
      '/auth/profiles/:id/guardian-permission-changes',
      10,
    ),
    route('auth-guardian-removal-respond', 'POST', '/auth/guardian-removals/:changeId/respond', 30),
    route(
      'auth-guardian-removal-withdraw',
      'POST',
      '/auth/guardian-removals/:changeId/withdraw',
      30,
    ),
    route('auth-guardian-self-leave', 'POST', '/auth/profiles/:id/guardianship/leave', 10),
    route(
      'auth-guardian-revoke',
      'DELETE',
      '/auth/profiles/:profileId/guardians/:guardianUserId',
      30,
    ),
    // Compatibilidade de transporte: Auth recusa este escritor unilateral sem alterar o vínculo.
    route(
      'auth-guardian-permissions-update',
      'PATCH',
      '/auth/profiles/:profileId/guardians/:guardianUserId',
      30,
    ),
    route('auth-guardian-invitation-issue', 'POST', '/auth/profile-guardian-invitations', 10),
    route(
      'auth-guardian-invitation-withdraw',
      'POST',
      '/auth/profile-guardian-invitations/:invitationId/withdraw',
      30,
    ),
    route(
      'auth-guardian-invitation-preview',
      'POST',
      '/auth/profile-guardian-invitations/preview',
      60,
    ),
    route(
      'auth-guardian-invitation-accept',
      'POST',
      '/auth/profile-guardian-invitations/accept',
      10,
    ),
    // P1-02: criação por fonte e acompanhamento da admissão (Auth decide guarda/gestão).
    route('auth-profile-creation-terms', 'GET', '/auth/parents/profile-creation-terms', 60),
    route('auth-profile-creation-families', 'GET', '/auth/parents/profile-creation-families', 60),
    route('auth-profile-request-list', 'GET', '/auth/parents/profile-requests', 60),
    route(
      'auth-profile-request-read',
      'GET',
      '/auth/parents/profile-requests/:kind/:requestId',
      120,
    ),
    route(
      'auth-profile-request-close',
      'POST',
      '/auth/parents/profile-requests/:kind/:requestId/close-if-uncommitted',
      20,
    ),
    route(
      'auth-profile-request-acknowledge',
      'POST',
      '/auth/parents/profile-requests/:kind/:requestId/acknowledgement',
      60,
    ),
    route('auth-family-profile-create', 'POST', '/auth/families/:familyId/profiles', 10),
    route('auth-profile-admission-read', 'GET', '/auth/profiles/:profileId/admission', 120),
    route(
      'auth-profile-admission-change',
      'POST',
      '/auth/profiles/:profileId/admission/changes',
      20,
    ),
    // P1-02/A7: consentimentos e cadastro canônico (o Auth confere guarda, SID e login recente).
    route('auth-profile-consent-review', 'GET', '/auth/profiles/:profileId/consents/review', 120),
    // Realizador (12/12/2026): o que mudou de versão depois que a pessoa permitiu.
    route('auth-profile-consent-changes', 'GET', '/auth/profiles/:profileId/consents/changes', 120),
    route('auth-profile-consent-record', 'POST', '/auth/profiles/:profileId/consents', 20),
    route('auth-parent-profile-details-read', 'GET', '/auth/parents/profiles/:id/details', 120),
    route('auth-parent-profile-details-edit', 'PATCH', '/auth/parents/profiles/:id/details', 20),
    route(
      'auth-parent-age-declaration-review',
      'GET',
      '/auth/parents/profiles/:id/age-declaration',
      60,
    ),
    route(
      'auth-parent-age-declaration-record',
      'POST',
      '/auth/parents/profiles/:id/age-declaration',
      10,
    ),
    // Exclusão definitiva do perfil da criança (06/12/2026): o Auth confere o principal, o SID e
    // o login recente; o pedido e o cancelamento têm teto baixo.
    route('auth-learner-removal-list', 'GET', '/auth/parents/removals', 60),
    route('auth-learner-removal-read', 'GET', '/auth/parents/profiles/:id/removal', 60),
    route('auth-learner-removal-request', 'POST', '/auth/parents/profiles/:id/removal', 5),
    route(
      'auth-learner-removal-cancel',
      'POST',
      '/auth/parents/profiles/:id/removal/:operationId/cancel',
      10,
    ),
  ]
}

/**
 * P1-02/A6: remoção adulta V2 no painel. Só superadmin com sessão regular (o Gateway injeta o
 * `sid`); o Auth repete papel, sessão e janela. Escritas são auditadas.
 */
export function adultRemovalAdminGatewayRoutes(transforms: Route['transforms']): Route[] {
  const route = (id: string, method: 'GET' | 'POST', pathPattern: string, max: number): Route => ({
    id,
    methods: [method],
    pathPattern,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes: 8192, audit: {} }),
  })
  return [
    route('auth-admin-adult-removal-preflight', 'POST', '/auth/admin/adult-removal/preflight', 30),
    route(
      'auth-admin-adult-removal-recovery',
      'GET',
      '/auth/admin/adult-removal/targets/:id/recovery',
      60,
    ),
    route('auth-admin-adult-removal-case-capture', 'POST', '/auth/admin/adult-removal/cases', 10),
    route('auth-admin-adult-removal-case-read', 'GET', '/auth/admin/adult-removal/cases/:id', 60),
    route(
      'auth-admin-adult-removal-case-cancel',
      'POST',
      '/auth/admin/adult-removal/cases/:id/cancel',
      10,
    ),
    route('auth-admin-adult-removal-confirm', 'POST', '/auth/admin/adult-removal/operations', 10),
    route(
      'auth-admin-adult-removal-operation-read',
      'GET',
      '/auth/admin/adult-removal/operations/:id',
      60,
    ),
  ]
}
