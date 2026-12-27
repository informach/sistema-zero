import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { RoomService } from '../../src/application/rooms/room.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import { jtiHash } from '../../src/infrastructure/socket/socket-admission'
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

/**
 * MP-20: o `jti` do bilhete de upgrade vale UMA vez, gravado pelo processo dono na mesma transação
 * do consumo da reserva. Postgres real (opt-in pelo `MP_TEST_DATABASE_URL`).
 */
const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

async function openedRoomWithTwoSeats() {
  const rig = await createMultiplayerRig()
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
  const store = (owner: string) =>
    new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId: owner })
  const host = teamActor()
  const guest = teamActor()
  const binding = publications.register(manifestFor(race2d, kernel.hash))
  const created = await rooms.create(host, {
    origin: publicationRequest(binding),
    idempotencyKey: key(),
  })
  await store(processId).open(created.roomId)
  for (const actor of [host, guest])
    await rooms.reserveSeat(actor, { roomId: created.roomId, generation: created.generation })
  return { rig, created, processId, store, host, guest }
}

const ticketFor = (jti: string) => {
  const now = Date.now()
  return { jtiHash: jtiHash(jti), consumedAt: new Date(now), expiresAt: new Date(now + 15_000) }
}

async function uses(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<{ count: number }[]>`
    select count(*)::int as count from multiplayer.upgrade_ticket_uses where room_id=${roomId}`
  return row?.count ?? -1
}

dbTest(
  'o mesmo jti não entra duas vezes, nem por outra pessoa; a reserva de quem não entrou continua',
  async () => {
    const { rig, created, processId, store, host, guest } = await openedRoomWithTwoSeats()
    const jti = randomUUID()
    const owner = store(processId)
    const seat = await owner.consumeFor({
      roomId: created.roomId,
      generation: created.generation,
      profileId: host.subjectId,
      ticket: ticketFor(jti),
    })
    expect(seat.profileId).toBe(host.subjectId)
    // O mesmo bilhete outra vez (outra pessoa, reserva válida): recusado, sem tocar no lugar.
    expect(
      await refusalCode(
        owner.consumeFor({
          roomId: created.roomId,
          generation: created.generation,
          profileId: guest.subjectId,
          ticket: ticketFor(jti),
        }),
      ),
    ).toBe('TICKET_INVALID')
    expect(await uses(rig, created.roomId)).toBe(1)
    const [guestRow] = await rig.db.sql<{ status: string }[]>`
      select status from multiplayer.room_participants
      where room_id=${created.roomId} and profile_id=${guest.subjectId}`
    expect(guestRow?.status).toBe('reserved')
    // Com bilhete novo, a reserva dela vale.
    const guestSeat = await owner.consumeFor({
      roomId: created.roomId,
      generation: created.generation,
      profileId: guest.subjectId,
      ticket: ticketFor(randomUUID()),
    })
    expect(guestSeat.profileId).toBe(guest.subjectId)
    expect(await uses(rig, created.roomId)).toBe(2)
    // O jti cru nunca fica no banco, só o hash.
    const stored = await rig.db.sql<{ jti_hash: string }[]>`
      select jti_hash from multiplayer.upgrade_ticket_uses where room_id=${created.roomId}`
    expect(stored.map((row) => row.jti_hash)).toContain(jtiHash(jti))
    expect(stored.some((row) => row.jti_hash === jti)).toBe(false)
  },
  30_000,
)

dbTest(
  'outro processo não consome bilhete da sala (só o dono)',
  async () => {
    const { rig, created, store, host } = await openedRoomWithTwoSeats()
    expect(
      await refusalCode(
        store(randomUUID()).consumeFor({
          roomId: created.roomId,
          generation: created.generation,
          profileId: host.subjectId,
          ticket: ticketFor(randomUUID()),
        }),
      ),
    ).toBe('STALE_GENERATION')
    expect(await uses(rig, created.roomId)).toBe(0)
  },
  30_000,
)

dbTest(
  'o gatilho do banco recusa o uso gravado por outro processo, por outra geração ou em sala fechada',
  async () => {
    // Revisão da 6.3, achado 2: a recusa acima é da aplicação (STALE_GENERATION). Aqui o insert vai
    // direto ao banco, sem a aplicação no meio, e quem recusa é o gatilho `guard_upgrade_ticket`.
    const { rig, created, processId, store, host } = await openedRoomWithTwoSeats()
    const insert = (overrides: { processId?: string; generation?: number }) => {
      const now = Date.now()
      return rig.db.sql`
        insert into multiplayer.upgrade_ticket_uses
          (jti_hash, room_id, generation, profile_id, process_id, consumed_at, expires_at)
        values (${jtiHash(randomUUID())}, ${created.roomId}, ${overrides.generation ?? created.generation},
          ${host.subjectId}, ${overrides.processId ?? processId}, ${new Date(now).toISOString()}::timestamptz,
          ${new Date(now + 15_000).toISOString()}::timestamptz)`
    }
    expect(await sqlRejection(insert({ processId: randomUUID() }))).toEqual({
      code: '23514',
      constraint: 'room_upgrade_process_fence',
    })
    expect(await sqlRejection(insert({ generation: created.generation + 1 }))).toEqual({
      code: '23514',
      constraint: 'room_write_generation_fence',
    })
    // O dono, na geração certa, grava; depois de a sala fechar, nem ele.
    await insert({})
    expect(await uses(rig, created.roomId)).toBe(1)
    expect(await store(processId).close(created.roomId, created.generation, 'host-closed')).toBe(
      true,
    )
    expect(await sqlRejection(insert({}))).toEqual({
      code: '23514',
      constraint: 'room_write_closed',
    })
    expect(await uses(rig, created.roomId)).toBe(1)
  },
  30_000,
)
