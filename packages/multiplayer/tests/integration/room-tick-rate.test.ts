import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'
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
} from '../helpers/rooms-app'

/**
 * O ritmo da sala (prova da staging de 25/12/2026, `docs/qa/multiplayer/RITMO-E-TRAVA-20261225.md`).
 *
 * Na staging, uma sala só com duas jogadoras do Jogo 2D do laboratório andou a 7,5 ticks/s no deploy
 * f1c4a78c8d (o tick esperava a gravação durável do diário, que ia ao R2) e a 26,7 a 28,8 ticks/s
 * depois da MP-58 (o `setInterval` do tick somava ao período o atraso de cada disparo do laço de
 * eventos, ~4 ms na staging). Aqui a sala roda com o servidor, o kernel e o banco de verdade, no
 * relógio real, com o laço de eventos ocupado ao lado e duas pessoas mexendo: ela tem de andar a 30 Hz
 * e o controle tem de voltar no estado confirmado em poucos ticks. O segundo caso deixa o diário e o
 * armazenamento lentos (100 ms por gravação): se o tick voltar a esperar a gravação durável, o ritmo
 * cai (no código de f1c4a78c8d este caso mediu 2,8 Hz).
 *
 * As regras são as da corrida 2D, de onde vem o projeto do laboratório (`familyRules` do Estúdio
 * muda só modo, fase e entrada).
 */
const TICK_MS = 1000 / limits.authoritativeHz
const MEASURE_MS = 8_000
const INPUT_EVERY_MS = 200

const harnesses: RoomsHarness[] = []
const stops: (() => void)[] = []
afterEach(async () => {
  for (const stop of stops.splice(0)) stop()
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

/**
 * O laço de eventos ocupado: um trecho síncrono de `blockMs` a cada `everyMs`. Qualquer disparo de
 * relógio que caia dentro dele sai atrasado, como os ~4 ms por disparo que a staging mede
 * (`mp_event_loop_lag_ms`). É o mesmo processo do serviço (o harness roda o servidor aqui).
 */
function busyEventLoop(blockMs: number, everyMs: number) {
  const timer = setInterval(() => {
    const end = performance.now() + blockMs
    while (performance.now() < end) {
      // trabalho síncrono de outra parte do processo
    }
  }, everyMs)
  stops.push(() => clearInterval(timer))
}

/** O diário (a cauda no banco) mais lento: cada gravação espera `ms` antes de ir ao banco. */
function slowJournal(ms: number) {
  return (store: RoomRuntimeStore): RoomRuntimeStore =>
    new Proxy(store, {
      get: (target, property, receiver) => {
        const value = Reflect.get(target, property, receiver)
        if (typeof value !== 'function') return value
        // Sempre no objeto de verdade: os campos privados do store não existem no Proxy.
        if (property !== 'appendJournal') return value.bind(target)
        return async (...args: unknown[]) => {
          await Bun.sleep(ms)
          return value.apply(target, args)
        }
      },
    })
}

/**
 * O armazenamento privado (o R2) lento: cada gravação espera `ms`. Antes da MP-58 o lote do diário
 * ia ao armazenamento; depois, só o checkpoint (fora do caminho do tick).
 */
class SlowBlobs implements CheckpointBlobStore {
  constructor(
    private readonly inner: CheckpointBlobStore,
    private readonly ms: number,
  ) {}
  async put(key: string, bytes: Uint8Array): Promise<void> {
    await Bun.sleep(this.ms)
    await this.inner.put(key, bytes)
  }
  get(key: string) {
    return this.inner.get(key)
  }
  delete(key: string) {
    return this.inner.delete(key)
  }
}

async function slowStorage(ms: number) {
  const dir = await mkdtemp(join(tmpdir(), 'mp-ritmo-'))
  stops.push(() => void rm(dir, { recursive: true, force: true }))
  return {
    checkpoints: new SlowBlobs(new FileCheckpointStore(dir), ms),
    wrapRuntimeStore: slowJournal(ms),
  }
}

async function playingRoom(options: Parameters<typeof startRooms>[0] = {}) {
  const harness = await startRooms(options)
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
  const players = [host, new Player(harness)]
  for (const player of players) await player.join(roomId, generation)
  for (const player of players) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => players.every((p) => p.info?.ready.length === 2), 'as duas prontas')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => players.every((p) => p.snapshots.length > 0), 'a partida começou')
  return players
}

function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN
}

/**
 * Durante `MEASURE_MS`, as duas mandam um controle a cada `INPUT_EVERY_MS`. Mede o ritmo pelo tick
 * dos estados confirmados que chegaram (tick por segundo de relógio real) e, de cada controle, o
 * tempo até o primeiro estado confirmado que o traz (`privateState.lastInputSeq`).
 */
