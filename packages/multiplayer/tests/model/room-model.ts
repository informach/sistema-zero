/**
 * MP-56: o ORÁCULO das salas (slot do autor, vaga de anfitrião, lugares, posse, cerca, fechamento
 * e retomada) e o gerador de interleavings. Puro: nenhuma importação do serviço, do banco ou do
 * Drizzle. As regras são as do contrato (CLAUDE.md do pacote, gatilhos da 0026 e limites do Core),
 * reescritas aqui para comparar com o serviço de verdade (`tests/db/room-interleavings.test.ts`).
 *
 * Uma recusa desfaz a operação inteira (a transação volta): o oráculo aplica cada operação numa
 * cópia e só guarda a cópia quando a operação passa.
 */
import type { Rng } from './seeded'

export const SEAT_RESERVATION_MS = 30_000
export const PROCESS_LEASE_MS = 10_000
export const RECONNECT_MS = 60_000
export const RECOVERY_WINDOW_MS = 60_000
/** A posse solta pela drenagem sai vencida desde o dobro do desvio de relógio tolerado (MP-24). */
export const RELEASED_LEASE_MARGIN_MS = 4_000
export const AUTHOR_SLOTS = 3
export const PLAYERS_PER_ROOM = 4
/** Operações por cenário (cada cenário é um interleaving). */
export const ROOM_SCENARIO_STEPS = 14

export type ProcessName = 'X' | 'Y' | 'Z'
export type RoomStatus = 'reserved' | 'lobby' | 'running' | 'recovering' | 'closed'
export type SeatStatus = 'reserved' | 'connected' | 'reconnecting' | 'left'

export interface ModelSeat {
  status: SeatStatus
  slot: number
  seatEpoch: number
  /** A reserva de conexão, pela operação que a emitiu. */
  reservation: string | null
  reservationUntil: number | null
  reconnectUntil: number | null
}

export interface ModelRoom {
  /** A operação que criou a sala (a identidade dela no modelo). */
  key: string
  author: number
  host: number
  slot: number
  status: RoomStatus
  generation: number
  process: ProcessName
  leaseUntil: number
  recoveryDeadline: number | null
  closeReason: string | null
  seats: Record<number, ModelSeat>
  /** A época de cada lugar (1 a 4); 0 = nunca ocupado. */
  seatEpochs: [number, number, number, number]
}

export interface ModelState {
  rooms: Record<string, ModelRoom>
  /** Autor → slot (1..3) → sala. */
  slots: Record<number, Record<number, string>>
  /** Anfitrião → sala. */
  hostLeases: Record<number, string>
}

export type Op =
  | { id: string; kind: 'advance'; ms: number }
  | { id: string; kind: 'create'; host: number; author: number }
  | { id: string; kind: 'open'; room: string; process: ProcessName }
  | { id: string; kind: 'reserveSeat'; room: string; player: number; generation: number }
  | {
      id: string
      kind: 'consume'
      room: string
      process: ProcessName
      generation: number
      /** A operação de reserva cuja reserva é apresentada. */
      reservation: string
    }
  | { id: string; kind: 'dropped'; room: string; process: ProcessName; player: number }
  | { id: string; kind: 'left'; room: string; process: ProcessName; player: number }
  | { id: string; kind: 'renew'; room: string; process: ProcessName; generation: number }
  | { id: string; kind: 'release'; room: string; process: ProcessName; generation: number }
  | { id: string; kind: 'markRunning'; room: string; process: ProcessName; generation: number }
  | { id: string; kind: 'close'; room: string; actor: number; generation: number }
  | { id: string; kind: 'claimRecovery'; room: string; process: ProcessName; generation: number }
  | {
      id: string
      kind: 'finishRecovery'
      room: string
      process: ProcessName
      generation: number
      to: 'lobby' | 'running'
    }

/** O desfecho comparável de uma operação (recusa pelo código; nunca o id gerado). */
export type Outcome = string

export function emptyState(): ModelState {
  return { rooms: {}, slots: {}, hostLeases: {} }
}

function clone(state: ModelState): ModelState {
  return structuredClone(state)
}

