import {
  FAMILY_RENEWAL_CANCEL_PATH,
  FAMILY_RENEWAL_FACTS_PATH,
} from '@sistemazero/core/commerce/family-renewal'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
export function familyRenewalGatewayRoutes(payments: Route['transforms']): Route[] {
  const route = (id: string, pathPattern: string, maxBodyBytes: number, audit = false): Route => ({
    id,
    methods: ['POST'],
    pathPattern,
    service: 'payments',
    auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
    upstreamAuth: 'resign',
    transforms: [
      ...(payments ?? []),
      { type: 'header-inject', options: { headers: { 'x-payments-renewal-source': 'funnel' } } },
    ],
    maxBodyBytes,
    timeoutMs: audit ? 30_000 : 5000,
    rateLimit: { max: audit ? 100 : 300, windowMs: 60_000, by: 'principal' },
    ...(audit ? { audit: {} } : {}),
  })
  return [
    route('payments-family-renewal-facts', FAMILY_RENEWAL_FACTS_PATH, 8192),
    route('payments-family-renewal-cancel', FAMILY_RENEWAL_CANCEL_PATH, 2048, true),
  ]
}
