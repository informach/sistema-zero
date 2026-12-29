import { randomUUID } from 'node:crypto'
import { createEndpoint, createRouter, matchMaker, Server } from '@colyseus/core'
import { PROFILE_REVOCATION_PATH } from '@sistemazero/core/multiplayer/profile-revocation'
import { PUBLICATION_WITHDRAWAL_PATH } from '@sistemazero/core/multiplayer/publication-withdrawal'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { SUBJECT_PURGE_PATH } from '@sistemazero/core/multiplayer/subject-purge'
import { AUTHORITATIVE_ROOM_NAME } from '@sistemazero/multiplayer-client/room-protocol'
import { z } from 'zod'
import type { RoomRuntimeStore } from '../../application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../domain/actor'
import { RoomRefusal } from '../../domain/room-refusal'
import { SCHOOL_HTTP_ROUTES } from '../../interfaces/http/school-api'
import { SUPERVISION_HTTP_ROUTES } from '../../interfaces/http/supervision-api'
import type { SocketAdmission } from '../socket/socket-admission'
import {
  type AuthoritativeRoomDeps,
  createAuthoritativeRoomClass,
  type RoomObserver,
} from './authoritative-room'
import type { RoomRuntime, RoomRuntimeFactory } from './room-runtime-factory'
import { createRoomsTransport } from './rooms-transport'

const ConnectInputSchema = z.strictObject({
  roomId: z.uuid(),
  generation: z.number().int().min(1).max(4294967295),
  reservationId: z.uuid(),
})
export type ConnectInput = z.input<typeof ConnectInputSchema>

/** A reserva do Colyseus que o cliente consome no socket. Não carrega identidade nem regras. */
export interface ColyseusSeat {
  sessionId: string
  roomId: string
  processId: string
  name: string
  publicAddress?: string
  [key: string]: unknown
}

/**
 * Liga a reserva da borda (MP-17) à sala do Colyseus (MP-18). Só este serviço cria salas: o
 * matchmaking público do Colyseus fica sem nenhum método exposto, e a sala só nasce com o runtime
 * que o serviço montou (kernel e regras conferidos) e o segredo de criação de uso único.
 */
/**
 * Quanto tempo a reserva de socket do Colyseus fica guardada para a mesma pessoa. Bem abaixo do
 * prazo da reserva do Colyseus (15 s), para o cliente sempre receber uma que ainda vale.
 */
export const SOCKET_SEAT_REUSE_MS = 8_000

export class RoomGateway {
  readonly #pending = new Map<string, { token: string; runtime: RoomRuntime }>()
  readonly #creating = new Map<string, Promise<void>>()
  /** Uma reserva de socket por pessoa e sala: pedir de novo devolve a mesma, sem gastar vaga. */
  readonly #seats = new Map<string, { seat: ColyseusSeat; until: number }>()

  constructor(private readonly deps: { store: RoomRuntimeStore; factory: RoomRuntimeFactory }) {}

  takeRuntime = (roomId: string, token: unknown): RoomRuntime | null => {
    const pending = this.#pending.get(roomId)
    if (!pending || typeof token !== 'string' || token !== pending.token) return null
    this.#pending.delete(roomId)
    return pending.runtime
  }