class Refused extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}
const refuse = (code: string): never => {
  throw new Refused(code)
}

function expireLapsed(room: ModelRoom, now: number) {
  for (const seat of Object.values(room.seats)) {
    if (
      seat.status === 'reserved' &&
      seat.reservationUntil !== null &&
      seat.reservationUntil <= now
    )
      Object.assign(seat, {
        status: 'left',
        reservation: null,
        reservationUntil: null,
        reconnectUntil: null,
      })
    else if (
      seat.status === 'reconnecting' &&
      seat.reconnectUntil !== null &&
      seat.reconnectUntil <= now
    )
      Object.assign(seat, { status: 'left', reconnectUntil: null })
    else if (
      seat.status === 'connected' &&
      seat.reservationUntil !== null &&
      seat.reservationUntil <= now
    )
      Object.assign(seat, { reservation: null, reservationUntil: null })
  }
}

function closeRoom(state: ModelState, room: ModelRoom, reason: string) {
  room.status = 'closed'
  room.closeReason = reason
  for (const seat of Object.values(room.seats))
    if (seat.status !== 'left')
      Object.assign(seat, {
        status: 'left',
        reservation: null,
        reservationUntil: null,
        reconnectUntil: null,
      })
  const authorSlots = state.slots[room.author] ?? {}
  if (authorSlots[room.slot] === room.key) delete authorSlots[room.slot]
  if (state.hostLeases[room.host] === room.key) delete state.hostLeases[room.host]
}

const OPEN_FOR_SEATS = new Set<RoomStatus>(['reserved', 'lobby', 'running'])
/** A sala aberta fora do Colyseus de quem pede está passando de processo (31/12/2026). */
const PASSING_TO_ANOTHER_PROCESS = new Set<RoomStatus>(['lobby', 'running', 'recovering'])

