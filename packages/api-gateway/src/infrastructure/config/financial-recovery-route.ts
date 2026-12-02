import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import type { GatewayConfigInput } from './gateway-config.schema'

/** Lookup only; no browser or other service may recover the commercial buyer association. */
export function financialRecoveryRoute(input: {
  funnelInternalToken: string
  paymentsConsumerId: string
}): NonNullable<GatewayConfigInput['routes']>[number] {
  return {
    id: 'funnel-financial-source-recovery',
    methods: ['POST'],
    pathPattern: '/funnel/internal/financial-source-recovery',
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
