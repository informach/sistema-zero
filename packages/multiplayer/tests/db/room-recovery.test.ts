import { afterEach, expect } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { CLOCK_SKEW_LIMIT_MS } from '../../src/application/operations/clock-skew'
import { RecoveryRefusal } from '../../src/application/recovery/checkpoint.service'
import {
  CLOSED_ROOM_RETENTION_MS,
  JournalRetentionService,
} from '../../src/application/recovery/journal-retention.service'
import { RoomService } from '../../src/application/rooms/room.service'
import {
  RECOVERY_WINDOW_MS,
  RoomRuntimeStore,
} from '../../src/application/rooms/room-runtime.store'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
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
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

/** Metadados de um objeto privado (o conteúdo não importa ao banco). */
const blob = () => ({
  blobRef: `rooms/teste/${randomUUID()}`,
  blobHash: randomBytes(32).toString('hex'),
  keyId: 'k1-teste',
  nonce: randomBytes(12).toString('hex'),
  tag: randomBytes(16).toString('hex'),
  plainBytes: 10,
  storedBytes: 10,
})

/** Uma sala aberta pelo processo A (o dono), num banco compartilhado entre testes. */
async function setup(options: { isolatedDatabase?: true; teamPreview?: true } = {}) {
  const rig = await createMultiplayerRig(options)
  rigs.push(rig)
  const kernel = await loadCommittedKernel()
  const publications = new ManifestPublications()
  const owner = randomUUID()
  const policy = new ConstructionTeamPolicy()
  if (options.teamPreview) {
    const authorize = policy.authorizeRoom.bind(policy)
    policy.authorizeRoom = async (input) => {
      const decision = await authorize(input)
      return decision.allowed
        ? {
            ...decision,
            policyVersion: 3,
            accessEnd: new Date(rig.clock.now().getTime() + 900_000),
            recheckAt: new Date(rig.clock.now().getTime() + 300_000),
          }
        : decision
    }
  }
  const rooms = new RoomService({
    capacity: testCapacity(),
    db: rig.db.orm,
    policy,
    origins: publications,
    clock: rig.clock.now,
    processId: owner,
  })
  const store = (processId: string) =>
    new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  const a = store(owner)
  const binding = publications.register(manifestFor(race2d, kernel.hash))
  const host = teamActor()
  const created = await rooms.create(host, {
    origin: publicationRequest(binding),
    idempotencyKey: key(),
  })
  const seat = await rooms.reserveSeat(host, { roomId: created.roomId, generation: 1 })
  const opened = await a.open(created.roomId)
  await a.consume({ roomId: created.roomId, generation: 1, reservationId: seat.reservationId })
  return { rig, rooms, a, store, roomId: created.roomId, host, opened }
}

const advance = (rig: MultiplayerRig, ms: number) =>
  rig.clock.set(new Date(rig.clock.now().getTime() + ms).toISOString())

async function room(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<
    {
      status: string
      generation: number
      process_id: string
      close_reason: string | null
      durable_tick: number
    }[]
  >`select status, generation::integer as generation, process_id, close_reason,
           durable_tick::integer as durable_tick
      from multiplayer.rooms where id=${roomId}`
  return row!
}

async function reasonOf(work: Promise<unknown>): Promise<string> {
  try {
    await work
  } catch (error) {
    if (error instanceof RecoveryRefusal) return error.reason
    throw error
  }
  throw new Error('aceitou o que devia recusar')
}