function apply(state: ModelState, op: Op, now: number): Outcome {
  if (op.kind === 'advance') return 'ok'
  if (op.kind === 'create') {
    // Antes da transação do autor: a sala RESERVADA vencida de OUTRO autor que prende a vaga do
    // anfitrião fecha na transação própria (fica, mesmo que a criação seja recusada depois).
    const held = state.hostLeases[op.host]
    const blocking = held ? state.rooms[held] : undefined
    if (
      blocking &&
      blocking.status === 'reserved' &&
      blocking.leaseUntil <= now &&
      blocking.author !== op.author
    )
      closeRoom(state, blocking, 'reservation-expired')
    const tx = clone(state)
    for (const room of Object.values(tx.rooms))
      if (room.author === op.author && room.status === 'reserved' && room.leaseUntil <= now)
        closeRoom(tx, room, 'reservation-expired')
    if (tx.hostLeases[op.host]) return refuse('HOST_ROOM_LIMIT')
    const slots = tx.slots[op.author] ?? {}
    tx.slots[op.author] = slots
    const slot = [1, 2, 3].find((n) => !slots[n])
    if (slot === undefined) return refuse('AUTHOR_ROOM_LIMIT')
    tx.rooms[op.id] = {
      key: op.id,
      author: op.author,
      host: op.host,
      slot,
      status: 'reserved',
      generation: 1,
      process: 'X',
      leaseUntil: now + SEAT_RESERVATION_MS,
      recoveryDeadline: null,
      closeReason: null,
      seats: {},
      seatEpochs: [0, 0, 0, 0],
    }
    slots[slot] = op.id
    tx.hostLeases[op.host] = op.id
    Object.assign(state, tx)
    return `created:${slot}`
  }
  const room = state.rooms[op.room]
  // Numa ordem diferente da do gerador, a criação citada pode ter sido a recusada: nada a fazer.
  if (!room) return 'skipped'
  switch (op.kind) {
    case 'open': {
      if (PASSING_TO_ANOTHER_PROCESS.has(room.status)) return refuse('SERVICE_UNAVAILABLE')
      if (room.process !== op.process) return refuse('STALE_GENERATION')
      if (room.status !== 'reserved' || room.leaseUntil <= now) return refuse('STALE_GENERATION')
      room.status = 'lobby'
      room.leaseUntil = now + PROCESS_LEASE_MS
      return 'lobby'
    }
    case 'reserveSeat': {
      if (room.generation !== op.generation) {
        expireLapsed(room, now)
        const held = room.seats[op.player]
        if (op.generation > room.generation || !held || held.status === 'left')
          return refuse('STALE_GENERATION')
        if (room.status === 'recovering') return refuse('SERVICE_UNAVAILABLE')
      }
      if (
        !OPEN_FOR_SEATS.has(room.status) ||
        (room.status === 'reserved' && room.leaseUntil <= now)
      )
        return refuse('STALE_GENERATION')
      expireLapsed(room, now)
      const active = Object.entries(room.seats).filter(([, seat]) => seat.status !== 'left')
      const mine = room.seats[op.player]
      if (mine && mine.status !== 'left') {
        Object.assign(mine, {
          status: mine.status === 'connected' ? 'connected' : 'reserved',
          reconnectUntil: null,
          reservation: op.id,
          reservationUntil: now + SEAT_RESERVATION_MS,
        })
        return `seat:${mine.slot}:g${room.generation}`
      }
      if (active.length >= PLAYERS_PER_ROOM) return refuse('PLAYER_LIMIT')
      const taken = new Set(active.map(([, seat]) => seat.slot))
      const slot = [1, 2, 3, 4].find((n) => !taken.has(n))
      if (slot === undefined) return refuse('PLAYER_LIMIT')
      room.seatEpochs[slot - 1]! += 1
      room.seats[op.player] = {
        status: 'reserved',
        slot,
        seatEpoch: room.seatEpochs[slot - 1]!,
        reservation: op.id,
        reservationUntil: now + SEAT_RESERVATION_MS,
        reconnectUntil: null,
      }
      return `seat:${slot}:g${room.generation}`
    }
    case 'consume': {
      if (room.generation !== op.generation || room.process !== op.process)
        return refuse('STALE_GENERATION')
      if (room.status !== 'lobby' && room.status !== 'running') return refuse('STALE_GENERATION')
      expireLapsed(room, now)
      const seat = Object.values(room.seats).find(
        (candidate) =>
          candidate.reservation === op.reservation &&
          (candidate.status === 'reserved' || candidate.status === 'connected') &&
          candidate.reservationUntil !== null &&
          candidate.reservationUntil > now,
      )
      if (!seat) return refuse('TICKET_INVALID')
      Object.assign(seat, {
        status: 'connected',
        reservation: null,
        reservationUntil: null,
        reconnectUntil: null,
      })
      return `connected:${seat.slot}:e${seat.seatEpoch}`
    }
    case 'dropped': {
      if (room.process !== op.process) return 'none'
      const seat = room.seats[op.player]
      if (seat?.status !== 'connected' || seat.reservation !== null) return 'none'
      Object.assign(seat, {
        status: 'reconnecting',
        reconnectUntil: now + RECONNECT_MS,
        reservation: null,
        reservationUntil: null,
      })
      return 'reconnecting'
    }
    case 'left': {
      if (room.process !== op.process) return 'false'
      const seat = room.seats[op.player]
      if (!seat || seat.status === 'left') return 'false'
      Object.assign(seat, {
        status: 'left',
        reservation: null,
        reservationUntil: null,
        reconnectUntil: null,
      })
      return 'true'
    }
    case 'renew':
    case 'release': {
      if (room.generation !== op.generation || room.process !== op.process) return 'false'
      if (room.status !== 'lobby' && room.status !== 'running') return 'false'
      room.leaseUntil =
        op.kind === 'renew' ? now + PROCESS_LEASE_MS : now - RELEASED_LEASE_MARGIN_MS
      return 'true'
    }
    case 'markRunning': {
      if (room.generation !== op.generation || room.process !== op.process)
        return refuse('STALE_GENERATION')
      if (room.status === 'running') return 'ok'
      if (room.status !== 'lobby') return refuse('STALE_GENERATION')
      room.status = 'running'
      return 'ok'
    }
    case 'close': {
      if (room.host !== op.actor) return refuse('SPACE_FORBIDDEN')
      if (room.generation !== op.generation) return refuse('STALE_GENERATION')
      if (room.status === 'closed') return 'closed'
      closeRoom(state, room, 'host-closed')
      return 'closed'
    }
    case 'claimRecovery': {
      if (
        room.generation !== op.generation ||
        !['lobby', 'running', 'recovering'].includes(room.status) ||
        room.leaseUntil > now
      )
        return 'busy'
      const deadline =
        room.recoveryDeadline ?? room.leaseUntil - PROCESS_LEASE_MS + RECOVERY_WINDOW_MS
      if (deadline <= now) {
        closeRoom(state, room, 'recovery-expired')
        return 'closed'
      }
      if (room.process === op.process) return 'busy'
      room.status = 'recovering'
      room.generation += 1
      room.process = op.process
      room.leaseUntil = now + PROCESS_LEASE_MS
      room.recoveryDeadline = deadline
      expireLapsed(room, now)
      for (const seat of Object.values(room.seats))
        if (seat.status === 'connected' && seat.reservation === null)
          Object.assign(seat, { status: 'reconnecting', reconnectUntil: deadline })
      return 'claimed'
    }
    case 'finishRecovery': {
      if (
        room.generation !== op.generation ||
        room.process !== op.process ||
        room.status !== 'recovering'
      )
        return 'false'
      if (room.recoveryDeadline !== null && room.recoveryDeadline <= now) {
        closeRoom(state, room, 'recovery-expired')
        return 'false'
      }
      room.status = op.to
      room.leaseUntil = now + PROCESS_LEASE_MS
      room.recoveryDeadline = null
      return 'true'
    }
  }
}

