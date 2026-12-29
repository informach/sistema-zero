import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import { dbTest } from '../helpers/db-test'
import { key, publicationRequest } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
  uuidN,
} from '../helpers/rooms-app'

/**
 * MP-18: o processo do kernel trava por causa de UMA sala. Ela acaba pelo orçamento, como sempre;
 * a vizinha (outra sala no mesmo processo, que não fez nada) volta a jogar num processo novo, na
 * mesma geração, com as mesmas conexões e sem voltar no tempo além do que o diário durável já
 * tinha. O kernel de teste trava só no passo que traz uma ação (`kernel-hang-on-command`).
 */
const HANG_ON_COMMAND = resolve(import.meta.dir, '../fixtures/kernel-hang-on-command-process.ts')
const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const collect = (operationId: string) => ({
  operationId,
  expectedRevision: 0,
  action: 'collect',
  entityId: 10,
  values: [10, 0, 1, 0],
  viewTick: 0,
})

async function playing(harness: RoomsHarness, binding: PublicationBinding) {
  const host = new Player(harness)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
  const { roomId, generation } = created.body.room
  const players = [host, new Player(harness)]
  for (const player of players) await player.join(roomId, generation)
  for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => players.every((p) => p.info?.ready.length === 2), 'todos prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((p) => p.snapshots.length > 0), 'a partida começou')
  return { roomId, players }
}

async function roomRow(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<
    { status: string; generation: number; close_reason: string | null }[]
  >`select status, generation::integer as generation, close_reason
      from multiplayer.rooms where id=${roomId}`
  return row
}

dbTest(
  'processo do kernel travado: a sala culpada acaba por orçamento e a vizinha volta a jogar num processo novo, na mesma geração',
  async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mp-vizinha-'))
    cleanups.push(() => rm(dir, { recursive: true, force: true }))
    const events: string[] = []
    const harness = await startRooms({
      checkpoints: new FileCheckpointStore(dir),
      // Um processo só: as duas salas dividem o processo do kernel.
      kernel: { entry: HANG_ON_COMMAND, maxProcesses: 1 },
      log: (event) => events.push(event),
    })
    cleanups.push(() => harness.dispose())
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, race2d)
    const neighbour = await playing(harness, harness.publications.register(manifest))
    const culprit = await playing(harness, harness.publications.register(manifest))
    expect(harness.app.pool!.stats()).toMatchObject({ processes: 1, rooms: 2 })
    const [nHost, nGuest] = neighbour.players as [Player, Player]
    // A vizinha joga um pouco antes (movimento: nunca uma ação, que travaria o kernel de teste).
    let seq = 0
    const moving = setInterval(() => {
      seq++
      nHost.send(ROOM_CLIENT_MESSAGES.input, {
        seq,
        tick: nHost.latest?.publicState.tick ?? 0,
        action: 'move',
        values: [seq % 40 < 20 ? 1 : -1, 0],
      })
    }, 50)
    cleanups.push(async () => clearInterval(moving))
    await until(() => (nHost.latest?.publicState.tick ?? 0) > 60, 'a vizinha anda')
    const beforeLoss = nHost.latest!.publicState.tick

    // A culpada manda uma ação: o kernel trava e é morto no prazo de parede do passo.
    culprit.players[0]!.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(18)))
    await until(
      () => culprit.players.every((p) => p.closedWith !== null),
      'a sala culpada fechou',
      15_000,
    )
    expect(culprit.players.map((p) => p.closedWith)).toEqual([
      ROOM_CLOSE_CODES.failed,
      ROOM_CLOSE_CODES.failed,
    ])
    expect(culprit.players[0]!.refused.map((r) => r.code)).toContain('RUNTIME_BUDGET_EXCEEDED')
    await untilAsync(
      async () => (await roomRow(harness, culprit.roomId))?.status === 'closed',
      'culpada fechada no banco',
    )
    expect(await roomRow(harness, culprit.roomId)).toMatchObject({
      close_reason: 'kernel-failed',
    })

    // A vizinha retoma a rodada num processo novo e segue jogando, sem perder ninguém.
    await until(() => events.includes('room.kernel_recovered'), 'rodada retomada', 15_000)
    expect(events).not.toContain('room.kernel_recovery_failed')
    await until(
      () => (nHost.latest?.publicState.tick ?? 0) > beforeLoss + 60,
      'a vizinha joga depois da retomada',
      15_000,
    )
    expect([nHost.closedWith, nGuest.closedWith]).toEqual([null, null])
    // O tempo do jogo não volta: cada estado recebido tem tick maior ou igual ao anterior.
    const ticks = nHost.snapshots.map((s) => s.publicState.tick)
    expect(ticks.every((tick, index) => index === 0 || tick >= (ticks[index - 1] ?? 0))).toBe(true)
    expect(nGuest.latest!.publicState.tick).toBeGreaterThan(beforeLoss)
    // Mesma sala, mesma geração e mesmo dono: não houve eleição nem queda de ninguém.
    expect(await roomRow(harness, neighbour.roomId)).toEqual({
      status: 'running',
      generation: 1,
      close_reason: null,
    })
    const [seats] = await harness.rig.db.sql<{ connected: number }[]>`
      select count(*)::integer as connected from multiplayer.room_participants
       where room_id=${neighbour.roomId} and status = 'connected'`
    expect(seats).toEqual({ connected: 2 })
    // O processo travado saiu; a vizinha mora num processo novo, sozinha.
    expect(harness.app.pool!.stats()).toMatchObject({ processes: 1, rooms: 1 })
  },
  120_000,
)
