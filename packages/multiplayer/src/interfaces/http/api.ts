import type { RoomService } from '../../application/rooms/room.service'
import type { MultiplayerActor } from '../../domain/actor'
import { RoomRefusal } from '../../domain/room-refusal'
import { actorFromGateway, assertInternalCaller, HttpAuthError } from './identity'

const MAX_BODY_BYTES = 4 * 1024
/** A criação leva a cópia assinada do projeto salvo (recibo, chaves e endereços), nunca regras. */
const MAX_CREATE_BODY_BYTES = 256 * 1024
/** O corpo inteiro chega neste prazo (a borda e o BFF ficam na rede do servidor). */
const BODY_DEADLINE_MS = 5_000
const PRIVATE = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }
const ROOM_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/(seats|close|connect|artifact)$/i

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: PRIVATE })

/**
 * Lê o corpo em pedaços e para no teto: o servidor do Colyseus aceita corpos grandes, então o
 * limite mora aqui. Corpo maior que o teto (ou sem fim) é recusado sem ser lido inteiro.
 */
async function readBody(
  request: Request,
  limit = MAX_BODY_BYTES,
  deadlineMs = BODY_DEADLINE_MS,
): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > limit) return null
  const reader = request.body?.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  if (reader) {
    // Um corpo que para abaixo do teto não prende a leitura: passado o prazo, recusa.
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<'expired'>((resolve) => {
      timer = setTimeout(() => resolve('expired'), deadlineMs)
    })
    try {
      while (true) {
        const next = await Promise.race([reader.read(), expired])
        if (next === 'expired') {
          await reader.cancel().catch(() => undefined)
          return null
        }
        const { done, value } = next
        if (done) break
        size += value.byteLength
        if (size > limit) {
          await reader.cancel().catch(() => undefined)
          return null
        }
        parts.push(value)
      }
    } finally {
      clearTimeout(timer)
      reader.releaseLock()
    }
  }
  if (!size) return {}
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.byteLength
  }
  try {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export interface HttpApiDeps {
  rooms: RoomService
  /**
   * Troca a reserva da borda pela reserva de socket da sala (MP-18) e o bilhete curto de upgrade
   * (MP-20), que só vale pela borda. Sem ela, a rota recusa.
   */
  connect?: (
    actor: MultiplayerActor,
    input: { roomId: string; generation: number; reservationId: string },
  ) => Promise<{ seat: unknown; upgradeTicket: string }>
  /**
   * O jogo da sala para quem tem lugar nela: o projeto conferido e as regras do servidor. Sem
   * ela, a rota recusa.
   */
  artifact?: (actor: MultiplayerActor, roomId: string) => Promise<unknown>
  /** Avisa a sala aberta neste processo que quem hospeda a encerrou. */
  onRoomClosed?: (roomId: string) => Promise<void>
  internalToken: string | undefined
  /** Só testes: o prazo da leitura do corpo (padrão 5 s). */
  bodyDeadlineMs?: number
  ready: () => Promise<boolean>
  onError?: (error: unknown) => void
}

/**
 * HTTP das salas, independente de framework: o mesmo `fetch` é montado no roteador do servidor do
 * Colyseus (6.2). A identidade vem só da borda; o corpo escolhe a publicação ou a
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
    const action = roomRoute?.[2]
    if (request.method !== (action === 'artifact' ? 'GET' : 'POST'))
      return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    try {
      assertInternalCaller(request.headers, deps.internalToken)
      const actor = actorFromGateway(request.headers)
      if (action === 'artifact') {
        if (!deps.artifact || !roomRoute?.[1]) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        return json(200, await deps.artifact(actor, roomRoute[1]))
      }
      const body = await readBody(
        request,
        isCreate ? MAX_CREATE_BODY_BYTES : MAX_BODY_BYTES,
        deps.bodyDeadlineMs,
      )
      if (!body) throw new RoomRefusal('RULES_INVALID')
      if (isCreate) {
        // O sinal do pedido: a borda que desiste (prazo de 10 s) cancela a leitura da cópia e a
        // transação antes do commit, e a sala não fica órfã.
        const created = await deps.rooms.create(
          actor,
          {
            origin: body.origin,
            idempotencyKey: request.headers.get('idempotency-key') ?? '',
          },
          { signal: request.signal },
        )
        return json(201, { room: created })
      }
      const [, roomId] = roomRoute as RegExpExecArray
      const input = { roomId: roomId as string, generation: body.generation as number }
      if (action === 'seats') return json(201, { seat: await deps.rooms.reserveSeat(actor, input) })
      if (action === 'connect') {
        if (!deps.connect) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        const admission = await deps.connect(actor, {
          ...input,
          reservationId: body.reservationId as string,
        })
        return json(201, { seat: admission.seat, upgradeTicket: admission.upgradeTicket })
      }
      const closed = await deps.rooms.close(actor, input)
      await deps.onRoomClosed?.(input.roomId).catch(() => undefined)
      return json(200, closed)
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
