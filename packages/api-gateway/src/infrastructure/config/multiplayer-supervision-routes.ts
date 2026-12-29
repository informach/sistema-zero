import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** As ações da supervisão não levam corpo (o serviço lê no máximo 4 KiB). */
const BODY_BYTES = 4 * 1024

/**
 * As rotas de supervisão do serviço de salas. Moram fora da lista das rotas de quem joga
 * (`multiplayer-routes.ts`) porque não são da sala.
 *
 * - **O responsável (MP-47):** as salas de uma criança. Só a conta adulta ativa chega aqui, e o
 *   serviço confere a sessão regular própria e a guarda vigente da criança (pelo Members) a cada
 *   pedido. A criança nunca alcança: a `kids-access-policy` não abre `/multiplayer/*` (nem
 *   `admin`), e a do convidado só abre as rotas da sala.
 * - **O Admin (MP-48):** ler é da equipe (`TEAM_ROLES`); encerrar e decidir pedem a moderação
 *   (`TEAM_ADMIN_ROLES`) e vão para a Auditoria (`audit`, alvo = a sala ou a denúncia). Só as
 *   operações cadastradas: nenhum curinga em `/multiplayer/v1/admin/*`. O serviço confere o
 *   papel de novo.
 * - **Capacidade e custo (MP-54):** `capacity` é leitura da equipe, como o uso.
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
    ...(['rooms', 'reports', 'usage', 'capacity'] as const).map(
      (list): Route => ({
        ...base,
        id: `multiplayer-admin-${list}`,
        methods: ['GET'],
        pathPattern: `/multiplayer/v1/admin/${list}`,
        authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
        rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      }),
    ),
    {
      // MP-48 (28/12): o direito de quem abriu a sala, só leitura: o que a sala gravou ao abrir
      // (prazo, reconferência, política) e o que o Members resolve agora (fonte e prazo).
      ...base,
      id: 'multiplayer-admin-room-rights',
      methods: ['GET'],
      pathPattern: '/multiplayer/v1/admin/rooms/:roomId/rights',
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      ...base,
      id: 'multiplayer-admin-room-close',
      methods: ['POST'],
      pathPattern: '/multiplayer/v1/admin/rooms/:roomId/close',
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      ...base,
      id: 'multiplayer-admin-report-decision',
      methods: ['POST'],
      pathPattern: '/multiplayer/v1/admin/reports/:reportId/decision',
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
  ]
}
