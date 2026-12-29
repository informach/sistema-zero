import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Criança extra em conferência pela equipe (proposta Família, extra acompanhando a mensalidade):
 * Admin (JWT da equipe) → funil, com o token interno injetado e a identidade confiável. A equipe
 * lê (`rider-reviews`); só a administração confere de novo ou encerra (`rider-review-retry`,
 * `rider-review-end`), com auditoria. O funil confere a mesma régua de novo e recusa sessão de
 * suporte e acesso assistido.
 */
export function familyRiderReviewGatewayRoutes(input: { funnelInternalToken: string }): Route[] {
  const transforms: Route['transforms'] = [
    {
      type: 'header-inject',
      options: { headers: { 'x-internal-token': input.funnelInternalToken } },
    },
    { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
  ]
  return [
    {
      id: 'funnel-family-rider-reviews-read',
      methods: ['POST'],
      pathPattern: '/funnel/internal/family-rider-reviews/rider-reviews',
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    ...(['rider-review-retry', 'rider-review-end'] as const).map<Route>((action) => ({
      id: `funnel-family-${action}`,
      methods: ['POST'],
      pathPattern: `/funnel/internal/family-rider-reviews/${action}`,
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms,
      maxBodyBytes: 2048,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
      // Conferir de novo chama o Payments (que pode ler a Efí) dentro da ação.
      timeoutMs: 35_000,
    })),
  ]
}