/**
 * Aplica uma operação. Recusa: o estado não muda (a transação volta), exceto o que o serviço já
 * confirmou numa transação anterior à recusa (o fechamento da sala vencida de outro autor).
 */
export function step(
  state: ModelState,
  op: Op,
  now: number,
): { state: ModelState; outcome: Outcome } {
  const next = clone(state)
  try {
    const outcome = apply(next, op, now)
    return { state: next, outcome }
  } catch (error) {
    if (!(error instanceof Refused)) throw error
    // A criação recusada mantém só o fechamento feito antes da transação dela.
    if (op.kind === 'create') {
      const before = clone(state)
      const held = before.hostLeases[op.host]
      const blocking = held ? before.rooms[held] : undefined
      if (
        blocking &&
        blocking.status === 'reserved' &&
        blocking.leaseUntil <= now &&
        blocking.author !== op.author
      )
        closeRoom(before, blocking, 'reservation-expired')
      return { state: before, outcome: error.code }
    }
    return { state: clone(state), outcome: error.code }
  }
}

/**
 * Operações simultâneas: vale se ALGUMA ordem delas produz exatamente os desfechos observados e o
 * estado observado (linearizabilidade). Devolve os estados possíveis com os desfechos de cada op.
 */
export function linearizations(
  state: ModelState,
  ops: readonly Op[],
  now: number,
): { order: string[]; state: ModelState; outcomes: Record<string, Outcome> }[] {
  const results: { order: string[]; state: ModelState; outcomes: Record<string, Outcome> }[] = []
  const walk = (
    current: ModelState,
    rest: readonly Op[],
    order: string[],
    outcomes: Record<string, Outcome>,
  ) => {
    if (rest.length === 0) {
      results.push({ order, state: current, outcomes })
      return
    }
    for (const [index, op] of rest.entries()) {
      const next = step(current, op, now)
      walk(
        next.state,
        rest.filter((_, i) => i !== index),
        [...order, op.id],
        { ...outcomes, [op.id]: next.outcome },
      )
    }
  }
  walk(state, ops, [], {})
  return results
}

