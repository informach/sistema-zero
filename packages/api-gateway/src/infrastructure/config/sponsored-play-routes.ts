import {
  GUEST_SELF_PATH,
  GUEST_SESSION_EXCHANGE_PATH,
  SPONSORED_GUESTS_PATH,
} from '@sistemazero/core/family-identity/sponsored-play'
import { TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

/**
 * Convidados gratuitos do Multiplayer (Etapa 5.4, purpose `sponsored-play`).
 * - O responsável (JWT de conta ativa; o Auth exige a sessão regular própria e a conta adulta):
 *   listar, criar, apagar e gerar o código de entrada, com trilha nas escritas.
 * - A troca do código pela sessão de convidado: pública, limitada por IP aqui e no Auth.
 * - O próprio perfil do convidado: JWT (a `jwt.strategy` só deixa o token `guest` chegar aos
 *   caminhos de `guestMayAccess` e confere a sessão no Auth a cada pedido).
 * A validação da sessão de convidado não tem rota na borda: a própria borda chama o Auth.
 */
export function sponsoredPlayGatewayRoutes(transforms: Route['transforms']): Route[] {
  const sponsor = (
    id: string,
    method: 'GET' | 'POST' | 'DELETE',
    pathPattern: string,
    max: number,
  ): Route => ({
    id,
    methods: [method],
    pathPattern,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    // Revisão da 5.4: criar convidado e gerar código seguem a trava da construção do Multiplayer
    // (só a equipe, como as rotas `/multiplayer/*`); a trava sai junto com a delas.
    authorize: { statuses: ['active'], roles: [...TEAM_ROLES] },
    transforms,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes: 1024, audit: {} }),
  })
  return [
    sponsor('auth-family-guests-list', 'GET', SPONSORED_GUESTS_PATH, 120),
    sponsor('auth-family-guest-create', 'POST', SPONSORED_GUESTS_PATH, 10),
    sponsor('auth-family-guest-delete', 'DELETE', `${SPONSORED_GUESTS_PATH}/:guestId`, 20),
    sponsor('auth-family-guest-code', 'POST', `${SPONSORED_GUESTS_PATH}/:guestId/code`, 10),
    {
      // O código vai no CORPO (o `gateway.access` grava o caminho). 256 bits: o limite só corta
      // o abuso.
      id: 'auth-guest-session-exchange',
      methods: ['POST'],
      pathPattern: GUEST_SESSION_EXCHANGE_PATH,
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: 1024,
      rateLimit: { max: 10, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-guest-me',
      methods: ['GET'],
      pathPattern: GUEST_SELF_PATH,
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      upstreamAuth: 'passthrough',
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
  ]
}
