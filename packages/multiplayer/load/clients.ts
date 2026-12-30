/**
 * MP-58: os jogadores simulados da carga, num processo próprio (o orquestrador sobe alguns, para o
 * gerador não ser o gargalo). Cada jogador é uma pessoa diferente da equipe (JWT próprio), com o
 * próprio `x-forwarded-for` (como crianças em redes diferentes), e entra pela borda de verdade:
 * lugar, bilhete e socket. Quatro por sala: quem abre cria a sala, todos ficam prontos, quem abre
 * começa, e cada um manda o movimento a 30 por segundo e a ação confirmável no ritmo do cenário.
 *
 * Mede no lado de quem joga, em amostras brutas: a admissão (do pedido de lugar à primeira mensagem
 * da sala), cada ACK (do envio à confirmação depois do diário), o intervalo entre estados e as
 * quedas e voltas. Falha e prazo vencido viram amostra (`error`/`timeout`), nunca somem.
 *
 * Conversa com o orquestrador por linhas JSON: lê `measure` (começa a contar) e `stop` (sai das
 * salas, fecha e escreve o resultado em `outFile`); escreve `ready` quando todas as salas andam.
 */
import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import { SnapshotDeltaReceiver } from '@sistemazero/core/multiplayer/snapshot-delta'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_CLOSE_CODES,
  ROOM_DELTA_PROTOCOL_VERSION,
  ROOM_SERVER_MESSAGES,
  type RoomInfoMessage,
} from '@sistemazero/multiplayer-client/room-protocol'
import {
  type GatewayAdmission,
  joinThroughGateway,
} from '@sistemazero/multiplayer-client/transport'
import type { MultiplayerActor } from '../src/domain/actor'
import { GATEWAY_ORIGIN, jwtFor, memberShellProof } from '../tests/helpers/gateway-process'
import { publicationRequest, teamActor } from '../tests/helpers/room-service'
import type { Sample } from './report'
import { type LoadScenario, loadScenarios, type ScenarioName } from './scenarios'

export interface WorkerConfig {
  worker: number
  gateways: string[]
  /** As publicações de cada jogo (autores diferentes): a sala `index` usa a `index % n`. */
  publications: Record<ScenarioName, string[]>
  /** `gateway`: a borda por onde a sala nasce (o nó dela); sem ele, rodízio. */
  rooms: { scenario: ScenarioName; index: number; gateway?: number }[]
  outFile: string
  /** Quantas salas abrem ao mesmo tempo (a rampa). */
  concurrency: number
  /**
   * MP-58: o protocolo dos jogadores: 2 pede deltas à sala (como o SDK novo), 1 recebe o retrato
   * inteiro em toda entrega (como a página de antes da atualização). Padrão 2.
   */
  protocol?: 1 | 2
}

/** Os buckets do intervalo entre estados (ms): 15 Hz é ~67 ms. */
export const GAP_BOUNDS = [40, 70, 100, 150, 250, 500, 1_000, 2_000, 5_000, 10_000, 60_000]

export interface WorkerResult {
  worker: number
  roomsStarted: number
  roomsFailed: number
  admissionMs: Sample[]
  ackMs: Sample[]
  gaps: { bounds: number[]; cumulative: number[]; count: number }
  /** Por sala: as ações confirmadas (para conferir no diário) e as quedas e voltas. */
  rooms: {
    roomId: string
    scenario: ScenarioName
    acked: string[]
    /** Fora de ordem ou repetido não importa: o conjunto é conferido no banco. */
    /** `converged`: o primeiro estado confirmado depois da volta (`afterMs` desde a volta). */
    events: {
      kind: 'fenced' | 'closed' | 'back' | 'converged'
      at: number
      code?: number
      afterMs?: number
    }[]
  }[]
  /** Pausas longas sem estado (> 1 s) por sala: o orquestrador cruza com a hora da falha. */
  stalls: { roomId: string; from: number; to: number }[]
  cpuSeconds: number
  /** MP-58: as mensagens de estado recebidas (retratos inteiros e deltas) e os deltas descartados. */
  states?: { full: number; delta: number; discarded: number }
}

const HTTP_TIMEOUT_MS = 10_000
const ACK_TIMEOUT_MS = 30_000

