import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  RECOVERY_WINDOW_MS,
  type RoomRuntimeStore,
} from '../../src/application/rooms/room-runtime.store'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import { dbTest } from '../helpers/db-test'
import { journalRing } from '../helpers/journal-keys'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { key } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  RegisteredArtifacts,
  startRooms,
  until,
  untilAsync,
  uuidN,
} from '../helpers/rooms-app'

/**
 * Retomada (6.5, MP-23) com dois processos do serviço no MESMO banco e no mesmo armazenamento
 * privado: A abre e joga a sala e cai; B (outro processo, outro pool de kernel, memória vazia, sem
 * Redis) elege a sala com geração nova, relê as regras da cópia conferida, restaura o checkpoint,
 * repete o diário conferindo cada hash e reabre. O Colyseus é um por processo: B sobe depois de A
 * cair, como no Railway.
 */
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

/**
 * O processo A morre: depois do ponto escolhido, nada dele chega ao banco (cada chamada falha
 * como falharia num processo que já não existe). Ponto controlado só aqui, na composição do teste.
 */
function mortal() {
  const state = { dead: false, dieAfterCommandCommit: false }
  const wrap = (store: RoomRuntimeStore): RoomRuntimeStore =>
    new Proxy(store, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver)
        if (typeof value !== 'function') return value
        return async (...args: unknown[]) => {
          if (state.dead) throw new Error('o processo caiu')
          const result = await value.apply(target, args)
          // Queda DEPOIS de a ação ficar no banco e ANTES do ACK.
          if (
            property === 'appendJournal' &&
            state.dieAfterCommandCommit &&
            (args[0] as { commands: unknown[] }).commands.length > 0
          ) {
            state.dead = true
            throw new Error('o processo caiu')
          }
          return result
        }
      },
    })
  return { state, wrap }
}

async function scenario() {
  const rig: MultiplayerRig = await createMultiplayerRig({ isolatedDatabase: true })
  cleanups.push(() => rig.dispose())
  const dir = await mkdtemp(join(tmpdir(), 'mp-retomada-'))
  cleanups.push(() => rm(dir, { recursive: true, force: true }))
  const checkpoints = new FileCheckpointStore(dir)
  const fault = mortal()
  const a = await startRooms({
    rig,
    checkpoints,
    wrapRuntimeStore: fault.wrap,
    journalKeys: journalRing('k-old'),
  })
  let aStopped = false
  cleanups.push(async () => {
    if (!aStopped) await a.dispose()
  })
  const manifest = manifestFor(race2d, a.kernelHash)
  a.artifacts.register(manifest.rulesHash, race2d)
  const binding = a.publications.register(manifest)
  const host = new Player(a)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    a,
    '/v1/rooms',
    host.actor,
    { origin: { kind: 'publication', publicationId: binding.publicationId } },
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
  // O primeiro retrato da rodada só sai depois do checkpoint dela (o ponto de partida da retomada).
  const [startPoint] = await rig.db.sql<{ tick: number }[]>`
    select tick from multiplayer.room_checkpoints where room_id=${roomId} limit 1`
  if (!startPoint) throw new Error('o primeiro retrato saiu antes do checkpoint da rodada')
  const crash = async () => {
    fault.state.dead = true
    aStopped = true
    await a.dispose()
    return performance.now()
  }
  // Por padrão, B já girou a chave (a nova cifra; a de A continua no anel e decifra).
  const startB = async (journalKeys = `${journalRing('k-new')},${journalRing('k-old')}`) => {
    // B não tem as regras na memória: só a cópia conferida no armazenamento privado.
    const b = await startRooms({
      rig,
      checkpoints,
      artifacts: new RegisteredArtifacts(),
      journalKeys,
    })
    cleanups.push(() => b.dispose())
    return b
  }
  return { rig, dir, a, host, two, roomId, fault, crash, startB }
}

async function roomRow(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<
    { status: string; generation: number; close_reason: string | null }[]
  >`select status, generation::integer as generation, close_reason
      from multiplayer.rooms where id=${roomId}`
  return row!
}

async function committed(rig: MultiplayerRig, roomId: string, operationId: string) {
  const [row] = await rig.db.sql<{ count: number }[]>`
    select count(*)::integer as count from multiplayer.room_commands
     where room_id=${roomId} and operation_id=${operationId}`
  return row!.count
}

const coins = (player: Player) =>
  player.latest?.publicState.objectives.find((o) => o.objectiveId === 'coins')?.progress

