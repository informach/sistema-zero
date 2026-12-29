import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
/** Current own-session identity for financial owners and AI administrative policy; durable exit intents remain Members-only.
 * Neither source is available to a browser JWT or another HMAC consumer. */
export function earlyExitAuthorityGatewayRoutes(
  authTransforms: Route['transforms'],
  funnelInternalToken: string,
): Route[] {
  return [
    {
      id: 'auth-early-exit-own-session',
      methods: ['POST'],
      pathPattern: '/auth/internal/own-regular-session',
      service: 'auth',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel', 'referrals', 'payments', 'ai'],
      },
      transforms: authTransforms,
      maxBodyBytes: 2048,
      rateLimit: { max: 1200, windowMs: 60000, by: 'principal' },
    },
    {
      id: 'funnel-early-exit-intent-source',
      methods: ['POST'],
      pathPattern: '/funnel/internal/family-early-exit-intents',
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: [
        {
          type: 'header-inject',
          options: { headers: { 'x-internal-token': funnelInternalToken } },
        },
        { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
      ],
      maxBodyBytes: 4096,
      rateLimit: { max: 1200, windowMs: 60000, by: 'principal' },
    },
  ]
}