export class LoadPlayer {
  readonly actor: MultiplayerActor = teamActor()
  readonly ip: string
  room: Awaited<ReturnType<typeof joinThroughGateway>> | null = null
  info: RoomInfoMessage | null = null
  closedWith: number | null = null
  lastSnapshotAt = 0
  tick = 0
  revision = 0
  seq = 0
  snapshots = 0
  generation = 1
  /** Desde quando a pessoa voltou à sala e ainda não recebeu estado confirmado (relógio de parede). */
  backAt: number | null = null
  /** A última admissão (o caos repete o bilhete dela para provar que não abre de novo). */
  lastAdmission: GatewayAdmission | null = null
  /** MP-58: o protocolo deste jogador e o que chegou de cada tipo. */
  protocol: 1 | 2 = 2
  readonly states = { full: 0, delta: 0, discarded: 0 }

  constructor(
    public gateway: string,
    index: number,
    readonly onSnapshot: (player: LoadPlayer, gap: number) => void,
    readonly onAck: (player: LoadPlayer, operationId: string) => void,
    readonly onClose: (player: LoadPlayer, code: number) => void,
  ) {
    this.ip = `10.${(index >> 16) & 255}.${(index >> 8) & 255}.${index & 255}`
  }

  async post<T>(path: string, body: unknown, extra: Record<string, string> = {}) {
    const response = await fetch(`${this.gateway}${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${jwtFor(this.actor)}`,
        'content-type': 'application/json',
        'x-forwarded-for': this.ip,
        ...extra,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
    })
    return {
      status: response.status,
      body: (await response.json().catch(() => ({}))) as T & { error?: { code: string } },
    }
  }

  async create(publicationId: string) {
    const body = JSON.stringify({ origin: publicationRequest({ publicationId }) })
    const idempotencyKey = randomUUID()
    const created = await this.post<{ room: { roomId: string; generation: number } }>(
      '/multiplayer/v1/rooms',
      JSON.parse(body),
      {
        'idempotency-key': idempotencyKey,
        ...memberShellProof({
          method: 'POST',
          path: '/multiplayer/v1/rooms',
          body,
          idempotencyKey,
        }),
      },
    )
    if (created.status !== 201)
      throw new Error(`sala recusada (${created.status}): ${JSON.stringify(created.body)}`)
    return created.body.room
  }

  /** Lugar, bilhete e socket pela borda; volta a admissão em ms. */
  async join(roomId: string, generation: number): Promise<number> {
    const started = performance.now()
    const seat = await this.post<{ seat: { reservationId: string; generation: number } }>(
      `/multiplayer/v1/rooms/${roomId}/seats`,
      { generation },
    )
    if (seat.status !== 201) throw new Error(`lugar recusado: ${JSON.stringify(seat.body)}`)
    this.generation = seat.body.seat.generation
    const connected = await this.post<GatewayAdmission>(`/multiplayer/v1/rooms/${roomId}/connect`, {
      generation: this.generation,
      reservationId: seat.body.seat.reservationId,
    })
    if (connected.status !== 201)
      throw new Error(`conexão recusada: ${JSON.stringify(connected.body)}`)
    this.lastAdmission = connected.body
    this.info = null
    this.closedWith = null
    const room = await joinThroughGateway(this.gateway, connected.body, {
      headers: { origin: GATEWAY_ORIGIN, 'x-forwarded-for': this.ip },
    })
    // MP-58: com o protocolo 2, o jogador pede deltas quando a sala diz que sabe e aplica cada um
    // sobre o estado que tem (como o host do navegador); o retrato inteiro é a base.
    const deltas = new SnapshotDeltaReceiver()
    let asked = false
    const confirmed = (snapshot: { publicState: { tick: number; revision: number } }) => {
      const at = performance.now()
      if (this.lastSnapshotAt) this.onSnapshot(this, at - this.lastSnapshotAt)
      this.lastSnapshotAt = at
      this.tick = snapshot.publicState.tick
      this.revision = snapshot.publicState.revision
      this.snapshots++
    }
    room.onMessage(ROOM_SERVER_MESSAGES.room, (message: RoomInfoMessage) => {
      this.info = message
      if (
        this.protocol >= ROOM_DELTA_PROTOCOL_VERSION &&
        !asked &&
        (message.protocol ?? 1) >= ROOM_DELTA_PROTOCOL_VERSION
      ) {
        asked = true
        room.send(ROOM_CLIENT_MESSAGES.protocol, { version: ROOM_DELTA_PROTOCOL_VERSION })
      }
    })
    room.onMessage(ROOM_SERVER_MESSAGES.snapshot, (snapshot: ConfirmedSnapshot) => {
      this.states.full++
      confirmed(deltas.full(snapshot))
    })
    room.onMessage(ROOM_SERVER_MESSAGES.delta, (delta: unknown) => {
      this.states.delta++
      const snapshot = deltas.delta(delta)
      if (snapshot) confirmed(snapshot)
      else this.states.discarded++
    })
    room.onMessage(ROOM_SERVER_MESSAGES.ack, (ack: { operationId: string }) =>
      this.onAck(this, ack.operationId),
    )
    room.onMessage(ROOM_SERVER_MESSAGES.refused, () => {})
    room.onMessage(ROOM_SERVER_MESSAGES.reaction, () => {})
    room.onLeave((code: number) => {
      this.closedWith = code
      this.room = null
      this.onClose(this, code)
    })
    this.room = room
    await until(() => this.info !== null, 15_000, 'a sala falou com o jogador')
    return performance.now() - started
  }

  send(type: string, payload: unknown = {}) {
    try {
      this.room?.send(type, payload)
    } catch {
      /* o socket caiu entre a checagem e o envio */
    }
  }
}

