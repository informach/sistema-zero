import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdminCapacitySchema } from '@sistemazero/core/multiplayer/admin-rooms'
import type { CapacityNode } from '../../src/application/operations/capacity-policy'
import { CapacityReportService } from '../../src/application/operations/capacity-report.service'
import type { RoomCreateObservation } from '../../src/application/rooms/room.service'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { UsageLedger } from '../../src/infrastructure/observability/usage-ledger'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  publicationRequest,
  RegisteredPublications,
  roomService,
  teamActor,
  testCapacity,
} from '../helpers/room-service'

/**
 * MP-54: admissão por capacidade global no banco de verdade. Banco próprio por teste: a contagem
 * global é de TODAS as salas abertas, e o banco compartilhado guarda as de outros arquivos.
 */
const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

async function capacityFixture(options: {
  certifiedRooms: number
  node?: Partial<CapacityNode>
  processId?: string
}) {
  const rig = await createMultiplayerRig({ isolatedDatabase: true })
  rigs.push(rig)
  const publications = new RegisteredPublications()
  const observations: RoomCreateObservation[] = []
  const capacity = testCapacity({ activeRooms: options.certifiedRooms, node: options.node })
  const service = (processId = options.processId ?? randomUUID(), node?: Partial<CapacityNode>) =>
    roomService(rig, {
      publications,
      processId,
      capacity: node ? testCapacity({ activeRooms: options.certifiedRooms, node }) : capacity,
      observe: (observation) => observations.push(observation),
    })
  const rooms = service()
  const create = (target = rooms) =>
    target.create(teamActor(), {
      origin: publicationRequest(publications.register(publicationBinding())),
      idempotencyKey: key(),
    })
  const openRooms = async () => {
    const rows = await rig.db.sql<{ id: string; status: string }[]>`
      select id, status from multiplayer.rooms where status <> 'closed' order by id`
    return rows
  }
  return {
    rig,
    rooms,
    service,
    observations,
    create,
    async fillCapacity() {
      const created = []
      for (let n = 0; n < options.certifiedRooms; n++) created.push(await create())
      return created
    },
    async tryCreateAnother(target = rooms) {
      try {
        await create(target)
      } catch (error) {
        if (error instanceof RoomRefusal)
          return { code: error.code, cause: error.capacityCause, status: error.httpStatus }
        throw error
      }
      throw new Error('A capacidade aceitou uma sala acima do teto.')
    },
    async healthyRooms() {
      return (await openRooms()).length
    },
    openRooms,
  }
}

dbTest(
  'capacidade esgotada impede nova sala e conserva a existente',
  async () => {
    const f = await capacityFixture({ certifiedRooms: 3 })
    const filled = await f.fillCapacity()
    const before = await f.openRooms()
    expect(await f.tryCreateAnother()).toMatchObject({
      code: 'CAPACITY_REACHED',
      cause: 'global-rooms',
      status: 503,
    })
    expect(await f.healthyRooms()).toBe(3)
    // As abertas ficam como estavam: mesmas salas, mesmo estado.
    expect(await f.openRooms()).toEqual(before)
    expect(before.map((row) => row.id).sort()).toEqual(filled.map((room) => room.roomId).sort())
    // A recusa não prendeu nada: nenhum slot de autor, nenhuma vaga de anfitrião, nenhuma chave.
    const [held] = await f.rig.db.sql<{ slots: number; leases: number; keys: number }[]>`
    select (select count(*)::int from multiplayer.author_room_slots where room_id is not null) as slots,
           (select count(*)::int from multiplayer.host_room_leases) as leases,
           (select count(*)::int from multiplayer.idempotency_keys) as keys`
    expect(held).toEqual({ slots: 3, leases: 3, keys: 3 })
    const refused = f.observations.filter((item) => item.outcome === 'refused')
    expect(refused).toEqual([
      expect.objectContaining({
        code: 'CAPACITY_REACHED',
        capacityCause: 'global-rooms',
        utilization: 1,
      }),
    ])
  },
  30_000,
)

