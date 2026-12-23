import type { GuardianRoomsService } from '../../application/supervision/guardian-rooms.service'
import { RoomRefusal } from '../../domain/room-refusal'
import { actorFromGateway, assertInternalCaller, HttpAuthError } from './identity'

const PRIVATE = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: PRIVATE })

/** As salas de uma criança, para o responsável dela (MP-47). */
const GUARDIAN_ROOMS_ROUTE = /^\/v1\/guardian\/children\/([0-9a-f-]{36})\/rooms$/i
/** Encerrar a sala dela ou tirá-la da sala de outra pessoa (MP-47). */
const GUARDIAN_ROOM_ACTION_ROUTE =
  /^\/v1\/guardian\/children\/([0-9a-f-]{36})\/rooms\/([0-9a-f-]{36})\/([A-Za-z]+)$/i

/**
 * As rotas desta API que o roteador do Colyseus repassa (somadas às de `ROOMS_HTTP_ROUTES` em
 * `infrastructure/colyseus/server.ts`). Rota nova aqui entra nesta tabela também.
 */
export const SUPERVISION_HTTP_ROUTES: readonly (readonly [string, 'GET' | 'POST'])[] =
  Object.freeze([
    // MP-47: o responsável e as salas da criança.
    ['/v1/guardian/children/:profileId/rooms', 'GET'],
    ['/v1/guardian/children/:profileId/rooms/:roomId/:action', 'POST'],
  ] as const)

export interface SupervisionApiDeps {
  internalToken: string | undefined
  /** As salas da criança para o responsável. Sem ele, as rotas recusam (indisponível). */
  guardianRooms?: Pick<GuardianRoomsService, 'view' | 'close' | 'remove'>
  onError?: (error: unknown) => void
}

/**
 * As rotas de supervisão do serviço de salas, montadas antes das outras (`createHttpApi`): o
 * responsável (MP-47). Devolve `null` quando o caminho não é delas. A identidade é só a da borda;
 * o corpo nunca diz quem pede.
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
    return null
  }
}
