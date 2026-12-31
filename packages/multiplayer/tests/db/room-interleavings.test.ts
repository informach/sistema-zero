/**
 * MP-56: dez mil interleavings gerados de slot do autor, vaga de anfitrião, lugares, posse, cerca,
 * fechamento e retomada contra o serviço de VERDADE (`RoomService` e `RoomRuntimeStore` sobre o
 * Postgres descartável), comparados ao oráculo puro (`tests/model/room-model.ts`).
 *
 * - Cada cenário é um mundo próprio (dois autores, quatro anfitriões, sete pessoas, três
 *   processos e um relógio só dele), então os cenários correm em paralelo sem se tocar.
 * - Fase de uma operação: o desfecho e o estado do banco têm de ser os do oráculo.
 * - Fase simultânea (duas ou três operações ao mesmo tempo): alguma ordem delas tem de explicar os
 *   desfechos e o estado (linearizabilidade).
 * - Depois de CADA fase: as invariantes no banco (três salas por autor, uma por anfitrião, quatro
 *   lugares, slot e vaga presos só a sala aberta, geração só sobe, sala fechada não muda).
 * - Falha: a semente base e o número do caso (`MP56_SEED`, `MP56_CASE`) repetem o cenário.
 *   `MP56_ROOM_INTERLEAVINGS` muda a quantidade (padrão 10 000).
 */
import { afterAll, beforeAll, describe, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { RoomService } from '../../src/application/rooms/room.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  publicationBinding,
  publicationRequest,
  RegisteredPublications,
  teamActor,
  testCapacity,
} from '../helpers/room-service'
import {
  canonical,
  emptyState,
  generateScenario,
  invariantViolations,
  linearizations,
  type ModelRoom,
  type ModelSeat,
  type ModelState,
  type Op,
  type Outcome,
  type ProcessName,
  ROOM_SCENARIO_STEPS,
  type RoomStatus,
  type SeatStatus,
  transitionViolations,
  WORLD,
} from '../model/room-model'
import { caseIndexes, caseSeed, MP56_BASE_SEED, Rng, SeededCaseFailure } from '../model/seeded'

const TOTAL = (() => {
  const raw = process.env.MP56_ROOM_INTERLEAVINGS
  if (raw === undefined || raw === '') return 10_000
  const value = Number(raw)
  if (!Number.isSafeInteger(value) || value < 1)
    throw new Error('MP56_ROOM_INTERLEAVINGS inválida.')
  return value
})()
/** Rigs (cada um com quatro conexões) e mundos em paralelo por rig. */
const RIGS = 6
const WORLDS_PER_RIG = 4

const rigs: MultiplayerRig[] = []
beforeAll(async () => {
  if (!process.env.MP_TEST_DATABASE_URL) return
  // A trava de capacidade vale para o banco inteiro. Sem isolar os rigs, 24 mundos
  // independentes disputavam a mesma trava e causavam timeout (55P03) no CI.
  // Cada banco mantém quatro mundos em paralelo e a mesma concorrência dentro de cada fase.
  for (let n = 0; n < RIGS; n++) rigs.push(await createMultiplayerRig({ isolatedDatabase: true }))
}, 120_000)
afterAll(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
}, 60_000)

interface World {
  base: number
  now: number
  authors: { binding: ReturnType<typeof publicationBinding> }[]
  people: MultiplayerActor[]
  processes: Record<ProcessName, string>
  rooms: RoomService
  stores: Record<ProcessName, RoomRuntimeStore>
  /** Sala do modelo (operação que criou) → id real, e o caminho de volta. */
  roomIds: Map<string, string>
  roomKeys: Map<string, string>
  /** Reserva real → operação que a emitiu. */
  reservationOps: Map<string, string>
  reservationIds: Map<string, string>
  /** As operações puladas (sala que não nasceu nesta ordem), para o relatório de falha. */
  skips: { op: string; room: string; roomType: string; known: string[]; hasNow: boolean }[]
}

