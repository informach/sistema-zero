import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
/** Inspeção da intenção original; a própria fonte relê SID, papel e autenticação recente. */
export function familyRenewalReviewGatewayRoutes(input: { funnelInternalToken: string }): Route[] {
  return (['renewal-reviews', 'renewal-inspect', 'renewal-retry'] as const).map<Route>(
    (action) => ({
      id: `funnel-family-${action}`,
      methods: ['POST'],
      pathPattern: `/funnel/internal/family-renewal-reviews/${action}`,
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: {
        roles: [...(action === 'renewal-retry' ? TEAM_ADMIN_ROLES : TEAM_ROLES)],
        statuses: ['active'],
      },
      transforms: [
        {
          type: 'header-inject',
          options: { headers: { 'x-internal-token': input.funnelInternalToken } },
        },
        { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
      ],
      maxBodyBytes: 2048,
      rateLimit: { max: action === 'renewal-reviews' ? 120 : 30, windowMs: 60000, by: 'principal' },
      ...(action === 'renewal-reviews' ? {} : { audit: {} }),
      timeoutMs: 5000,
    }),
  )
}
