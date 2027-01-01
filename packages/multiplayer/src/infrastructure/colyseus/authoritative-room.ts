import { type AuthContext, type Client, CloseCode, Room, ServerError } from '@colyseus/core'
import {
  MULTIPLAYER_LIMITS_V1 as limits,
  type MultiplayerErrorCode,
  type PlayerSlot,
} from '@sistemazero/core/multiplayer'
import { type RoomReactionEvent, reactionAllowedAt } from '@sistemazero/core/multiplayer/reactions'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { roomOriginAuthor } from '@sistemazero/core/multiplayer/room-origin'
import {
  type SnapshotDelivery,
  SnapshotDeltaSender,
} from '@sistemazero/core/multiplayer/snapshot-delta'
import {
  parseRoomClientMessage,
  ROOM_CLIENT_MESSAGES,
  ROOM_CLOSE_CODES,
  ROOM_DELTA_PROTOCOL_VERSION,
  ROOM_JOIN_REFUSED_CODE,
  ROOM_PROTOCOL_VERSION,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
  type RoomRefusedMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import {
  AuthorityError,
  occupantProfile,
  type TickReport,
} from '../../application/rooms/room-authority'
import type {
  RightsDenial,
  RightsRecheck,
  SeatRightsRecheck,
} from '../../application/rooms/room-rights.service'
import {
  type ConsumedSeat,
  type OpenedRoom,
  RECOVERY_WINDOW_MS,
  type RoomRuntimeStore,
} from '../../application/rooms/room-runtime.store'
import type { PublicationVisibilityVerdict } from '../../domain/ports/publication-visibility.port'
import { RoomKernelError } from '../../domain/ports/room-kernel.port'
import { RoomRefusal } from '../../domain/room-refusal'
import { errorLogFields } from '../observability/error-fields'
import type { SocketAdmission } from '../socket/socket-admission'
import { ConnectionBudget, RoomOutputBudget } from './connection-budget'
import { type FixedRateTicker, startFixedRateTicker } from './fixed-rate-ticker'
import { LeaseGuard } from './lease-guard'
import { RightsWatch } from './rights-watch'
import type { RoomRuntime } from './room-runtime-factory'

/**
 * Códigos de fechamento da sala para o cliente: o contrato mora no protocolo comum
 * (`room-protocol`), fora da faixa 4000-4010 que o Colyseus e o SDK usam.
 */
export { ROOM_CLOSE_CODES }

const TICK_MS = 1000 / limits.authoritativeHz
/**
 * Estado confirmado no ritmo dos deltas (15 Hz); efeito ou resultado próprio vai na hora. A medição
 * de capacidade (MP-54) usa o mesmo ritmo. MP-58: a quem pediu o protocolo 2, a entrega é o delta
 * sobre a anterior (`SnapshotDeltaSender`), com o retrato inteiro de referência a cada segundo.
 */
export const DELIVERY_EVERY_TICKS = Math.max(1, Math.round(limits.authoritativeHz / limits.deltaHz))
const PLAYER_SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]
/** Entre consumir a reserva e a conexão entrar na sala: a varredura não a trata como caída. */
const JOIN_GRACE_MS = 5_000
/** Descarga regular do diário (contrato: lote a cada segundo). */
export const JOURNAL_FLUSH_MS = 1_000
/** Checkpoint periódico (contrato: a cada cinco segundos e em cada troca de fase). */
export const CHECKPOINT_EVERY_MS = 5_000
/**
 * MP-58: quantos ticks a sala simula à frente do diário durável (gravação em grupo). Nada desses
 * ticks sai antes de durável; o teto só limita a memória e o que some numa queda (1 s).
 */
const MAX_TICKS_AHEAD = limits.authoritativeHz
/** Prefixo durável mais atrasado que isto: a sala para de avançar até o diário alcançar. */
const DURABLE_LAG_LIMIT_MS = 5_000
/**
 * MP-58: a cauda do diário mora no banco até o checkpoint seguinte a cobrir. Sem checkpoint novo
 * por mais que isto (armazenamento privado fora ou lento), a cauda conta como atraso: passando de
 * 5 s além disto, a sala para de avançar; de 60 s, fecha com `durability-lost`. Assim a retomada
 * nunca repete mais que ~35 s de quadros e cabe no orçamento de 60 s.
 */
export const TAIL_WITHOUT_CHECKPOINT_MS = 30_000
const encoder = new TextEncoder()

export interface AuthoritativeRoomDeps {
  store: RoomRuntimeStore
  /** Bilhete de upgrade e prova da borda (MP-20): sem os dois, ninguém entra no socket. */
  admission: Pick<SocketAdmission, 'verify' | 'use'>
  /**
   * Entrega o runtime que o serviço já montou para esta sala, uma vez, contra o segredo da
   * criação. Sem ele, a sala não nasce: não existe matchmaking público.
   */
  takeRuntime(roomId: string, token: unknown): RoomRuntime | null
  /** A reserva de socket desta pessoa foi usada: a próxima conexão pede outra. */
  onConsumed?(roomId: string, profileId: string): void
  /**
   * Reconferência dos direitos (Etapa 5.1) no prazo guardado da sala. Sem ela, a sala com prazo
   * acaba no prazo (nunca continua sem prova).
   */
  rights?: {
    recheck(opened: OpenedRoom): Promise<RightsRecheck>
    /** Reconferência da pessoa de um lugar (5.3c): só quem entrou por pedido aprovado. */
    recheckSeat?(opened: OpenedRoom, profileId: string): Promise<SeatRightsRecheck>
    /** MP-25: a publicação da sala continua no ar (o aviso de retirada manda conferir na hora). */
    publication?(opened: OpenedRoom): Promise<PublicationVisibilityVerdict>
  }
  /** Relógio de parede (ms) do prazo dos direitos; o `now` é o monotônico do tick e da posse. */
  wallClock?: () => number
  now?: () => number
  /**
   * MP-19: o relógio monotônico (ms) dos prazos de convivência da sala (vazia em 120 s, lobby
   * parado em 300 s). O padrão é o `now`; só os testes o adiantam, sem mexer na posse, no tick nem
   * no diário, que seguem o `now`.
   */
  deadlineClock?: () => number
  log?: (event: string, details?: Record<string, unknown>) => void
  /** MP-54: as medidas da sala (sem id de sala nem de pessoa: só tempos e bytes). */
  observe?: RoomObserver
}

/** O que a sala mede para a operação (MP-54). */
export interface RoomObserver {
  /** O passo do kernel do tick, ida e volta ao processo do pool (ms). */
  tickStep?(ms: number): void
  /** MP-58: o tempo de parede do passo dentro do kernel (ms). */
  kernelWork?(ms: number, dimension: '2d' | '3d'): void
  /** MP-58: a CPU do passo no processo do kernel (ms), a CPU por tick da sala. */
  kernelCpu?(ms: number, dimension: '2d' | '3d'): void
  /** Da chegada da ação ao ACK depois do diário durável (ms). */
  ack?(ms: number): void
  /** Da queda da conexão à volta da mesma pessoa (ms). */
  reconnect?(ms: number): void
  /** Bytes de um estado enviado a uma tela (o retrato inteiro ou o delta, no JSON do teto). */
  snapshotSent?(bytes: number, kind?: 'full' | 'delta'): void
  /**
   * MP-25: do aviso imediato (revogação ou publicação retirada) ao fechamento que ele causou, a
   * sala inteira ou o lugar de alguém (ms).
   */
  noticeClosed?(ms: number): void
}

/** Quanto uma ação esperando o ACK fica anotada para a medida (depois, sai sem medir). */
const ACK_WATCH_MS = 60_000
const ACK_WATCH_LIMIT = 512

/** O que o socket consumiu, mais a conexão (cada consumo conta uma nova). */
type ConsumedConnection = ConsumedSeat & { connection: number }

interface Binding {
  client: Client
  seat: ConsumedConnection
  /** Perfil e época do lugar no banco: o ocupante, para a sala e para o kernel. */
  identity: string
  budget: ConnectionBudget
  needsSnapshot: boolean
  /**
   * MP-58: os deltas desta conexão, depois que ela pediu o protocolo 2 (`mp.protocol`); `null` é
   * o protocolo 1 (o retrato inteiro em toda entrega, como a página de antes da atualização).
   */
  deltas: SnapshotDeltaSender | null
  consented: boolean
}

/** Gravação de saída ou queda que o banco ainda não confirmou: a sala tenta de novo. */
interface PendingWrite {
  kind: 'left' | 'dropped'
  profileId: string
  connection: number
}