function world(rig: MultiplayerRig): World {
  const publications = new RegisteredPublications()
  // Um instante redondo por mundo (o relógio do mundo só anda pelas operações `advance`).
  const base = Math.floor(Date.now() / 1000) * 1000
  const w = {
    base,
    now: 0,
    authors: Array.from({ length: WORLD.authors }, () => ({
      binding: publications.register(publicationBinding()),
    })),
    people: Array.from({ length: WORLD.players }, () => teamActor()),
    processes: { X: randomUUID(), Y: randomUUID(), Z: randomUUID() },
    roomIds: new Map(),
    roomKeys: new Map(),
    reservationOps: new Map(),
    reservationIds: new Map(),
    skips: [],
  } as Omit<World, 'rooms' | 'stores'> & Partial<Pick<World, 'rooms' | 'stores'>>
  const clock = () => new Date(w.base + w.now)
  w.rooms = new RoomService({
    capacity: testCapacity(),
    db: rig.db.orm,
    policy: new ConstructionTeamPolicy(),
    origins: publications,
    clock,
    processId: w.processes.X,
  })
  const store = (name: ProcessName) =>
    new RoomRuntimeStore({ db: rig.db.orm, clock, processId: w.processes[name] })
  w.stores = { X: store('X'), Y: store('Y'), Z: store('Z') }
  return w as World
}

// A existência é decidida antes de disparar a operação, no mundo desta fase.
// Somente ações que vão ao banco entram nas promessas concorrentes.
function start(w: World, op: Op): Outcome | Promise<Outcome> {
  if (op.kind === 'advance') return 'ok'
  if (op.kind !== 'create') {
    const known = w.roomIds.get(op.room)
    if (known === undefined) {
      // Diagnóstico: a falha diz o que a operação viu na hora de pular.
      w.skips.push({
        op: op.id,
        room: op.room,
        roomType: typeof op.room,
        known: [...w.roomIds.keys()],
        hasNow: w.roomIds.has(op.room),
      })
      return 'skipped'
    }
  }
  return execute(w, op)
}

async function execute(w: World, op: Exclude<Op, { kind: 'advance' }>): Promise<Outcome> {
  try {
    switch (op.kind) {
      case 'create': {
        const created = await w.rooms.create(w.people[op.host]!, {
          origin: publicationRequest(w.authors[op.author]!.binding),
          idempotencyKey: `k-${randomUUID()}`,
        })
        w.roomIds.set(op.id, created.roomId)
        w.roomKeys.set(created.roomId, op.id)
        return `created:${created.authorSlot}`
      }
      case 'open':
        await w.stores[op.process].open(w.roomIds.get(op.room)!)
        return 'lobby'
      case 'reserveSeat': {
        const grant = await w.rooms.reserveSeat(w.people[op.player]!, {
          roomId: w.roomIds.get(op.room)!,
          generation: op.generation,
        })
        w.reservationOps.set(grant.reservationId, op.id)
        w.reservationIds.set(op.id, grant.reservationId)
        return `seat:${grant.playerSlot}:g${grant.generation}`
      }
      case 'consume': {
        const seat = await w.stores[op.process].consume({
          roomId: w.roomIds.get(op.room)!,
          generation: op.generation,
          reservationId: w.reservationIds.get(op.reservation) ?? randomUUID(),
        })
        return `connected:${seat.slot}:e${seat.seatEpoch}`
      }
      case 'dropped': {
        const until = await w.stores[op.process].dropped(
          w.roomIds.get(op.room)!,
          w.people[op.player]!.subjectId,
        )
        return until ? 'reconnecting' : 'none'
      }
      case 'left':
        return String(
          await w.stores[op.process].left(w.roomIds.get(op.room)!, w.people[op.player]!.subjectId),
        )
      case 'renew':
        return String(await w.stores[op.process].renew(w.roomIds.get(op.room)!, op.generation))
      case 'release':
        return String(await w.stores[op.process].release(w.roomIds.get(op.room)!, op.generation))
      case 'markRunning':
        await w.stores[op.process].markRunning(w.roomIds.get(op.room)!, op.generation)
        return 'ok'
      case 'close':
        await w.rooms.close(w.people[op.actor]!, {
          roomId: w.roomIds.get(op.room)!,
          generation: op.generation,
        })
        return 'closed'
      case 'claimRecovery':
        return (await w.stores[op.process].claimRecovery(w.roomIds.get(op.room)!, op.generation))
          .kind
      case 'finishRecovery':
        return String(
          await w.stores[op.process].finishRecovery(w.roomIds.get(op.room)!, op.generation, op.to),
        )
    }
  } catch (error) {
    if (error instanceof RoomRefusal) return error.code
    throw error
  }
}

