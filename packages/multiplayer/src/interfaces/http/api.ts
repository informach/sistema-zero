import type { RoomService } from '../../application/rooms/room.service'
import { RoomRefusal } from '../../domain/room-refusal'
import { actorFromGateway, assertInternalCaller, HttpAuthError } from './identity'

const MAX_BODY_BYTES = 4 * 1024
const PRIVATE = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }
const ROOM_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/(seats|close)$/i

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: PRIVATE })

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > MAX_BODY_BYTES) return null
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) return null
  if (!text) return {}
  try {
    const value: unknown = JSON.parse(text)
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export interface HttpApiDeps {
  rooms: RoomService
  internalToken: string | undefined
  ready: () => Promise<boolean>
  onError?: (error: unknown) => void
}

/**
 * HTTP das salas, independente de framework: o mesmo `fetch` serve sozinho agora e é montado no
 * servidor do Colyseus na 6.2. A identidade vem só da borda; o corpo escolhe a publicação ou a
 * sala, nunca quem pede.
 */
export function createHttpApi(deps: HttpApiDeps) {
  return async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (request.method === 'GET' && url.pathname === '/healthz') return json(200, { ok: true })
    if (request.method === 'GET' && url.pathname === '/readyz')
      return (await deps.ready().catch(() => false))
        ? json(200, { ok: true })
        : json(503, { ok: false })
    const roomRoute = ROOM_ROUTE.exec(url.pathname)
    const isCreate = url.pathname === '/v1/rooms'
    if (!isCreate && !roomRoute) return json(404, { error: { code: 'NOT_FOUND' } })
    if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    try {
      assertInternalCaller(request.headers, deps.internalToken)
      const actor = actorFromGateway(request.headers)
      const body = await readBody(request)
      if (!body) throw new RoomRefusal('RULES_INVALID')
      if (isCreate) {
        const created = await deps.rooms.create(actor, {
          publicationId: body.publicationId as string,
          revision: body.revision as string | undefined,
          idempotencyKey: request.headers.get('idempotency-key') ?? '',
        })
        return json(201, { room: created })
      }
      const [, roomId, action] = roomRoute as RegExpExecArray
      const input = { roomId: roomId as string, generation: body.generation as number }
      if (action === 'seats') return json(201, { seat: await deps.rooms.reserveSeat(actor, input) })
      return json(200, await deps.rooms.close(actor, input))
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
}