interface CreateOptions {
  roomId?: unknown
  token?: unknown
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
/**
 * A prova da participação de quem entrou por pedido (5.3c): confere já na entrada e, sem nenhuma
 * resposta do Members, a pessoa sai neste prazo (a chave dos pais nunca fica sem prazo).
 */
const SEAT_PROOF_MS = 15 * 60_000
/** Lugar sem pedido (equipe, quem entrou sem convite): confere só o bloqueio, de minuto em minuto. */
const EXEMPT_SEAT_RECHECK_MS = 60_000
/** Sem anfitrião e sem ninguém elegível para a vez, a sala fecha neste prazo (5.3c). */
const HOSTLESS_CLOSE_MS = 60_000
/**
 * MP-18: quantas vezes a sala vizinha retoma a rodada num processo novo do kernel nesta janela.
 * Passou disso, o processo está caindo em laço e a sala acaba com motivo (nada de tentar para sempre).
 */
export const KERNEL_RECOVERY_LIMIT = 3
const KERNEL_RECOVERY_WINDOW_MS = 10 * 60_000
/** MP-25: a conferência da publicação sem resposta tenta de novo neste intervalo, por este prazo. */
const PUBLICATION_RETRY_MS = 2_000
const NOTICE_WATCH_MS = 60_000

const identityOf = (seat: { profileId: string; seatEpoch: number }) =>
  `${seat.profileId}:${seat.seatEpoch}`

function refusalOf(error: unknown): MultiplayerErrorCode {
  if (error instanceof RoomRefusal || error instanceof RoomKernelError) return error.code
  if (error instanceof AuthorityError) {
    if (error.code === 'RATE_LIMITED' || error.code === 'RULES_INVALID') return error.code
    if (error.code === 'PLAYER_LIMIT') return 'PLAYER_LIMIT'
    if (error.code === 'NOT_ENOUGH_PLAYERS') return 'ADMISSION_PENDING'
    return 'STALE_GENERATION'
  }
  return 'SERVICE_UNAVAILABLE'
}

/** Fila de envio do socket do Bun (bytes ainda não escritos). Outros transportes: zero. */
export function bufferedBytes(client: Client): number {
  const ws = (client as unknown as { ref?: { ws?: { getBufferedAmount?: () => number } } }).ref?.ws
  const amount = typeof ws?.getBufferedAmount === 'function' ? ws.getBufferedAmount() : 0
  return Number.isFinite(amount) ? amount : 0
}

/** O que fazer com um estado confirmado para um destinatário. */
export function planDelivery(input: {
  bytes: number
  queue: 'ok' | 'skip' | 'drop'
  fitsOutput: (bytes: number) => boolean
}): 'send' | 'skip' | 'drop' | 'too-large' {
  // Um estado maior que a rajada de saída da sala nunca caberia: é estouro de orçamento.
  if (input.bytes > limits.roomOutputBurstBytes) return 'too-large'
  if (input.queue === 'drop') return 'drop'
  if (input.queue === 'skip' || !input.fitsOutput(input.bytes)) return 'skip'
  return 'send'
}

/**
 * A sala do Colyseus que liga sockets à autoridade (MP-18). Cada cliente entra consumindo a sua
 * reserva válida (a borda conferiu que é dele), e a sala sabe o lugar e a época pelo banco, nunca
 * pelo que ele diz. O ocupante de um lugar é perfil + época do banco: um ocupante novo nunca herda
 * a vaga, o estado privado ou a época do antigo. O tick roda a 30 Hz sem recuperar ticks perdidos,
 * e para de confirmar quando a posse vence; o kernel roda no processo do pool.
 */
export function createAuthoritativeRoomClass(deps: AuthoritativeRoomDeps) {
  const now = deps.now ?? (() => performance.now())
  const wallClock = deps.wallClock ?? (() => Date.now())
  const deadline = deps.deadlineClock ?? now
  const log = deps.log ?? (() => {})
  const observe = deps.observe ?? {}

  return class AuthoritativeRoom extends Room {
    #runtime: RoomRuntime | null = null
    readonly #bindings = new Map<string, Binding>()
    readonly #bySession = new Map<string, string>()
    readonly #ready = new Set<PlayerSlot>()
    /**
     * MP-45: a última reação ACEITA de cada pessoa (perfil), no relógio da sala. Por pessoa, não por
     * conexão: voltar de uma queda não abre outra reação antes dos 2 segundos.
     */
    readonly #lastReaction = new Map<string, number>()
    /** Contador de conexões consumidas por perfil: a queda de uma conexão antiga não vale. */
    readonly #connections = new Map<string, number>()
    /** Quando cada perfil consumiu a última reserva (a conexão ainda pode estar entrando). */
    readonly #consumedAt = new Map<string, number>()
    /** Gravações do lugar, uma de cada vez e na ordem: consumo, queda e saída nunca se cruzam. */
    #writes: Promise<unknown> = Promise.resolve()
    #pendingWrites: PendingWrite[] = []
    /** Há lugar guardado (queda ou reserva nova) esperando conexão: a sala não está vazia. */
    #waiting = false
    #sweeping = false
    #output = new RoomOutputBudget(now())
    #ticking = false
    /** A rodada está começando: nenhum tick confirma nem avança antes do checkpoint dela. */
    #roundStarting = false
    #ending = false
    /**
     * A sala sai deste processo sem acabar (posse perdida ou drenagem): quem chega no meio ouve
     * "passageiro" e pede admissão nova, que descobre a geração nova ou que a sala acabou.
     */
    #passing = false
    #emptySince: number | null = null
    #lobbySince: number | null = null
    #stopLost: (() => void) | null = null
    #lease = new LeaseGuard(limits.processLeaseMs, now())
    #rights = new RightsWatch(null, null)
    /** Os direitos de cada lugar de quem entrou por pedido aprovado (5.3c). */
    readonly #seatRights = new Map<string, RightsWatch>()
    /** Desde quando a sala está sem anfitrião e sem ninguém para a vez (`null`: tem anfitrião). */
    #hostlessSince: number | null = null
    /**
     * O mesmo começo no relógio de parede, como o banco guarda (5.5: a reserva recusa gente nova e a
     * sala retomada continua o prazo). `#hostlessStored`: o banco já tem o estado atual.
     */
    #hostlessWall: number | null = null
    #hostlessStored = true
    #storingHostless = false
    #handingOver = false
    /** Quem hospedava e saiu de vez, esperando a vez passar (a varredura tenta de novo). */
    #hostGone: string | null = null
    /** O anfitrião já entrou nesta sala (antes disso, não ter anfitrião conectado não é saída). */
    #hostSeen = false
    #timers: ReturnType<typeof setInterval>[] = []
    /**
     * O tick na grade fixa de 30 Hz (prova da staging de 25/12/2026): o `setInterval` somava ao
     * período o atraso de cada disparo e a sala andava a 27,8 Hz. Ver `fixed-rate-ticker.ts`.
     */
    #ticker: FixedRateTicker | null = null
    /**
     * Ticks esperando a saída, na ordem (MP-58): o tick com efeito espera o diário durável; os de
     * trás (mesmo só movimento) esperam ele, para o estado chegar às telas em ordem.
     */
    #queue: TickReport[] = []
    /** MP-18: a rodada voltando num processo novo do kernel (a sala era vizinha de quem caiu). */
    #kernelRecovery: Promise<void> | null = null
    /** Quando cada retomada da rodada aconteceu (o limite contra processo caindo em laço). */
    #kernelRecoveries: number[] = []
    /** O tick em andamento: a retomada da rodada espera ele terminar. */
    #tickRun: Promise<void> = Promise.resolve()
    /** MP-25: quando chegou o aviso imediato que ainda pode fechar algo (para a medida). */
    #noticeAt: number | null = null
    /** A conferência da publicação pedida pelo aviso de retirada ainda não teve resposta. */
    #publicationPending = false
    #publicationChecking = false
    #publicationRetryAt = 0
    #confirming: Promise<boolean> | null = null
    #flushing = false
    #lastFlushAt = now()
    #lastCheckpointAt = now()
    #lastCheckpointSeq = 0
    /** MP-54: quando cada ação na fila chegou (perfil|operação), para medir o ACK. */
    readonly #commandAt = new Map<string, number>()
    /** MP-54: quando cada pessoa caiu, para medir a volta. */
    readonly #droppedAt = new Map<string, number>()

    override onCreate(options: CreateOptions) {
      if (typeof options?.roomId !== 'string' || !UUID.test(options.roomId))
        throw new RoomRefusal('TICKET_INVALID')
      const runtime = deps.takeRuntime(options.roomId, options.token)
      if (!runtime) throw new RoomRefusal('TICKET_INVALID')
      this.roomId = options.roomId
      // Quatro vagas; a folga é só para a troca de conexão de quem já joga.
      this.maxClients = limits.playersPerRoom * 2
      this.autoDispose = false
      this.setPatchRate(null)
      this.#runtime = runtime
      // A posse conta do instante de antes da abertura no banco (o mesmo relógio do processo).
      this.#lease = new LeaseGuard(limits.processLeaseMs, runtime.openedAt)
      this.#rights = new RightsWatch(runtime.opened.accessEnd, runtime.opened.recheckAt)
      this.#lobbySince = deadline()
      this.#emptySince = deadline()
      this.#lastCheckpointSeq = runtime.authority.seq
      // Retomada (6.5): os lugares guardados esperam a volta pela borda; a varredura confere.
      // Na sala retomada o anfitrião já existia: se não voltar, a vez passa adiante.
      if (runtime.recovered) {
        this.#waiting = true
        this.#hostSeen = true
        // A sala já estava sem anfitrião antes da queda: o prazo continua de onde parou.
        const hostless = runtime.opened.hostlessSince
        if (hostless !== null) {
          this.#hostGone = runtime.opened.hostProfileId
          this.#hostlessWall = hostless.getTime()
          this.#hostlessSince = now() - Math.max(0, wallClock() - hostless.getTime())
        }
      }
      this.#stopLost = runtime.onKernelLost((code, culprit) => this.#kernelLost(code, culprit))
      this.onMessage('*', (client, type, payload) => this.#message(client, type, payload))
      this.#ticker = startFixedRateTicker(TICK_MS, () => this.#tick())
      this.#timers.push(
        setInterval(() => void this.#renew(), limits.processLeaseRenewMs),
        setInterval(() => void this.#housekeeping(), 1_000),
      )
      log('room.opened', { roomId: this.roomId, generation: runtime.opened.generation })
    }

    /** Uma gravação de lugar por vez, na ordem em que a sala pediu. */
    #write<T>(task: () => Promise<T>): Promise<T> {
      const run = this.#writes.then(task, task)
      this.#writes = run.catch(() => undefined)
      return run
    }

    /**
     * A entrada do socket: o bilhete assinado pelo serviço, com a prova da borda, tem de ser
     * desta sala, desta geração, desta reserva de socket (`sessionId`) e de quem recebeu o lugar.
     * O `jti` é consumido junto com a reserva. A recusa sai como erro do Colyseus com o código do
     * contrato na mensagem (`ROOM_JOIN_REFUSED_CODE`), nunca texto interno.
     */
    override async onAuth(
      client: Client,
      options: { profileId?: unknown },
      context: AuthContext,
    ): Promise<ConsumedConnection> {
      try {
        return await this.#admit(client, options, context)
      } catch (error) {
        if (!(error instanceof RoomRefusal)) log('room.join_failed', { ...errorLogFields(error) })
        throw new ServerError(ROOM_JOIN_REFUSED_CODE, refusalOf(error))
      }
    }

    async #admit(
      client: Client,
      options: { profileId?: unknown },
      context: AuthContext,
    ): Promise<ConsumedConnection> {
      const runtime = this.#runtime
      if (this.#ending && this.#passing) throw new RoomRefusal('SERVICE_UNAVAILABLE')
      if (!runtime || this.#ending) throw new RoomRefusal('STALE_GENERATION')
      const profileId = options?.profileId
      // Sem anfitrião, a sala não recebe gente nova: só volta quem já tem lugar no jogo (quem
      // hospedava ou quem caiu e volta no prazo; ao voltar, pode receber a vez).
      if (
        this.#hostlessSince !== null &&
        (typeof profileId !== 'string' ||
          (profileId.toLowerCase() !== runtime.opened.hostProfileId &&
            !this.#holdsSlot(profileId.toLowerCase())))
      )
        throw new RoomRefusal('STALE_GENERATION')
      if (typeof profileId !== 'string' || !UUID.test(profileId))
        throw new RoomRefusal('TICKET_INVALID')
      const claims = deps.admission.verify(context.headers)
      if (
        !claims ||
        claims.room !== runtime.opened.roomId ||
        claims.gen !== runtime.opened.generation ||
        claims.sid !== client.sessionId ||
        claims.sub !== profileId.toLowerCase()
      )
        throw new RoomRefusal('TICKET_INVALID')
      const ticket = deps.admission.use(claims)
      return this.#write(async (): Promise<ConsumedConnection> => {
        const seat = await deps.store.consumeFor({
          roomId: runtime.opened.roomId,
          generation: runtime.opened.generation,
          profileId,
          ticket,
        })
        const connection = (this.#connections.get(seat.profileId) ?? 0) + 1
        this.#connections.set(seat.profileId, connection)
        this.#consumedAt.set(seat.profileId, now())
        deps.onConsumed?.(runtime.opened.roomId, seat.profileId)
        return { ...seat, connection }
      })
    }

    override onJoin(client: Client, _options: unknown, seat: ConsumedConnection) {
      const runtime = this.#runtime!
      if (seat.connection !== this.#connections.get(seat.profileId)) {
        // Outra conexão desta pessoa já consumiu depois desta: esta não vale mais.
        client.leave(ROOM_CLOSE_CODES.replaced)
        return
      }
      const identity = identityOf(seat)
      const droppedAt = this.#droppedAt.get(seat.profileId)
      if (droppedAt !== undefined) {
        this.#droppedAt.delete(seat.profileId)
        observe.reconnect?.(now() - droppedAt)
      }
      const previous = this.#bindings.get(seat.profileId)
      this.#bindings.set(seat.profileId, {
        client,
        seat,
        identity,
        budget: new ConnectionBudget(now()),
        needsSnapshot: true,
        deltas: null,
        consented: false,
      })
      this.#bySession.set(client.sessionId, seat.profileId)
      if (
        previous &&
        previous.client !== client &&
        this.#bySession.delete(previous.client.sessionId)
      ) {
        // Troca de conexão: a antiga (ainda aberta) sai sem levar o lugar junto.
        previous.client.leave(ROOM_CLOSE_CODES.replaced)
      }
      try {
        // O mesmo ocupante (reconexão) não muda nada; um ocupante novo entra só depois de o
        // antigo sair do kernel.
        runtime.authority.occupy(seat.slot as PlayerSlot, identity)
      } catch (error) {
        this.#refuse(client, refusalOf(error))
      }
      // Quem entrou por pedido aprovado é reconferido: na entrada e de tempos em tempos. Reconexão
      // conserva a vigia existente. A equipe continua sujeita à verificação de bloqueio.
      // O autor fica de fora: os direitos dele são os da sala. Quem herdou a vez segue conferido.
      if (
        deps.rights?.recheckSeat &&
        seat.profileId !== runtime.opened.authorProfileId &&
        !this.#seatRights.has(seat.profileId)
      ) {
        const wall = wallClock()
        this.#seatRights.set(
          seat.profileId,
          new RightsWatch(new Date(wall + SEAT_PROOF_MS), new Date(wall)),
        )
      }
      // Quem hospedava voltou no prazo: a sala tem anfitrião de novo.
      if (seat.profileId === runtime.opened.hostProfileId) {
        const wasHostless = this.#hostlessSince !== null
        this.#hostlessSince = null
        this.#hostGone = null
        this.#hostSeen = true
        if (wasHostless) this.#setHostless(null)
      }
      this.#emptySince = null
      this.#broadcastInfo()
    }

    override async onLeave(client: Client, code?: number) {
      const profileId = this.#bySession.get(client.sessionId)
      if (!profileId) return
      this.#bySession.delete(client.sessionId)
      const binding = this.#bindings.get(profileId)
      if (!binding || binding.client !== client) return
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      const slot = binding.seat.slot as PlayerSlot
      if (code === CloseCode.CONSENTED || binding.consented) {
        this.#droppedAt.delete(profileId)
        this.#bindings.delete(profileId)
        this.#seatRights.delete(profileId)
        if (runtime.authority.occupant(slot) === binding.identity) {
          this.#ready.delete(slot)
          runtime.authority.leave(slot)
        }
        this.#broadcastInfo()
        await this.#persist({ kind: 'left', profileId, connection: binding.seat.connection })
        if (profileId === runtime.opened.hostProfileId) {
          this.#hostGone = profileId
          await this.#handOver()
        }
        return
      }
      // Queda: o lugar e a época ficam guardados pelo prazo de reconexão (a volta passa de novo
      // pela reserva da borda, que conserva lugar e época). A varredura tira quem não voltar.
      // MP-39 a 43: quem caiu não segura mais o movimento (a soltura pode ter ido com o socket).
      if (runtime.authority.occupant(slot) === binding.identity)
        runtime.authority.releaseMovement(slot)
      this.#waiting = true
      if (this.#droppedAt.size < ACK_WATCH_LIMIT) this.#droppedAt.set(profileId, now())
      await this.#persist({ kind: 'dropped', profileId, connection: binding.seat.connection })
    }

    /**
     * Grava saída ou queda na fila das gravações. Só vale para a conexão que caiu ou saiu: se a
     * pessoa já voltou por outra conexão, a gravação antiga não marca nada. Erro do banco não se
     * perde: a gravação volta para a fila de novas tentativas e a varredura confere o resultado.
     */
    #persist(write: PendingWrite): Promise<void> {
      const runtime = this.#runtime
      if (!runtime) return Promise.resolve()
      return this.#write(async () => {
        if (this.#connections.get(write.profileId) !== write.connection) return
        try {
          if (write.kind === 'left') await deps.store.left(runtime.opened.roomId, write.profileId)
          else await deps.store.dropped(runtime.opened.roomId, write.profileId)
        } catch (error) {
          log('room.seat_write_failed', {
            roomId: this.roomId,
            kind: write.kind,
            ...errorLogFields(error),
          })
          this.#pendingWrites.push(write)
          this.#waiting = true
        }
      })
    }

    /**
     * Confere no banco quem ainda tem o lugar. O ocupante que a sala conhece é perfil + época; se
     * o banco não tem mais esse ocupante no lugar (saiu, venceu a reconexão ou outra pessoa pegou
     * o lugar), ele sai do kernel, e a conexão dele, se ainda houver, sai da sala.
     */
    async #sweepSeats() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#sweeping) return
      this.#sweeping = true
      try {
        const rows = await this.#write(() => deps.store.seats(runtime.opened.roomId))
        this.#waiting =
          rows.some((row) => row.status !== 'connected') || this.#pendingWrites.length > 0
        let changed = false
        const live = new Set(
          [...this.#bindings.values()]
            .filter((binding) => this.#bySession.has(binding.client.sessionId))
            .map((binding) => binding.identity),
        )
        for (const slot of PLAYER_SLOTS) {
          const occupant = runtime.authority.occupant(slot)
          if (!occupant) continue
          const row = rows.find((item) => item.slot === slot)
          if (row && identityOf(row) === occupant) {
            // Sem conexão viva e sem volta em andamento, mas ainda "conectado" no banco: a queda
            // se perdeu (erro ou corrida). A sala grava a queda agora; o prazo de reconexão conta.
            const consumedAt = this.#consumedAt.get(row.profileId) ?? -Infinity
            if (
              row.status === 'connected' &&
              !row.returning &&
              !live.has(occupant) &&
              now() - consumedAt > JOIN_GRACE_MS
            )
              void this.#persist({
                kind: 'dropped',
                profileId: row.profileId,
                connection: this.#connections.get(row.profileId) ?? 0,
              })
            continue
          }
          for (const [profileId, binding] of this.#bindings) {
            if (binding.identity !== occupant) continue
            this.#bindings.delete(profileId)
            if (this.#bySession.delete(binding.client.sessionId))
              binding.client.leave(ROOM_CLOSE_CODES.replaced)
          }
          this.#ready.delete(slot)
          runtime.authority.leave(slot)
          changed = true
        }
        if (changed) this.#broadcastInfo()
        // Quem hospedava caiu e não voltou no prazo: a vez passa adiante.
        const host = runtime.opened.hostProfileId
        if (
          this.#hostSeen &&
          this.#hostGone === null &&
          !this.#bindings.has(host) &&
          !rows.some((row) => row.profileId === host)
        ) {
          this.#hostGone = host
          void this.#handOver()
        }
      } catch (error) {
        log('room.sweep_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      } finally {
        this.#sweeping = false
      }
    }

    #bindingOf(client: Client): Binding | null {
      const profileId = this.#bySession.get(client.sessionId)
      const binding = profileId ? this.#bindings.get(profileId) : undefined
      return binding && binding.client === client ? binding : null
    }

    #isHost(binding: Binding): boolean {
      return binding.seat.profileId === this.#runtime?.opened.hostProfileId
    }

