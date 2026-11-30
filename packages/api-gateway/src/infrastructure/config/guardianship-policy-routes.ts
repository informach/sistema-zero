import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
export function guardianshipPolicyGatewayRoutes(transforms: Route['transforms']): Route[] {
  const entries: { id: string; method: 'GET' | 'POST'; path: string; limit: number }[] = [
    { id: 'list', method: 'GET', path: '', limit: 60 },
    { id: 'draft', method: 'POST', path: '', limit: 15 },
    { id: 'review', method: 'GET', path: '/:policyId', limit: 60 },
    { id: 'publish', method: 'POST', path: '/:policyId/publish', limit: 10 },
    { id: 'withdraw', method: 'POST', path: '/:policyId/withdraw', limit: 10 },
  ]
  return entries.map((entry) => ({
    id: `auth-guardianship-policy-${entry.id}`,
    methods: [entry.method],
    pathPattern: `/auth/admin/guardianship-policies${entry.path}`,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: entry.limit, windowMs: 60_000, by: 'principal' },
    ...(entry.method === 'POST' ? { maxBodyBytes: 32 * 1024, audit: {} } : {}),
  }))
}
