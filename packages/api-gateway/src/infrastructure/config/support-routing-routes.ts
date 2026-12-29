import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

const JWT: Route['auth'] = { required: true, mode: 'any', strategies: ['jwt'] }
const HELP_BODY_BYTES = 48 * 1024

/**
 * Ajuda, recados e roteamento (P1-14).
 * - Criança: "Preciso de ajuda" e os próprios pedidos guardados. O Members exige a sessão de estudo
 *   atestada pelo Auth e decide o destino; o corpo nunca escolhe dono, perfil ou família.
 * - Responsável: lê os recados do filho e os pedidos guardados, só com `communicate` no Auth.
 * - Equipe: rota e histórico do recado já entram no curinga dos recados; o resumo da fila só traz
 *   contagens.
 */
export function supportRoutingGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    {
      id: 'members-help-requests-read',
      methods: ['GET'],
      pathPattern: '/members/help-requests',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-help-requests-create',
      methods: ['POST'],
      pathPattern: '/members/help-requests',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: HELP_BODY_BYTES,
    },
    {
      id: 'members-help-requests-change',
      methods: ['POST'],
      pathPattern: '/members/help-requests/:requestId/:action',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1_024,
    },
    {
      id: 'members-parents-child-conversations',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/conversations',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-parents-child-conversation',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/conversations/:conversationId',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // Mesa da família, lote 6: o responsável cancela o pedido já entregue à equipe.
      id: 'members-parents-child-conversation-withdraw',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/conversations/:conversationId/withdraw',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1_024,
      audit: {},
    },
    {
      id: 'members-parents-child-help-requests',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/help-requests',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-parents-child-help-request-cancel',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/help-requests/:requestId/cancel',
      service: 'members',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1_024,
      audit: {},
    },
    {
      id: 'members-admin-help-routing-summary',
      methods: ['GET'],
      pathPattern: '/members/admin/help-routing/summary',
      service: 'members',
      auth: JWT,
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
  ]
}

/**
 * Canais próprios do Atendimento (P1-14).
 * - Criança: relato protegido, só pela sessão de estudo (a política kids libera este POST exato);
 *   recibo apenas, sem leitura posterior.
 * - Afastar alguém de um caso protegido é da administração e fica auditado (a rota explícita
 *   vence o curinga `helpdesk-write` da equipe).
 */
export function supportChannelsHelpdeskRoutes(transforms: Route['transforms']): Route[] {
  return [
    {
      id: 'helpdesk-learner-protected-report',
      methods: ['POST'],
      pathPattern: '/helpdesk/learner/protected-reports',
      service: 'helpdesk',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 5, windowMs: 10 * 60_000, by: 'principal' },
      maxBodyBytes: 16 * 1024,
    },
    {
      id: 'helpdesk-hub-protected-report',
      methods: ['POST'],
      pathPattern: '/helpdesk/protected-hub-reports',
      service: 'helpdesk',
      auth: JWT,
      authorize: { statuses: ['active'] },
      transforms,
      rateLimit: { max: 5, windowMs: 10 * 60_000, by: 'principal' },
      maxBodyBytes: 16 * 1024,
    },
    {
      id: 'helpdesk-ticket-exclusions',
      methods: ['POST'],
      pathPattern: '/helpdesk/tickets/:id/exclusions',
      service: 'helpdesk',
      auth: JWT,
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1_024,
      audit: {},
    },
  ]
}
