import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  type ConfirmedSnapshot,
  MULTIPLAYER_LIMITS_V1 as limits,
} from '@sistemazero/core/multiplayer'
import {
  ROOM_CLIENT_MESSAGES,
  ROOM_SERVER_MESSAGES,
} from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import cards from '../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import {
  RECOVERY_WINDOW_MS,
  type RoomRuntimeStore,
} from '../../src/application/rooms/room-runtime.store'
import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import arrivalAction from '../fixtures/arrival-action.json'
import { dbTest } from '../helpers/db-test'
import { FlakyBlobs } from '../helpers/flaky-blobs'
import { journalRing } from '../helpers/journal-keys'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { key, publicationRequest } from '../helpers/room-service'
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

/** A corrida 2D com a regra AUTOMÁTICA de chegada (MP-23): o ponto vem de encostar na moeda do fim. */
const arrivalRace = { ...race2d, actions: [...race2d.actions, arrivalAction] }
/**
 * A corrida 2D só com movimento contínuo: sem a troca periódica das fichas privadas, o tick de
 * movimento não espera o diário, e o que segura a sala é o prefixo durável de 5 s (MP-23).
 */
const movementRace = {
  ...race2d,
  actions: race2d.actions.filter((action) => action.id !== 'private-refresh'),
}

