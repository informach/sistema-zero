import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** A gestão comercial usa JWT; o checkout interno aceita somente o consumer do funil. */
export function familyPricingGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    ...[
      ['source', 'GET', 'source', 60],
      ['library-source', 'POST', 'source/library', 60],
      ['library-search', 'POST', 'libraries/search', 60],
      ['prepared', 'GET', 'prepared', 60],
      ['state', 'GET', 'state', 60],
      ['activate-staging', 'POST', 'activate-staging', 3],
      ['prepare', 'POST', 'prepare', 6],
      ['revision-create', 'POST', 'revisions', 30],
      ['revision-publish', 'POST', 'revisions/:id/publish', 30],
      ['revision-withdraw', 'POST', 'revisions/:id/withdraw', 30],
      ['approval-create', 'POST', 'approvals', 30, 16384],
      ['approval-revoke', 'POST', 'approvals/:id/revoke', 30],
    ].map<Route>(([id, method, path, limit, maxBody = 4096]) => ({
      id: `catalog-family-price-${id}`,
      methods: [method === 'GET' ? 'GET' : 'POST'],
      pathPattern: `/catalog/admin/family-prices/${path}`,
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms,
      rateLimit: { max: Number(limit), windowMs: 60_000, by: 'principal' },
      ...(method === 'POST' ? { maxBodyBytes: Number(maxBody), audit: {} } : {}),
    })),
    ...[
      ['quote', 'quotes'],
      ['claim', 'quotes/:id/claim'],
      ['scope', 'quotes/:id/scope'],
    ].map<Route>(([id, path]) => ({
      id: `catalog-family-price-${id}`,
      methods: ['POST'],
      pathPattern: `/catalog/internal/family-prices/${path}`,
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      transforms,
      maxBodyBytes: 32768,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    })),
    // Bounded signed query and exact lookup; neither action creates a quote/order.
    ...['libraries', 'libraries/lookup'].map<Route>((path) => ({
      id:
        path === 'libraries'
          ? 'catalog-family-price-libraries'
          : 'catalog-family-price-library-lookup',
      methods: ['POST'],
      pathPattern: `/catalog/internal/family-prices/${path}`,
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      transforms,
      maxBodyBytes: 2048,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    })),
  ]
}