async function until(check: () => boolean, ms: number, what: string) {
  const deadline = performance.now() + ms
  while (!check()) {
    if (performance.now() > deadline) throw new Error(`prazo: ${what}`)
    await Bun.sleep(25)
  }
}

interface LoadRoom {
  scenario: LoadScenario
  roomId: string
  players: LoadPlayer[]
  acked: Set<string>
  pending: Map<string, { sentAt: number; player: LoadPlayer; payload: unknown }>
  events: WorkerResult['rooms'][number]['events']
  running: boolean
  closed: boolean
  nextCommandAt: Map<LoadPlayer, number>
  stalledSince: number | null
}

async function run(config: WorkerConfig): Promise<WorkerResult> {
  const scenarios = loadScenarios()
  const cpu0 = process.cpuUsage()
  let measuring = false
  let stopping = false
  const admissionMs: Sample[] = []
  const ackMs: Sample[] = []
  const gapCounts = GAP_BOUNDS.map(() => 0)
  let gapTotal = 0
  const stalls: WorkerResult['stalls'] = []
  const rooms: LoadRoom[] = []
  let playerIndex = config.worker * 10_000
  let failed = 0

  const roomOf = new Map<LoadPlayer, LoadRoom>()
  const allPlayers: LoadPlayer[] = []
  const onSnapshot = (player: LoadPlayer, gap: number) => {
    if (player.backAt !== null) {
      const room = roomOf.get(player)
      const at = Date.now()
      room?.events.push({ kind: 'converged', at, afterMs: at - player.backAt })
      player.backAt = null
    }
    if (!measuring) return
    gapTotal++
    for (let index = 0; index < GAP_BOUNDS.length; index++)
      if (gap <= (GAP_BOUNDS[index] ?? 0)) gapCounts[index] = (gapCounts[index] ?? 0) + 1
    const room = roomOf.get(player)
    if (gap > 1_000 && room)
      stalls.push({ roomId: room.roomId, from: Date.now() - gap, to: Date.now() })
  }
  const onAck = (player: LoadPlayer, operationId: string) => {
    const room = roomOf.get(player)
    if (!room) return
    const pending = room.pending.get(operationId)
    room.acked.add(operationId)
    if (!pending) return
    room.pending.delete(operationId)
    if (measuring) ackMs.push(performance.now() - pending.sentAt)
  }
  const onClose = (player: LoadPlayer, code: number) => {
    const room = roomOf.get(player)
    if (!room || stopping) return
    // Fim de sala (acabou ou falhou com motivo): fica fechada. O resto (posse perdida, nó que
    // caiu, borda fora, conexão lenta) volta com admissão nova, como o editor faz.
    if (code === ROOM_CLOSE_CODES.ended || code === ROOM_CLOSE_CODES.failed) {
      room.events.push({ kind: 'closed', at: Date.now(), code })
      room.closed = true
    } else {
      room.events.push({ kind: 'fenced', at: Date.now(), code })
      void rejoin(room, player)
    }
  }

  async function rejoin(room: LoadRoom, player: LoadPlayer) {
    const deadline = Date.now() + 90_000
    let attempt = 0
    while (!stopping && !room.closed && Date.now() < deadline) {
      // A borda do nó que caiu não responde: cada tentativa vai por outra (no Railway, qualquer
      // réplica atende e repassa ao dono).
      player.gateway =
        config.gateways[
          (config.gateways.indexOf(player.gateway) + (attempt++ ? 1 : 0)) % config.gateways.length
        ]!
      try {
        await player.join(room.roomId, player.generation)
        player.backAt = Date.now()
        room.events.push({ kind: 'back', at: player.backAt })
        // As ações sem ACK voltam com o mesmo id: a mesma operação (deduplicada no diário).
        for (const [operationId, item] of room.pending)
          if (item.player === player)
            player.send(ROOM_CLIENT_MESSAGES.command, { ...(item.payload as object), operationId })
        return
      } catch (error) {
        const text = String(error)
        if (/ROOM_CLOSED|INVITE_INVALID|NOT_FOUND|recovery/.test(text)) {
          room.closed = true
          room.events.push({ kind: 'closed', at: Date.now() })
          return
        }
        await Bun.sleep(1_000)
      }
    }
  }

  async function open(spec: WorkerConfig['rooms'][number], slot: number) {
    const scenario = scenarios[spec.scenario]
    const gateway = config.gateways[(spec.gateway ?? slot) % config.gateways.length]!
    const players = [0, 1, 2, 3].map(() => {
      const player = new LoadPlayer(gateway, playerIndex++, onSnapshot, onAck, onClose)
      player.protocol = config.protocol ?? 2
      allPlayers.push(player)
      return player
    })
    const host = players[0]!
    let created: { roomId: string; generation: number }
    try {
      const list = config.publications[spec.scenario]
      created = await host.create(list[spec.index % list.length]!)
    } catch (error) {
      failed++
      admissionMs.push(/prazo|timeout|abort/i.test(String(error)) ? 'timeout' : 'error')
      process.stderr.write(
        `${JSON.stringify({ event: 'load.create_failed', error: String(error).slice(0, 300) })}\n`,
      )
      return
    }
    const room: LoadRoom = {
      scenario,
      roomId: created.roomId,
      players,
      acked: new Set(),
      pending: new Map(),
      events: [],
      running: false,
      closed: false,
      nextCommandAt: new Map(),
      stalledSince: null,
    }
    for (const player of players) roomOf.set(player, room)
    rooms.push(room)
    const joined = await Promise.allSettled(
      players.map((player) => player.join(created.roomId, created.generation)),
    )
    for (const result of joined)
      admissionMs.push(
        result.status === 'fulfilled'
          ? result.value
          : /prazo|timeout|abort/i.test(String(result.reason))
            ? 'timeout'
            : 'error',
      )
    if (joined.some((result) => result.status === 'rejected')) {
      const reason = joined.find((result) => result.status === 'rejected') as PromiseRejectedResult
      process.stderr.write(
        `${JSON.stringify({ event: 'load.join_failed', error: String(reason.reason).slice(0, 400) })}\n`,
      )
      failed++
      room.closed = true
      return
    }
    try {
      for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
      await until(() => (host.info?.ready.length ?? 0) === players.length, 20_000, 'todos prontos')
      host.send(ROOM_CLIENT_MESSAGES.start)
      await until(() => players.every((player) => player.snapshots > 0), 20_000, 'primeiro estado')
      const now = performance.now()
      for (const [index, player] of players.entries())
        room.nextCommandAt.set(player, now + (scenario.commandEveryMs * index) / players.length)
      room.running = true
    } catch (error) {
      failed++
      room.closed = true
      process.stderr.write(
        `${JSON.stringify({ event: 'load.start_failed', error: String(error).slice(0, 300) })}\n`,
      )
    }
  }

  // A rampa: `concurrency` salas abrindo ao mesmo tempo.
  const queue = config.rooms.map((spec, index) => ({ spec, index }))
  await Promise.all(
    Array.from({ length: Math.max(1, config.concurrency) }, async () => {
      while (queue.length) {
        const next = queue.shift()!
        await open(next.spec, next.index)
      }
    }),
  )
  const started = rooms.filter((room) => room.running).length
  process.stdout.write(`${JSON.stringify({ event: 'ready', rooms: started, failed })}\n`)

  // O laço do jogo: um relógio de 30 Hz para todos os jogadores deste processo.
  const loop = setInterval(() => {
    const now = performance.now()
    for (const room of rooms) {
      if (!room.running || room.closed) continue
      for (const [index, player] of room.players.entries()) {
        if (!player.room) continue
        const move = room.scenario.move(player.tick + index, index + 1)
        if (move)
          player.send(ROOM_CLIENT_MESSAGES.input, {
            seq: ++player.seq,
            tick: player.tick + 1,
            action: move.action,
            values: move.values,
          })
        if (now >= (room.nextCommandAt.get(player) ?? Number.POSITIVE_INFINITY)) {
          room.nextCommandAt.set(player, now + room.scenario.commandEveryMs)
          const operationId = randomUUID()
          const payload = {
            operationId,
            expectedRevision: player.revision,
            action: room.scenario.command.action,
            entityId: room.scenario.command.entityId,
            values: room.scenario.command.values,
            viewTick: player.tick,
          }
          room.pending.set(operationId, { sentAt: now, player, payload })
          player.send(ROOM_CLIENT_MESSAGES.command, payload)
        }
      }
      // ACK que não chegou no prazo vira amostra de prazo vencido (fica no denominador).
      for (const [operationId, item] of room.pending)
        if (now - item.sentAt > ACK_TIMEOUT_MS) {
          room.pending.delete(operationId)
          if (measuring) ackMs.push('timeout')
        }
    }
  }, 1000 / 30)

  for await (const line of console) {
    const command = line.trim()
    if (command === 'measure') {
      measuring = true
      // O que foi medido antes da janela (a rampa) sai: a admissão fica (é da rampa).
      ackMs.length = 0
      gapCounts.fill(0)
      gapTotal = 0
      stalls.length = 0
    }
    if (command === 'stop') break
  }
  stopping = true
  measuring = false
  clearInterval(loop)
  // O que ficou sem ACK até aqui é prazo vencido (o jogador esperou e não veio).
  for (const room of rooms) for (const _ of room.pending.values()) ackMs.push('timeout')
  for (const room of rooms) {
    for (const player of room.players) await player.room?.leave(true).catch(() => undefined)
    await room.players[0]
      ?.post(`/multiplayer/v1/rooms/${room.roomId}/close`, {
        generation: room.players[0].generation,
      })
      .catch(() => undefined)
  }
  const cpu = process.cpuUsage(cpu0)
  return {
    worker: config.worker,
    roomsStarted: started,
    roomsFailed: failed,
    admissionMs,
    ackMs,
    gaps: {
      bounds: GAP_BOUNDS,
      cumulative: gapCounts,
      count: gapTotal,
    },
    rooms: rooms.map((room) => ({
      roomId: room.roomId,
      scenario: room.scenario.name,
      acked: [...room.acked],
      events: room.events,
    })),
    stalls,
    cpuSeconds: (cpu.user + cpu.system) / 1e6,
    states: allPlayers.reduce(
      (total, player) => ({
        full: total.full + player.states.full,
        delta: total.delta + player.states.delta,
        discarded: total.discarded + player.states.discarded,
      }),
      { full: 0, delta: 0, discarded: 0 },
    ),
  }
}

if (import.meta.main) {
  const config = JSON.parse(process.env.LOAD_WORKER_CONFIG ?? 'null') as WorkerConfig | null
  if (!config) throw new Error('LOAD_WORKER_CONFIG ausente')
  const result = await run(config)
  await writeFile(config.outFile, JSON.stringify(result))
  process.stdout.write(`${JSON.stringify({ event: 'done', worker: config.worker })}\n`)
  process.exit(0)
}