async function scenario(
  options: {
    rules?: unknown
    /** O armazenamento privado como o processo A o vê (B sempre usa o de verdade). */
    blobsOfA?: (store: CheckpointBlobStore) => CheckpointBlobStore
    /** MP-58: a gravação da cauda do diário (no banco) como o processo A a vê. */
    journalOfA?: (store: RoomRuntimeStore) => RoomRuntimeStore
  } = {},
) {
  const rules = options.rules ?? race2d
  const rig: MultiplayerRig = await createMultiplayerRig({ isolatedDatabase: true })
  cleanups.push(() => rig.dispose())
  const dir = await mkdtemp(join(tmpdir(), 'mp-retomada-'))
  cleanups.push(() => rm(dir, { recursive: true, force: true }))
  const checkpoints = new FileCheckpointStore(dir)
  const fault = mortal()
  const a = await startRooms({
    rig,
    checkpoints: options.blobsOfA ? options.blobsOfA(checkpoints) : checkpoints,
    wrapRuntimeStore: (store) => fault.wrap(options.journalOfA ? options.journalOfA(store) : store),
    journalKeys: journalRing('k-old'),
  })
  let aStopped = false
  cleanups.push(async () => {
    if (!aStopped) await a.dispose()
  })
  const manifest = manifestFor(rules, a.kernelHash)
  a.artifacts.register(manifest.rulesHash, rules)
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

const progressOf = (snapshot: ConfirmedSnapshot) =>
  snapshot.publicState.objectives.find((o) => o.objectiveId === 'coins')?.progress ?? 0
const familyScore = (player: Player) =>
  player.latest?.publicState.teams.find((team) => team.teamId === 'family')?.score

async function recovered(rig: MultiplayerRig, roomId: string) {
  await untilAsync(
    async () => {
      const row = await roomRow(rig, roomId)
      return row.generation === 2 && row.status === 'running'
    },
    'sala retomada na geração nova',
    RECOVERY_WINDOW_MS,
  )
}

dbTest(
  'MP-23: vitória por chegada, sem comando: o ponto só aparece depois do diário e volta com a sala retomada',
  async () => {
    const { rig, host, two, roomId, fault, crash, startB } = await scenario({ rules: arrivalRace })
    // No instante em que o ponto aparece na tela de alguém, o processo A cai: nada mais dele chega
    // ao banco nem ao armazenamento. O que a tela mostrou como confirmado tem de estar no diário.
    const fall: { at: Promise<number> | null } = { at: null }
    for (const player of [host, two])
      player.room!.onMessage(ROOM_SERVER_MESSAGES.snapshot, (snapshot: ConfirmedSnapshot) => {
        if (fall.at || progressOf(snapshot) < 1) return
        fault.state.dead = true
        fall.at = crash()
      })
    // O anfitrião anda até a moeda do fim, guiado pelo estado confirmado: nenhuma ação de coleta.
    let seq = 0
    const steering = setInterval(() => {
      const state = host.latest?.publicState
      const hero = state?.entities.find(
        (entity) => entity.definitionId === 'hero' && entity.ownerSlot === host.slot,
      )
      if (!state || !hero || fall.at) return
      const [x = 0, y = 0] = hero.position
      const length = Math.hypot(x, 12 - y) || 1
      seq++
      host.send(ROOM_CLIENT_MESSAGES.input, {
        seq,
        tick: state.tick,
        action: 'move',
        values: [-x / length, (12 - y) / length],
      })
    }, 33)
    try {
      await until(() => fall.at !== null, 'o ponto da chegada apareceu na tela', 30_000)
    } finally {
      clearInterval(steering)
    }
    await fall.at
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    const b = await startB()
    await recovered(rig, roomId)
    const [host2, two2] = [new Player(b, host.actor), new Player(b, two.actor)]
    await host2.join(roomId, 2)
    await two2.join(roomId, 2)
    await until(() => coins(host2) === 1 && coins(two2) === 1, 'a vitória voltou com a sala')
    expect(familyScore(host2)).toBe(1)
    // Nenhuma ação no diário: a vitória veio só do movimento, pela regra automática.
    const [actions] = await rig.db.sql<{ count: number }[]>`
      select count(*)::integer as count from multiplayer.room_commands where room_id=${roomId}`
    expect(actions).toEqual({ count: 0 })
  },
  120_000,
)

dbTest(
  'MP-23: armazenamento fora por 10 s e depois a queda: a sala parou no prefixo de 5 s, a retomada volta no máximo isso e a ação confirmada fica',
  async () => {
    const flaky: { blobs: FlakyBlobs | null } = { blobs: null }
    const { rig, host, two, roomId, crash, startB } = await scenario({
      rules: movementRace,
      blobsOfA: (store) => {
        flaky.blobs = new FlakyBlobs(store)
        return flaky.blobs
      },
      // MP-58: a cauda do diário (no banco) cai junto com o armazenamento.
      journalOfA: (store) => flaky.blobs!.journal(store),
    })
    // Uma ação confirmada (ACK depois do diário) antes da falha.
    host.send(ROOM_CLIENT_MESSAGES.command, collect(uuidN(31)))
    await until(() => host.acks.includes(uuidN(31)), 'ACK da coleta')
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
    const ticks = () => Math.max(0, ...host.snapshots.map((s) => s.publicState.tick))
    try {
      await until(() => ticks() > 60, 'andando')
      // Daqui em diante ninguém mexe: o tick com entrada espera o diário como a ação; o que anda
      // sem durabilidade é o mundo sozinho, e esse para no prefixo de 5 s.
      clearInterval(moving)
      await Bun.sleep(1_500)
      const atFailure = ticks()
      flaky.blobs!.down = true
      await Bun.sleep(10_000)
      const seen = ticks()
      // O movimento não espera o diário a cada tick, mas a sala não passa de 5 s sem durabilidade
      // (mais a descarga de 1 s e um tick de folga para o estado em voo).
      const window = ((5_000 + 1_000) * limits.authoritativeHz) / 1_000 + 1
      expect(seen - atFailure).toBeGreaterThan(60)
      expect(seen - atFailure).toBeLessThanOrEqual(window)
      // Parada de verdade: nada novo nos últimos instantes da falha.
      await Bun.sleep(1_000)
      expect(ticks()).toBe(seen)
      expect(flaky.blobs!.failures).toBeGreaterThan(0)
      await crash()
      rig.clock.set(
        new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString(),
      )
      const b = await startB()
      await recovered(rig, roomId)
      const [host2, two2] = [new Player(b, host.actor), new Player(b, two.actor)]
      await host2.join(roomId, 2)
      await two2.join(roomId, 2)
      await until(() => host2.snapshots.length > 0, 'estado retomado')
      const resumed = host2.snapshots[0]!.publicState.tick
      // A retomada volta no máximo o prefixo não durável. Antes da falha o diário descia a cada
      // segundo, conferido pela limpeza (também de segundo em segundo): até 2 s atrás da tela.
      expect(resumed).toBeGreaterThanOrEqual(atFailure - 2 * limits.authoritativeHz - 1)
      expect(seen - resumed).toBeLessThanOrEqual(window)
      // A ação confirmada antes da falha está no estado retomado, uma vez.
      await until(() => coins(host2) === 1, 'coleta confirmada retomada')
      expect(await committed(rig, roomId, uuidN(31))).toBe(1)
    } finally {
      clearInterval(moving)
    }
  },
  150_000,
)

dbTest(
  'MP-23: a vez em tempo real não para durante a queda: venceu fora do ar, a retomada passa a vez antes de alguém voltar',
  async () => {
    const { rig, host, two, roomId, crash, startB } = await scenario({ rules: cards })
    await until(() => host.latest?.publicState.currentPlayer === 1, 'a vez é do primeiro')
    const before = host.latest!.publicState
    expect(before.turnDeadlineTick).not.toBeNull()
    await crash()
    // 40 s fora do ar no relógio do serviço: mais que o resto da vez de 30 s.
    rig.clock.set(new Date(rig.clock.now().getTime() + 40_000).toISOString())
    const b = await startB()
    await recovered(rig, roomId)
    const [host2, two2] = [new Player(b, host.actor), new Player(b, two.actor)]
    await host2.join(roomId, 2)
    await two2.join(roomId, 2)
    await until(() => host2.snapshots.length > 0, 'estado retomado')
    // O primeiro estado que alguém vê já tem o fim da vez aplicado: a vez passou ao segundo.
    const after = host2.snapshots[0]!.publicState
    expect(after.currentPlayer).toBe(2)
    expect(after.revision).toBeGreaterThan(before.revision)
    expect(after.tick).toBeGreaterThanOrEqual(before.turnDeadlineTick!)
  },
  120_000,
)
