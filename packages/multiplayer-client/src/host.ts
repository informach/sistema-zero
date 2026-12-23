import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import {
  isRoomReaction,
  parseRoomReactionEvent,
  type RoomReaction,
  type RoomReactionEvent,
} from '@sistemazero/core/multiplayer/reactions'
import type { BridgeIntent } from './bridge/protocol'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_CLOSE_CODES,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
  type RoomRefusedMessage,
} from './room-protocol'
import { type GatewayAdmission, joinThroughGateway, RoomJoinError } from './transport'

/**
 * O host do navegador da sala online (MP-21, parte online). Ele guarda a capacidade de admissão
 * (bilhete curto, sempre novo) e a conexão com a sala pela borda; o jogo da criança nunca vê nada
 * disso: só recebe, pela ponte da execução, o número do jogador e o estado confirmado.
 *
 * - Cada entrada e cada volta pedem uma admissão NOVA a quem hospeda (o BFF: lugar + bilhete).
 * - A queda que não é o fim da sala tenta voltar com espera crescente; a volta conserva lugar e
 *   época no servidor. Fechamento terminal (sala encerrada, conexão trocada, protocolo, sem
 *   direito) acaba a sessão sem insistir.
 * - Nada daqui vai para o documento do projeto.
 */

/** A conexão com a sala que o host usa (a `Room` do SDK pinado, por `hostConnectionOf`). */
export interface HostRoomConnection {
  send(type: string, payload: unknown): void
  onMessage(type: string, callback: (payload: unknown) => void): void
  onLeave(callback: (code: number) => void): void
  leave(consented?: boolean): Promise<unknown>
  /** Fecha o socket já, sem esperar a sala (a saída que não confirmou no prazo). */
  terminate(): void
}

/** A admissão que o BFF devolve: a reserva de socket, o bilhete e o endereço público da borda. */
export type HostAdmission = GatewayAdmission & { socketUrl?: string }

/** Recusa de admissão pelo BFF ou pela sala, no código que veio (o do contrato quando há). */
export class HostAdmissionError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = 'HostAdmissionError'
  }
}

export type HostCloseReason =
  | 'left'
  | 'ended'
  | 'replaced'
  | 'access-ended'
  | 'protocol'
  | 'transport'
  | 'failed'

export type HostSessionStatus = 'connected' | 'reconnecting' | 'closed'

/** A capacidade que a execução usa: só controle, ação, estado e saída. */
export interface HostSessionBridge {
  sendInput(intent: BridgeIntent): boolean
  sendAction(intent: BridgeIntent): Promise<boolean>
  subscribeState(listener: (snapshot: ConfirmedSnapshot) => void): () => void
  leave(): Promise<void>
}

export interface HostSession {
  readonly bridge: HostSessionBridge
  readonly info: RoomInfoMessage | null
  readonly latest: ConfirmedSnapshot | null
  readonly status: HostSessionStatus
  readonly lastRefusal: RoomRefusedMessage | null
  /** Avisa a cada mudança (sala, estado, recusa, situação da conexão). */
  subscribe(listener: () => void): () => void
  /** Prontidão e os controles de quem hospeda (a sala recusa os de quem não hospeda). */
  control(type: 'ready' | 'start' | 'pause' | 'resume' | 'restart'): boolean
  /**
   * MP-45: manda uma das seis reações prontas (a sala aceita uma a cada 2 s por pessoa e repassa
   * a todos). Fora da lista, ou sem conexão, não sai nada.
   */
  react(reaction: RoomReaction): boolean
  /** As reações repassadas pela sala (inclusive a própria), com o número do lugar. */
  subscribeReactions(listener: (event: RoomReactionEvent) => void): () => void
  readonly closed: Promise<HostCloseReason>
  close(): Promise<void>
}

export interface HostSessionConfig {
  /** Uma admissão nova a cada chamada (entrada e cada volta). */
  admit(signal: AbortSignal): Promise<HostAdmission>
  join(admission: HostAdmission, signal: AbortSignal): Promise<HostRoomConnection>
  signal?: AbortSignal
  /** As esperas antes de cada tentativa de volta; esgotadas, a sessão acaba como transporte. */
  reconnectDelaysMs?: readonly number[]
  /** Só testes: a espera entre tentativas. */
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>
  /** Só testes: o prazo da saída consentida (padrão `LEAVE_TIMEOUT_MS`). */
  leaveTimeoutMs?: number
}