dbTest(
  'criações concorrentes em dois nós nunca passam do teto global (sem contar e depois inserir)',
  async () => {
    const f = await capacityFixture({ certifiedRooms: 3 })
    const nodes = [f.rooms, f.service()]
    const results = await Promise.allSettled(
      Array.from({ length: 12 }, (_, n) => f.create(nodes[n % 2])),
    )
    const created = results.filter((result) => result.status === 'fulfilled')
    const refused = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason as RoomRefusal] : [],
    )
    expect(created).toHaveLength(3)
    expect(refused).toHaveLength(9)
    expect(
      refused.every(
        (error) => error.code === 'CAPACITY_REACHED' && error.capacityCause === 'global-rooms',
      ),
    ).toBe(true)
    expect(await f.healthyRooms()).toBe(3)
  },
  60_000,
)

dbTest(
  'o nó sem lugar recusa, e outro nó com lugar ainda admite dentro do teto global',
  async () => {
    const f = await capacityFixture({ certifiedRooms: 5, node: { roomSlots: 1 } })
    await f.create()
    expect(await f.tryCreateAnother()).toMatchObject({
      code: 'CAPACITY_REACHED',
      cause: 'node-rooms',
    })
    const other = f.service(randomUUID(), { roomSlots: 4 })
    await f.create(other)
    expect(await f.healthyRooms()).toBe(2)
    const draining = f.service(randomUUID(), { state: 'draining' })
    expect(await f.tryCreateAnother(draining)).toMatchObject({ cause: 'node-draining' })
    const tight = f.service(randomUUID(), {
      roomSlots: 4,
      memory: { usedBytes: 950, limitBytes: 1000 },
    })
    expect(await f.tryCreateAnother(tight)).toMatchObject({ cause: 'node-memory' })
    expect(await f.healthyRooms()).toBe(2)
  },
  30_000,
)

dbTest(
  'sala fechada e reserva vencida devolvem a capacidade; a repetição não é recusada',
  async () => {
    const f = await capacityFixture({ certifiedRooms: 2 })
    const host = teamActor()
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(f.rig, {
      publications,
      capacity: testCapacity({ activeRooms: 2 }),
    })
    const sameKey = key()
    const first = await rooms.create(host, {
      origin: publicationRequest(binding),
      idempotencyKey: sameKey,
    })
    await f.create()
    expect(await f.tryCreateAnother()).toMatchObject({ cause: 'global-rooms' })
    // A mesma criação repetida (a borda caiu depois do commit) devolve a mesma sala, cheia ou não.
    const replay = await rooms.create(host, {
      origin: publicationRequest(binding),
      idempotencyKey: sameKey,
    })
    expect(replay.roomId).toBe(first.roomId)
    // Quem hospeda encerra: a vaga volta.
    await rooms.close(host, { roomId: first.roomId, generation: first.generation })
    await f.create()
    expect(await f.tryCreateAnother()).toMatchObject({ cause: 'global-rooms' })
    // A reserva que venceu sem processo dono não ocupa capacidade (fecha na varredura).
    f.rig.clock.set(new Date(f.rig.clock.now().getTime() + 31_000).toISOString())
    await f.create()
    expect(await f.healthyRooms()).toBeGreaterThanOrEqual(1)
  },
  30_000,
)

