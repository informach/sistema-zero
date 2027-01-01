import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { RoomService } from '../../src/application/rooms/room.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import { RoomRuntimeFactory } from '../../src/infrastructure/colyseus/room-runtime-factory'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { KernelProcessPool } from '../../src/infrastructure/simulation/process-pool'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationRequest,
  refusalCode,
  teamActor,
  testCapacity,
} from '../helpers/room-service'
import { ManifestPublications, manifestFor } from '../helpers/rooms-app'

import { sqlRejection } from '../helpers/sql-error'

const rigs: MultiplayerRig[] = []
const pools: KernelProcessPool[] = []
afterEach(async () => {
  await Promise.all(pools.splice(0).map((pool) => pool.dispose()))
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

async function setup(options: { isolatedDatabase?: boolean } = {}) {
  const rig = await createMultiplayerRig(options)
  rigs.push(rig)
  const kernel = await loadCommittedKernel()
  const processId = randomUUID()
  const publications = new ManifestPublications()
  const rooms = new RoomService({
    capacity: testCapacity(),
    db: rig.db.orm,
    policy: new ConstructionTeamPolicy(),
    origins: publications,
    clock: rig.clock.now,
    processId,
  })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  const binding = publications.register(manifestFor(race2d, kernel.hash))
  const created = await rooms.create(teamActor(), {
    origin: publicationRequest(binding),
    idempotencyKey: key(),
  })
  return { rig, kernel, rooms, store, created, processId }
}

async function status(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<
    { status: string; close_reason: string | null }[]
  >`select status, close_reason from multiplayer.rooms where id=${roomId}`
  return row
}

dbTest(
  'sala aberta sem dono que renove a posse fecha na varredura e devolve slot e vaga',
  async () => {
    // A varredura é global. Os testes de origem gravam salas sem slots para
    // testar as constraints. Em uma suíte longa essas salas também vencem.
    const { rig, rooms, store, created } = await setup({ isolatedDatabase: true })
    await store.open(created.roomId)
    expect((await status(rig, created.roomId))?.status).toBe('lobby')
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    expect(await rooms.sweepAbandoned()).toEqual({ closed: 1, failed: 0 })
    expect(await rooms.sweepAbandoned()).toEqual({ closed: 0, failed: 0 })
    expect(await status(rig, created.roomId)).toEqual({
      status: 'closed',
      close_reason: 'owner-lost',
    })
    const [free] = await rig.db.sql<
      { slots: number; leases: number }[]
    >`select (select count(*)::integer from multiplayer.author_room_slots where room_id = ${created.roomId}) as slots,
             (select count(*)::integer from multiplayer.host_room_leases where room_id = ${created.roomId}) as leases`
    expect(free).toEqual({ slots: 0, leases: 0 })
  },
  30_000,
)

dbTest(
  'sala que já abriu não reabre na mesma geração: a recusa é passageira, só a retomada a reabre',
  async () => {
    const { rig, store, created } = await setup()
    await store.open(created.roomId)
    // Aberta no banco e fora do Colyseus de quem pede: a sala está passando de processo (posse
    // perdida, eleição). Até 31/12/2026 a recusa era `STALE_GENERATION`, e a tela de quem voltava
    // encerrava a sessão (docs/qa/multiplayer/SALA-REDEPLOY-20261231.md).
    expect(await refusalCode(store.open(created.roomId))).toBe('SERVICE_UNAVAILABLE')
    expect(await status(rig, created.roomId)).toEqual({ status: 'lobby', close_reason: null })
    // Fechada, a recusa segue terminal.
    expect(await store.close(created.roomId, created.generation, 'host-closed')).toBe(true)
    expect(await refusalCode(store.open(created.roomId))).toBe('STALE_GENERATION')
  },
  30_000,
)

dbTest(
  'falha depois de abrir a sala no banco fecha a sala na hora',
  async () => {
    const { rig, kernel, store, created } = await setup()
    const pool = new KernelProcessPool({ kernelPath: kernel.path, kernelHash: kernel.hash })
    pools.push(pool)
    const factory = new RoomRuntimeFactory({
      store,
      artifacts: {
        async rules() {
          throw new Error('fonte de regras fora do ar')
        },
      },
      pool,
    })
    await expect(factory.create(created.roomId)).rejects.toThrow()
    expect(await status(rig, created.roomId)).toEqual({
      status: 'closed',
      close_reason: 'create-failed',
    })
  },
  30_000,
)

dbTest(
  'só a renovação de staging tolera a gravação lenta do autor, sem renovar outra geração',
  async () => {
    const { rig, store, created, processId } = await setup()
    const { roomId, generation } = created
    await store.open(roomId)
    const staging = new RoomRuntimeStore({
      db: rig.db.orm,
      clock: rig.clock.now,
      processId,
      stagingRenewal: true,
    })
    const locked = Promise.withResolvers<void>()
    const holder = rig.db.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(
        'mp.author:' || audience || ':' || author_profile_id, 0))
        from multiplayer.rooms where id = ${roomId}`
      locked.resolve()
      await tx`select pg_sleep(2.5)`
    })
    await locked.promise
    const [normal, renewed] = await Promise.all([
      sqlRejection(store.renew(roomId, generation)),
      staging.renew(roomId, generation),
      holder,
    ])
    expect(normal.code).toBe('55P03')
    expect(renewed).toBe(true)
    expect(await staging.renew(roomId, generation + 1)).toBe(false)
  },
  30_000,
)