/**
 * As esperas da volta depois de uma queda: rápidas no começo (a queda curta volta logo) e de 5 s em
 * 5 s depois, até perto do prazo em que a sala guarda o lugar (`reconnectMs`, 60 s). Antes eram só
 * cinco tentativas em 7,75 s: uma queda de 10 s perdia o lugar que a sala ainda guardava.
 */
export const DEFAULT_RECONNECT_DELAYS_MS: readonly number[] = (() => {
  const delays = [250, 500, 1_000, 2_000, 4_000]
  // Margem para a última admissão chegar à sala dentro do prazo (borda e serviço).
  const budget = MULTIPLAYER_LIMITS_V1.reconnectMs - 2_500
  let total = delays.reduce((sum, ms) => sum + ms, 0)
  while (total + 5_000 <= budget) {
    delays.push(5_000)
    total += 5_000
  }
  return Object.freeze(delays)
})()
/**
 * O prazo da saída consentida: uma ida e volta pela borda até a sala. Passado o prazo (ou se a
 * saída falhar), o host fecha o socket sem esperar; para a sala, é uma queda e o lugar segue as
 * regras de volta do servidor. Mesma ordem do prazo do limitador da borda (2 s).
 */
const LEAVE_TIMEOUT_MS = 2_000
/** A saída consentida do Colyseus (`CloseCode.CONSENTED`). */
const CONSENTED = 4000
/**
 * Falhas passageiras: o bilhete que venceu, o serviço ou a borda fora e o limite de pedidos. O
 * adaptador do BFF diz `HTTP_<status>` quando a resposta não traz o código do contrato.
 */
const RETRYABLE = new Set([
  'TICKET_INVALID',
  'SERVICE_UNAVAILABLE',
  'RATE_LIMITED',
  'CAPACITY_REACHED',
  'BAD_GATEWAY',
  'UPSTREAM_TIMEOUT',
  'NO_UPSTREAM_AVAILABLE',
  'CIRCUIT_OPEN',
  'AUTH_UNAVAILABLE',
  'HTTP_408',
  'HTTP_429',
])
/**
 * O direito acabou: a política recusa, ou a borda e o BFF não deixam mais a pessoa passar (o BFF
 * responde 404 a quem saiu da equipe; a borda, 401/403).
 */
const ACCESS_ENDED = new Set([
  'SPACE_FORBIDDEN',
  'HOSTING_UNAVAILABLE',
  'PARENT_PERMISSION_REQUIRED',
  'ACCESS_ENDED',
  'NOT_FOUND',
  'FORBIDDEN',
  'UNAUTHORIZED',
  'UNAUTHENTICATED',
  'INVALID_TOKEN',
  'INVALID_SESSION',
  'HTTP_401',
  'HTTP_403',
  'HTTP_404',
])
const isRetryable = (code: string) => RETRYABLE.has(code) || /^HTTP_5\d\d$/.test(code)

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const count = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

/** Forma mínima do estado confirmado; o codec da ponte confere o resto contra as regras. */
function isConfirmedSnapshot(value: unknown): value is ConfirmedSnapshot {
  if (!record(value) || value.version !== 1 || typeof value.simulationId !== 'string') return false
  const { publicState, privateState } = value
  return (
    record(publicState) &&
    count(publicState.tick) &&
    count(publicState.revision) &&
    record(privateState) &&
    count(privateState.seatEpoch) &&
    (privateState.lastInputSeq === null || count(privateState.lastInputSeq))
  )
}

function isRoomInfo(value: unknown): value is RoomInfoMessage {
  return (
    record(value) &&
    value.version === 1 &&
    typeof value.status === 'string' &&
    Array.isArray(value.players) &&
    Array.isArray(value.ready) &&
    record(value.you)
  )
}

function isRefusal(value: unknown): value is RoomRefusedMessage {
  return (
    record(value) &&
    typeof value.code === 'string' &&
    (value.operationId === null || typeof value.operationId === 'string')
  )
}

/**
 * O código da recusa pela forma, não pela classe: o adaptador de quem hospeda (o do BFF lança o
 * próprio erro) e a sala dizem o código num `Error` com `code` texto. Sem código (a rede caiu, o
 * `fetch` falhou), é falha passageira.
 */
function codeOf(error: unknown): string {
  if (error instanceof RoomJoinError || error instanceof HostAdmissionError) return error.code
  if (error instanceof Error && 'code' in error && typeof error.code === 'string' && error.code)
    return error.code
  return 'SERVICE_UNAVAILABLE'
}