dbTest(
  'MP-24: a política de prévia persiste entre processos, sem promover uma sala comum',
  async () => {
    for (const teamPreview of [true, false]) {
      const { rig, store, roomId, opened, a } = await setup(
        teamPreview ? { teamPreview: true } : {},
      )
      expect(!!opened.teamPreview).toBe(teamPreview)
      advance(rig, limits.processLeaseMs + 1000)
      const b = store(randomUUID())
      const claim = await b.claimRecovery(roomId, 1)
      if (claim.kind !== 'claimed') throw new Error(claim.kind)
      expect(!!claim.opened.teamPreview).toBe(teamPreview)
      const renewed = {
        policyVersion: teamPreview ? 3 : 1,
        rightsEpoch: 0,
        accessEnd: new Date(rig.clock.now().getTime() + 900_000),
        recheckAt: new Date(rig.clock.now().getTime() + 300_000),
      }
      expect(await a.extendAccess(roomId, 2, renewed)).toBe(false)
      expect(await b.extendAccess(roomId, 1, renewed)).toBe(false)
      expect(await b.extendAccess(roomId, 2, renewed)).toBe(true)
      expect((await room(rig, roomId)).status).toBe('recovering')
      advance(rig, limits.processLeaseMs + 1)
      expect(await b.extendAccess(roomId, 2, renewed)).toBe(false)
    }
  },
  30_000,
)

dbTest(
  'diário repetido ou com buraco é recusado na gravação; checkpoint nunca volta',
  async () => {
    const { rig, a, roomId } = await setup()
    const batch = (firstSeq: number, lastSeq: number) =>
      a.appendJournal({ roomId, generation: 1, firstSeq, lastSeq, blob: blob(), commands: [] })
    expect(await reasonOf(batch(2, 4))).toBe('journal-gap')
    await batch(1, 3)
    expect(await reasonOf(batch(1, 3))).toBe('journal-repeated')
    expect(await reasonOf(batch(3, 5))).toBe('journal-repeated')
    await batch(4, 6)
    await a.recordCheckpoint({ roomId, generation: 1, seq: 5, blob: blob() })
    expect(
      await reasonOf(a.recordCheckpoint({ roomId, generation: 1, seq: 5, blob: blob() })),
    ).toBe('journal-repeated')
    expect((await room(rig, roomId)).durable_tick).toBe(6)
  },
  30_000,
)

