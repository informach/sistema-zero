import {
  FAMILY_PAUSE_BODY_LIMIT,
  FAMILY_PAUSE_FUNDING_PATH,
  FAMILY_PAUSE_RETURN_PATH,
} from '@sistemazero/core/family-commerce/pause-return'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
export const FAMILY_PAUSE_RETURN_ROUTE_ID = 'funnel-family-pause-return'
/** Leituras S2S de finalidade própria; nenhuma identidade humana é substituída pelo consumer. */
export function familyPauseGatewayRoutes(input: {
  funnelInternalToken: string
  payments: Route['transforms']
}): Route[] {
  return [
    {
      id: FAMILY_PAUSE_RETURN_ROUTE_ID,
      methods: ['POST'],
      pathPattern: FAMILY_PAUSE_RETURN_PATH,
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['payments'] },
      transforms: [
        {
          type: 'header-inject',
          options: {
            headers: {
              'x-internal-token': input.funnelInternalToken,
              'x-funnel-internal-consumer': 'payments',
            },
          },
        },
        { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
      ],
      maxBodyBytes: 4096,
      rateLimit: { max: 300, windowMs: 60000, by: 'principal' },
    },
    {
      id: 'payments-family-pause-funding',
      methods: ['POST'],
      pathPattern: FAMILY_PAUSE_FUNDING_PATH,
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      upstreamAuth: 'resign',
      transforms: [
        ...(input.payments ?? []),
        { type: 'header-inject', options: { headers: { 'x-payments-funding-source': 'funnel' } } },
      ],
      maxBodyBytes: FAMILY_PAUSE_BODY_LIMIT,
      rateLimit: { max: 300, windowMs: 60000, by: 'principal' },
    },
  ]
}