  async #find(roomId: string) {
    const [room] = await matchMaker.query({ name: AUTHORITATIVE_ROOM_NAME, roomId })
    return room ?? null
  }

  async #ensure(roomId: string) {
    const existing = await this.#find(roomId)
    if (existing) return existing
    let creating = this.#creating.get(roomId)
    if (!creating) {
      creating = (async () => {
        const runtime = await this.deps.factory.create(roomId)
        const token = randomUUID()
        this.#pending.set(roomId, { token, runtime })
        try {
          await matchMaker.createRoom(AUTHORITATIVE_ROOM_NAME, { roomId, token })
        } catch (error) {
          await runtime.authority.dispose()
          await this.deps.store
            .close(runtime.opened.roomId, runtime.opened.generation, 'create-failed')
            .catch(() => false)
          throw error instanceof RoomRefusal ? error : new RoomRefusal('SERVICE_UNAVAILABLE')
        } finally {
          this.#pending.delete(roomId)
        }
      })().finally(() => this.#creating.delete(roomId))
      this.#creating.set(roomId, creating)
    }
    await creating
    const created = await this.#find(roomId)
    if (!created) throw new RoomRefusal('SERVICE_UNAVAILABLE')
    return created
  }

  /**
   * Abre no Colyseus deste processo a sala que a retomada (6.5) reconstruiu, com o mesmo segredo
   * de uso único da criação. A conexão que chegar no meio espera a abertura.
   */
  async adopt(runtime: RoomRuntime): Promise<void> {
    const roomId = runtime.opened.roomId.toLowerCase()
    if (this.#creating.has(roomId) || (await this.#find(roomId)))
      throw new RoomRefusal('STALE_GENERATION')
    const creating = (async () => {
      const token = randomUUID()
      this.#pending.set(roomId, { token, runtime })
      try {
        await matchMaker.createRoom(AUTHORITATIVE_ROOM_NAME, { roomId, token })
      } finally {
        this.#pending.delete(roomId)
      }
    })().finally(() => this.#creating.delete(roomId))
    this.#creating.set(roomId, creating)
    await creating
  }

  /** Encerra a sala aberta neste processo (o banco já fechou ou está fechando). */
  async shutdown(roomId: string, reason: RoomCloseReason): Promise<void> {
    const room = await this.#find(roomId.toLowerCase())
    if (!room) return
    await matchMaker.remoteRoomCall(room.roomId, 'shutdown', [reason]).catch(() => undefined)
  }

  /**
   * Tira uma pessoa da sala aberta neste processo (expulsão, 5.3c). O banco já registrou a saída e
   * o bloqueio; aqui a conexão cai e o lugar sai do kernel pelo caminho da saída consentida.
   */
  async remove(roomId: string, profileId: string): Promise<void> {
    const room = await this.#find(roomId.toLowerCase())
    if (!room) return
    await matchMaker
      .remoteRoomCall(room.roomId, 'remove', [profileId.toLowerCase()])
      .catch(() => undefined)
  }

  /** Manda a sala aberta neste processo reconferir na hora quem o aviso cita (5.5c). */
  async recheck(
    roomId: string,
    notice: { accountId: string | null; profileIds: readonly string[] },
  ): Promise<void> {
    const room = await this.#find(roomId.toLowerCase())
    if (!room) return
    await matchMaker
      .remoteRoomCall(room.roomId, 'recheckNow', [
        { accountId: notice.accountId, profileIds: [...notice.profileIds] },
      ])
      .catch(() => undefined)
  }

  /** Manda a sala aberta neste processo conferir já se a publicação dela continua no ar (MP-25). */
  async checkPublication(roomId: string): Promise<void> {
    const room = await this.#find(roomId.toLowerCase())
    if (!room) return
    await matchMaker.remoteRoomCall(room.roomId, 'checkPublicationNow', []).catch(() => undefined)
  }

  /** As salas abertas no Colyseus deste processo (o matchmaker é local: um por processo). */
  async localRooms(): Promise<string[]> {
    const rooms = await matchMaker.query({ name: AUTHORITATIVE_ROOM_NAME })
    return rooms.map((room) => room.roomId)
  }

  /** MP-54: as salas e as conexões deste processo (para as medidas da coleta). */
  async localLoad(): Promise<{ rooms: number; clients: number }> {
    const rooms = await matchMaker.query({ name: AUTHORITATIVE_ROOM_NAME })
    return {
      rooms: rooms.length,
      clients: rooms.reduce((total, room) => total + (Number(room.clients) || 0), 0),
    }
  }

  /**
   * Drenagem (6.6): a sala sai deste processo pelo diário e checkpoint, com a posse solta no
   * banco (`AuthoritativeRoom.transfer`). `false` quando não havia o que soltar.
   */
  async transfer(roomId: string): Promise<boolean> {
    const room = await this.#find(roomId.toLowerCase())
    if (!room) return false
    const released: unknown = await matchMaker.remoteRoomCall(room.roomId, 'transfer', [])
    return released === true
  }

  /**
   * Quem pede é quem recebeu a reserva (identidade da borda); a reserva do Colyseus que sai daqui
   * vale para um socket. O lugar só passa a `connected` quando o socket consome a reserva.
   */
  async connect(actor: MultiplayerActor, raw: ConnectInput): Promise<ColyseusSeat> {
    const parsed = ConnectInputSchema.safeParse(raw)
    if (!parsed.success) throw new RoomRefusal('RULES_INVALID')
    const input = parsed.data
    const owner = await this.deps.store.reservationOwner(input)
    if (!owner || owner !== actor.subjectId.toLowerCase()) throw new RoomRefusal('TICKET_INVALID')
    const roomId = input.roomId.toLowerCase()
    const key = `${roomId}:${owner}`
    const now = performance.now()
    for (const [cached, entry] of this.#seats) if (entry.until <= now) this.#seats.delete(cached)
    const reused = this.#seats.get(key)
    if (reused) return reused.seat
    const room = await this.#ensure(roomId)
    let seat: ColyseusSeat
    try {
      // A sala consome a reserva válida desta pessoa no socket; o cliente nunca escolhe quem é.
      seat = (await matchMaker.reserveSeatFor(room, {
        profileId: owner,
      })) as unknown as ColyseusSeat
    } catch {
      throw new RoomRefusal('PLAYER_LIMIT')
    }
    this.#seats.set(key, { seat, until: now + SOCKET_SEAT_REUSE_MS })
    return seat
  }

  /** O socket consumiu a reserva: a próxima conexão desta pessoa pede outra. */
  consumed(roomId: string, profileId: string): void {
    this.#seats.delete(`${roomId.toLowerCase()}:${profileId.toLowerCase()}`)
  }
}

/**
 * As rotas HTTP do serviço que o roteador do Colyseus repassa à API (`interfaces/http/api.ts`).
 * O roteador só repassa o que está aqui: rota nova na API entra nesta tabela também.
 */
export const ROOMS_HTTP_ROUTES: readonly (readonly [string, 'GET' | 'POST'])[] = Object.freeze([
  ['/healthz', 'GET'],
  ['/readyz', 'GET'],
  ['/v1/rooms', 'POST'],
  ['/v1/rooms/:roomId/seats', 'POST'],
  ['/v1/rooms/:roomId/close', 'POST'],
  ['/v1/rooms/:roomId/connect', 'POST'],
  ['/v1/rooms/:roomId/artifact', 'GET'],
  // Convites, pedidos e expulsão (Etapa 5.3).
  ['/v1/rooms/:roomId/invitations', 'POST'],
  ['/v1/rooms/:roomId/admissions', 'GET'],
  ['/v1/rooms/:roomId/admissions/:requestId/:verdict', 'POST'],
  ['/v1/rooms/:roomId/participants', 'GET'],
  ['/v1/rooms/:roomId/participants/:profileId/kick', 'POST'],
  ['/v1/rooms/:roomId/reports', 'POST'],
  ['/v1/invitations/resolve', 'POST'],
  ['/v1/invitations/request', 'POST'],
  ['/v1/admissions/:requestId', 'GET'],
  // MP-45: quem pediu cancela o próprio pedido; quem tem lugar vê os lugares da sala.
  ['/v1/admissions/:requestId/cancel', 'POST'],
  ['/v1/rooms/:roomId/roster', 'GET'],
  // MP-63: como a sala acabou (a tela de fim), para quem teve lugar nela.
  ['/v1/rooms/:roomId/outcome', 'GET'],
  // O responsável da criança de outra família (Etapa 5.3b).
  ['/v1/guardian/children/:profileId/admissions', 'GET'],
  ['/v1/guardian/children/:profileId/trusted-links', 'GET'],
  ['/v1/guardian/admissions/:requestId/:verdict', 'POST'],
  ['/v1/guardian/trusted-links/:linkId/revoke', 'POST'],
  // Entre os nós do serviço e da borda (6.6), só com o token interno.
  ['/internal/v1/socket-route', 'POST'],
  ['/internal/v1/node', 'GET'],
  // MP-54: as métricas do processo (texto do Prometheus), só com o token interno.
  ['/internal/v1/metrics', 'GET'],
  ['/internal/v1/drain', 'POST'],
  ['/internal/v1/rooms/:roomId/recover', 'POST'],
  ['/internal/v1/rooms/:roomId/shutdown', 'POST'],
  ['/internal/v1/rooms/:roomId/remove', 'POST'],
  // Aviso imediato (5.5c): do Members e do Auth (token próprio) e o repasse ao nó dono da sala.
  [PROFILE_REVOCATION_PATH, 'POST'],
  ['/internal/v1/rooms/:roomId/recheck', 'POST'],
  // Publicação retirada (MP-25): do Hub (token do aviso) e o repasse ao nó dono da sala.
  [PUBLICATION_WITHDRAWAL_PATH, 'POST'],
  ['/internal/v1/rooms/:roomId/publication-check', 'POST'],
  // Exclusão (MP-55): do Members, com o token do aviso.
  [SUBJECT_PURGE_PATH, 'POST'],
] as const)

/** Tudo que o roteador repassa: as rotas das salas, as da supervisão (MP-47, MP-48) e as da escola. */
export const SERVED_HTTP_ROUTES = Object.freeze([
  ...ROOMS_HTTP_ROUTES,
  ...SUPERVISION_HTTP_ROUTES,
  ...SCHOOL_HTTP_ROUTES,
])

/**
 * O servidor do serviço de salas: um único Bun.serve com o Colyseus (sockets das salas) e as rotas
 * HTTP do serviço montadas no roteador dele. Sem CORS aberto: quem fala com o serviço é a borda.
 */
export async function createRoomsServer(deps: {
  store: RoomRuntimeStore
  factory: RoomRuntimeFactory
  http: (request: Request) => Promise<Response>
  /** Bilhete de upgrade e prova da borda (MP-20). */
  admission: SocketAdmission
  /** Reconferência dos direitos no prazo de cada sala (Etapa 5.1). */
  rights?: AuthoritativeRoomDeps['rights']
  log?: (event: string, details?: Record<string, unknown>) => void
  /** MP-54: as medidas das salas. */
  observe?: RoomObserver
  /** Só testes: o relógio de parede dos direitos (MP-25: o corte exato em T). */
  wallClock?: () => number
  /** Só testes: o relógio dos prazos de sala vazia e lobby parado (MP-19). */
  deadlineClock?: () => number
}) {
  const gateway = new RoomGateway({ store: deps.store, factory: deps.factory })
  // Nenhum método de matchmaking pelo HTTP do Colyseus: salas nascem só pelo `RoomGateway`.
  matchMaker.controller.exposedMethods = []
  // Sem CORS: os cabeçalhos padrão do Colyseus (origem `*`) saem de todas as respostas.
  for (const name of Object.keys(matchMaker.controller.DEFAULT_CORS_HEADERS))
    Reflect.deleteProperty(matchMaker.controller.DEFAULT_CORS_HEADERS, name)
  matchMaker.controller.getCorsHeaders = () => ({})
  const transport = createRoomsTransport({
    admission: deps.admission,
    processId: () => matchMaker.processId,
  })
  const server = new Server({ transport, greet: false, gracefullyShutdown: false })
  const forward = (path: string, method: 'GET' | 'POST') =>
    createEndpoint(path, { method, disableBody: true }, async (ctx) =>
      deps.http(ctx.request as Request),
    )
  server.router = createRouter(
    Object.fromEntries(
      SERVED_HTTP_ROUTES.map(([path, method]) => [`${method} ${path}`, forward(path, method)]),
    ),
  ) as unknown as typeof server.router
  server.define(
    AUTHORITATIVE_ROOM_NAME,
    createAuthoritativeRoomClass({
      store: deps.store,
      admission: deps.admission,
      takeRuntime: gateway.takeRuntime,
      onConsumed: (roomId, profileId) => gateway.consumed(roomId, profileId),
      ...(deps.rights ? { rights: deps.rights } : {}),
      log: deps.log,
      ...(deps.observe ? { observe: deps.observe } : {}),
      ...(deps.wallClock ? { wallClock: deps.wallClock } : {}),
      ...(deps.deadlineClock ? { deadlineClock: deps.deadlineClock } : {}),
    }),
  )
  return {
    gateway,
    /** O `nodeBinding` deste processo: o `processId` do Colyseus (caminho do socket e bilhete). */
    binding: () => matchMaker.processId,
    async listen(port: number, hostname: string) {
      await server.listen(port, hostname)
    },
    /** Desligamento: cada sala fecha no banco antes de o processo sair. */
    async stop() {
      const rooms = await matchMaker.query({ name: AUTHORITATIVE_ROOM_NAME })
      await Promise.all(
        rooms.map((room) =>
          matchMaker
            .remoteRoomCall(room.roomId, 'shutdown', ['service-stopped'])
            .catch(() => undefined),
        ),
      )
      await server.gracefullyShutdown(false)
    },
  }
}
