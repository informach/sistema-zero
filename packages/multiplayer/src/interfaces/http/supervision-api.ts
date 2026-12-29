import {
  AdminReportDecisionInputSchema,
  AdminReportsQuerySchema,
  AdminRoomCloseInputSchema,
  AdminRoomsQuerySchema,
  AdminUsageQuerySchema,
} from '@sistemazero/core/multiplayer/admin-rooms'
import type { AdminRoomsService } from '../../application/admin/admin-rooms.service'
import type { CapacityReportService } from '../../application/operations/capacity-report.service'
import type { GuardianRoomsService } from '../../application/supervision/guardian-rooms.service'
import { RoomRefusal } from '../../domain/room-refusal'
import { readBody } from './api'
import { actorFromGateway, assertInternalCaller, HttpAuthError } from './identity'

const PRIVATE = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: PRIVATE })

/** As salas de uma criança, para o responsável dela (MP-47). */
const GUARDIAN_ROOMS_ROUTE = /^\/v1\/guardian\/children\/([0-9a-f-]{36})\/rooms$/i
/** Encerrar a sala dela ou tirá-la da sala de outra pessoa (MP-47). */
const GUARDIAN_ROOM_ACTION_ROUTE =
  /^\/v1\/guardian\/children\/([0-9a-f-]{36})\/rooms\/([0-9a-f-]{36})\/([A-Za-z]+)$/i
/** O Admin (MP-48): as listas e o uso por GET; encerrar e decidir por POST, com motivo. */
const ADMIN_ROOM_CLOSE_ROUTE = /^\/v1\/admin\/rooms\/([0-9a-f-]{36})\/close$/i
const ADMIN_REPORT_DECISION_ROUTE = /^\/v1\/admin\/reports\/([0-9a-f-]{36})\/decision$/i
/** MP-48 (28/12): o direito de quem abriu a sala, só leitura. */
const ADMIN_ROOM_RIGHTS_ROUTE = /^\/v1\/admin\/rooms\/([0-9a-f-]{36})\/rights$/i
/** As consultas que as listas aceitam; qualquer outra chave é recusada. */
const ROOMS_QUERY_KEYS = new Set([
  'status',
  'state',
  'engine',
  'origin',
  'code',
  'title',
  'people',
  'cursor',
  'limit',
])
const REPORTS_QUERY_KEYS = new Set([
  'status',
  'reason',
  'code',
  'title',
  'people',
  'cursor',
  'limit',
])
const USAGE_QUERY_KEYS = new Set(['excludeAccountIds'])

/**
 * As rotas desta API que o roteador do Colyseus repassa (somadas às de `ROOMS_HTTP_ROUTES` em
 * `infrastructure/colyseus/server.ts`). Rota nova aqui entra nesta tabela também.
 */
export const SUPERVISION_HTTP_ROUTES: readonly (readonly [string, 'GET' | 'POST'])[] =
  Object.freeze([
    // MP-47: o responsável e as salas da criança.
    ['/v1/guardian/children/:profileId/rooms', 'GET'],
    ['/v1/guardian/children/:profileId/rooms/:roomId/:action', 'POST'],
    // MP-48: o Admin › Conteúdo › Multiplayer.
    ['/v1/admin/rooms', 'GET'],
    ['/v1/admin/rooms/:roomId/close', 'POST'],
    // MP-48 (28/12): o direito de quem abriu, só leitura.
    ['/v1/admin/rooms/:roomId/rights', 'GET'],
    ['/v1/admin/reports', 'GET'],
    ['/v1/admin/reports/:reportId/decision', 'POST'],
    ['/v1/admin/usage', 'GET'],
    // MP-54: a capacidade global e o custo medido.
    ['/v1/admin/capacity', 'GET'],
  ] as const)

/** As chaves de busca conhecidas, cada uma uma vez só; outra chave é recusada. */
function queryOf(url: URL, keys: ReadonlySet<string>): Record<string, string> {
  const raw: Record<string, string> = {}
  for (const [key, value] of url.searchParams) {
    if (!keys.has(key) || key in raw) throw new RoomRefusal('RULES_INVALID')
    raw[key] = value
  }
  return raw
}

export interface SupervisionApiDeps {
  internalToken: string | undefined
  /** As salas da criança para o responsável. Sem ele, as rotas recusam (indisponível). */
  guardianRooms?: Pick<GuardianRoomsService, 'view' | 'close' | 'remove'>
  /** O Admin de Multiplayer. Sem ele, as rotas recusam (indisponível). */
  adminRooms?: Pick<
    AdminRoomsService,
    'listRooms' | 'closeRoom' | 'listReports' | 'decideReport' | 'usage' | 'roomRights'
  >
  /** MP-54: a capacidade e o custo. Sem ele, a rota recusa (indisponível). */
  capacity?: Pick<CapacityReportService, 'report'>
  /** Só testes: o prazo da leitura do corpo. */
  bodyDeadlineMs?: number
  onError?: (error: unknown) => void
}

