import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** Private age qualification is never a public route. Human decisions require current Auth authority. */
export function assuranceGatewayRoutes(transforms: Route['transforms']): Route[] {
  const entries: { id: string; method: 'GET' | 'POST'; path: string; limit: number }[] = [
    { id: 'list', method: 'GET', path: '/assurance-policies', limit: 60 },
    { id: 'draft', method: 'POST', path: '/assurance-policies', limit: 15 },
    { id: 'review', method: 'GET', path: '/assurance-policies/:policyId', limit: 60 },
    { id: 'publish', method: 'POST', path: '/assurance-policies/:policyId/publish', limit: 10 },
    { id: 'withdraw', method: 'POST', path: '/assurance-policies/:policyId/withdraw', limit: 10 },
    { id: 'assessment', method: 'POST', path: '/age-assessments', limit: 20 },
    { id: 'assessment-review', method: 'GET', path: '/age-assessments/review', limit: 60 },
    { id: 'revoke', method: 'POST', path: '/age-assessments/:assessmentId/revoke', limit: 20 },
  ]
  return entries.map((entry) => ({
    id: `auth-assurance-${entry.id}`,
    methods: [entry.method],
    pathPattern: `/auth/admin${entry.path}`,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: entry.limit, windowMs: 60_000, by: 'principal' },
    ...(entry.method === 'POST' ? { maxBodyBytes: 32 * 1024, audit: {} } : {}),
  }))
}