async function measure(players: Player[]) {
  // Depois de 1 s de partida: a abertura da rodada (checkpoint) fica fora da medida.
  await Bun.sleep(1_000)
  const sent = players.map(() => new Map<number, number>())
  const seqs = players.map(() => 0)
  const startedAt = performance.now()
  const firstIndex = players.map((player) => player.snapshots.length)
  let step = 0
  const moving = setInterval(() => {
    step++
    players.forEach((player, index) => {
      const seq = ++seqs[index]!
      sent[index]!.set(seq, performance.now())
      player.send(ROOM_CLIENT_MESSAGES.input, {
        seq,
        tick: player.latest?.publicState.tick ?? 0,
        action: 'move',
        values: [step % 2 === 0 ? 1 : -1, 0],
      })
    })
  }, INPUT_EVERY_MS)
  stops.push(() => clearInterval(moving))
  await Bun.sleep(MEASURE_MS)
  clearInterval(moving)
  // O último controle ainda pode estar a caminho: espera ele voltar (ou o teste reprova abaixo).
  await until(
    () =>
      players.every(
        (player, index) => (player.latest?.privateState.lastInputSeq ?? 0) >= seqs[index]!,
      ),
    'o último controle de cada uma voltou no estado confirmado',
    5_000,
  ).catch(() => undefined)

  const rates: number[] = []
  const latencies: number[] = []
  let unanswered = 0
  players.forEach((player, index) => {
    const from = firstIndex[index]!
    const ticks = player.snapshots.slice(from).map((snapshot) => snapshot.publicState.tick)
    const times = player.snapshotTimes.slice(from)
    const last = times.findLastIndex((at) => at <= startedAt + MEASURE_MS)
    if (last <= 0) throw new Error('Nenhum estado confirmado chegou durante a medida.')
    rates.push(((ticks[last]! - ticks[0]!) * 1000) / (times[last]! - times[0]!))
    for (const [seq, at] of sent[index]!) {
      const answer = player.snapshots.findIndex(
        (snapshot, position) =>
          position >= from &&
          player.snapshotTimes[position]! >= at &&
          (snapshot.privateState.lastInputSeq ?? 0) >= seq,
      )
      if (answer < 0) unanswered++
      else latencies.push(player.snapshotTimes[answer]! - at)
    }
  })
  return { rates, latencies, unanswered }
}

function report(label: string, result: Awaited<ReturnType<typeof measure>>) {
  const summary = {
    ritmoHz: result.rates.map((rate) => Number(rate.toFixed(2))),
    controleAteEstadoMs: {
      p50: Number(percentile(result.latencies, 50).toFixed(1)),
      p95: Number(percentile(result.latencies, 95).toFixed(1)),
      max: Number(Math.max(...result.latencies).toFixed(1)),
      amostras: result.latencies.length,
    },
    semResposta: result.unanswered,
  }
  // A medida vai para o registro do CI (o recibo cita o run).
  console.info(`[ritmo da sala] ${label}: ${JSON.stringify(summary)}`)
  return summary
}

dbTest(
  'duas pessoas, laço de eventos ocupado: a sala anda a 30 Hz e o controle volta em poucos ticks',
  async () => {
    // 8 ms síncronos a cada 8 ms do relógio: metade do tempo o laço está ocupado.
    busyEventLoop(8, 8)
    const players = await playingRoom()
    const result = await measure(players)
    report('laço ocupado', result)
    expect(result.unanswered).toBe(0)
    for (const rate of result.rates) {
      expect(rate).toBeGreaterThanOrEqual(limits.authoritativeHz * 0.98)
      expect(rate).toBeLessThanOrEqual(limits.authoritativeHz * 1.02)
    }
    // Sem rede no meio: o controle entra no tick seguinte, o diário grava (banco local) e o estado
    // sai na próxima entrega (15 Hz). Poucos ticks, não segundos.
    expect(percentile(result.latencies, 50)).toBeLessThanOrEqual(3 * TICK_MS)
    expect(percentile(result.latencies, 95)).toBeLessThanOrEqual(5 * TICK_MS)
  },
  90_000,
)

dbTest(
  'diário e armazenamento lentos (100 ms por gravação) e laço ocupado: a sala continua a 30 Hz',
  async () => {
    const journalMs = 100
    busyEventLoop(8, 8)
    const players = await playingRoom(await slowStorage(journalMs))
    const result = await measure(players)
    report('diário e armazenamento de 100 ms', result)
    expect(result.unanswered).toBe(0)
    // A gravação em grupo (MP-58): o tick não espera o banco; antes, a sala andava no ritmo dele.
    for (const rate of result.rates) {
      expect(rate).toBeGreaterThanOrEqual(limits.authoritativeHz * 0.98)
      expect(rate).toBeLessThanOrEqual(limits.authoritativeHz * 1.02)
    }
    // O estado espera a gravação em voo e a dele: até duas gravações e poucos ticks.
    expect(percentile(result.latencies, 50)).toBeLessThanOrEqual(2 * journalMs + 3 * TICK_MS)
    expect(percentile(result.latencies, 95)).toBeLessThanOrEqual(2 * journalMs + 5 * TICK_MS)
  },
  90_000,
)
