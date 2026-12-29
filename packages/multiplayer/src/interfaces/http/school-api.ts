import {
  SCHOOL_ROOMS_INTERNAL_PREFIX,
  SCHOOL_ROOMS_TOKEN_HEADER,
  SchoolClassSwitchOffInputSchema,
  SchoolRoomCloseInputSchema,
  SchoolRoomRemoveInputSchema,
  SchoolRoomsQuerySchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { safeEqual } from '@sistemazero/core/security'
import type { InvitationService } from '../../application/invitations/invitation.service'
import type { SchoolRoomsService } from '../../application/school/school-rooms.service'
import { RoomRefusal } from '../../domain/room-refusal'
import { readBody } from './api'
import { actorFromGateway, assertInternalCaller, HttpAuthError } from './identity'

const PRIVATE = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: PRIVATE })

/** O aluno: as salas da turma, pedir para entrar e como a sala acabou para ele. */
const CLASS_ROOMS_ROUTE = '/v1/school/class-rooms'
const ROOM_REQUEST_ROUTE = /^\/v1\/school\/rooms\/([0-9a-f-]{36})\/requests$/i
const ROOM_OUTCOME_ROUTE = /^\/v1\/school\/rooms\/([0-9a-f-]{36})\/outcome$/i
/** A equipe da escola, só pelo serviço das escolas (token do par). */
const QUERY_ROUTE = `${SCHOOL_ROOMS_INTERNAL_PREFIX}/rooms/query`
const CLOSE_ROUTE = /^\/internal\/v1\/school\/rooms\/([0-9a-f-]{36})\/close$/i
const REMOVE_ROUTE = /^\/internal\/v1\/school\/rooms\/([0-9a-f-]{36})\/remove$/i
const SWITCH_OFF_ROUTE = `${SCHOOL_ROOMS_INTERNAL_PREFIX}/classes/switch-off`

/**
 * As rotas desta API que o roteador do Colyseus repassa (somadas em `SERVED_HTTP_ROUTES`). Rota nova
 * aqui entra nesta tabela também.
 */
export const SCHOOL_HTTP_ROUTES: readonly (readonly [string, 'GET' | 'POST'])[] = Object.freeze([
  [CLASS_ROOMS_ROUTE, 'GET'],
  ['/v1/school/rooms/:roomId/requests', 'POST'],
  ['/v1/school/rooms/:roomId/outcome', 'GET'],
  [QUERY_ROUTE, 'POST'],
  [`${SCHOOL_ROOMS_INTERNAL_PREFIX}/rooms/:roomId/close`, 'POST'],
  [`${SCHOOL_ROOMS_INTERNAL_PREFIX}/rooms/:roomId/remove`, 'POST'],
  [SWITCH_OFF_ROUTE, 'POST'],
] as const)

export interface SchoolApiDeps {
  internalToken: string | undefined
  /** O token do par com o serviço das escolas (`MP_SCHOOL_TOKEN`); sem ele, a equipe não chega. */
  schoolToken: string | undefined
  /** Sem ele (sem o serviço das escolas configurado), as rotas recusam (indisponível). */
  school?: Pick<
    SchoolRoomsService,
    'classRooms' | 'outcome' | 'query' | 'close' | 'remove' | 'switchOff'
  >
  invitations?: Pick<InvitationService, 'requestInClass'>
  /** Só testes: o prazo da leitura do corpo. */
  bodyDeadlineMs?: number
  onError?: (error: unknown) => void
}

/**
 * Multiplayer na escola (23/12/2026): as rotas da sala da turma, montadas antes das outras. Devolve
 * `null` quando o caminho não é delas.
 *
 * - O aluno chega pela borda (token interno e a identidade da sessão do crachá); o corpo nunca diz
 *   quem pede nem a turma.
 * - A equipe chega só pelo serviço das escolas, sem a borda: o token próprio do par, nenhum
 *   `Authorization` e nenhum `x-auth-*` (o serviço das escolas já conferiu o papel e a turma).
 */
export function createSchoolApi(deps: SchoolApiDeps) {
  async function guarded(work: () => Promise<Response>): Promise<Response> {
    try {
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

  function staffCaller(request: Request): Response | null {
    const provided = request.headers.get(SCHOOL_ROOMS_TOKEN_HEADER)
    if (
      !deps.schoolToken ||
      !provided ||
      !safeEqual(provided, deps.schoolToken) ||
      request.headers.has('authorization') ||
      [...request.headers.keys()].some((name) => name.toLowerCase().startsWith('x-auth-'))
    )
      return json(401, { error: { code: 'UNAUTHENTICATED' } })
    return null
  }

  async function staffRoute(request: Request, path: string): Promise<Response | null> {
    const close = CLOSE_ROUTE.exec(path)
    const remove = REMOVE_ROUTE.exec(path)
    const query = path === QUERY_ROUTE
    const switchOff = path === SWITCH_OFF_ROUTE
    if (!close && !remove && !query && !switchOff) return null
    if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    const refused = staffCaller(request)
    if (refused) return refused
    return guarded(async () => {
      const service = deps.school
      if (!service) throw new RoomRefusal('SERVICE_UNAVAILABLE')
      const body = await readBody(request, undefined, deps.bodyDeadlineMs)
      if (query) {
        const input = SchoolRoomsQuerySchema.safeParse(body)
        if (!input.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.query(input.data))
      }
      if (switchOff) {
        const input = SchoolClassSwitchOffInputSchema.safeParse(body)
        if (!input.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.switchOff(input.data))
      }
      if (close) {
        // Sem motivo (ou "Outro motivo" sem o texto): recusado antes de olhar a sala.
        const input = SchoolRoomCloseInputSchema.safeParse(body)
        if (!input.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.close(close[1] as string, input.data))
      }
      const input = SchoolRoomRemoveInputSchema.safeParse(body)
      if (!input.success || !remove) throw new RoomRefusal('RULES_INVALID')
      return json(200, await service.remove(remove[1] as string, input.data))
    })
  }

  return async function handle(request: Request): Promise<Response | null> {
    const url = new URL(request.url)
    const path = url.pathname
    if (path.startsWith(`${SCHOOL_ROOMS_INTERNAL_PREFIX}/`)) return staffRoute(request, path)
    const list = path === CLASS_ROOMS_ROUTE
    const ask = ROOM_REQUEST_ROUTE.exec(path)
    const outcome = ROOM_OUTCOME_ROUTE.exec(path)
    if (!list && !ask && !outcome) return null
    const method = ask ? 'POST' : 'GET'
    if (request.method !== method) return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    return guarded(async () => {
      assertInternalCaller(request.headers, deps.internalToken)
      const actor = actorFromGateway(request.headers)
      if (ask) {
        if (!deps.invitations) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        return json(200, await deps.invitations.requestInClass(actor, ask[1] as string))
      }
      const service = deps.school
      if (!service) throw new RoomRefusal('SERVICE_UNAVAILABLE')
      if (outcome) return json(200, await service.outcome(actor, outcome[1] as string))
      return json(200, await service.classRooms(actor))
    })
  }
}
