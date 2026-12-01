import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Pedido familiar (P1-05): só o consumer `funnel` (HMAC) chega à entrega de componentes no Members
 * (token interno injetado) e à aplicação de crédito no Payments (HMAC re-assinado, escopo do
 * próprio consumidor). Nada disso é exposto ao navegador.
 */
export function familyOrderGatewayRoutes(membersTransforms: Route['transforms']): Route[] {
  const funnelOnly: Route['auth'] = {
    required: true,
    mode: 'any',
    strategies: ['hmac'],
    allowedConsumers: ['funnel'],
  }
  return [
    ...(['fulfillments', 'profile-selections'] as const).map<Route>((path) => ({
      id: `members-commerce-${path}`,
      methods: ['POST'],
      pathPattern: `/members/internal/commerce/${path}`,
      service: 'members',
      auth: funnelOnly,
      transforms: membersTransforms,
      maxBodyBytes: 65_536,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    })),
    {
      id: 'payments-credit-balance',
      methods: ['GET'],
      pathPattern: '/payments/credit-applications/balance',
      service: 'payments',
      auth: funnelOnly,
      upstreamAuth: 'resign',
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    ...(
      [
        ['reserve', '/payments/credit-applications'],
        ['apply', '/payments/credit-applications/:id/apply'],
        ['release', '/payments/credit-applications/:id/release'],
      ] as const
    ).map<Route>(([id, pathPattern]) => ({
      id: `payments-credit-${id}`,
      methods: ['POST'],
      pathPattern,
      service: 'payments',
      auth: funnelOnly,
      upstreamAuth: 'resign',
      maxBodyBytes: 4096,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    })),
  ]
}