/** O banco devolve o instante como texto ou data, conforme o tipo; o mundo conta desde a base. */
const time = (w: World, value: Date | string | null) =>
  value === null ? null : new Date(value).getTime() - w.base

interface SnapshotRows {
  rooms: {
    id: string
    author_profile_id: string
    host_profile_id: string
    author_slot: number
    status: RoomStatus
    generation: number
    process_id: string
    lease_until: string
    recovery_deadline: string | null
    close_reason: string | null
  }[]
  seats: {
    room_id: string
    profile_id: string
    status: SeatStatus
    slot: number
    seat_epoch: number
    reservation_id: string | null
    reservation_until: string | null
    reconnect_until: string | null
  }[]
  epochs: { room_id: string; slot: number; seat_epoch: number }[]
  slots: { profile_id: string; slot: number; room_id: string }[]
  leases: { host_profile_id: string; room_id: string }[]
}

/**
 * O estado do mundo lido do banco, no formato do oráculo. Uma ida só ao banco por fase (as cinco
 * tabelas num único `select`, com `json_agg`), para os dez mil cenários caberem no passo do CI.
 */
async function snapshot(rig: MultiplayerRig, w: World): Promise<ModelState> {
  const state = emptyState()
  // Sem sala ainda, a lista leva um id que não existe (o `in ()` vazio não é SQL válido).
  const ids = w.roomIds.size ? [...w.roomIds.values()] : ['00000000-0000-4000-8000-000000000000']
  const people = new Map(w.people.map((actor, index) => [actor.subjectId.toLowerCase(), index]))
  const authors = new Map(w.authors.map((author, index) => [author.binding.profileId, index]))
  const processes = new Map(
    (Object.entries(w.processes) as [ProcessName, string][]).map(([name, id]) => [id, name]),
  )
  const authorIds = w.authors.map((author) => author.binding.profileId)
  const hostIds = w.people.map((actor) => actor.subjectId.toLowerCase())
  const sql = rig.db.sql
  const [row] = await sql<SnapshotRows[]>`
    select
      coalesce((select json_agg(r) from (
        select id, author_profile_id, host_profile_id, author_slot, status,
               generation::integer as generation, process_id, lease_until, recovery_deadline,
               close_reason
          from multiplayer.rooms where id in ${sql(ids)}) r), '[]'::json) as rooms,
      coalesce((select json_agg(p) from (
        select room_id, profile_id, status, slot, seat_epoch::integer as seat_epoch,
               reservation_id, reservation_until, reconnect_until
          from multiplayer.room_participants where room_id in ${sql(ids)}) p), '[]'::json) as seats,
      coalesce((select json_agg(e) from (
        select room_id, slot, seat_epoch::integer as seat_epoch
          from multiplayer.room_seats where room_id in ${sql(ids)}) e), '[]'::json) as epochs,
      coalesce((select json_agg(s) from (
        select profile_id, slot, room_id from multiplayer.author_room_slots
         where profile_id in ${sql(authorIds)} and room_id is not null) s), '[]'::json) as slots,
      coalesce((select json_agg(l) from (
        select host_profile_id, room_id from multiplayer.host_room_leases
         where host_profile_id in ${sql(hostIds)}) l), '[]'::json) as leases`
  if (!row) throw new Error('A leitura do estado do mundo não voltou.')
  for (const room of row.rooms) {
    const key = w.roomKeys.get(room.id)!
    state.rooms[key] = {
      key,
      author: authors.get(room.author_profile_id)!,
      host: people.get(room.host_profile_id)!,
      slot: room.author_slot,
      status: room.status,
      generation: room.generation,
      process: processes.get(room.process_id) ?? (`?${room.process_id}` as ProcessName),
      leaseUntil: time(w, room.lease_until)!,
      recoveryDeadline: time(w, room.recovery_deadline),
      closeReason: room.close_reason,
      seats: {},
      seatEpochs: [0, 0, 0, 0],
    } satisfies ModelRoom
  }
  for (const seat of row.seats) {
    const room = state.rooms[w.roomKeys.get(seat.room_id)!]!
    room.seats[people.get(seat.profile_id)!] = {
      status: seat.status,
      slot: seat.slot,
      seatEpoch: seat.seat_epoch,
      reservation:
        seat.reservation_id === null
          ? null
          : (w.reservationOps.get(seat.reservation_id) ?? `?${seat.reservation_id}`),
      reservationUntil: time(w, seat.reservation_until),
      reconnectUntil: time(w, seat.reconnect_until),
    } satisfies ModelSeat
  }
  for (const epoch of row.epochs)
    state.rooms[w.roomKeys.get(epoch.room_id)!]!.seatEpochs[epoch.slot - 1] = epoch.seat_epoch
  for (const slot of row.slots) {
    const author = authors.get(slot.profile_id)!
    const authorSlots = state.slots[author] ?? {}
    state.slots[author] = authorSlots
    authorSlots[slot.slot] = w.roomKeys.get(slot.room_id) ?? `?${slot.room_id}`
  }
  for (const lease of row.leases)
    state.hostLeases[people.get(lease.host_profile_id)!] =
      w.roomKeys.get(lease.room_id) ?? `?${lease.room_id}`
  return state
}

