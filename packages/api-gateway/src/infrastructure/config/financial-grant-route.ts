import {
  FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
  FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** Only Funnel delivers paid purchases; the Payments owner is the upstream signer. */
export function financialGrantRoute(input: {
  membersInternalToken: string
  paymentsConsumerId: string
}): Route {
  return {
    id: 'members-webhook-grant',
    methods: ['POST'],
    pathPattern: '/members/webhooks/grant',
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
    upstreamAuth: 'resign',
    transforms: [
      {
        type: 'header-inject',
        options: {
          headers: {
            ...(input.membersInternalToken
              ? { 'x-internal-token': input.membersInternalToken }
              : {}),
            [PAYMENTS_SOURCE_CONSUMER_HEADER]: input.paymentsConsumerId,
          },
        },
      },
    ],
    maxBodyBytes: FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
    timeoutMs: FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
    rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
  }
}