/**
 * As rotas de supervisão do serviço de salas, montadas antes das outras (`createHttpApi`): o
 * responsável (MP-47) e o Admin (MP-48). Devolve `null` quando o caminho não é delas. A identidade
 * é só a da borda; o corpo nunca diz quem pede (no Admin, só o motivo e a decisão).
 */
export function createSupervisionApi(deps: SupervisionApiDeps) {
  async function guarded(request: Request, work: () => Promise<Response>): Promise<Response> {
    try {
      assertInternalCaller(request.headers, deps.internalToken)
      return await work()
    } catch (error) {
      if (error instanceof RoomRefusal)
        return json(error.httpStatus, { error: { code: error.code } })
      if (error instanceof HttpAuthError)
        return json(error.status, {
          error: { code: error.status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN' },
        })
      deps.onError?.(error)
      return json(503, { error: { code: 'SERVICE_UNAVAILABLE' } })
    }
  }

  /** O Admin (MP-48): cada operação com o seu método e a sua entrada; o resto, 404. */
  async function adminRoute(request: Request, url: URL): Promise<Response> {
    const path = url.pathname
    const close = ADMIN_ROOM_CLOSE_ROUTE.exec(path)
    const decision = ADMIN_REPORT_DECISION_ROUTE.exec(path)
    const rights = ADMIN_ROOM_RIGHTS_ROUTE.exec(path)
    const list =
      path === '/v1/admin/rooms' ? 'rooms' : path === '/v1/admin/reports' ? 'reports' : null
    const usage = path === '/v1/admin/usage'
    const capacity = path === '/v1/admin/capacity'
    if (!close && !decision && !rights && !list && !usage && !capacity)
      return json(404, { error: { code: 'NOT_FOUND' } })
    const method = close || decision ? 'POST' : 'GET'
    if (request.method !== method) return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    return guarded(request, async () => {
      const actor = actorFromGateway(request.headers)
      if (capacity) {
        // Sem consulta: qualquer chave é recusada (nada filtra a capacidade física).
        if ([...url.searchParams.keys()].length) throw new RoomRefusal('RULES_INVALID')
        if (!deps.capacity) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        return json(200, await deps.capacity.report(actor))
      }
      const service = deps.adminRooms
      if (!service) throw new RoomRefusal('SERVICE_UNAVAILABLE')
      if (rights) {
        // Sem consulta: o direito é da sala inteira.
        if ([...url.searchParams.keys()].length) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.roomRights(actor, rights[1] as string))
      }
      if (usage) {
        const query = AdminUsageQuerySchema.safeParse(queryOf(url, USAGE_QUERY_KEYS))
        if (!query.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.usage(actor, query.data))
      }
      if (list) {
        const raw = queryOf(url, list === 'rooms' ? ROOMS_QUERY_KEYS : REPORTS_QUERY_KEYS)
        if (list === 'rooms') {
          const query = AdminRoomsQuerySchema.safeParse(raw)
          if (!query.success) throw new RoomRefusal('RULES_INVALID')
          return json(200, await service.listRooms(actor, query.data))
        }
        const query = AdminReportsQuerySchema.safeParse(raw)
        if (!query.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.listReports(actor, query.data))
      }
      const body = await readBody(request, undefined, deps.bodyDeadlineMs)
      if (close) {
        const input = AdminRoomCloseInputSchema.safeParse(body)
        if (!input.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.closeRoom(actor, close[1] as string, input.data.reason))
      }
      const input = AdminReportDecisionInputSchema.safeParse(body)
      if (!input.success || !decision) throw new RoomRefusal('RULES_INVALID')
      return json(200, await service.decideReport(actor, decision[1] as string, input.data))
    })
  }

  return async function handle(request: Request): Promise<Response | null> {
    const url = new URL(request.url)
    const list = GUARDIAN_ROOMS_ROUTE.exec(url.pathname)
    if (list) {
      if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
      return guarded(request, async () => {
        const actor = actorFromGateway(request.headers)
        const service = deps.guardianRooms
        if (!service) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        return json(200, await service.view(actor, list[1] as string))
      })
    }
    const action = GUARDIAN_ROOM_ACTION_ROUTE.exec(url.pathname)
    if (action) {
      const [, profileId, roomId, verb] = action as unknown as [string, string, string, string]
      // Só os dois verbos exatos: qualquer outra grafia não faz nada.
      if (verb !== 'close' && verb !== 'remove') return json(404, { error: { code: 'NOT_FOUND' } })
      if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
      return guarded(request, async () => {
        const actor = actorFromGateway(request.headers)
        const service = deps.guardianRooms
        if (!service) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        return json(
          200,
          verb === 'close'
            ? await service.close(actor, profileId, roomId)
            : await service.remove(actor, profileId, roomId),
        )
      })
    }
    if (url.pathname.startsWith('/v1/admin/')) return adminRoute(request, url)
    return null
  }
}