/** As invariantes que valem em QUALQUER estado (no modelo e no banco). */
export function invariantViolations(state: ModelState): string[] {
  const problems: string[] = []
  const open = Object.values(state.rooms).filter((room) => room.status !== 'closed')
  const byAuthor = new Map<number, number>()
  for (const room of open) byAuthor.set(room.author, (byAuthor.get(room.author) ?? 0) + 1)
  for (const [author, count] of byAuthor)
    if (count > AUTHOR_SLOTS) problems.push(`autor ${author} com ${count} salas abertas`)
  const hosts = new Map<number, number>()
  for (const room of open) hosts.set(room.host, (hosts.get(room.host) ?? 0) + 1)
  for (const [host, count] of hosts)
    if (count > 1) problems.push(`anfitrião ${host} com ${count} salas abertas`)
  for (const room of Object.values(state.rooms)) {
    const active = Object.values(room.seats).filter((seat) => seat.status !== 'left')
    if (active.length > PLAYERS_PER_ROOM)
      problems.push(`sala ${room.key} com ${active.length} lugares`)
    if (new Set(active.map((seat) => seat.slot)).size !== active.length)
      problems.push(`sala ${room.key} com lugar repetido`)
    if (room.status === 'closed' && active.length)
      problems.push(`sala fechada ${room.key} com gente`)
    const holdsSlot = state.slots[room.author]?.[room.slot] === room.key
    if ((room.status !== 'closed') !== holdsSlot)
      problems.push(`sala ${room.key} (${room.status}) e o slot do autor discordam`)
    const holdsLease = state.hostLeases[room.host] === room.key
    if ((room.status !== 'closed') !== holdsLease)
      problems.push(`sala ${room.key} (${room.status}) e a vaga de anfitrião discordam`)
  }
  return problems
}

/** Texto estável (chaves em ordem), para comparar estados montados em ordens diferentes. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object')
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`)
      .join(',')}}`
  return JSON.stringify(value)
}

/** Mudanças que nunca podem acontecer entre dois estados (geração volta, fechada reabre…). */
export function transitionViolations(before: ModelState, after: ModelState): string[] {
  const problems: string[] = []
  for (const [key, old] of Object.entries(before.rooms)) {
    const now = after.rooms[key]
    if (!now) {
      problems.push(`sala ${key} sumiu`)
      continue
    }
    if (now.generation < old.generation) problems.push(`sala ${key}: a geração voltou`)
    if (now.generation > old.generation + 1) problems.push(`sala ${key}: a geração pulou`)
    if (now.generation !== old.generation && now.process === old.process)
      problems.push(`sala ${key}: geração nova no mesmo processo`)
    if (old.status === 'closed' && canonical(now) !== canonical(old))
      problems.push(`sala fechada ${key} mudou`)
    if (now.author !== old.author || now.slot !== old.slot)
      problems.push(`sala ${key}: vínculo do autor mudou`)
    for (let slot = 0; slot < 4; slot++)
      if (now.seatEpochs[slot]! < old.seatEpochs[slot]!)
        problems.push(`sala ${key}: a época do lugar ${slot + 1} voltou`)
  }
  return problems
}

// ---------------------------------------------------------------------------------------------
// O gerador de interleavings

export interface Scenario {
  /** Fases em ordem; as operações de uma fase com mais de uma correm AO MESMO TEMPO. */
  phases: Op[][]
}

export const WORLD = { authors: 2, hosts: 4, players: 7 } as const

/**
 * Sorteia um cenário a partir do estado do modelo (as escolhas olham o que existe, como um
 * cliente olharia). As salas citadas numa fase simultânea já existem antes da fase.
 */