dbTest(
  'staging: o diário e o checkpoint aguardam a renovação local sem disputar a trava do autor',
  async () => {
    const { rig, roomId } = await setup()
    const owner = (await room(rig, roomId)).process_id
    const store = new RoomRuntimeStore({
      db: rig.db.orm,
      clock: rig.clock.now,
      processId: owner,
      stagingRenewal: true,
    })
    const locked = Promise.withResolvers<void>()
    const holder = rig.db.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(
        'mp.author:' || audience || ':' || author_profile_id, 0))
        from multiplayer.rooms where id = ${roomId}`
      locked.resolve()
      await tx`select pg_sleep(2.3)`
    })
    await locked.promise
    const batch = (seq: number) =>
      store.appendJournal({
        roomId,
        generation: 1,
        firstSeq: seq,
        lastSeq: seq,
        blob: blob(),
        commands: [],
      })
    const [renewed, journal, checkpoint] = await Promise.allSettled([
      store.renew(roomId, 1),
      batch(1),
      store.recordCheckpoint({ roomId, generation: 1, seq: 1, blob: blob() }),
      holder,
    ])
    expect(renewed).toEqual({ status: 'fulfilled', value: true })
    expect(journal.status).toBe('fulfilled')
    expect(checkpoint.status).toBe('fulfilled')
    expect(await reasonOf(batch(1))).toBe('journal-repeated')
    await batch(2)
    expect((await room(rig, roomId)).durable_tick).toBe(2)
    advance(rig, limits.processLeaseMs + 1)
    expect(await refusalCode(batch(3))).toBe('STALE_GENERATION')
  },
  30_000,
)

dbTest(
  'processo zumbi: com a posse vencida ou depois da eleição, o antigo não grava nem confirma nada',
  async () => {
    const { rig, a, store, roomId } = await setup()
    const write = (seq: number) =>
      a.appendJournal({
        roomId,
        generation: 1,
        firstSeq: seq,
        lastSeq: seq,
        blob: blob(),
        commands: [],
      })
    await write(1)
    // Posse vencida e ninguém eleito ainda: o zumbi já não grava.
    advance(rig, limits.processLeaseMs + 1_000)
    expect(await refusalCode(write(2))).toBe('STALE_GENERATION')
    const b = store(randomUUID())
    const claim = await b.claimRecovery(roomId, 1)
    expect(claim.kind).toBe('claimed')
    expect(await refusalCode(write(2))).toBe('STALE_GENERATION')
    expect(
      await refusalCode(a.recordCheckpoint({ roomId, generation: 1, seq: 2, blob: blob() })),
    ).toBe('STALE_GENERATION')
    expect(await a.renew(roomId, 1)).toBe(false)
    expect(await a.close(roomId, 1, 'host-closed')).toBe(false)
    expect(
      await refusalCode(
        a.consumeFor({
          roomId,
          generation: 1,
          profileId: randomUUID(),
          ticket: {
            jtiHash: randomBytes(32).toString('hex'),
            consumedAt: rig.clock.now(),
            expiresAt: new Date(rig.clock.now().getTime() + 30_000),
          },
        }),
      ),
    ).toBe('STALE_GENERATION')
    // Nem pelo banco direto: a geração velha é cercada pelo gatilho.
    const stale = blob()
    expect(
      (
        await sqlRejection(rig.db.sql`
          insert into multiplayer.room_input_batches
            (room_id, generation, first_tick, last_tick, first_cursor, last_cursor, blob_ref,
             blob_hash, key_id, nonce, tag, plain_bytes, stored_bytes)
          values (${roomId}, 1, 2, 2, 0, 0, ${stale.blobRef}, ${stale.blobHash}, ${stale.keyId},
                  ${stale.nonce}, ${stale.tag}, 10, 10)`)
      ).constraint,
    ).toBe('room_write_generation_fence')
    expect(await room(rig, roomId)).toMatchObject({ status: 'recovering', generation: 2 })
  },
  30_000,
)

dbTest(
  'dois candidatos ao mesmo tempo: um só vence, uma sala só, slot e vaga seguem com ela',
  async () => {
    const { rig, store, roomId } = await setup()
    advance(rig, limits.processLeaseMs + 1_000)
    const [b, c] = [store(randomUUID()), store(randomUUID())]
    const claims = await Promise.all([b.claimRecovery(roomId, 1), c.claimRecovery(roomId, 1)])
    expect(claims.map((claim) => claim.kind).sort()).toEqual(['busy', 'claimed'])
    const row = await room(rig, roomId)
    expect(row).toMatchObject({ status: 'recovering', generation: 2 })
    const [counts] = await rig.db.sql<
      { rooms: number; slots: number; leases: number; reconnecting: number }[]
    >`select (select count(*)::integer from multiplayer.rooms where id=${roomId}) as rooms,
             (select count(*)::integer from multiplayer.author_room_slots
               where room_id=${roomId} and generation=2) as slots,
             (select count(*)::integer from multiplayer.host_room_leases
               where room_id=${roomId} and generation=2) as leases,
             (select count(*)::integer from multiplayer.room_participants
               where room_id=${roomId} and status = 'reconnecting') as reconnecting`
    expect(counts).toEqual({ rooms: 1, slots: 1, leases: 1, reconnecting: 1 })
    // A geração já mudou: quem esperava a 1 não se elege de novo.
    expect((await c.claimRecovery(roomId, 1)).kind).toBe('busy')
  },
  30_000,
)

dbTest(
  'drenagem (MP-24): a posse solta já venceu para o par com o relógio atrás, dentro do desvio tolerado',
  async () => {
    const { rig, store, a, roomId } = await setup()
    // Staging, 25/12: o dono soltou a posse e pediu a retomada a um nó novo, que recusou duas
    // vezes (`node.drain_handoff_failed`): o relógio do par estava atrás do relógio de quem soltou.
    // Cada nó pronto fica a até CLOCK_SKEW_LIMIT_MS do banco; dois nós, até o dobro.
    expect(await a.release(roomId, 1)).toBe(true)
    const behind = 2 * CLOCK_SKEW_LIMIT_MS - 1
    const peer = new RoomRuntimeStore({
      db: rig.db.orm,
      clock: () => new Date(rig.clock.now().getTime() - behind),
      processId: randomUUID(),
    })
    const claim = await peer.claimRecovery(roomId, 1)
    expect(claim.kind).toBe('claimed')
    if (claim.kind !== 'claimed') return
    // O prazo da retomada continua de quase um minuto (a sala não fecha cedo por causa da margem).
    expect(claim.deadline.getTime() - rig.clock.now().getTime()).toBeGreaterThanOrEqual(
      RECOVERY_WINDOW_MS - limits.processLeaseMs - 2 * CLOCK_SKEW_LIMIT_MS,
    )
    expect(await room(rig, roomId)).toMatchObject({ status: 'recovering', generation: 2 })
    // Quem soltou não se reelege, e a posse solta não volta a ele por renovação.
    expect((await store(randomUUID()).claimRecovery(roomId, 1)).kind).toBe('busy')
  },
  30_000,
)

dbTest(
  'prazo da retomada vencido: a sala fecha com motivo, devolve slot e vaga e nada reabre',
  async () => {
    const { rig, store, roomId } = await setup()
    advance(rig, limits.processLeaseMs + 1_000)
    const b = store(randomUUID())
    const claim = await b.claimRecovery(roomId, 1)
    if (claim.kind !== 'claimed') throw new Error('a eleição devia ter vencido')
    // A restauração passou do prazo: não reabre.
    advance(rig, RECOVERY_WINDOW_MS)
    expect(await b.finishRecovery(roomId, 2, 'running')).toBe(false)
    expect(await room(rig, roomId)).toMatchObject({
      status: 'closed',
      close_reason: 'recovery-expired',
    })
    const [free] = await rig.db.sql<{ slots: number; leases: number }[]>`
      select (select count(*)::integer from multiplayer.author_room_slots
               where room_id=${roomId}) as slots,
             (select count(*)::integer from multiplayer.host_room_leases
               where room_id=${roomId}) as leases`
    expect(free).toEqual({ slots: 0, leases: 0 })
  },
  30_000,
)

dbTest(
  'sem eleição até o prazo: a varredura fecha com `recovery-expired`',
  async () => {
    const { rig, rooms, store, roomId } = await setup()
    advance(rig, RECOVERY_WINDOW_MS + 1_000)
    const b = store(randomUUID())
    // O banco é compartilhado: a varredura vê salas de outros testes, que este não toca nem conta;
    // a prova é sobre a sala deste teste.
    const outcomes: string[] = []
    await rooms.sweepAbandoned(async (id, generation) => {
      if (id !== roomId) throw new RoomRefusal('STALE_GENERATION')
      const claim = await b.claimRecovery(id, generation)
      outcomes.push(claim.kind)
      return { status: 'closed' as const }
    })
    expect(outcomes).toEqual(['closed'])
    expect(await room(rig, roomId)).toMatchObject({
      status: 'closed',
      close_reason: 'recovery-expired',
    })
  },
  30_000,
)

dbTest(
  '6.5: a retenção compacta a sala aberta (dois checkpoints ficam) e limpa a fechada depois de um dia',
  async () => {
    // Banco próprio: a limpeza varre todas as salas, e as dos outros testes não podem entrar.
    const { rig, a, roomId, host } = await setup({ isolatedDatabase: true })
    const dir = await mkdtemp(join(tmpdir(), 'mp-retencao-'))
    const blobs = new FileCheckpointStore(dir)
    try {
      const retention = new JournalRetentionService({ db: rig.db.orm, blobs, clock: rig.clock.now })
      // Cada linha aponta para um objeto de verdade no armazenamento.
      const stored = async (key: string) => {
        await blobs.put(key, new TextEncoder().encode(key))
        return { ...blob(), blobRef: key }
      }
      const prefix = `rooms/${roomId}/g1`
      for (const [first, last] of [
        [1, 2],
        [3, 4],
        [5, 6],
        [7, 8],
      ] as const) {
        await a.appendJournal({
          roomId,
          generation: 1,
          firstSeq: first,
          lastSeq: last,
          blob: await stored(`${prefix}/journal/${first}-${last}`),
          commands: [],
        })
        if (last < 8)
          await a.recordCheckpoint({
            roomId,
            generation: 1,
            seq: last,
            blob: await stored(`${prefix}/checkpoint/${last}`),
          })
      }
      // Um órfão (enviado sem a linha) e um objeto de OUTRA sala.
      await blobs.put(`${prefix}/checkpoint/orfao`, new Uint8Array([1]))
      const otherRoom = `rooms/${randomUUID()}/g1/checkpoint/1`
      await blobs.put(otherRoom, new Uint8Array([1]))
      const before = await a.journalRows(roomId)

      // Aberta: ficam os checkpoints 6 e 4 (reserva); saem o 2 e os lotes que terminam até o 4.
      expect(await retention.compactOpen()).toBe(1)
      const ticks = await rig.db.sql<{ tick: number }[]>`
        select tick::integer as tick from multiplayer.room_checkpoints where room_id=${roomId}
        order by tick`
      expect(ticks.map((row) => row.tick)).toEqual([4, 6])
      const batches = await rig.db.sql<{ last: number }[]>`
        select last_tick::integer as last from multiplayer.room_input_batches
        where room_id=${roomId} order by last_tick`
      expect(batches.map((row) => row.last)).toEqual([6, 8])
      expect(await blobs.get(`${prefix}/checkpoint/2`)).toBeNull()
      expect(await blobs.get(`${prefix}/journal/3-4`)).toBeNull()
      expect(await blobs.get(`${prefix}/checkpoint/4`)).not.toBeNull()
      // A retomada lê exatamente o mesmo de antes (o checkpoint mais novo e os lotes depois dele).
      expect(await a.journalRows(roomId)).toEqual(before)
      // Já compactada: nada a fazer.
      expect(await retention.compactOpen()).toBe(0)

      // Fechada há menos de um dia: nada sai.
      await a.close(roomId, 1, 'host-closed')
      expect(await retention.purgeClosed()).toBe(0)
      expect(await blobs.get(`${prefix}/checkpoint/6`)).not.toBeNull()
      // Depois de um dia, com denúncia aberta: o diário fica até a equipe fechar a denúncia.
      advance(rig, CLOSED_ROOM_RETENTION_MS + 1_000)
      await rig.db.sql`
        insert into multiplayer.reports (id, room_id, reporter_profile_id, reason, status,
          correlation_id, created_at)
        values (${randomUUID()}, ${roomId}, ${host.subjectId}, 'other', 'open', ${randomUUID()},
          ${rig.clock.now().toISOString()})`
      expect(await retention.purgeClosed()).toBe(0)
      expect(await blobs.get(`${prefix}/checkpoint/6`)).not.toBeNull()
      await rig.db.sql`
        update multiplayer.reports set status='closed', closed_at=${rig.clock.now().toISOString()},
          closed_by_account_id=${host.accountId}
        where room_id=${roomId}`
      // Denúncia fechada: linhas e objetos da sala saem, inclusive o órfão; a outra sala fica.
      expect(await retention.purgeClosed()).toBe(1)
      expect(await blobs.list(`rooms/${roomId}/`, 100)).toEqual([])
      expect(await blobs.get(otherRoom)).not.toBeNull()
      const [left] = await rig.db.sql<{ n: number }[]>`
        select ((select count(*) from multiplayer.room_checkpoints where room_id=${roomId})
          + (select count(*) from multiplayer.room_input_batches where room_id=${roomId})
          + (select count(*) from multiplayer.room_commands where room_id=${roomId}))::integer as n`
      expect(left?.n).toBe(0)
      const [purge] = await rig.db.sql<{ objects: number }[]>`
        select objects from multiplayer.room_journal_purges where room_id=${roomId}`
      // Os 5 que sobraram da compactação: checkpoints 4 e 6, lotes 5-6 e 7-8, e o órfão.
      expect(purge?.objects).toBe(5)
      // Uma vez só.
      expect(await retention.purgeClosed()).toBe(0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  },
  60_000,
)

dbTest(
  'MP-58: a cauda do diário mora no banco, volta na leitura e a compactação não procura objeto dela',
  async () => {
    const { rig, a, roomId } = await setup({ isolatedDatabase: true })
    const dir = await mkdtemp(join(tmpdir(), 'mp-cauda-'))
    const objects = new FileCheckpointStore(dir)
    const deleted: string[] = []
    const blobs = {
      put: (key: string, bytes: Uint8Array) => objects.put(key, bytes),
      get: (key: string) => objects.get(key),
      list: (prefix: string, limit: number) => objects.list(prefix, limit),
      delete: async (key: string) => {
        deleted.push(key)
        await objects.delete(key)
      },
    }
    try {
      const retention = new JournalRetentionService({ db: rig.db.orm, blobs, clock: rig.clock.now })
      const prefix = `rooms/${roomId}/g1`
      // Cada lote da cauda leva os bytes cifrados na linha (o tamanho guardado tem de bater).
      const tail = (first: number, last: number) => {
        const inline = new Uint8Array(randomBytes(24))
        return {
          ...blob(),
          blobRef: `${prefix}/journal/${first}-${last}`,
          storedBytes: inline.byteLength,
          inline,
        }
      }
      // O tamanho da cauda é conferido no banco: bytes a menos não entram.
      const wrong = { ...tail(1, 2), storedBytes: 99 }
      expect(
        await sqlRejection(
          a.appendJournal({
            roomId,
            generation: 1,
            firstSeq: 1,
            lastSeq: 2,
            blob: wrong,
            commands: [],
          }),
        ),
      ).toEqual({ code: '23514', constraint: 'room_input_inline_size' })
      const written = new Map<string, Uint8Array>()
      for (const [first, last] of [
        [1, 2],
        [3, 4],
        [5, 6],
        [7, 8],
      ] as const) {
        const row = tail(first, last)
        written.set(row.blobRef, row.inline)
        await a.appendJournal({
          roomId,
          generation: 1,
          firstSeq: first,
          lastSeq: last,
          blob: row,
          commands: [],
        })
        if (last < 8) {
          // Só o checkpoint vira objeto no armazenamento.
          const key = `${prefix}/checkpoint/${last}`
          await blobs.put(key, new Uint8Array([last]))
          await a.recordCheckpoint({
            roomId,
            generation: 1,
            seq: last,
            blob: { ...blob(), blobRef: key },
          })
        }
      }
      // A retomada lê a cauda da própria linha, byte a byte.
      const rows = await a.journalRows(roomId)
      expect(rows.batches.map((batch) => [batch.lastSeq, batch.inline])).toEqual([
        [8, written.get(`${prefix}/journal/7-8`)!],
      ])
      // Compactar: saem o checkpoint 2 e os lotes até o 4; só o objeto do checkpoint é apagado.
      expect(await retention.compactRoom(roomId)).toBe(true)
      expect(deleted).toEqual([`${prefix}/checkpoint/2`])
      const left = await rig.db.sql<{ last: number }[]>`
        select last_tick::integer as last from multiplayer.room_input_batches
        where room_id=${roomId} order by last_tick`
      expect(left.map((row) => row.last)).toEqual([6, 8])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  },
  30_000,
)
