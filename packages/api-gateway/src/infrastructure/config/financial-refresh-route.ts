import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** Members cannot use the Payments credential directly. Funnel verifies its bound purchase first. */
export function financialRefreshRoute(input: {
  funnelInternalToken: string
  paymentsConsumerId: string
}): Route {
  return {
    id: 'funnel-financial-source-refresh',
    methods: ['POST'],
    pathPattern: '/funnel/internal/financial-source-refresh',
    service: 'funnel',
    auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
    transforms: [
      {
        type: 'header-inject',
        options: {
          headers: {
            'x-internal-token': input.funnelInternalToken,
            [PAYMENTS_SOURCE_CONSUMER_HEADER]: input.paymentsConsumerId,
          },
        },
      },
      { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
    ],
    timeoutMs: 12_000,
    maxBodyBytes: 4096,
    rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
  }
}
