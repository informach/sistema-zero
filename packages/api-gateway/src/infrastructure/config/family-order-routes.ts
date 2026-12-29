import { z } from 'zod'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Pedido familiar (P1-05): só o consumer `funnel` (HMAC) chega à entrega de componentes no Members
 * (credencial exclusiva injetada) e à aplicação de crédito no Payments (HMAC re-assinado, escopo do
 * próprio consumidor). Nada disso é exposto ao navegador. `subscription-ends`: assinatura da base
 * encerrada a pedido, o acesso volta a terminar no fim pago (proposta Família). `license-early-ends`:
 * saída antecipada do plano de 12 meses ou de uma extra anual (devolução por componente), cuja parte
 * não usada volta por `payments-partial-refunds` (Pix, uma devolução por componente).
 * `purchase-refunds`: estorno total, revoga só o que o pagamento estornado concedeu (decisão 5).
 * `standalone-courses`:
 * cursos avulsos dos adultos da família, origem do crédito do curso.
 */
export function familyOrderGatewayRoutes(
  input: { deliveryToken?: string; membersInternalToken?: string } = {},
): Route[] {
  const parsed = z
    .string()
    .min(32)
    .regex(/^[!-~]+$/)
    .optional()
    .safeParse(input.deliveryToken)
  if (!parsed.success || (parsed.data && parsed.data === input.membersInternalToken))
    throw new Error(
      'Credencial comercial inválida: exige segredo exclusivo com ao menos 32 caracteres.',
    )
  const deliveryTransforms: Route['transforms'] = parsed.data
    ? [{ type: 'header-inject', options: { headers: { 'x-internal-token': parsed.data } } }]
    : []
  const funnelOnly: Route['auth'] = {
    required: true,
    mode: 'any',
    strategies: ['hmac'],
    allowedConsumers: ['funnel'],
  }
  return [
    ...(
      [
        'fulfillments',
        'profile-selections',
        'coverage',
        'subscription-ends',
        // Estorno total do pagamento que financiou uma entrega (decisão 5, 24/12/2026).
        'purchase-refunds',
        'license-early-ends',
        'standalone-courses',
        // Ingresso de oficina oficial (proposta Família, Etapa 4): a cotação reserva a vaga.
        'workshop-holds',
        'workshop-holds/:id/release',
        // A turma exclusiva: a cotação reserva a turma inteira; a compra abandonada a desfaz.
        'workshop-groups',
        'workshop-groups/:cohortId/release',
        // A desistência da turma exclusiva no prazo (CDC, art. 49), antes da devolução.
        'workshop-groups/:cohortId/withdraw',
        // As compras das turmas canceladas por não formar (técnica 08, seção 11), para devolver.
        'workshop-cancellations',
      ] as const
    ).map<Route>((path) => ({
      id: `members-commerce-${path.replace(/\/:\w+\//, '-')}`,
      methods: ['POST'],
      pathPattern: `/members/internal/commerce/${path}`,
      service: 'members',
      auth: funnelOnly,
      transforms: deliveryTransforms,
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
    // Proposta Família: crédito do curso avulso, reservado no próprio pagamento do curso.
    ...(
      [
        ['sources', '/payments/course-credits/sources'],
        ['reserve', '/payments/course-credits'],
        ['start', '/payments/course-credits/:id/start'],
        ['apply', '/payments/course-credits/:id/apply'],
        ['release', '/payments/course-credits/:id/release'],
      ] as const
    ).map<Route>(([id, pathPattern]) => ({
      id: `payments-course-credit-${id}`,
      methods: ['POST'],
      pathPattern,
      service: 'payments',
      auth: funnelOnly,
      upstreamAuth: 'resign',
      maxBodyBytes: 8192,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    })),
    {
      id: 'payments-partial-refunds',
      methods: ['POST'],
      pathPattern: '/payments/partial-refunds',
      service: 'payments',
      auth: funnelOnly,
      upstreamAuth: 'resign',
      maxBodyBytes: 4096,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Proposta Família: a extra entra na mensalidade da base e sai dela (valor das próximas cobranças).
    {
      id: 'payments-subscription-recurring-amount',
      methods: ['POST'],
      pathPattern: '/payments/subscriptions/:id/recurring-amount',
      service: 'payments',
      auth: funnelOnly,
      upstreamAuth: 'resign',
      // Lê a assinatura na Efí, troca os itens e lê de novo: folga para a Efí fria.
      timeoutMs: 35_000,
      maxBodyBytes: 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-subscription-recurring-amount-receipt',
      methods: ['POST'],
      pathPattern: '/payments/subscriptions/:id/recurring-amount/receipt',
      service: 'payments',
      auth: funnelOnly,
      upstreamAuth: 'resign',
      timeoutMs: 2000,
      maxBodyBytes: 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
  ]
}
