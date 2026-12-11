import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

export function guardianReviewGatewayRoutes(transforms: Route['transforms']): Route[] {
  const route = (
    id: string,
    method: 'GET' | 'POST',
    pathPattern: string,
    max: number,
    team = false,
  ): Route => ({
    id,
    methods: [method],
    pathPattern,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'], ...(team ? { roles: [...TEAM_ADMIN_ROLES] } : {}) },
    transforms,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    ...(method === 'POST' ? { maxBodyBytes: 8192, audit: {} } : {}),
  })
  return [
    route('auth-guardian-review-lookup', 'GET', '/auth/admin/guardian-review-lookup', 30, true),
    route('auth-guardian-review-preview', 'GET', '/auth/admin/guardian-review-preview', 30, true),
    route('auth-guardian-review-own-page', 'GET', '/auth/guardian-review-cases', 120),
    route('auth-guardian-review-dispute', 'POST', '/auth/profiles/:id/guardian-disputes', 3),
    route('auth-guardian-review-recovery', 'POST', '/auth/profiles/:id/guardian-recoveries', 3),
    route('auth-guardian-review-own', 'GET', '/auth/guardian-review-cases/:caseId', 120),
    route('auth-guardian-review-accept', 'POST', '/auth/guardian-review-cases/:caseId/accept', 10),
    route('auth-guardian-review-queue', 'GET', '/auth/admin/guardian-review-cases', 60, true),
    route('auth-guardian-review-prepare', 'POST', '/auth/admin/guardian-review-cases', 5, true),
    route(
      'auth-guardian-review-inspect',
      'GET',
      '/auth/admin/guardian-review-cases/:caseId',
      30,
      true,
    ),
    route(
      'auth-guardian-review-decide',
      'POST',
      '/auth/admin/guardian-review-cases/:caseId/decision',
      15,
      true,
    ),
  ]
}
