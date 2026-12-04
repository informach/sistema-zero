import { ACTIVITY_MATERIAL_CONFIRM_CONSUMER } from '@sistemazero/core/activity-library'
import { TEACHING_ROLES, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Leituras de negócio (proposta de melhoria do admin, Lote 12):
 * - Payments: as contas de teste (a equipe lê, a administração marca e desmarca) e a leitura de
 *   negócio (planos, coortes, saídas, cobranças, avulso que vira assinatura);
 * - Funil: visitas e compras por origem, só para a assinatura do BFF do Admin (`admin-bff`),
 *   que confere a sessão da equipe antes de chamar.
 */
export function businessMetricsGatewayRoutes(input: {
  payments: Route['transforms']
  funnelInternalToken: string
}): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES],
    teaching = [...TEACHING_ROLES]
  const payments = (
    id: string,
    method: 'GET' | 'POST' | 'DELETE',
    path: string,
    roles: string[],
    max: number,
  ): Route => ({
    id: `payments-business-${id}`,
    methods: [method],
    pathPattern: `/payments/admin/${path}`,
    service: 'payments',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles, statuses: ['active'] },
    transforms: input.payments,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    ...(method === 'POST' ? { maxBodyBytes: 2_048 } : {}),
    ...(method !== 'GET' ? { audit: {} } : {}),
  })
  return [
    payments('exclusions-read', 'GET', 'metrics-exclusions', team, 120),
    // Só os ids (Lote 16): a leitura de aprendizagem do professor deixa as contas de teste fora.
    payments('exclusion-accounts', 'GET', 'metrics-exclusions/account-ids', teaching, 60),
    payments('exclusion-mark', 'POST', 'metrics-exclusions', admin, 30),
    payments('exclusion-unmark', 'DELETE', 'metrics-exclusions/:id', admin, 30),
    payments('stats', 'GET', 'stats/business', team, 60),
    {
      id: 'funnel-campaign-conversion',
      methods: ['POST'],
      pathPattern: '/funnel/internal/campaign-conversion',
      service: 'funnel',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: [ACTIVITY_MATERIAL_CONFIRM_CONSUMER],
      },
      maxBodyBytes: 64_000,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      transforms: [
        {
          type: 'header-inject',
          options: { headers: { 'x-internal-token': input.funnelInternalToken } },
        },
        { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
      ],
    },
  ]
}
