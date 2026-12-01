import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

/** These are parent JWT APIs; Auth revalidates the current own SID and each child's authority. */
export function familyIdentityGatewayRoutes(transforms: Route['transforms']): Route[] {
  const route = (
    id: string,
    method: 'GET' | 'POST' | 'DELETE',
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
    route('auth-guarded-profile-list', 'GET', '/auth/parents/guarded-profiles', 120),
    route('auth-guardian-management', 'GET', '/auth/profiles/:id/guardian-management', 120),
    route(
      'auth-guardian-revoke',
      'DELETE',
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
  ]
}
