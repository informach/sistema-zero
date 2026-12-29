import { afterEach, expect } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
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
} from '../helpers/rooms-app'

// MP-19: a sala vazia fecha em 120 s e o lobby parado em 300 s. Os dois prazos correm no relógio
// dos prazos da sala (o monotônico do processo; o teste o adianta). A posse, o tick e o diário
// seguem o relógio real do processo: adiantar os prazos não vence a posse nem muda o jogo.

const harnesses: RoomsHarness[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

/** O relógio dos prazos: o do processo mais o quanto o teste adiantou. */
function deadlineClock() {
  let ahead = 0
  return {
    now: () => performance.now() + ahead,
    advance(ms: number) {
      ahead += ms
    },
  }
}

async function openRoom(harness: RoomsHarness, host: Player) {
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(manifest)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: publicationRequest(binding) },
    { 'idempotency-key': key() },
  )
  if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
  return created.body.room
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

/** Duas voltas da limpeza da sala (uma por segundo) no relógio real. */
const twoSweeps = () => Bun.sleep(2_200)

dbTest(
  'MP-19: sala aberta sem ninguém conectado fecha em 120 s, nem antes nem muito depois',
  async () => {
    const clock = deadlineClock()
    const harness = await startRooms({ deadlineClock: clock.now })
    harnesses.push(harness)
    const host = new Player(harness)
    const { roomId, generation } = await openRoom(harness, host)
    // A sala abre no processo com o lugar reservado, mas ninguém consome a reserva no socket.
    const seat = await host.reserve(roomId, generation)
    expect(seat.status).toBe(201)
    const connected = await post(harness, `/v1/rooms/${roomId}/connect`, host.actor, {
      generation,
      reservationId: seat.body.seat.reservationId,
    })
    expect(connected.status).toBe(201)
    await untilAsync(
      async () => (await harness.app.gateway!.localRooms()).includes(roomId),
      'sala aberta no Colyseus',
    )
    // Até perto dos 120 s vazia (com folga para as voltas da limpeza), a sala continua aberta.
    clock.advance(limits.emptyRoomMs - 8_000)
    await twoSweeps()
    expect((await roomRow(harness, roomId)).status).toBe('lobby')
    expect(await harness.app.gateway!.localRooms()).toContain(roomId)
    // Passou dos 120 s: fecha na volta seguinte, com o motivo, e devolve slot e vaga.
    clock.advance(8_000)
    await untilAsync(
      async () => (await roomRow(harness, roomId)).status === 'closed',
      'sala vazia fechada',
      5_000,
    )
    await untilAsync(async () => (await roomRow(harness, roomId)).leases === 0, 'vaga devolvida')
    expect(await roomRow(harness, roomId)).toEqual({
      status: 'closed',
      close_reason: 'empty',
      slots: 0,
      leases: 0,
    })
    expect(await harness.app.gateway!.localRooms()).not.toContain(roomId)
  },
  60_000,
)

dbTest(
  'MP-19: lobby parado fecha em 300 s com quem está nele; a partida começada não tem esse prazo',
  async () => {
    const clock = deadlineClock()
    const harness = await startRooms({ deadlineClock: clock.now })
    harnesses.push(harness)
    const host = new Player(harness)
    const guest = new Player(harness)
    const idle = await openRoom(harness, host)
    for (const player of [host, guest]) await player.join(idle.roomId, idle.generation)
    await until(() => [host, guest].every((p) => p.info?.status === 'lobby'), 'os dois no lobby')
    // Gente conectada não é sala vazia: o prazo que vale é o do lobby parado.
    clock.advance(limits.lobbyIdleMs - 8_000)
    await twoSweeps()
    expect((await roomRow(harness, idle.roomId)).status).toBe('lobby')
    expect([host.closedWith, guest.closedWith]).toEqual([null, null])
    clock.advance(8_000)
    await until(
      () => [host, guest].every((p) => p.closedWith !== null),
      'sockets fechados pelo lobby parado',
      5_000,
    )
    expect([host.closedWith, guest.closedWith]).toEqual([
      ROOM_CLOSE_CODES.ended,
      ROOM_CLOSE_CODES.ended,
    ])
    await untilAsync(
      async () => (await roomRow(harness, idle.roomId)).leases === 0,
      'vaga devolvida',
    )
    expect(await roomRow(harness, idle.roomId)).toEqual({
      status: 'closed',
      close_reason: 'lobby-idle',
      slots: 0,
      leases: 0,
    })

    // Outra sala: a partida começa antes do prazo do lobby e segue depois dele.
    const playing = await openRoom(harness, host)
    for (const player of [host, guest]) await player.join(playing.roomId, playing.generation)
    for (const player of [host, guest]) player.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => host.info?.ready.length === 2, 'prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => [host, guest].every((p) => p.snapshots.length > 0), 'partida')
    clock.advance(limits.lobbyIdleMs + 60_000)
    await twoSweeps()
    expect((await roomRow(harness, playing.roomId)).status).toBe('running')
    expect([host.closedWith, guest.closedWith]).toEqual([null, null])
    // O recomeço volta ao lobby e o prazo conta de novo a partir dali.
    host.send(ROOM_CLIENT_MESSAGES.restart)
    await until(() => host.info?.status === 'lobby', 'de volta ao lobby')
    await twoSweeps()
    expect((await roomRow(harness, playing.roomId)).status).not.toBe('closed')
    clock.advance(limits.lobbyIdleMs + 1_000)
    await until(
      () => [host, guest].every((p) => p.closedWith !== null),
      'lobby parado depois do recomeço',
      5_000,
    )
    expect((await roomRow(harness, playing.roomId)).close_reason).toBe('lobby-idle')
  },
  90_000,
)
