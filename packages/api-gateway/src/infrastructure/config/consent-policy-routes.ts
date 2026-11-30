import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** Textos revisados pela gestão; nenhuma consulta interna de consentimento é publicada na borda. */
export function consentPolicyGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    { id: 'list', methods: ['GET'], path: '', limit: 60 },
    { id: 'draft', methods: ['POST'], path: '', limit: 15 },
    { id: 'inspect', methods: ['GET'], path: '/:policyId', limit: 60 },
    { id: 'publish', methods: ['POST'], path: '/:policyId/publish', limit: 10 },
    { id: 'withdraw', methods: ['POST'], path: '/:policyId/withdraw', limit: 10 },
  ].map<Route>((entry) => ({
    id: `auth-consent-policy-${entry.id}`,
    methods: entry.methods.map((method) => (method === 'GET' ? 'GET' : 'POST')),
    pathPattern: `/auth/admin/consent-policies${entry.path}`,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: entry.limit, windowMs: 60_000, by: 'principal' },
    ...(entry.methods.includes('POST') ? { maxBodyBytes: 128 * 1024, audit: {} } : {}),
  }))
}
