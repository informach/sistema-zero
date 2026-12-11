import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

/** Só transporta a sessão própria: titularidade, guarda e autenticação atual continuam no Auth. */
export function familyContinuityGatewayRoutes(transforms: Route['transforms']): Route[] {
  const definitions: readonly [string, 'GET' | 'POST' | 'PUT' | 'DELETE', string, number][] = [
    ['own', 'GET', '/own', 120],
    ['directory', 'GET', '/directory', 60],
    ['preferences', 'GET', '/profiles/:profileId/preferences', 60],
    ['study-grants', 'GET', '/profiles/:profileId/study-grants', 60],
    ['revoke-study-grant', 'DELETE', '/profiles/:profileId/study-grants/:grantId', 20],
    ['preview', 'POST', '/preview', 30],
    ['invitations', 'POST', '/invitations', 10],
    ['withdraw-invitation', 'POST', '/invitations/withdraw', 10],
    ['claim', 'POST', '/claim', 10],
    ['delegations', 'PUT', '/delegations', 20],
    ['study-code', 'POST', '/study-codes', 10],
    ['consent-review', 'POST', '/consents/review', 60],
    ['consents', 'POST', '/consents', 20],
    ['removal-read', 'GET', '/profiles/:profileId/removal', 60],
    ['removal-request', 'POST', '/profiles/:profileId/removal', 10],
    ['removal-cancel', 'POST', '/profiles/:profileId/removal/:operationId/cancel', 10],
  ]
  return definitions.map<Route>(([id, method, path, max]) => ({
    id: `auth-family-continuity-${id}`,
    methods: [method],
    pathPattern: `/auth/family-continuity${path}`,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes: 2048, audit: {} }),
  }))
}