/** O modelo guarda autores sem sala como objeto vazio; o banco, como ausência. */
function normalized(state: ModelState): ModelState {
  const copy = structuredClone(state)
  for (const [author, slots] of Object.entries(copy.slots))
    if (Object.keys(slots).length === 0) delete copy.slots[Number(author)]
  return copy
}

export interface InterleavingTally {
  scenarios: number
  phases: number
  concurrentPhases: number
  operations: number
  outcomes: Map<string, number>
}

async function runScenario(rig: MultiplayerRig, index: number, tally: InterleavingTally) {
  const seed = caseSeed(MP56_BASE_SEED, index)
  const scenario = generateScenario(new Rng(seed), { steps: ROOM_SCENARIO_STEPS })
  const w = world(rig)
  let model = emptyState()
  let previous = emptyState()
  try {
    for (const [phaseIndex, phase] of scenario.phases.entries()) {
      for (const op of phase) if (op.kind === 'advance') w.now += op.ms
      const knownBefore = [...w.roomIds.keys()]
      const observed: Record<string, Outcome> = {}
      const pending: Promise<void>[] = []
      for (const op of phase) {
        const result = start(w, op)
        const id = op.id
        if (typeof result === 'string') observed[id] = result
        else
          pending.push(
            result.then((value) => {
              observed[id] = value
            }),
          )
      }
      // Até na rejeição, esperar as outras operações antes de ler ou liberar o banco.
      for (const result of await Promise.allSettled(pending))
        if (result.status === 'rejected') throw result.reason
      for (const op of phase) {
        if (!Object.hasOwn(observed, op.id)) throw new Error(`Sem desfecho para ${op.id}`)
        if ((observed[op.id] === 'skipped') !== w.skips.some((skip) => skip.op === op.id))
          throw new Error(`Operação ${op.id} divergiu do registro de sala ausente`)
      }
      const actual = normalized(await snapshot(rig, w))
      const candidates = linearizations(model, phase, w.now)
      const match = candidates.find(
        (candidate) =>
          canonical(candidate.outcomes) === canonical(observed) &&
          canonical(normalized(candidate.state)) === canonical(actual),
      )
      if (!match) {
        const first = candidates[0]!
        throw new Error(
          `fase ${phaseIndex} (${phase.map((op) => JSON.stringify(op)).join(' | ')}) não bate com o oráculo.\n` +
            `desfechos reais: ${JSON.stringify(observed)}\n` +
            `salas conhecidas do mundo: ${JSON.stringify([...w.roomIds.keys()])}; antes da fase: ${JSON.stringify(knownBefore)}\n` +
            `puladas: ${JSON.stringify(w.skips)}\n` +
            `desfechos do oráculo (1ª ordem): ${JSON.stringify(first.outcomes)}\n` +
            `estado real: ${canonical(actual)}\n` +
            `estado do oráculo (1ª ordem): ${canonical(normalized(first.state))}`,
        )
      }
      const violations = [...invariantViolations(actual), ...transitionViolations(previous, actual)]
      if (violations.length)
        throw new Error(
          `fase ${phaseIndex}: invariantes violadas no banco: ${violations.join('; ')}`,
        )
      model = match.state
      previous = actual
      tally.phases++
      if (phase.length > 1) tally.concurrentPhases++
      for (const op of phase) {
        tally.operations++
        const label = `${op.kind}:${observed[op.id]}`
        tally.outcomes.set(label, (tally.outcomes.get(label) ?? 0) + 1)
      }
    }
    // Fim do cenário: o dono de cada sala aberta a encerra pelo caminho de sempre, e a contagem
    // global da capacidade (todas as salas abertas do banco) não cresce com os cenários.
    for (const room of Object.values(model.rooms))
      if (room.status !== 'closed') {
        const closed = await w.stores[room.process].close(
          w.roomIds.get(room.key)!,
          room.generation,
          'host-closed',
        )
        if (!closed) throw new Error(`a sala ${room.key} não fechou no fim do cenário`)
      }
    const final = await snapshot(rig, w)
    if (Object.values(final.slots).some((slots) => Object.keys(slots).length > 0))
      throw new Error('slot do autor preso depois de fechar todas as salas')
    if (Object.keys(final.hostLeases).length > 0)
      throw new Error('vaga de anfitrião presa depois de fechar todas as salas')
  } catch (error) {
    throw new SeededCaseFailure('room-interleavings', index, seed, error)
  }
  tally.scenarios++
}