export function generateScenario(rng: Rng, options: { steps: number }): Scenario {
  let state = emptyState()
  let now = 0
  let counter = 0
  const phases: Op[][] = []
  const grants: { op: string; room: string; player: number }[] = []
  const id = () => `o${counter++}`
  const pickGen = (room: ModelRoom) => {
    const roll = rng.next()
    if (roll < 0.12 && room.generation > 1) return room.generation - 1
    if (roll < 0.16) return room.generation + 1
    return room.generation
  }
  const pickProcess = (room: ModelRoom): ProcessName =>
    rng.chance(0.65) ? room.process : rng.pick(['X', 'Y', 'Z'] as const)
  function oneOp(): Op {
    const rooms = Object.values(state.rooms)
    const roll = rng.next()
    if (rooms.length === 0 || roll < 0.14)
      return {
        id: id(),
        kind: 'create',
        host: rng.int(0, WORLD.hosts - 1),
        author: rng.int(0, WORLD.authors - 1),
      }
    const room = rng.chance(0.8)
      ? rng.pick(
          rooms.filter((r) => r.status !== 'closed').length
            ? rooms.filter((r) => r.status !== 'closed')
            : rooms,
        )
      : rng.pick(rooms)
    const player = rng.chance(0.25) ? room.host : rng.int(0, WORLD.players - 1)
    const kinds = [
      'open',
      'open',
      'reserveSeat',
      'reserveSeat',
      'reserveSeat',
      'reserveSeat',
      'consume',
      'consume',
      'consume',
      'dropped',
      'left',
      'renew',
      'renew',
      'release',
      'markRunning',
      'close',
      'claimRecovery',
      'claimRecovery',
      'finishRecovery',
    ] as const
    const kind = rng.pick(kinds)
    switch (kind) {
      case 'open':
        return { id: id(), kind, room: room.key, process: pickProcess(room) }
      case 'reserveSeat':
        return { id: id(), kind, room: room.key, player, generation: pickGen(room) }
      case 'consume': {
        const mine = grants.filter((grant) => grant.room === room.key)
        const grant = mine.length ? (rng.chance(0.8) ? mine.at(-1)! : rng.pick(mine)) : null
        return {
          id: id(),
          kind,
          room: room.key,
          process: pickProcess(room),
          generation: pickGen(room),
          reservation: grant?.op ?? 'nenhuma',
        }
      }
      case 'dropped':
      case 'left':
        return { id: id(), kind, room: room.key, process: pickProcess(room), player }
      case 'renew':
      case 'release':
      case 'markRunning':
        return {
          id: id(),
          kind,
          room: room.key,
          process: pickProcess(room),
          generation: pickGen(room),
        }
      case 'close':
        return {
          id: id(),
          kind,
          room: room.key,
          actor: rng.chance(0.85) ? room.host : rng.int(0, WORLD.hosts - 1),
          generation: pickGen(room),
        }
      case 'claimRecovery':
        return {
          id: id(),
          kind,
          room: room.key,
          process: rng.pick(['X', 'Y', 'Z'] as const),
          generation: pickGen(room),
        }
      case 'finishRecovery':
        return {
          id: id(),
          kind,
          room: room.key,
          process: pickProcess(room),
          generation: pickGen(room),
          to: rng.chance(0.5) ? 'lobby' : 'running',
        }
    }
  }
  let steps = 0
  while (steps < options.steps) {
    if (rng.chance(0.18)) {
      const ms = rng.pick([
        1_000, 2_999, 5_000, 9_999, 10_000, 10_001, 30_000, 31_000, 59_999, 61_000, 120_000,
      ])
      phases.push([{ id: id(), kind: 'advance', ms }])
      now += ms
      steps++
      continue
    }
    const size = rng.chance(0.3) ? rng.int(2, 3) : 1
    const phase = Array.from({ length: size }, oneOp)
    phases.push(phase)
    // O gerador segue uma das ordens possíveis para escolher as próximas operações.
    const [first] = linearizations(state, phase, now)
    state = first!.state
    for (const op of phase)
      if (op.kind === 'reserveSeat' && first!.outcomes[op.id]?.startsWith('seat:'))
        grants.push({ op: op.id, room: op.room, player: op.player })
    steps += size
  }
  return { phases }
}

/** Roda o cenário só no modelo (prova do próprio oráculo e do gerador). */
export function runModel(scenario: Scenario): { outcomes: Outcome[]; state: ModelState } {
  let state = emptyState()
  let now = 0
  const outcomes: Outcome[] = []
  for (const phase of scenario.phases) {
    for (const op of phase) {
      if (op.kind === 'advance') now += op.ms
      const next = step(state, op, now)
      const violations = [
        ...invariantViolations(next.state),
        ...transitionViolations(state, next.state),
      ]
      if (violations.length) throw new Error(`modelo violou: ${violations.join('; ')}`)
      state = next.state
      outcomes.push(`${op.kind}:${next.outcome}`)
    }
  }
  return { outcomes, state }
}
