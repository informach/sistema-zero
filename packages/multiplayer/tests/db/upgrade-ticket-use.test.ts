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
import { key, refusalCode, teamActor } from '../helpers/room-service'
import { ManifestPublications, manifestFor } from '../helpers/rooms-app'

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
    db: rig.db.orm,
    policy: new ConstructionTeamPolicy(),
    publications,
    clock: rig.clock.now,
    processId,
  })
  const store = (owner: string) =>
    new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId: owner })
  const host = teamActor()
  const guest = teamActor()
  const binding = publications.register(manifestFor(race2d, kernel.hash))
  const created = await rooms.create(host, {
    publicationId: binding.publicationId,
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
