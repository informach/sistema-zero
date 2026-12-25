import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { RECOVERY_WINDOW_MS } from '../../src/application/rooms/room-runtime.store'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import { dbTest } from '../helpers/db-test'
import { FlakyBlobs } from '../helpers/flaky-blobs'
import { key, publicationRequest } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
} from '../helpers/rooms-app'

/**
 * MP-23: o prefixo durável. O tick sem nada que precise do diário (o mundo andando sozinho, sem
 * entrada, ação nem efeito) vai à tela na hora e desce ao diário a cada segundo; com o armazenamento
 * privado fora do ar, a sala anda no máximo 5 s além do que é durável e para (nada que não possa ser
 * retomado vai à tela). Voltou o armazenamento, a sala volta a andar; 60 s sem durabilidade, a sala
 * acaba com motivo e devolve slot e vaga. (O tick com entrada de controle tem o resultado da entrada
 * e espera o diário como a ação: com o armazenamento fora, ele não sai.)
 *
 * As regras são a corrida 2D sem a troca periódica das fichas privadas: sem esse efeito a cada
 * segundo, o tick sem entrada não espera o diário, e o que segura a sala é o limite de 5 s.
 */
const movementRace = {
  ...race2d,
  actions: race2d.actions.filter((action) => action.id !== 'private-refresh'),
}
const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

async function playing() {
  const dir = await mkdtemp(join(tmpdir(), 'mp-prefixo-'))
  cleanups.push(() => rm(dir, { recursive: true, force: true }))
  const blobs = new FlakyBlobs(new FileCheckpointStore(dir))
  // MP-58: "fora" derruba o armazenamento E a cauda do diário no banco (a durabilidade inteira).
  const harness = await startRooms({
    checkpoints: blobs,
    wrapRuntimeStore: (store) => blobs.journal(store),
  })
  cleanups.push(() => harness.dispose())
  const manifest = manifestFor(movementRace, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, movementRace)
  const binding = harness.publications.register(manifest)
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
  await until(() => players.every((p) => p.info?.ready.length === 2), 'prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((p) => p.snapshots.length > 0), 'partida')
  let seq = 0
  const moving = setInterval(() => {
    seq++
    host.send(ROOM_CLIENT_MESSAGES.input, {
      seq,
      tick: host.latest?.publicState.tick ?? 0,
      action: 'move',
      values: [seq % 40 < 20 ? 1 : -1, 0],
    })
  }, 50)
  const stopMoving = () => clearInterval(moving)
  cleanups.push(async () => stopMoving())
  const ticks = () => Math.max(0, ...host.snapshots.map((s) => s.publicState.tick))
  await until(() => ticks() > 60, 'andando')
  // Daqui em diante ninguém mexe: o mundo anda sozinho, sem nada que espere o diário.
  stopMoving()
  await Bun.sleep(1_500)
  return { harness, blobs, roomId, players, ticks }
}

/** Espera o tick ficar parado por `quietMs`; devolve quando ele mudou pela última vez. */
async function stalled(ticks: () => number, quietMs: number, timeoutMs: number) {
  const deadline = performance.now() + timeoutMs
  let last = ticks()
  let changedAt = performance.now()
  while (performance.now() < deadline) {
    await Bun.sleep(50)
    const now = ticks()
    if (now !== last) {
      last = now
      changedAt = performance.now()
    } else if (performance.now() - changedAt >= quietMs) return { tick: last, at: changedAt }
  }
  throw new Error('A sala não parou de andar com o armazenamento fora do ar.')
}

async function roomRow(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<
    { status: string; close_reason: string | null; slots: number; leases: number }[]
  >`select status, close_reason,
      (select count(*)::integer from multiplayer.author_room_slots where room_id=${roomId}) as slots,
      (select count(*)::integer from multiplayer.host_room_leases where room_id=${roomId}) as leases
    from multiplayer.rooms where id=${roomId}`
  if (!row) throw new Error('sala sumiu do banco')
  return row
}

dbTest(
  'MP-23: armazenamento fora: a sala anda no máximo 5 s além do diário, para, e volta quando ele volta',
  async () => {
    const { harness, blobs, roomId, players, ticks } = await playing()
    const atFailure = ticks()
    const downAt = performance.now()
    blobs.down = true
    const stop = await stalled(ticks, 1_500, 15_000)
    // Parou pelo prefixo de 5 s (o último lote durável é de no máximo 1 s antes da falha).
    expect(stop.at - downAt).toBeGreaterThan(3_000)
    expect(stop.at - downAt).toBeLessThan(7_000)
    const window = ((5_000 + 1_000) * limits.authoritativeHz) / 1_000 + 1
    expect(stop.tick - atFailure).toBeGreaterThan(60)
    expect(stop.tick - atFailure).toBeLessThanOrEqual(window)
    // Parada de verdade, e ninguém saiu por isso.
    await Bun.sleep(2_000)
    expect(ticks()).toBe(stop.tick)
    expect(players.map((p) => p.closedWith)).toEqual([null, null])
    // O armazenamento volta: o diário alcança e a sala volta a andar.
    blobs.down = false
    await until(() => ticks() > stop.tick + 30, 'a sala voltou a andar', 10_000)
    await untilAsync(async () => {
      const [row] = await harness.rig.db.sql<{ durable: number }[]>`
        select durable_tick::integer as durable from multiplayer.rooms where id=${roomId}`
      return (row?.durable ?? 0) >= stop.tick
    }, 'o diário alcançou o que a tela viu')
    expect((await roomRow(harness, roomId)).status).toBe('running')
  },
  90_000,
)

dbTest(
  'MP-23: 60 s sem durabilidade: a sala acaba com durability-lost e devolve slot e vaga',
  async () => {
    const { harness, blobs, roomId, players } = await playing()
    const downAt = performance.now()
    blobs.down = true
    await until(
      () => players.every((p) => p.closedWith !== null),
      'sala encerrada sem durabilidade',
      RECOVERY_WINDOW_MS + 15_000,
    )
    // O prazo conta do primeiro quadro não durável, que pode ser até 1 s antes da falha (a descarga
    // é a cada segundo), mais a volta da limpeza: nunca antes de ~59 s.
    expect(performance.now() - downAt).toBeGreaterThanOrEqual(RECOVERY_WINDOW_MS - 2_000)
    expect(players.map((p) => p.closedWith)).toEqual([
      ROOM_CLOSE_CODES.failed,
      ROOM_CLOSE_CODES.failed,
    ])
    await untilAsync(async () => (await roomRow(harness, roomId)).leases === 0, 'vaga devolvida')
    expect(await roomRow(harness, roomId)).toEqual({
      status: 'closed',
      close_reason: 'durability-lost',
      slots: 0,
      leases: 0,
    })
  },
  RECOVERY_WINDOW_MS + 60_000,
)
