import { afterEach, expect } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import { REFERENCE_SNAPSHOT_TICKS } from '@sistemazero/core/multiplayer/snapshot-delta'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_PROTOCOL_VERSION,
} from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { dbTest } from '../helpers/db-test'
import { key, publicationRequest } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
} from '../helpers/rooms-app'

/**
 * MP-58: a sala manda o estado em deltas a quem pediu o protocolo 2 e o retrato inteiro a quem não
 * pediu (a página aberta antes da atualização), na MESMA sala, com o servidor, o kernel e o banco de
 * verdade. Quem recebe deltas chega ao mesmo estado público, tick a tick, de quem recebe o retrato
 * inteiro; o retrato de referência sai uma vez por segundo; a volta (conexão nova) começa pelo
 * retrato inteiro.
 */
const harnesses: RoomsHarness[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

async function playingRoom() {
  const harness = await startRooms()
  harnesses.push(harness)
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(manifest)
  // Quem abre sabe delta; a outra é a página de antes da atualização (protocolo 1).
  const host = new Player(harness, undefined, { deltas: true })
  const legacy = new Player(harness)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
  const { roomId, generation } = created.body.room
  for (const player of [host, legacy]) await player.join(roomId, generation)
  for (const player of [host, legacy]) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => [host, legacy].every((p) => p.info?.ready.length === 2), 'as duas prontas')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => [host, legacy].every((p) => p.snapshots.length > 0), 'a partida começou')
  return { harness, host, legacy, roomId, generation }
}

/** Mexe as duas por `ms`, um controle a cada 100 ms (a sala tem o que mandar em todo delta). */
async function move(players: Player[], ms: number) {
  const seqs = players.map(() => 0)
  const end = performance.now() + ms
  let step = 0
  while (performance.now() < end) {
    players.forEach((player, index) => {
      const latest = player.latest
      if (!latest) return
      seqs[index] = Math.max(seqs[index]!, latest.privateState.lastInputSeq ?? 0) + 1
      player.send(ROOM_CLIENT_MESSAGES.input, {
        seq: seqs[index],
        tick: latest.publicState.tick,
        action: 'move',
        values: [step % 20 < 10 ? 0.5 : -0.5, 0],
      })
    })
    step++
    await Bun.sleep(100)
  }
}

const byTick = (snapshots: readonly ConfirmedSnapshot[]) =>
  new Map(snapshots.map((snapshot) => [snapshot.publicState.tick, snapshot]))

dbTest(
  'quem pediu deltas e quem não pediu veem o mesmo estado público, tick a tick, na mesma sala',
  async () => {
    const { host, legacy } = await playingRoom()
    // A sala disse a versão dela; só quem sabe delta pediu.
    expect(host.info?.protocol).toBe(ROOM_PROTOCOL_VERSION)
    expect(legacy.info?.protocol).toBe(ROOM_PROTOCOL_VERSION)
    await move([host, legacy], 4_000)
    // Quem não pediu nunca recebe delta: o retrato inteiro em toda entrega, como antes.
    expect(legacy.received.delta).toBe(0)
    expect(legacy.received.snapshot).toBeGreaterThan(40)
    // Quem pediu recebe quase tudo em delta e nada descartado (o socket entrega em ordem).
    expect(host.received.delta).toBeGreaterThan(host.received.snapshot * 5)
    expect(host.received.discarded).toBe(0)
    // Um retrato de referência por segundo (mais o primeiro e o da troca de protocolo).
    const seconds = (host.latest!.publicState.tick - host.snapshots[0]!.publicState.tick) / 30
    expect(host.received.snapshot).toBeLessThanOrEqual(Math.ceil(seconds) + 3)
    // O mesmo estado público nos ticks que as duas receberam.
    const mine = byTick(host.snapshots)
    let compared = 0
    for (const snapshot of legacy.snapshots) {
      const same = mine.get(snapshot.publicState.tick)
      if (!same) continue
      expect(JSON.stringify(same.publicState)).toBe(JSON.stringify(snapshot.publicState))
      compared++
    }
    expect(compared).toBeGreaterThan(30)
    // O estado privado de quem recebe delta é coerente com o público do mesmo tick.
    for (const snapshot of host.snapshots) {
      expect(snapshot.privateState.tick).toBe(snapshot.publicState.tick)
      expect(snapshot.privateState.revision).toBe(snapshot.publicState.revision)
    }
  },
  60_000,
)

dbTest(
  'a volta pela conexão nova começa pelo retrato inteiro e segue em deltas',
  async () => {
    const { host, legacy, roomId, generation } = await playingRoom()
    await move([host, legacy], 1_500)
    const before = host.snapshots.length
    // A conexão cai (sem consentimento) e a pessoa volta pela reserva nova.
    await host.room!.leave(false)
    await until(() => host.closedWith !== null, 'a conexão caiu')
    await Bun.sleep(300)
    await host.join(roomId, generation)
    await move([host, legacy], 2_000)
    expect(host.snapshots.length).toBeGreaterThan(before)
    // As duas conexões começaram pelo retrato inteiro (a base); a nova também pediu deltas.
    expect(host.firstStateKinds).toEqual(['snapshot', 'snapshot'])
    expect(host.received.delta).toBeGreaterThan(0)
    expect(host.received.discarded).toBe(0)
    // O retrato de referência a cada segundo vale para a conexão nova.
    expect(REFERENCE_SNAPSHOT_TICKS).toBe(30)
  },
  60_000,
)