describe('MP-56: interleavings das salas contra o banco', () => {
  dbTest(
    `${TOTAL} interleavings de slot, vaga, posse, cerca, fechamento e retomada`,
    async () => {
      const indexes = caseIndexes(TOTAL)
      const tally: InterleavingTally = {
        scenarios: 0,
        phases: 0,
        concurrentPhases: 0,
        operations: 0,
        outcomes: new Map(),
      }
      let next = 0
      let failure: unknown = null
      const started = performance.now()
      const lane = async (rig: MultiplayerRig) => {
        while (failure === null && next < indexes.length) {
          const index = indexes[next++]!
          try {
            await runScenario(rig, index, tally)
          } catch (error) {
            failure ??= error
          }
        }
      }
      await Promise.all(
        rigs.flatMap((rig) => Array.from({ length: WORLDS_PER_RIG }, () => lane(rig))),
      )
      const seconds = ((performance.now() - started) / 1000).toFixed(1)
      const histogram = [...tally.outcomes.entries()].sort(([a], [b]) => a.localeCompare(b))
      console.info(
        `[MP-56 room-interleavings] ${tally.scenarios} interleavings, ${tally.phases} fases ` +
          `(${tally.concurrentPhases} simultâneas), ${tally.operations} operações em ${seconds}s, ` +
          `semente base ${MP56_BASE_SEED}\n${histogram.map(([k, v]) => `  ${k}: ${v}`).join('\n')}`,
      )
      if (failure) throw failure
      expect(tally.scenarios).toBe(indexes.length)
      if (indexes.length === TOTAL && TOTAL >= 10_000)
        for (const needed of [
          'create:AUTHOR_ROOM_LIMIT',
          'create:HOST_ROOM_LIMIT',
          'reserveSeat:PLAYER_LIMIT',
          'consume:TICKET_INVALID',
          'claimRecovery:claimed',
          'claimRecovery:closed',
          'finishRecovery:true',
          'close:closed',
        ])
          expect({ needed, seen: (tally.outcomes.get(needed) ?? 0) > 0 }).toEqual({
            needed,
            seen: true,
          })
    },
    1_200_000,
  )
})
