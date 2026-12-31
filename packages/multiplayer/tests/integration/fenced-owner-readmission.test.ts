import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import {
  createTransportClient,
  normalizeRoomJoinError,
  type SeatReservation,
} from '@sistemazero/multiplayer-client/transport'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  RECOVERY_WINDOW_MS,
  type RoomRuntimeStore,
} from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import { dbTest } from '../helpers/db-test'
import { journalRing } from '../helpers/journal-keys'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { key, publicationRequest } from '../helpers/room-service'
import {
  gatewayProofHeaders,
  manifestFor,
  Player,
  post,
  RegisteredArtifacts,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
} from '../helpers/rooms-app'

/**
 * A sala da staging de 31/12/2026, 14:00 (recibo `docs/qa/multiplayer/SALA-REDEPLOY-20261231.md`):
 * o processo dono continuava VIVO e aceitando pedidos, mas a renovação da posse falhou seguido
 * (o banco demorava no commit) e a sala se cercou (`lease-expired`). As duas pessoas pediram a vaga
 * de novo 1 s depois, o pedido chegou ao próprio processo que tinha perdido a posse, e ele
 * respondeu 409 `STALE_GENERATION` (a sala já tinha aberto, e "sala aberta não reabre"): a tela
 * entende 409 como fim e parou de tentar. Outro processo retomou a sala 11 s depois, na geração 2,
 * e ela fechou vazia 2 min depois, sem ninguém.
 *
 * A MP-24 provou a drenagem (o nó que sai para de aceitar e responde 503) e a queda (o nó morto
 * não responde): nos dois, a volta espera a eleição. Aqui o nó que perdeu a posse fica de pé.
 */
const harnesses: RoomsHarness[] = []
const cleanups: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

/**
 * O store com um método trocado. Os outros seguem presos ao objeto de verdade: o
 * `RoomRuntimeStore` usa membros privados (`#owned`, `#writing`), que não existem no Proxy (sem
 * isso, o diário falhava e a rodada não começava).
 */