dbTest(
  'o registro por hora soma os nós e as recusas, sem sala nem pessoa',
  async () => {
    const f = await capacityFixture({ certifiedRooms: 1 })
    let cpu = 10
    const resources = {
      sample: () => ({
        source: 'cgroup' as const,
        cpuSeconds: cpu,
        memoryUsedBytes: 2e9,
        memoryLimitBytes: 8e9,
      }),
    }
    const ledgers = [0, 1].map(
      () => new UsageLedger({ db: f.rig.db.orm, resources, clock: f.rig.clock.now }),
    )
    const start = f.rig.clock.now().getTime()
    for (const ledger of ledgers) ledger.sample()
    cpu = 13
    f.rig.clock.set(new Date(start + 10_000).toISOString())
    for (const ledger of ledgers) {
      ledger.sample()
      ledger.egress('snapshot', 1_000)
      ledger.egress('artifact', 500)
      ledger.journal(2_048)
      ledger.log(120)
      await ledger.flush()
    }
    await ledgers[0]!.refused('global-rooms')
    await ledgers[1]!.refused('global-rooms')
    await ledgers[1]!.refused('node-memory')
    const rows = await f.rig.db.sql<Record<string, number | string>[]>`
    select * from multiplayer.capacity_usage_hourly`
    expect(rows).toHaveLength(1)
    const row = rows[0]!
    expect(Number(row.cpu_seconds)).toBeCloseTo(6, 6)
    expect(Number(row.memory_gb_seconds)).toBeCloseTo(40, 6)
    expect(Number(row.egress_snapshot_bytes)).toBe(2_000)
    expect(Number(row.egress_artifact_bytes)).toBe(1_000)
    expect(Number(row.journal_bytes)).toBe(4_096)
    expect(Number(row.journal_writes)).toBe(2)
    expect(Number(row.log_bytes)).toBe(240)
    expect(Number(row.refused_global_rooms)).toBe(2)
    expect(Number(row.refused_node_memory)).toBe(1)
    // Só agregados: nenhuma coluna de sala, pessoa, conta ou nó (as recusas são contagens por causa).
    expect(Object.keys(row).sort()).toEqual([
      'cpu_seconds',
      'egress_artifact_bytes',
      'egress_snapshot_bytes',
      'hour',
      'journal_bytes',
      'journal_writes',
      'log_bytes',
      'memory_gb_seconds',
      'refused_global_rooms',
      'refused_node_draining',
      'refused_node_memory',
      'refused_node_rooms',
      'updated_at',
    ])
  },
  30_000,
)

dbTest(
  'o painel da capacidade e do custo sai no contrato do Admin, só para a equipe',
  async () => {
    const f = await capacityFixture({ certifiedRooms: 3 })
    await f.fillCapacity()
    const ledger = new UsageLedger({
      db: f.rig.db.orm,
      resources: {
        sample: () => ({
          source: 'cgroup' as const,
          cpuSeconds: 100,
          memoryUsedBytes: 1e9,
          memoryLimitBytes: 8e9,
        }),
      },
      clock: f.rig.clock.now,
    })
    ledger.sample()
    // 20 s depois (as salas reservadas ainda estão no prazo de 30 s e contam).
    f.rig.clock.set(new Date(f.rig.clock.now().getTime() + 20_000).toISOString())
    ledger.sample()
    ledger.egress('snapshot', 5_000_000_000)
    await ledger.flush()
    // A composição grava cada recusa da criação assim (o teste de integração confere a métrica).
    await ledger.refused('global-rooms')
    const report = new CapacityReportService({
      db: f.rig.db.orm,
      clock: f.rig.clock.now,
      capacity: { activeRooms: 3, basis: 'provisional', certifiedRooms: null },
      self: async () => ({ node: randomUUID(), state: 'ready', rooms: 3, slots: 32 }),
      peers: async () => {
        throw new Error('registro fora')
      },
      budgetBrl: 100,
    })
    const view = AdminCapacitySchema.parse(await report.report(teamActor()))
    expect(view).toMatchObject({
      activeRooms: 3,
      openRooms: 3,
      utilization: 1,
      level: 'expand',
      nodesKnown: false,
      refusalsLast24h: [{ cause: 'global-rooms', count: 1 }],
    })
    expect(view.nodes).toHaveLength(1)
    expect(view.cost.measured.memoryGbSeconds).toBeCloseTo(20, 6)
    expect(view.cost.measured.egressBytes).toBe(5_000_000_000)
    // 5 GB às telas a US$ 0,05 por GB; a memória de 20 GB-s fica abaixo de um centavo no total.
    expect(view.cost.components.find((row) => row.component === 'egress')?.usd).toBeCloseTo(0.25, 6)
    expect(view.cost.components.find((row) => row.component === 'memory')?.usd).toBeGreaterThan(0)
    expect(view.cost.totalBrl).toBeGreaterThan(1)
    expect(view.cost.budgetLevel).toBe('normal')
    // Quem não é da equipe (ou fala em nome de outra pessoa) não lê.
    const customer = { ...teamActor(), role: 'customer' }
    expect(await refusalCodeOf(report.report(customer))).toBe('SPACE_FORBIDDEN')
    const delegated = { ...teamActor(), delegatedSession: true }
    expect(await refusalCodeOf(report.report(delegated))).toBe('SPACE_FORBIDDEN')
  },
  30_000,
)

async function refusalCodeOf(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    if (error instanceof RoomRefusal) return error.code
    throw error
  }
  return 'ACEITO'
}