/**
 * O fechamento da sala que acaba a sessão; `null` quando vale tentar voltar. A posse perdida
 * (`fenced`) não é fim: o processo saiu (eleição, retomada, drenagem de release) e a sala segue em
 * outro nó, com geração nova; a volta pede admissão nova e descobre a geração (6.6, MP-24). Se a
 * sala tiver acabado de fato, a admissão nova diz.
 */
function terminalClose(code: number): HostCloseReason | null {
  if (code === CONSENTED) return 'left'
  if (code === ROOM_CLOSE_CODES.replaced) return 'replaced'
  if (code === ROOM_CLOSE_CODES.protocol) return 'protocol'
  if (code === ROOM_CLOSE_CODES.ended) return 'ended'
  if (code === ROOM_CLOSE_CODES.failed) return 'failed'
  return null
}

function defaultSleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve()
    const timer = setTimeout(done, ms)
    function done() {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
    signal.addEventListener('abort', done, { once: true })
  })
}

/** A `Room` do SDK pinado como conexão do host. */
export function hostConnectionOf(
  room: Awaited<ReturnType<typeof joinThroughGateway>>,
): HostRoomConnection {
  return {
    send: (type, payload) => room.send(type, payload),
    onMessage: (type, callback) => {
      room.onMessage(type, (payload: unknown) => callback(payload))
    },
    onLeave: (callback) => {
      room.onLeave((code: number) => callback(code))
    },
    leave: (consented) => room.leave(consented),
    terminate: () => room.connection.close(),
  }
}

/**
 * A entrada pela borda com o endereço que veio na admissão. `headers` só vale fora do navegador
 * (o navegador manda a própria origem).
 */
export function createGatewayJoin(options: { headers?: Record<string, string> } = {}) {
  return async (admission: HostAdmission): Promise<HostRoomConnection> => {
    if (!admission.socketUrl) throw new RoomJoinError('SERVICE_UNAVAILABLE')
    return hostConnectionOf(await joinThroughGateway(admission.socketUrl, admission, options))
  }
}

