import { afterEach, expect } from 'bun:test'
import { resolve } from 'node:path'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { dbTest } from '../helpers/db-test'
import { key, publicationRequest, teamActor } from '../helpers/room-service'
import {
  gatewayProofHeaders,
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
} from '../helpers/rooms-app'

// MP-18: o cliente lento num socket de verdade. Um jogador do SDK num processo próprio é congelado
// (SIGSTOP) no meio da partida: o socket dele para de ser lido e a fila de envio do servidor
// cresce de fato (sem fila de mentira). A sala para de mandar estado a ele, tira só ele (queda, o
// lugar fica guardado pelo prazo de volta) e o outro jogador segue recebendo o jogo.

const SLOW_PLAYER = resolve(import.meta.dir, '../fixtures/slow-player-process.ts')
const harnesses: RoomsHarness[] = []
const children: {
  kill(signal?: NodeJS.Signals | number): void
  readonly exited: Promise<number>
}[] = []
afterEach(async () => {
  for (const child of children.splice(0)) {
    child.kill('SIGKILL')
    await child.exited
  }
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

dbTest(
  'cliente lento num socket real: a fila passa do teto, só ele sai e o outro segue jogando',
  async () => {
    const harness = await startRooms()
    harnesses.push(harness)
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, race2d)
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
    await host.join(roomId, generation)

    // O segundo jogador: lugar e bilhete pelo serviço, socket pelo SDK no processo dele.
    const slowActor = teamActor()
    const seat = await post<{ seat: { reservationId: string } }>(
      harness,
      `/v1/rooms/${roomId}/seats`,
      slowActor,
      { generation },
    )
    expect(seat.status).toBe(201)
    const connected = await post<{ seat: unknown; upgradeTicket: string }>(
      harness,
      `/v1/rooms/${roomId}/connect`,
      slowActor,
      { generation, reservationId: seat.body.seat.reservationId },
    )
    expect(connected.status).toBe(201)
    const child = Bun.spawn(
      [
        process.execPath,
        '--no-env-file',
        SLOW_PLAYER,
        JSON.stringify({
          endpoint: harness.endpoint,
          headers: gatewayProofHeaders(connected.body.upgradeTicket),
          seat: connected.body.seat,
        }),
      ],
      { stdout: 'pipe', stderr: 'inherit', env: { PATH: process.env.PATH ?? '' } },
    )
    children.push(child)
    const reader = (child.stdout as ReadableStream<Uint8Array>).getReader()
    let said = ''
    while (!said.includes('pronto')) {
      const next = await reader.read()
      if (next.done) throw new Error(`o jogador do processo saiu antes de entrar: ${said}`)
      said += new TextDecoder().decode(next.value)
    }
    reader.releaseLock()
    host.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => host.info?.ready.length === 2, 'os dois prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => host.snapshots.length > 0, 'a partida começou')

    const seatOf = async () => {
      const [row] = await harness.rig.db.sql<{ status: string }[]>`
        select status from multiplayer.room_participants
         where room_id=${roomId} and profile_id=${slowActor.subjectId.toLowerCase()}
           and status <> 'left'`
      return row?.status ?? null
    }
    expect(await seatOf()).toBe('connected')
    // O processo congela: nada mais é lido do socket dele. O anfitrião segue mexendo (estado novo
    // a cada entrega, com faíscas que entram e saem).
    child.kill('SIGSTOP')
    const frozenAt = performance.now()
    let seq = 0
    const moving = setInterval(() => {
      const tick = host.latest?.publicState.tick ?? 0
      seq++
      host.send(ROOM_CLIENT_MESSAGES.input, {
        seq,
        tick,
        action: seq % 2 ? 'fire' : 'move',
        values: seq % 2 ? [] : [seq % 4 < 2 ? 1 : -1, 0],
      })
    }, 50)
    try {
      await untilAsync(async () => (await seatOf()) === 'reconnecting', 'só o lento caiu', 90_000)
    } finally {
      clearInterval(moving)
    }
    // Não antes do prazo de lentidão (a fila precisa passar do teto e ficar lá 5 s).
    expect(performance.now() - frozenAt).toBeGreaterThan(5_000)
    // O anfitrião continua na sala e recebendo o jogo.
    const before = host.snapshots.length
    await until(() => host.snapshots.length > before + 5, 'o anfitrião segue recebendo estado')
    expect(host.closedWith).toBeNull()
    const [room] = await harness.rig.db.sql<{ status: string }[]>`
      select status from multiplayer.rooms where id=${roomId}`
    expect(room?.status).toBe('running')
  },
  150_000,
)
