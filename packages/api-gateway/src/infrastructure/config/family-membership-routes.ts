import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

/**
 * Pertença adulta à família, apelido público e saídas (proposta Família, 1.5). Qualquer conta
 * ativa chega: o Auth relê a sessão própria do adulto (adulta do Kids ou regular), confere o
 * principal da família e o login recente. O token Kids do ALUNO não alcança nada daqui (a
 * política Kids não lista estas rotas). A consulta de apelidos do Hub é interna (Hub → Auth
 * com `x-internal-token`) e não passa pela borda.
 */
export function familyMembershipGatewayRoutes(transforms: Route['transforms']): Route[] {
  const adult = (
    id: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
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
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes: 4096 }),
  })
  const staff = (id: string, pathPattern: string): Route => ({
    id,
    methods: ['POST'],
    pathPattern,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    maxBodyBytes: 4096,
    rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    audit: {},
  })
  return [
    adult('auth-public-identity-read', 'GET', '/auth/me/public-identity', 120),
    adult('auth-public-identity-save', 'PUT', '/auth/me/public-identity', 20),
    adult('auth-family-membership-read', 'GET', '/auth/families/:familyId/membership', 120),
    adult(
      'auth-family-adult-invitation-issue',
      'POST',
      '/auth/families/:familyId/adult-invitations',
      5,
    ),
    adult(
      'auth-family-adult-invitation-withdraw',
      'POST',
      '/auth/families/:familyId/adult-invitations/:invitationId/withdraw',
      20,
    ),
    adult(
      'auth-family-adult-invitation-preview',
      'POST',
      '/auth/family-adult-invitations/preview',
      30,
    ),
    adult(
      'auth-family-adult-invitation-accept',
      'POST',
      '/auth/family-adult-invitations/accept',
      10,
    ),
    adult('auth-family-membership-leave', 'POST', '/auth/families/:familyId/membership/leave', 10),
    adult('auth-family-adult-remove', 'DELETE', '/auth/families/:familyId/adults/:userId', 10),
    staff('auth-admin-family-exit-review', '/auth/admin/families/:familyId/exits/:exitId/review'),
    staff(
      'auth-admin-adult-nickname-moderation',
      '/auth/admin/adult-public-identities/:userId/nickname-moderation',
    ),
  ]
}