export async function createHostSession(config: HostSessionConfig): Promise<HostSession> {
  const delays = config.reconnectDelaysMs ?? DEFAULT_RECONNECT_DELAYS_MS
  const sleep = config.sleep ?? defaultSleep
  const leaveTimeoutMs = config.leaveTimeoutMs ?? LEAVE_TIMEOUT_MS
  const lifetime = new AbortController()
  const signal = lifetime.signal
  let status: HostSessionStatus = 'connected'
  let connection: HostRoomConnection | null = null
  let latest: ConfirmedSnapshot | null = null
  let info: RoomInfoMessage | null = null
  let lastRefusal: RoomRefusedMessage | null = null
  let seq = 0
  let closing = false
  let done = false
  const listeners = new Set<() => void>()
  const stateListeners = new Set<(snapshot: ConfirmedSnapshot) => void>()
  const reactionListeners = new Set<(event: RoomReactionEvent) => void>()
  let resolveClosed: (reason: HostCloseReason) => void = () => {}
  const closed = new Promise<HostCloseReason>((resolve) => {
    resolveClosed = resolve
  })

  function notify() {
    for (const listener of [...listeners]) {
      try {
        listener()
      } catch (error) {
        console.error('[multiplayer] um observador da sala falhou', error)
      }
    }
  }

  function finish(reason: HostCloseReason) {
    if (done) return
    done = true
    status = 'closed'
    connection = null
    lifetime.abort()
    resolveClosed(reason)
    notify()
  }

  function attach(next: HostRoomConnection) {
    connection = next
    next.onMessage(ROOM_SERVER_MESSAGES.snapshot, (payload) => {
      if (connection !== next || !isConfirmedSnapshot(payload)) return
      latest = payload
      for (const listener of [...stateListeners]) {
        try {
          listener(payload)
        } catch (error) {
          console.error('[multiplayer] um observador do estado falhou', error)
        }
      }
      notify()
    })
    next.onMessage(ROOM_SERVER_MESSAGES.room, (payload) => {
      if (connection !== next || !isRoomInfo(payload)) return
      info = payload
      notify()
    })
    next.onMessage(ROOM_SERVER_MESSAGES.refused, (payload) => {
      if (connection !== next || !isRefusal(payload)) return
      lastRefusal = payload
      notify()
    })
    next.onMessage(ROOM_SERVER_MESSAGES.ack, () => {})
    next.onMessage(ROOM_SERVER_MESSAGES.reaction, (payload) => {
      const event = connection === next ? parseRoomReactionEvent(payload) : null
      if (!event) return
      for (const listener of [...reactionListeners]) {
        try {
          listener(event)
        } catch (error) {
          console.error('[multiplayer] um observador das reações falhou', error)
        }
      }
    })
    next.onLeave((code) => {
      if (connection !== next) return
      connection = null
      if (closing) return finish('left')
      const terminal = terminalClose(code)
      if (terminal) return finish(terminal)
      void reconnect()
    })
  }

  async function connect(): Promise<HostRoomConnection> {
    const admission = await config.admit(signal)
    return config.join(admission, signal)
  }

  async function reconnect() {
    status = 'reconnecting'
    notify()
    for (const delay of delays) {
      await sleep(delay, signal)
      if (closing || done) return
      let next: HostRoomConnection
      try {
        next = await connect()
      } catch (error) {
        if (closing || done) return
        const code = codeOf(error)
        if (isRetryable(code)) continue
        return finish(ACCESS_ENDED.has(code) ? 'access-ended' : 'ended')
      }
      if (closing || done) {
        await leaveWithin(next, false)
        return
      }
      status = 'connected'
      attach(next)
      notify()
      return
    }
    finish('transport')
  }

  /**
   * A saída consentida com prazo. Sem confirmação no prazo (ou com falha), o socket fecha já:
   * falha fechada, nada fica aberto esperando a sala.
   */
  async function leaveWithin(target: HostRoomConnection, announce: boolean) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const outcome = await Promise.race([
      Promise.resolve()
        .then(() => {
          if (announce) target.send(ROOM_CLIENT_MESSAGES.leave, {})
          return target.leave(true)
        })
        .then(
          () => 'confirmed' as const,
          (error: unknown) => {
            console.error('[multiplayer] a saída da sala falhou', error)
            return 'failed' as const
          },
        ),
      new Promise<'expired'>((resolve) => {
        timer = setTimeout(() => resolve('expired'), leaveTimeoutMs)
      }),
    ])
    clearTimeout(timer)
    if (outcome === 'confirmed') return
    if (outcome === 'expired') console.error('[multiplayer] a saída da sala não confirmou no prazo')
    try {
      target.terminate()
    } catch (error) {
      console.error('[multiplayer] o socket da sala não fechou', error)
    }
  }

  async function close() {
    if (done || closing) return
    closing = true
    const current = connection
    if (current) await leaveWithin(current, true)
    finish('left')
  }

  attach(await connect())
  if (config.signal) {
    if (config.signal.aborted) void close()
    else config.signal.addEventListener('abort', () => void close(), { once: true })
  }

  const live = () => (status === 'connected' && !done && connection ? connection : null)
  const bridge: HostSessionBridge = Object.freeze({
    sendInput(intent: BridgeIntent) {
      const target = live()
      if (!target || !latest) return false
      seq = Math.max(seq, latest.privateState.lastInputSeq ?? 0) + 1
      target.send(ROOM_CLIENT_MESSAGES.input, {
        seq,
        tick: latest.publicState.tick,
        action: intent.action,
        values: [...intent.values],
      })
      return true
    },
    async sendAction(intent: BridgeIntent) {
      const target = live()
      if (!target || !latest) return false
      target.send(ROOM_CLIENT_MESSAGES.command, {
        operationId: crypto.randomUUID(),
        expectedRevision: latest.publicState.revision,
        action: intent.action,
        entityId: null,
        values: [...intent.values],
        viewTick: latest.publicState.tick,
      })
      return true
    },
    subscribeState(listener: (snapshot: ConfirmedSnapshot) => void) {
      stateListeners.add(listener)
      return () => {
        stateListeners.delete(listener)
      }
    },
    leave: close,
  })

  return {
    bridge,
    get info() {
      return info
    },
    get latest() {
      return latest
    },
    get status() {
      return status
    },
    get lastRefusal() {
      return lastRefusal
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    control(type) {
      const target = live()
      if (!target) return false
      target.send(ROOM_CLIENT_MESSAGES[type], {})
      return true
    },
    react(reaction) {
      if (!isRoomReaction(reaction)) return false
      const target = live()
      if (!target) return false
      target.send(ROOM_CLIENT_MESSAGES.react, { reaction })
      return true
    },
    subscribeReactions(listener) {
      reactionListeners.add(listener)
      return () => {
        reactionListeners.delete(listener)
      }
    },
    closed,
    close,
  }
}