function replacing<K extends keyof RoomRuntimeStore>(
  store: RoomRuntimeStore,
  property: K,
  replacement: RoomRuntimeStore[K],
): RoomRuntimeStore {
  return new Proxy(store, {
    get(target, key) {
      if (key === property) return replacement
      const value = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}

/** A renovação da posse passa a ser recusada pelo banco a partir do sinal; o resto segue normal. */
function failingRenew(mode: { refuse: boolean }) {
  return (store: RoomRuntimeStore): RoomRuntimeStore =>
    replacing(store, 'renew', async (roomId: string, generation: number) => {
      if (!mode.refuse) return store.renew(roomId, generation)
      throw Object.assign(new Error('canceling statement due to lock timeout'), { code: '55P03' })
    })
}

async function roomRow(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<{ status: string; generation: number; process: string }[]>`
    select status, generation::integer as generation, process_id as process
      from multiplayer.rooms where id=${roomId}`
  return row!
}

/** As salas abertas agora no Colyseus do processo. */
async function localRooms(harness: RoomsHarness): Promise<string[]> {
  const response = await fetch(`${harness.endpoint}/internal/v1/node`, {
    headers: { 'x-internal-token': harness.internalToken },
  })
  return ((await response.json()) as { rooms: string[] }).rooms
}

/** A volta de quem jogava, como a tela faz: o lugar com a geração que conhecia, e a conexão. */
async function readmit(harness: RoomsHarness, roomId: string, actor: MultiplayerActor) {
  const seat = await post<{ seat: { reservationId: string; generation: number } }>(
    harness,
    `/v1/rooms/${roomId}/seats`,
    actor,
    { generation: 1 },
  )
  if (seat.status !== 201) return { seat: seat.status, code: seat.body.error?.code ?? null }
  const connected = await post(harness, `/v1/rooms/${roomId}/connect`, actor, {
    generation: seat.body.seat.generation,
    reservationId: seat.body.seat.reservationId,
  })
  return {
    seat: seat.status,
    generation: seat.body.seat.generation,
    connect: connected.status,
    code: connected.body.error?.code ?? null,
  }
}

dbTest(
  'o dono vivo que perdeu a posse responde "passageiro" à volta, e quem jogava volta na geração nova',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    cleanups.push(() => rig.dispose())
    const dir = await mkdtemp(join(tmpdir(), 'mp-posse-perdida-'))
    cleanups.push(() => rm(dir, { recursive: true, force: true }))
    const checkpoints = new FileCheckpointStore(dir)
    const mode = { refuse: false }
    const a = await startRooms({
      rig,
      checkpoints,
      wrapRuntimeStore: failingRenew(mode),
      journalKeys: journalRing('k-posse-a'),
    })
    harnesses.push(a)
    const manifest = manifestFor(race2d, a.kernelHash)
    a.artifacts.register(manifest.rulesHash, race2d)
    const binding = a.publications.register(manifest)
    const host = new Player(a)
    const created = await post<{ room: { roomId: string; generation: number } }>(
      a,
      '/v1/rooms',
      host.actor,
      { origin: publicationRequest(binding) },
      { 'idempotency-key': key() },
    )
    if (created.status !== 201) throw new Error(`sala recusada: ${created.body.error?.code}`)
    const { roomId } = created.body.room
    const two = new Player(a)
    for (const player of [host, two]) await player.join(roomId, 1)
    for (const player of [host, two]) player.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => host.info?.ready.length === 2, 'prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => host.snapshots.length > 0 && two.snapshots.length > 0, 'partida')
    // A retomada parte do checkpoint da rodada.
    await untilAsync(async () => {
      const [point] = await rig.db.sql<{ tick: number }[]>`
        select tick from multiplayer.room_checkpoints where room_id=${roomId} limit 1`
      return point !== undefined
    }, 'checkpoint da rodada')

    // A renovação falha seguido (na staging, 55P03 às 14:00:27 e 14:00:30): a sala se cerca.
    mode.refuse = true
    await until(
      () =>
        host.closedWith === ROOM_CLOSE_CODES.fenced && two.closedWith === ROOM_CLOSE_CODES.fenced,
      'sala cercada pela posse vencida',
      limits.processLeaseMs + 5_000,
    )
    await until(() => a.app.pool!.stats().rooms === 0, 'kernel liberado')
    await untilAsync(
      async () => !(await localRooms(a)).includes(roomId),
      'a sala saiu do Colyseus de A',
    )

    // 1. O banco ainda diz que A é o dono (a posse no prazo pelo relógio do banco), e a sala não
    //    está mais no Colyseus de A. A volta é passageira: a sala vai passar a outro processo.
    for (const player of [host, two])
      expect(await readmit(a, roomId, player.actor)).toEqual({
        seat: 201,
        generation: 1,
        connect: 503,
        code: 'SERVICE_UNAVAILABLE',
      })
    // 2. A posse venceu no banco e ninguém elegeu ainda: o mesmo (A não se elege).
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    for (const player of [host, two])
      expect(await readmit(a, roomId, player.actor)).toEqual({
        seat: 201,
        generation: 1,
        connect: 503,
        code: 'SERVICE_UNAVAILABLE',
      })
    expect(await roomRow(rig, roomId)).toMatchObject({ status: 'running', generation: 1 })

    // 3. Outro processo elege a sala (o Colyseus é um por processo: A sai antes, como o contêiner
    //    antigo saiu às 14:01:28). Quem jogava pede o lugar com a geração que conhecia, recebe a
    //    nova e volta no mesmo lugar.
    harnesses.splice(harnesses.indexOf(a), 1)
    await a.dispose()
    const b = await startRooms({
      rig,
      checkpoints,
      artifacts: new RegisteredArtifacts(),
      journalKeys: `${journalRing('k-posse-b')},${journalRing('k-posse-a')}`,
    })
    harnesses.push(b)
    await untilAsync(
      async () => {
        const row = await roomRow(rig, roomId)
        return row.generation === 2 && row.status === 'running'
      },
      'sala retomada na geração nova',
      RECOVERY_WINDOW_MS,
    )
    for (const player of [host, two]) {
      const back = new Player(b, player.actor)
      const seat = await back.reserve(roomId, 1)
      expect(seat.status).toBe(201)
      const grant = seat.body.seat as {
        playerSlot: number
        reservationId: string
        generation: number
      }
      expect(grant.generation).toBe(2)
      expect(grant.playerSlot).toBe(player.slot!)
      await back.connect(roomId, 2, grant.reservationId)
      await until(() => back.info !== null, 'de volta à sala')
      expect(back.closedWith).toBeNull()
    }
  },
  120_000,
)

dbTest(
  'o socket que chega enquanto a sala sai do processo (drenagem) ouve "passageiro", não o fim',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    cleanups.push(() => rig.dispose())
    const dir = await mkdtemp(join(tmpdir(), 'mp-saindo-'))
    cleanups.push(() => rm(dir, { recursive: true, force: true }))
    // A soltura da posse espera o sinal: a sala fica no meio da saída (`transfer`), ainda no
    // Colyseus deste processo, pelo tempo que o teste precisar.
    const hold = { entered: false, open: () => {} }
    const gate = new Promise<void>((resolve) => {
      hold.open = resolve
    })
    const harness = await startRooms({
      rig,
      checkpoints: new FileCheckpointStore(dir),
      journalKeys: journalRing('k-saindo'),
      wrapRuntimeStore: (store) =>
        replacing(store, 'release', async (roomId: string, generation: number) => {
          hold.entered = true
          await gate
          return store.release(roomId, generation)
        }),
    })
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
    const { roomId } = created.body.room
    await host.join(roomId, 1)
    // Quem chega recebe lugar e bilhete antes de a saída começar, e o socket depois.
    const late = new Player(harness)
    const seat = await late.reserve(roomId, 1)
    expect(seat.status).toBe(201)
    const admitted = await post<{ seat: SeatReservation; upgradeTicket: string }>(
      harness,
      `/v1/rooms/${roomId}/connect`,
      late.actor,
      { generation: 1, reservationId: seat.body.seat.reservationId },
    )
    expect(admitted.status).toBe(201)

    // A drenagem fica presa na soltura até o fim da conferência; a resposta nunca rejeita (o
    // processo pode sair antes se a conferência falhar).
    const draining = fetch(`${harness.endpoint}/internal/v1/drain`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-internal-token': harness.internalToken },
      body: JSON.stringify({ nodeId: harness.app.processId }),
    }).then(
      (response) => response.status,
      () => null,
    )
    let refusal: string
    try {
      await until(() => hold.entered, 'a sala saindo do processo')
      const client = createTransportClient(harness.endpoint, {
        headers: gatewayProofHeaders(
          admitted.body.upgradeTicket,
          Date.now(),
          harness.internalToken,
        ),
      })
      refusal = await client.consumeSeatReservation(admitted.body.seat).then(
        async (room) => {
          await room.leave(true).catch(() => undefined)
          return 'entrou'
        },
        (error: unknown) => normalizeRoomJoinError(error),
      )
    } finally {
      hold.open()
    }
    expect(await draining).toBe(200)
    // Antes: `STALE_GENERATION`, e a tela encerrava a sessão de quem chegava.
    expect(refusal).toBe('SERVICE_UNAVAILABLE')
    await until(() => host.closedWith === ROOM_CLOSE_CODES.fenced, 'quem jogava ouviu "volte"')
  },
  60_000,
)