dbTest(
  'queda depois da persistência e antes do ACK: outro processo retoma no prazo, a jogada não some nem duplica',
  async () => {
    const { rig, host, two, roomId, fault, crash, startB } = await scenario()
    // O processo morre logo depois de a coleta ficar no banco: nenhum ACK, nenhum placar.
    fault.state.dieAfterCommandCommit = true
    host.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(17)))
    await until(() => fault.state.dead, 'queda depois do commit')
    expect(await committed(rig, roomId, uuidN(17))).toBe(1)
    expect(host.acks).not.toContain(uuidN(17))
    expect(coins(host) ?? 0).toBe(0)
    const crashedAt = await crash()

    // A posse do processo morto vence no relógio do banco; B (sem Redis) elege e restaura.
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    const b = await startB()
    await untilAsync(
      async () => {
        const row = await roomRow(rig, roomId)
        return row.generation === 2 && row.status === 'running'
      },
      'sala retomada na geração nova',
      RECOVERY_WINDOW_MS,
    )
    expect(performance.now() - crashedAt).toBeLessThan(RECOVERY_WINDOW_MS)
    expect(await roomRow(rig, roomId)).toMatchObject({ generation: 2, close_reason: null })

    // Os jogadores voltam pela borda com admissão nova (geração 2), no mesmo lugar.
    const [host2, two2] = [new Player(b, host.actor), new Player(b, two.actor)]
    await host2.join(roomId, 2)
    await two2.join(roomId, 2)
    expect([host2.slot, two2.slot]).toEqual([host.slot, two.slot])
    // A coleta confirmada no banco está no estado retomado, igual para os dois.
    await until(() => coins(host2) === 1 && coins(two2) === 1, 'placar retomado')
    // O reenvio da mesma operação recebe o ACK e não conta de novo.
    host2.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(17)))
    await until(() => host2.acks.includes(uuidN(17)), 'ACK do reenvio')
    expect(await committed(rig, roomId, uuidN(17))).toBe(1)
    // Ação nova no processo B: o ACK só sai com ela no diário durável.
    // (A mesma moeda: o kernel recusa a segunda coleta, mas a ação conta como processada.)
    two2.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(18)))
    await until(() => two2.acks.includes(uuidN(18)), 'ACK da ação nova')
    expect(await committed(rig, roomId, uuidN(18))).toBe(1)
    await Bun.sleep(300)
    expect(coins(host2)).toBe(1)
  },
  120_000,
)

dbTest(
  'checkpoint truncado no armazenamento: a retomada não adivinha, a sala fecha com motivo',
  async () => {
    const { rig, dir, roomId, crash, startB } = await scenario()
    await crash()
    const [latest] = await rig.db.sql<{ blob_ref: string }[]>`
      select blob_ref from multiplayer.room_checkpoints
       where room_id=${roomId} order by tick desc limit 1`
    if (!latest) throw new Error('a rodada devia ter checkpoint')
    // Só a metade do objeto chegou ao armazenamento.
    const path = join(dir, latest.blob_ref)
    const bytes = new Uint8Array(await Bun.file(path).arrayBuffer())
    await writeFile(path, bytes.slice(0, Math.floor(bytes.length / 2)))
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    await startB()
    await untilAsync(
      async () => (await roomRow(rig, roomId)).status === 'closed',
      'sala encerrada',
      RECOVERY_WINDOW_MS,
    )
    expect(await roomRow(rig, roomId)).toMatchObject({
      generation: 2,
      close_reason: 'recovery-failed',
    })
    const [free] = await rig.db.sql<{ slots: number }[]>`
      select count(*)::integer as slots from multiplayer.author_room_slots
       where room_id=${roomId}`
    expect(free).toEqual({ slots: 0 })
  },
  120_000,
)

dbTest(
  'chave do diário fora do anel do processo novo: recusa terminal com motivo, sem adivinhar',
  async () => {
    const { rig, roomId, crash, startB } = await scenario()
    await crash()
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    // A chave de A saiu do anel antes de as salas abertas terminarem.
    await startB(journalRing('k-new'))
    await untilAsync(
      async () => (await roomRow(rig, roomId)).status === 'closed',
      'sala encerrada',
      RECOVERY_WINDOW_MS,
    )
    expect(await roomRow(rig, roomId)).toMatchObject({
      generation: 2,
      close_reason: 'recovery-key-unknown',
    })
  },
  120_000,
)

dbTest(
  '5.5: a sala sem anfitrião retomada por outro processo continua recusando gente nova; quem hospedava volta',
  async () => {
    const { rig, host, two, roomId, crash, startB } = await scenario()
    const hostlessOf = async () => {
      const [row] = await rig.db.sql<{ since: string | null }[]>`
        select hostless_since::text as since from multiplayer.rooms where id=${roomId}`
      return row?.since ?? null
    }
    // O segundo cai (lugar guardado) e quem hospeda sai de vez: ninguém conectado recebe a vez.
    await two.room!.leave(false)
    await untilAsync(async () => {
      const [row] = await rig.db.sql<{ status: string }[]>`
        select status from multiplayer.room_participants
         where room_id=${roomId} and profile_id=${two.actor.subjectId}`
      return row?.status === 'reconnecting'
    }, 'queda gravada')
    await host.room!.leave(true)
    await untilAsync(async () => (await hostlessOf()) !== null, 'estado gravado')
    const since = await hostlessOf()
    await crash()

    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    const b = await startB()
    await untilAsync(
      async () => {
        const row = await roomRow(rig, roomId)
        return row.generation === 2 && row.status === 'running'
      },
      'sala retomada na geração nova',
      RECOVERY_WINDOW_MS,
    )
    // O processo novo herda o mesmo começo (o prazo continua) e a reserva segue recusando.
    expect(await hostlessOf()).toBe(since)
    const newcomer = new Player(b)
    const refused = await newcomer.reserve(roomId, 2)
    expect(refused.status).toBe(404)
    expect((refused.body as { error?: { code?: string } }).error?.code).toBe('INVITE_INVALID')
    // Quem hospedava volta no processo novo: a sala tem anfitrião de novo e o banco apaga.
    const host2 = new Player(b, host.actor)
    await host2.join(roomId, 2)
    await untilAsync(async () => (await hostlessOf()) === null, 'estado apagado')
    await newcomer.join(roomId, 2)
    expect(newcomer.closedWith).toBeNull()
    expect(await roomRow(rig, roomId)).toMatchObject({ generation: 2, close_reason: null })
  },
  120_000,
)
