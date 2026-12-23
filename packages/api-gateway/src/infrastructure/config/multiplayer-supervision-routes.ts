import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** As ações da supervisão não levam corpo (o serviço lê no máximo 4 KiB). */
const BODY_BYTES = 4 * 1024

/**
 * As rotas de supervisão do serviço de salas (MP-47): o responsável e as salas de uma criança.
 * Moram fora da lista das rotas de quem joga (`multiplayer-routes.ts`) porque não são da sala:
 * só a conta adulta ativa chega aqui, e o serviço confere a sessão regular própria e a guarda
 * vigente da criança (pelo Members) a cada pedido. A criança nunca alcança: a `kids-access-policy`
 * não abre `/multiplayer/*`, e a do convidado só abre as rotas da sala.
 */
export function multiplayerSupervisionRoutes(token: string): Route[] {
  const base = {
    service: 'multiplayer',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: [
      { type: 'header-inject', options: { headers: { 'x-internal-token': token } } },
      { type: 'path-rewrite', options: { stripPrefix: '/multiplayer' } },
    ],
    maxBodyBytes: BODY_BYTES,
    retries: 0,
    timeoutMs: 10_000,
  } satisfies Partial<Route>
  return [
    {
      ...base,
      id: 'multiplayer-guardian-rooms',
      methods: ['GET'],
      pathPattern: '/multiplayer/v1/guardian/children/:profileId/rooms',
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      // Encerrar a sala da criança ou tirá-la da sala de outra pessoa (`:action` = close|remove;
      // outro verbo o serviço recusa).
      ...base,
      id: 'multiplayer-guardian-room-action',
      methods: ['POST'],
      pathPattern: '/multiplayer/v1/guardian/children/:profileId/rooms/:roomId/:action',
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
    },
  ]
}