    #refuse(client: Client, code: MultiplayerErrorCode, operationId: string | null = null) {
      const message: RoomRefusedMessage = { code, operationId }
      client.send(ROOM_SERVER_MESSAGES.refused, message)
    }

    /** Falha do kernel: com a rodada aberta, a sala acaba; sem rodada, só o pedido é recusado. */
    async #kernelError(client: Client, error: RoomKernelError) {
      // A rodada está voltando num processo novo (MP-18): só este pedido é recusado.
      if (this.#kernelRecovery) this.#refuse(client, error.code)
      else if (this.#runtime?.authority.status === 'failed') await this.#fail(error.code)
      else this.#refuse(client, error.code)
    }

    async #message(client: Client, type: string | number, payload: unknown) {
      const binding = this.#bindingOf(client)
      const runtime = this.#runtime
      if (!binding || !runtime || this.#ending) return
      // MP-18: a rodada está voltando num processo novo do kernel; a mensagem espera, na ordem.
      if (this.#kernelRecovery) {
        await this.#kernelRecovery
        if (this.#ending || this.#bindingOf(client) !== binding) return
      }
      // MP-25: o fim do direito vale no instante T, não na próxima volta da limpeza (1 s).
      if (this.#pastAccessEnd(binding.seat.profileId)) return
      const at = now()
      const parsed = parseRoomClientMessage(type, payload)
      if (!parsed.ok) {
        if (binding.budget.violation()) client.leave(ROOM_CLOSE_CODES.protocol)
        else this.#refuse(client, 'PROTOCOL_MISMATCH')
        return
      }
      const { message } = parsed
      const authority = runtime.authority
      const operationId =
        message.type === ROOM_CLIENT_MESSAGES.command ? message.value.operationId : null
      try {
        if (message.type === ROOM_CLIENT_MESSAGES.input) {
          if (!binding.budget.input(at)) return
          // A vaga no kernel que é DESTE ocupante; sem ela (ainda entrando), o controle não vale.
          const seat = authority.seatOf(binding.identity)
          if (!seat) return
          authority.receiveInput(seat.slot, seat.seatEpoch, message.value)
          return
        }
        if (message.type === ROOM_CLIENT_MESSAGES.react) {
          // Uma reação a cada 2 s por pessoa (MP-45); a recusa não conta como reação.
          const last = this.#lastReaction.get(binding.seat.profileId) ?? null
          if (!binding.budget.action(at) || !reactionAllowedAt(last, at)) {
            this.#refuse(client, 'RATE_LIMITED')
            return
          }
          this.#lastReaction.set(binding.seat.profileId, at)
          this.#broadcastReaction({
            slot: binding.seat.slot as RoomReactionEvent['slot'],
            reaction: message.value.reaction,
          })
          return
        }
        if (!binding.budget.action(at)) {
          this.#refuse(client, 'RATE_LIMITED', operationId)
          return
        }
        switch (message.type) {
          case ROOM_CLIENT_MESSAGES.command: {
            const seat = authority.seatOf(binding.identity)
            if (!seat) throw new AuthorityError('STALE_GENERATION')
            // O ACK sai quando a ação está no diário durável (6.5): reenvio de uma ação já
            // confirmada (inclusive antes de uma retomada) recebe o ACK de novo, sem entrar outra vez.
            const receipt = authority.receiveCommand(seat.slot, seat.seatEpoch, message.value)
            const watch = `${binding.seat.profileId}|${message.value.operationId.toLowerCase()}`
            if (
              receipt === 'queued' &&
              this.#commandAt.size < ACK_WATCH_LIMIT &&
              !this.#commandAt.has(watch)
            )
              this.#commandAt.set(watch, at)
            if (receipt === 'confirmed')
              client.send(ROOM_SERVER_MESSAGES.ack, { operationId: message.value.operationId })
            return
          }
          case ROOM_CLIENT_MESSAGES.ready: {
            const slot = binding.seat.slot as PlayerSlot
            if (authority.status === 'lobby' && authority.occupant(slot) === binding.identity) {
              this.#ready.add(slot)
              this.#broadcastInfo()
            }
            return
          }
          case ROOM_CLIENT_MESSAGES.leave:
            binding.consented = true
            client.leave(CloseCode.CONSENTED)
            return
          case ROOM_CLIENT_MESSAGES.protocol:
            // MP-58: a conexão escolhe o protocolo. Com deltas, a próxima entrega é o retrato
            // inteiro (a base) e as seguintes, o delta sobre a anterior.
            if (message.value.version >= ROOM_DELTA_PROTOCOL_VERSION)
              binding.deltas ??= new SnapshotDeltaSender()
            else binding.deltas = null
            binding.needsSnapshot = true
            return
          case ROOM_CLIENT_MESSAGES.start:
          case ROOM_CLIENT_MESSAGES.pause:
          case ROOM_CLIENT_MESSAGES.resume:
          case ROOM_CLIENT_MESSAGES.restart:
            if (!this.#isHost(binding)) throw new RoomRefusal('SPACE_FORBIDDEN')
            await this.#hostControl(message.type)
            return
        }
      } catch (error) {
        if (error instanceof RoomKernelError) return this.#kernelError(client, error)
        this.#refuse(client, refusalOf(error), operationId)
      }
    }

    async #hostControl(type: string) {
      if (this.#roundStarting || this.#kernelRecovery) throw new RoomRefusal('ADMISSION_PENDING')
      const runtime = this.#runtime!
      const authority = runtime.authority
      if (type === ROOM_CLIENT_MESSAGES.start) {
        const roster = authority.players
        // Prontidão: todos os que estão na sala disseram que estão prontos.
        if (roster.some((slot) => !this.#ready.has(slot)))
          throw new RoomRefusal('ADMISSION_PENDING')
        // A rodada nova só aparece depois do checkpoint dela (o ponto de partida da retomada);
        // até lá nenhum tick avança. Sem a trava, o tick do intervalo confirmava e entregava o
        // primeiro retrato enquanto a captura do kernel ainda corria (antes do checkpoint).
        this.#roundStarting = true
        try {
          // O banco grava "partida rodando" ANTES: sem a gravação, nenhuma partida começa pela metade.
          try {
            await deps.store.markRunning(runtime.opened.roomId, runtime.opened.generation)
          } catch (error) {
            if (error instanceof RoomRefusal) throw error
            throw new RoomRefusal('SERVICE_UNAVAILABLE')
          }
          const report = await authority.start()
          this.#lobbySince = null
          this.#queue.push(report)
          await this.#phaseCheckpoint()
          await this.#confirm()
        } finally {
          this.#roundStarting = false
        }
      } else if (type === ROOM_CLIENT_MESSAGES.pause) {
        authority.pause()
        void this.#phaseCheckpoint()
      } else if (type === ROOM_CLIENT_MESSAGES.resume) {
        authority.resume()
        void this.#phaseCheckpoint()
      } else {
        await authority.restart()
        this.#ready.clear()
        this.#lobbySince = deadline()
        void this.#phaseCheckpoint()
      }
      this.#broadcastInfo()
    }

    /** Checkpoint de troca de fase: obrigatório (fica pendente se falhar; nada passa na frente). */
    async #phaseCheckpoint() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || !runtime.durability.durable || this.#kernelRecovery) return
      try {
        await runtime.durability.checkpoint(() => this.#captureCheckpoint(runtime), true)
      } catch (error) {
        log('room.checkpoint_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      }
    }

    async #captureCheckpoint(runtime: RoomRuntime) {
      const captured = await runtime.authority.capture()
      this.#lastCheckpointAt = now()
      this.#lastCheckpointSeq = captured.snapshot.seq
      return captured
    }

    /** Checkpoint periódico: falhou, o último bom continua valendo. */
    async #periodicCheckpoint() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || !runtime.durability.durable || this.#kernelRecovery) return
      const status = runtime.authority.status
      if (status !== 'running' && status !== 'paused') return
      if (runtime.authority.seq === this.#lastCheckpointSeq) return
      this.#lastCheckpointAt = now()
      // MP-58: a posição só conta como "já tem checkpoint" depois que ele ficou durável. Antes, a
      // captura marcava a posição: com o R2 fora, a sala parada (cauda velha) nunca tentava de novo
      // na mesma posição e fechava com `durability-lost` mesmo depois de o R2 voltar.
      const previous = this.#lastCheckpointSeq
      const taken: { seq: number | null } = { seq: null }
      try {
        await runtime.durability.checkpoint(async () => {
          const captured = await this.#captureCheckpoint(runtime)
          taken.seq = captured.snapshot.seq
          return captured
        })
      } catch (error) {
        if (taken.seq !== null && this.#lastCheckpointSeq === taken.seq)
          this.#lastCheckpointSeq = previous
        log('room.checkpoint_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      }
    }

    /**
     * Confirma o tick que esperava o diário: grava (com a posse conferida no banco), e só então
     * entrega o estado, os resultados e os ACKs. Falhou, nada sai; a próxima tentativa repete.
     *
     * MP-58: gravação em grupo. Uma gravação por vez cobre TODOS os quadros anotados até ela
     * começar; enquanto ela voa, a sala segue simulando (até `MAX_TICKS_AHEAD`), e os ticks de trás
     * esperam na fila. Antes, cada tick com efeito parava a sala até o banco responder: com uma
     * regra de relógio do servidor (efeito em todo tick), a sala andava no ritmo da ida e volta ao
     * banco (13 Hz no runner, 7 Hz com 40 ms de R2). Nada muda no que sai: estado, resultado e ACK
     * só depois do diário durável; o quadro não durável nunca foi visto e some na queda.
     */
    #confirm(): Promise<boolean> {
      this.#confirming ??= (async () => {
        const runtime = this.#runtime
        if (!runtime || !this.#queue.some((report) => report.irreversible)) return true
        try {
          await runtime.durability.commit()
        } catch (error) {
          log('room.journal_failed', {
            roomId: this.roomId,
            ...errorLogFields(error),
          })
          return false
        }
        this.#lastFlushAt = now()
        // Posse vencida no meio da gravação: não confirma (outro processo pode retomar). Nem depois
        // do fim do direito (MP-25): a gravação em grupo não solta confirmação depois de T.
        if (this.#ending || !this.#lease.fresh(now()) || this.#pastAccessEnd(null)) return false
        const durable = runtime.durability.durableSeq
        runtime.authority.markDurable(durable)
        this.#release(durable)
        return true
      })()
        .finally(() => {
          this.#confirming = null
        })
        .then((ok) => {
          // Ficou tick com efeito anotado depois que esta gravação começou: a próxima já sai. Se
          // falhou, quem tenta de novo é o tick seguinte (nunca um laço colado no banco fora).
          if (ok && !this.#ending && this.#queue.some((report) => report.irreversible))
            void this.#confirm()
          return ok
        })
      return this.#confirming
    }

    /** Entrega, em ordem, o que o diário durável já cobre (e o movimento que vinha atrás). */
    #release(durable: number) {
      while (this.#queue.length) {
        const report = this.#queue[0]!
        // A abertura da rodada (sem quadro) vale pelo checkpoint dela, gravado antes.
        if (report.irreversible && report.journal && report.journal.seq > durable) break
        this.#queue.shift()
        this.#deliver(report)
        const ackAt = now()
        for (const command of report.commands) {
          this.#clientOf(command.occupant)?.client.send(ROOM_SERVER_MESSAGES.ack, {
            operationId: command.operationId,
          })
          const watch = `${occupantProfile(command.occupant)}|${command.operationId.toLowerCase()}`
          const receivedAt = this.#commandAt.get(watch)
          if (receivedAt !== undefined) {
            this.#commandAt.delete(watch)
            observe.ack?.(ackAt - receivedAt)
          }
        }
        if (report.joined.length || report.left.length || report.joinRefused.length)
          this.#broadcastInfo()
      }
    }

    /** Descarga regular do diário (movimento): não bloqueia o tick, uma por vez. */
    async #flushJournal() {
      const runtime = this.#runtime
      if (!runtime || this.#flushing || this.#ending) return
      this.#flushing = true
      try {
        await runtime.durability.commit()
        this.#lastFlushAt = now()
        runtime.authority.markDurable(runtime.durability.durableSeq)
      } catch (error) {
        log('room.journal_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      } finally {
        this.#flushing = false
      }
    }

    /** Há quanto tempo o diário tem coisa não durável (ms), ou 0. */
    #durableLag(at: number): number {
      const durability = this.#runtime?.durability
      const since = durability?.pendingSince ?? null
      const tail = durability?.tailSince ?? null
      const pending = since === null ? 0 : at - since
      const uncovered = tail === null ? 0 : at - tail - TAIL_WITHOUT_CHECKPOINT_MS
      return Math.max(pending, uncovered)
    }

    async #tick() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#ticking || this.#roundStarting || this.#kernelRecovery)
        return
      // Posse vencida (banco pendurado ou recusando): nenhuma confirmação a mais.
      if (!this.#lease.fresh(now()))
        return this.#end('lease-expired', ROOM_CLOSE_CODES.fenced, false)
      // MP-25: nenhum passo (nem confirmação pendente) depois de T.
      if (this.#pastAccessEnd(null)) return
      if (runtime.authority.status !== 'running') {
        // Pausada ou no saguão: o que ficou na fila ainda sai quando o diário a cobrir.
        if (this.#queue.length) void this.#confirm()
        return
      }
      this.#ticking = true
      const run = Promise.withResolvers<void>()
      this.#tickRun = run.promise
      try {
        // Prefixo durável atrasado demais (banco ou armazenamento fora): a sala não avança.
        if (this.#durableLag(now()) > DURABLE_LAG_LIMIT_MS) return
        // No máximo 1 s de simulação à frente do diário: depois, a sala espera a gravação.
        if (this.#queue.length >= MAX_TICKS_AHEAD) {
          void this.#confirm()
          return
        }
        const stepStartedAt = now()
        const report = await runtime.authority.step()
        observe.tickStep?.(now() - stepStartedAt)
        if (report?.kernelWorkMs !== undefined)
          observe.kernelWork?.(report.kernelWorkMs, runtime.dimension)
        if (report?.kernelCpuMs !== undefined)
          observe.kernelCpu?.(report.kernelCpuMs, runtime.dimension)
        if (report && !this.#ending) {
          if (report.journal) runtime.durability.record(report.journal)
          if (report.irreversible || this.#queue.length) {
            this.#queue.push(report)
            // Não espera: a gravação em grupo corre ao lado do tick seguinte.
            if (report.irreversible) void this.#confirm()
          } else {
            this.#deliver(report)
            if (report.joined.length || report.left.length || report.joinRefused.length)
              this.#broadcastInfo()
          }
        }
      } catch (error) {
        // A autoridade ocupada só pula este tick; o kernel que falhou acaba a sala, a não ser que
        // a sala seja só vizinha do processo que caiu (MP-18: a retomada da rodada já começou).
        if (!(error instanceof AuthorityError) && !this.#kernelRecovery)
          await this.#fail(refusalOf(error))
      } finally {
        this.#ticking = false
        run.resolve()
      }
    }

    /** A conexão viva do ocupante dono desta vaga no kernel. */
    #clientOf(occupant: string): Binding | null {
      for (const binding of this.#bindings.values())
        if (binding.identity === occupant && this.#bySession.has(binding.client.sessionId))
          return binding
      return null
    }

    #deliver(report: TickReport) {
      const at = now()
      for (const delivery of report.deliveries) {
        const binding = this.#clientOf(delivery.occupant)
        if (!binding) continue
        const due =
          delivery.urgent || binding.needsSnapshot || report.tick % DELIVERY_EVERY_TICKS === 0
        if (!due) continue
        // O que vai: o retrato inteiro (protocolo 1, a base, a referência de cada segundo) ou o
        // delta sobre a entrega anterior desta conexão.
        const outgoing: SnapshotDelivery = binding.deltas
          ? binding.deltas.plan(delivery.snapshot)
          : { kind: 'full', body: delivery.snapshot }
        const bytes = encoder.encode(JSON.stringify(outgoing.body)).length
        const plan = planDelivery({
          bytes,
          queue: binding.budget.sendQueue(bufferedBytes(binding.client), at),
          fitsOutput: (size) => this.#output.spend(size, at),
        })
        if (plan === 'too-large') {
          void this.#fail('RUNTIME_BUDGET_EXCEEDED')
          return
        }
        if (plan === 'drop') {
          binding.client.leave(ROOM_CLOSE_CODES.slow)
          continue
        }
        if (plan === 'skip') {
          // O que não saiu não vira base: o próximo delta continua sobre o que a pessoa recebeu.
          binding.needsSnapshot = true
          continue
        }
        if (outgoing.kind === 'full')
          binding.client.send(ROOM_SERVER_MESSAGES.snapshot, delivery.snapshot)
        else binding.client.send(ROOM_SERVER_MESSAGES.delta, outgoing.body)
        binding.deltas?.sent(delivery.snapshot, outgoing)
        binding.needsSnapshot = false
        observe.snapshotSent?.(bytes, outgoing.kind)
      }
    }

    /**
     * A reação vai a todos os jogadores conectados (inclusive quem reagiu), só com o número do
     * lugar. Não passa pelo kernel nem pelo diário: é conversa da sala, não estado do jogo. Quem
     * desligou "Mostrar as reações dos outros" esconde na própria tela.
     */
    #broadcastReaction(event: RoomReactionEvent) {
      for (const binding of this.#bindings.values()) {
        if (!this.#bySession.has(binding.client.sessionId)) continue
        binding.client.send(ROOM_SERVER_MESSAGES.reaction, event)
      }
    }

    #broadcastInfo() {
      const runtime = this.#runtime
      if (!runtime) return
      const authority = runtime.authority
      const host = this.#bindings.get(runtime.opened.hostProfileId)
      const status =
        authority.status === 'running' || authority.status === 'paused' ? authority.status : 'lobby'
      for (const binding of this.#bindings.values()) {
        if (!this.#bySession.has(binding.client.sessionId)) continue
        const slot = binding.seat.slot as PlayerSlot
        const info: RoomInfoMessage = {
          version: 1,
          status: this.#ending ? 'closing' : status,
          round: authority.round,
          minimumPlayers: runtime.opened.manifest.minimumPlayers,
          players: authority.players,
          ready: [...this.#ready].sort(),
          hostSlot: (host?.seat.slot as PlayerSlot | undefined) ?? null,
          you: {
            slot,
            seatEpoch: authority.seatOf(binding.identity)?.seatEpoch ?? binding.seat.seatEpoch,
          },
          // MP-58: a sala sabe delta; quem também sabe pede (`mp.protocol`).
          protocol: ROOM_PROTOCOL_VERSION,
        }
        binding.client.send(ROOM_SERVER_MESSAGES.room, info)
      }
    }

    async #renew() {
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      // Uma renovação em voo por vez; o instante que conta é o de antes do pedido.
      const startedAt = this.#lease.begin(now())
      if (startedAt === null) return
      let owned: boolean
      try {
        owned = await deps.store.renew(runtime.opened.roomId, runtime.opened.generation)
        if (owned) this.#lease.succeeded(startedAt)
        else this.#lease.failed()
      } catch (error) {
        this.#lease.failed()
        log('room.lease_renew_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
        owned = this.#lease.fresh(now())
      }
      // Sem posse, a sala não confirma mais nada: outro dono, outra geração ou sala fechada.
      if (!owned) await this.#end('lease-lost', ROOM_CLOSE_CODES.fenced, false)
    }

    async #housekeeping() {
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      // As ações que nunca tiveram ACK (recusadas no kernel) e as quedas sem volta saem da medida.
      const stale = now() - ACK_WATCH_MS
      for (const [watch, receivedAt] of this.#commandAt)
        if (receivedAt < stale) this.#commandAt.delete(watch)
      for (const [profileId, droppedAt] of this.#droppedAt)
        if (droppedAt < stale) this.#droppedAt.delete(profileId)
      if (!this.#lease.fresh(now()))
        return this.#end('lease-expired', ROOM_CLOSE_CODES.fenced, false)
      const wall = wallClock()
      const verdict = this.#rights.next(wall)
      if (verdict === 'expired') return this.#accessEnded()
      if (verdict === 'recheck') void this.#recheckRights(wall)
      // MP-25: a conferência da publicação que ficou sem resposta tenta de novo.
      if (
        this.#publicationPending &&
        !this.#publicationChecking &&
        now() >= this.#publicationRetryAt
      )
        void this.#recheckPublication()
      // O aviso que não fechou nada sai da medida.
      if (this.#noticeAt !== null && now() - this.#noticeAt > NOTICE_WATCH_MS) this.#noticeAt = null
      if (this.#hostlessSince !== null && now() - this.#hostlessSince >= HOSTLESS_CLOSE_MS)
        return this.#end('host-left', ROOM_CLOSE_CODES.ended, true)
      // A vez ainda não passou (erro do banco, ninguém conectado ou alguém voltando): tenta de novo.
      if (this.#hostGone !== null) void this.#handOver()
      // O banco ainda não tem o estado "sem anfitrião" atual (erro na gravação): tenta de novo.
      if (!this.#hostlessStored) void this.#storeHostless()
      for (const [profileId, watch] of this.#seatRights) {
        const seatVerdict = watch.next(wall)
        if (seatVerdict === 'expired') {
          this.#seatRights.delete(profileId)
          void this.remove(profileId, 'ACCESS_ENDED')
        } else if (seatVerdict === 'recheck') void this.#recheckSeat(profileId, watch, wall)
      }
      const at = now()
      // Sem durabilidade de volta no prazo da retomada, a sala acaba com motivo.
      if (this.#durableLag(at) > RECOVERY_WINDOW_MS)
        return this.#end('durability-lost', ROOM_CLOSE_CODES.failed, true)
      if (!this.#queue.length && at - this.#lastFlushAt >= JOURNAL_FLUSH_MS) {
        this.#lastFlushAt = at
        void this.#flushJournal()
      }
      if (at - this.#lastCheckpointAt >= CHECKPOINT_EVERY_MS) void this.#periodicCheckpoint()
      for (const write of this.#pendingWrites.splice(0)) await this.#persist(write)
      const live = new Set(
        [...this.#bindings.values()]
          .filter((binding) => this.#bySession.has(binding.client.sessionId))
          .map((binding) => binding.identity),
      )
      // Ocupante sem conexão viva: confere no banco quem ainda tem lugar guardado.
      if (
        this.#waiting ||
        PLAYER_SLOTS.some((slot) => {
          const occupant = runtime.authority.occupant(slot)
          return occupant !== null && !live.has(occupant)
        })
      )
        await this.#sweepSeats()
      // MP-19: os prazos de convivência no relógio deles (o mesmo do processo fora dos testes).
      const idleAt = deadline()
      if (live.size > 0 || this.#waiting) this.#emptySince = null
      else this.#emptySince ??= idleAt
      if (this.#emptySince !== null && idleAt - this.#emptySince >= limits.emptyRoomMs)
        return this.#end('empty', ROOM_CLOSE_CODES.ended, true)
      if (
        runtime.authority.status === 'lobby' &&
        this.#lobbySince !== null &&
        idleAt - this.#lobbySince >= limits.lobbyIdleMs
      )
        return this.#end('lobby-idle', ROOM_CLOSE_CODES.ended, true)
    }

    /**
     * MP-18: o processo do kernel caiu. A rodada culpada (a que travou ou derrubou o processo)
     * acaba a sala, como sempre. A vizinha não fez nada de errado: com o diário durável, volta a
     * jogar num processo novo, nesta geração e com as mesmas conexões; sem diário, ou com o
     * processo caindo em laço, acaba com motivo.
     */
    #kernelLost(code: MultiplayerErrorCode, culprit: boolean) {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#kernelRecovery) return
      const at = now()
      this.#kernelRecoveries = this.#kernelRecoveries.filter(
        (when) => at - when < KERNEL_RECOVERY_WINDOW_MS,
      )
      if (
        culprit ||
        !runtime.durability.durable ||
        this.#kernelRecoveries.length >= KERNEL_RECOVERY_LIMIT
      ) {
        void this.#fail(code)
        return
      }
      this.#kernelRecoveries.push(at)
      this.#kernelRecovery = this.#recoverKernel(runtime).finally(() => {
        this.#kernelRecovery = null
      })
    }

    /**
     * A rodada volta: espera o tick e a confirmação em andamento, grava no diário o que o kernel
     * perdido já tinha calculado (quadros válidos, conferidos por hash na volta), monta a autoridade
     * nova pelo checkpoint e pelo diário durável e só então troca. Nada que o processo perdido
     * respondeu depois de morto existe (ele foi morto). Quem joga recebe o estado inteiro de novo.
     */
    async #recoverKernel(runtime: RoomRuntime) {
      log('room.kernel_lost', { roomId: this.roomId })
      try {
        await this.#tickRun
        await this.#confirming
        // MP-58: a gravação em grupo pode ter ticks com efeito na fila; saem antes da troca.
        if (this.#queue.some((report) => report.irreversible) && !(await this.#confirm()))
          throw new RoomRefusal('SERVICE_UNAVAILABLE')
        await this.#confirming
        await runtime.durability.commit()
        // O que sobrou na fila é movimento já durável: sai em ordem; a tela recebe o estado inteiro.
        this.#release(runtime.durability.durableSeq)
        this.#queue = []
        if (this.#ending) return
        const restored = await runtime.restoreKernel()
        if (this.#ending) {
          await restored.dispose()
          return
        }
        const lost = runtime.authority
        runtime.authority = restored
        await lost.dispose().catch(() => undefined)
        this.#lastCheckpointSeq = restored.seq
        for (const binding of this.#bindings.values()) {
          binding.needsSnapshot = true
          binding.deltas?.reset()
        }
        log('room.kernel_recovered', { roomId: this.roomId, seq: restored.seq })
        this.#broadcastInfo()
      } catch (error) {
        log('room.kernel_recovery_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
          reason: (error as { reason?: unknown }).reason ?? null,
        })
        await this.#fail('SERVICE_UNAVAILABLE')
      }
    }

    async #fail(code: MultiplayerErrorCode) {
      if (this.#ending) return
      log('room.failed', { roomId: this.roomId, code })
      for (const binding of this.#bindings.values())
        if (this.#bySession.has(binding.client.sessionId)) this.#refuse(binding.client, code)
      await this.#end('kernel-failed', ROOM_CLOSE_CODES.failed, true)
    }

    /** Pergunta de novo pelos direitos do autor, antes do prazo guardado. */
    async #recheckRights(wall: number) {
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      this.#rights.begin(wall)
      let result: RightsRecheck = { kind: 'unavailable' }
      try {
        if (deps.rights) result = await deps.rights.recheck(runtime.opened)
      } catch {
        result = { kind: 'unavailable' }
      }
      if (this.#ending) return
      if (result.kind === 'denied') {
        this.#rights.settle(null)
        return this.#accessEnded(result.reason)
      }
      if (result.kind === 'unavailable') log('room.rights_unavailable', { roomId: this.roomId })
      this.#rights.settle(
        result.kind === 'allowed'
          ? { accessEnd: result.accessEnd, recheckAt: result.recheckAt }
          : null,
      )
    }

    /** Pergunta de novo pela pessoa de um lugar; negado tira só ela (os colegas seguem). */
    async #recheckSeat(profileId: string, watch: RightsWatch, wall: number) {
      const runtime = this.#runtime
      if (!runtime || this.#ending || !deps.rights?.recheckSeat) return
      watch.begin(wall)
      let result: SeatRightsRecheck = { kind: 'unavailable' }
      try {
        result = await deps.rights.recheckSeat(runtime.opened, profileId)
      } catch {
        result = { kind: 'unavailable' }
      }
      if (this.#ending || this.#seatRights.get(profileId) !== watch) return
      if (result.kind === 'exempt') {
        // Sem pedido a conferir: segue só a conferência do bloqueio (expulsão com aviso perdido).
        watch.settle({ accessEnd: null, recheckAt: new Date(wallClock() + EXEMPT_SEAT_RECHECK_MS) })
        return
      }
      if (result.kind === 'denied') {
        this.#seatRights.delete(profileId)
        log('room.seat_rights_denied', { roomId: this.roomId })
        this.#noticeClosed()
        await this.remove(profileId, result.code)
        return
      }
      if (result.kind === 'unavailable')
        log('room.seat_rights_unavailable', { roomId: this.roomId })
      watch.settle(
        result.kind === 'allowed'
          ? { accessEnd: result.accessEnd, recheckAt: result.recheckAt }
          : null,
      )
    }

    /** Alguém desta pessoa ocupa um lugar no jogo (conectado agora ou guardado para a volta). */
    #holdsSlot(profileId: string): boolean {
      const runtime = this.#runtime
      if (!runtime) return false
      return PLAYER_SLOTS.some((slot) =>
        runtime.authority.occupant(slot)?.startsWith(`${profileId}:`),
      )
    }

    /** Quem tem conexão viva na sala agora. */
    #present(): string[] {
      return [...this.#bindings.entries()]
        .filter(([, binding]) => this.#bySession.has(binding.client.sessionId))
        .map(([profileId]) => profileId)
    }

    /**
     * Quem hospeda saiu de vez (5.3c): a vez passa a quem está conectado há mais tempo, entre quem
     * a sala tem conectado agora; a sala aberta passa a reconhecer o novo anfitrião. Sem ninguém
     * elegível, a sala fica sem anfitrião, não recebe gente nova e fecha no prazo. Erro do banco ou
     * sala mudada não contam o prazo: a limpeza tenta de novo a cada segundo.
     */
    async #handOver() {
      const runtime = this.#runtime
      const departing = this.#hostGone
      if (!runtime || !departing || this.#ending || this.#handingOver) return
      this.#handingOver = true
      let changed = false
      try {
        const result = await this.#write(() =>
          deps.store.transferHost(
            runtime.opened.roomId,
            runtime.opened.generation,
            departing,
            this.#present(),
          ),
        )
        // O banco é a verdade: a vez passou, mesmo que quem hospedava tenha voltado agora.
        if (result.kind === 'transferred') {
          runtime.opened.hostProfileId = result.profileId
          this.#hostlessSince = null
          // A troca já apagou o estado no banco, na mesma transação.
          this.#hostlessWall = null
          this.#hostlessStored = true
          // Quem recebeu a vez saiu enquanto a troca rodava: a vez segue adiante.
          this.#hostGone = this.#present().includes(result.profileId) ? null : result.profileId
          changed = true
          log('room.host_transferred', { roomId: this.roomId })
        } else if (
          result.kind === 'none' &&
          this.#hostGone === departing &&
          this.#hostlessSince === null
        ) {
          this.#hostlessSince = now()
          this.#setHostless(wallClock())
          changed = true
          log('room.hostless', { roomId: this.roomId })
        }
      } catch (error) {
        log('room.host_transfer_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      } finally {
        this.#handingOver = false
        if (changed) this.#broadcastInfo()
      }
    }

    /** Muda o estado "sem anfitrião" que o banco deve ter (`null`: tem anfitrião) e grava. */
    #setHostless(wall: number | null) {
      this.#hostlessWall = wall
      this.#hostlessStored = false
      void this.#storeHostless()
    }

    /**
     * Grava no banco o estado "sem anfitrião" atual, na fila das gravações. O estado mudou durante a
     * gravação: grava o novo em seguida. Erro: fica pendente e a limpeza tenta de novo a cada segundo.
     */
    async #storeHostless() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#hostlessStored || this.#storingHostless) return
      this.#storingHostless = true
      let again = false
      try {
        await this.#write(() => this.#writeHostless(runtime))
        again = !this.#hostlessStored
      } catch (error) {
        log('room.hostless_write_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      } finally {
        this.#storingHostless = false
      }
      if (again) void this.#storeHostless()
    }

    /**
     * Grava o estado lido na hora da gravação (não o de quando entrou na fila), em nome de quem
     * hospeda agora. `false` do banco: a sala mudou (outro anfitrião ou dono) e não há o que gravar
     * em nome deste anfitrião.
     */
    async #writeHostless(runtime: RoomRuntime) {
      const wall = this.#hostlessWall
      await deps.store.markHostless(
        runtime.opened.roomId,
        runtime.opened.generation,
        runtime.opened.hostProfileId,
        wall === null ? null : new Date(wall),
      )
      if (this.#hostlessWall === wall) this.#hostlessStored = true
    }

    /**
     * MP-25: passou do fim do direito, agora? A sala inteira (`expired` da vigia da sala) acaba; o
     * lugar vencido de `profileId` sai sozinho. Sem efeito na vigia (`next` só lê): a pergunta de
     * renovação continua com a limpeza. Uma pergunta em andamento não adia o fim.
     */
    #pastAccessEnd(profileId: string | null): boolean {
      const wall = wallClock()
      if (this.#rights.next(wall) === 'expired') {
        void this.#accessEnded()
        return true
      }
      const seats = profileId === null ? [...this.#seatRights.keys()] : [profileId]
      let removed = false
      for (const seat of seats) {
        if (this.#seatRights.get(seat)?.next(wall) !== 'expired') continue
        this.#seatRights.delete(seat)
        void this.remove(seat, 'ACCESS_ENDED')
        removed = true
      }
      return profileId !== null && removed
    }

    /**
     * O direito de hospedar acabou (prazo sem renovação ou revogação) ou a publicação da sala saiu
     * do ar (MP-25): a sala termina, com o motivo de cada caso.
     */
    async #accessEnded(reason: RightsDenial = 'access-ended') {
      if (this.#ending) return
      log(reason === 'publication-withdrawn' ? 'room.publication_withdrawn' : 'room.access_ended', {
        roomId: this.roomId,
      })
      const code: MultiplayerErrorCode =
        reason === 'publication-withdrawn' ? 'PUBLICATION_HIDDEN' : 'HOSTING_UNAVAILABLE'
      for (const binding of this.#bindings.values())
        if (this.#bySession.has(binding.client.sessionId)) this.#refuse(binding.client, code)
      this.#noticeClosed()
      await this.#end(reason, ROOM_CLOSE_CODES.ended, true)
    }

    /** MP-25: o aviso imediato fechou algo (a sala ou um lugar): mede desde a chegada dele. */
    #noticeClosed() {
      if (this.#noticeAt === null) return
      observe.noticeClosed?.(now() - this.#noticeAt)
      this.#noticeAt = null
    }

    /**
     * MP-25: confere se a publicação da sala continua no ar, pela fonte de sempre. Retirada fecha a
     * sala; sem resposta, tenta de novo a cada 2 s (a reconferência periódica também confere).
     */
    async #recheckPublication() {
      const runtime = this.#runtime
      if (!runtime || this.#ending || this.#publicationChecking) return
      this.#publicationChecking = true
      let verdict: PublicationVisibilityVerdict = 'unavailable'
      try {
        verdict = (await deps.rights?.publication?.(runtime.opened)) ?? 'visible'
      } catch {
        verdict = 'unavailable'
      } finally {
        this.#publicationChecking = false
      }
      if (this.#ending) return
      if (verdict === 'hidden') {
        this.#publicationPending = false
        await this.#accessEnded('publication-withdrawn')
        return
      }
      this.#publicationPending = verdict === 'unavailable'
      this.#publicationRetryAt = now() + PUBLICATION_RETRY_MS
      if (verdict === 'unavailable') log('room.publication_unavailable', { roomId: this.roomId })
    }

    /** Para o tick e os relógios da posse e da limpeza. */
    #stopTimers() {
      this.#ticker?.stop()
      this.#ticker = null
      for (const timer of this.#timers) clearInterval(timer)
      this.#timers = []
    }

    /** Fim da sala: para o tick, solta o kernel, tira todos e devolve slot e vaga no banco. */
    async #end(reason: RoomCloseReason, closeCode: number, owned: boolean) {
      if (this.#ending) return
      this.#ending = true
      // Cercada (posse perdida), a sala continua no banco e volta pela retomada em outro processo.
      this.#passing = !owned
      const runtime = this.#runtime
      this.#stopTimers()
      this.#stopLost?.()
      if (runtime) {
        await runtime.authority.dispose()
        // A sala cercada (posse perdida) não fecha nem altera a linha: a varredura do serviço
        // fecha a sala sem dono quando a posse vence.
        if (owned)
          await deps.store
            .close(runtime.opened.roomId, runtime.opened.generation, reason)
            .catch((error) =>
              log('room.close_failed', {
                roomId: this.roomId,
                ...errorLogFields(error),
              }),
            )
      }
      for (const binding of this.#bindings.values())
        if (this.#bySession.has(binding.client.sessionId)) binding.client.leave(closeCode)
      this.#bindings.clear()
      this.#bySession.clear()
      log('room.ended', { roomId: this.roomId, reason })
      await this.disconnect(closeCode).catch(() => undefined)
    }

    /**
     * Drenagem (6.6, MP-24): a sala sai deste processo sem fechar. Para de avançar, grava o diário
     * e um checkpoint, solta a posse no banco e tira os jogadores com "posse perdida" (eles voltam
     * pela borda com admissão nova, no nó que eleger a sala). O diário é a fonte da retomada: se o
     * checkpoint falhar, a retomada repete o diário desde o último bom. `false`: a sala não é
     * durável ou já não era deste processo (nada solto).
     */
    async transfer(): Promise<boolean> {
      const runtime = this.#runtime
      if (!runtime || this.#ending || !runtime.durability.durable) return false
      this.#ending = true
      this.#passing = true
      this.#stopTimers()
      this.#stopLost?.()
      let released = false
      try {
        // O checkpoint periódico em voo termina ANTES da soltura (com o `#ending`, nenhum outro
        // nasce): depois dela, o registro dele seria recusado e o objeto ficaria órfão no R2.
        await runtime.durability.settle()
        await this.#confirming
        // O estado "sem anfitrião" vai junto: a sala retomada lê o que o banco tem. Falha aqui não
        // impede soltar a posse (a retomada recomeça o prazo do zero, no pior caso).
        await this.#writes
        if (!this.#hostlessStored)
          await this.#writeHostless(runtime).catch((error) =>
            log('room.hostless_write_failed', {
              roomId: this.roomId,
              ...errorLogFields(error),
            }),
          )
        await runtime.durability.commit()
        try {
          await runtime.durability.checkpoint(() => runtime.authority.capture(), true)
        } catch (error) {
          log('room.transfer_checkpoint_failed', {
            roomId: this.roomId,
            ...errorLogFields(error),
          })
        }
        released = await deps.store.release(runtime.opened.roomId, runtime.opened.generation)
      } catch (error) {
        log('room.transfer_failed', {
          roomId: this.roomId,
          ...errorLogFields(error),
        })
      }
      await runtime.authority.dispose()
      for (const binding of this.#bindings.values())
        if (this.#bySession.has(binding.client.sessionId))
          binding.client.leave(ROOM_CLOSE_CODES.fenced)
      this.#bindings.clear()
      this.#bySession.clear()
      log('room.transferred', { roomId: this.roomId, released })
      await this.disconnect(ROOM_CLOSE_CODES.fenced).catch(() => undefined)
      return released
    }

    /**
     * O serviço tira uma pessoa (expulsão, 5.3c): recusa com o código do contrato e sai pelo
     * caminho da saída consentida (o kernel solta o lugar e o banco grava a saída). Quem não está
     * conectado já saiu no banco; a varredura tira o lugar do kernel.
     */
    async remove(
      profileId: string,
      code: MultiplayerErrorCode = 'SPACE_FORBIDDEN',
    ): Promise<boolean> {
      if (this.#ending) return false
      this.#seatRights.delete(profileId)
      const binding = this.#bindings.get(profileId)
      if (!binding) return false
      if (this.#bySession.has(binding.client.sessionId)) {
        this.#refuse(binding.client, code)
        binding.consented = true
        binding.client.leave(ROOM_CLOSE_CODES.ended)
        return true
      }
      // Caída (esperando reconexão): a saída não passa pelo onLeave; solta o lugar aqui, no kernel
      // e no banco, para ela não segurar a vaga até o prazo de reconexão vencer.
      const runtime = this.#runtime
      this.#bindings.delete(profileId)
      if (runtime) {
        const slot = binding.seat.slot as PlayerSlot
        if (runtime.authority.occupant(slot) === binding.identity) {
          this.#ready.delete(slot)
          runtime.authority.leave(slot)
        }
      }
      this.#broadcastInfo()
      await this.#persist({ kind: 'left', profileId, connection: binding.seat.connection })
      // MP-47: quem tinha a vez de anfitrião saiu por decisão de outra pessoa (o responsável):
      // a vez passa adiante pelo mesmo caminho da saída de quem hospeda.
      if (runtime && profileId === runtime.opened.hostProfileId) {
        this.#hostGone = profileId
        await this.#handOver()
      }
      return true
    }

    /**
     * Aviso imediato (5.5c): reconfere na hora quem o aviso cita, pela regra de sempre. Conta
     * inteira: os direitos da sala (se a sala é dela) e todos os lugares conferidos; perfis: a sala
     * se o autor está entre eles e os lugares deles. O aviso sozinho não tira ninguém.
     */
    recheckNow(notice: { accountId: string | null; profileIds: readonly string[] }): void {
      const runtime = this.#runtime
      if (!runtime || this.#ending) return
      this.#noticeAt ??= now()
      const profiles = new Set(notice.profileIds.map((id) => id.toLowerCase()))
      const account = notice.accountId?.toLowerCase() ?? null
      const author = roomOriginAuthor(runtime.opened.origin)
      if (
        profiles.has(runtime.opened.authorProfileId) ||
        (account !== null && author.accountId.toLowerCase() === account)
      )
        this.#rights.demand()
      for (const [profileId, watch] of this.#seatRights)
        if (account !== null || profiles.has(profileId)) watch.demand()
    }

    /**
     * Aviso de publicação retirada (MP-25): a sala confere na hora se a publicação dela continua no
     * ar. O aviso sozinho não fecha nada: a fonte de sempre decide.
     */
    checkPublicationNow(): void {
      const runtime = this.#runtime
      if (!runtime || this.#ending || runtime.opened.origin.kind !== 'publication') return
      this.#noticeAt ??= now()
      this.#publicationPending = true
      void this.#recheckPublication()
    }

    /** O serviço manda encerrar (desligamento ou fim pedido por quem hospeda). */
    async shutdown(reason: RoomCloseReason) {
      await this.#end(reason, ROOM_CLOSE_CODES.ended, true)
    }

    override async onDispose() {
      if (!this.#ending) await this.#end('disposed', ROOM_CLOSE_CODES.ended, true)
    }
  }
}
