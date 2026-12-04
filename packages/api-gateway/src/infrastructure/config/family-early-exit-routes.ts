import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Saída antecipada do plano de 12 meses pela equipe (proposta Família, devolução por componente):
 * Admin (JWT da equipe) → funil, com o token interno injetado e a identidade confiável. A equipe
 * lê (`early-exits`); só a administração encerra e devolve (`early-exit`, `early-exit-resume`),
 * com auditoria. O funil confere a mesma régua de novo e recusa sessão de suporte.
 */
export function familyEarlyExitGatewayRoutes(input: { funnelInternalToken: string }): Route[] {
  const transforms: Route['transforms'] = [
    {
      type: 'header-inject',
      options: { headers: { 'x-internal-token': input.funnelInternalToken } },
    },
    { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
  ]
  return [
    {
      id: 'funnel-family-early-exits-read',
      methods: ['POST'],
      pathPattern: '/funnel/internal/family-early-exits/early-exits',
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    ...(['early-exit', 'early-exit-resume'] as const).map<Route>((action) => ({
      id: `funnel-family-${action}`,
      methods: ['POST'],
      pathPattern: `/funnel/internal/family-early-exits/${action}`,
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms,
      maxBodyBytes: 2048,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
      // Encerrar no Members e pedir as devoluções no Payments passa dos 15 s de sempre.
      timeoutMs: 45_000,
    })),
  ]
}
