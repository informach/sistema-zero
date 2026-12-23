import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { PlayPeople } from '../../src/domain/ports/play-people.port'
import { dbTest } from '../helpers/db-test'
import { key, teamActor } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
  untilAsync,
} from '../helpers/rooms-app'

// MP-47: o responsável tira a criança que recebeu a vez de anfitriã na sala de outra pessoa. A sala
// de verdade (Colyseus, kernel e banco) passa a vez a quem está conectado, pelo mesmo caminho da
// saída de quem hospeda; a criança fica bloqueada naquela sala.

const harnesses: RoomsHarness[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

function guardianOf(child: string) {
  const guardian: MultiplayerActor = (() => {
    const id = randomUUID()
    return { subjectId: id, accountId: id, role: 'customer', delegatedSession: false }
  })()
  const people: PlayPeople = {
    async publicNicknames(ids) {
      return new Map(ids.map((id) => [id, null]))
    },
    async isGuardian({ accountId, profileId }) {
      return accountId === guardian.accountId && profileId === child
    },
  }
  return { guardian, people }
}

async function setup(child: MultiplayerActor) {
  const { guardian, people } = guardianOf(child.subjectId)
  const harness = await startRooms({ people })
  harnesses.push(harness)
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(manifest)
  const owner = new Player(harness)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    owner.actor,
    { origin: { kind: 'publication', publicationId: binding.publicationId } },
    { 'idempotency-key': key() },
  )
  const { roomId, generation } = created.body.room
  return { harness, guardian, owner, roomId, generation }
}

async function hostOf(harness: RoomsHarness, roomId: string) {
  const [row] = await harness.rig.db.sql<{ host: string }[]>`
    select host_profile_id::text as host from multiplayer.rooms where id=${roomId}`
  return row?.host
}

async function seatOf(harness: RoomsHarness, roomId: string, profileId: string) {
  const [row] = await harness.rig.db.sql<{ status: string }[]>`
    select status from multiplayer.room_participants where room_id=${roomId} and profile_id=${profileId}`
  return row?.status
}

function removeAsGuardian(
  harness: RoomsHarness,
  guardian: MultiplayerActor,
  childId: string,
  roomId: string,
) {
  return post(
    harness,
    `/v1/guardian/children/${childId}/rooms/${roomId}/remove`,
    guardian,
    {},
    {
      'x-auth-regular-session-id': randomUUID(),
    },
  )
}

dbTest(
  'a criança anfitriã conectada sai; a vez passa a quem segue conectado e ela fica bloqueada',
  async () => {
    const childActor = teamActor()
    const { harness, guardian, owner, roomId, generation } = await setup(childActor)
    const child = new Player(harness, childActor)
    const other = new Player(harness)
    await owner.join(roomId, generation)
    await child.join(roomId, generation)
    // A vez passa a quem entrou antes (desempate pelo id): a criança entra 1 s antes do outro.
    harness.rig.clock.set(new Date(harness.rig.clock.now().getTime() + 1_000).toISOString())
    await other.join(roomId, generation)
    // Quem abriu sai: a vez passa à criança (a que está conectada há mais tempo).
    await owner.room!.leave(true)
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === child.actor.subjectId,
      'a vez com a criança',
    )
    const removed = await removeAsGuardian(harness, guardian, child.actor.subjectId, roomId)
    expect(removed.status).toBe(200)
    await until(() => child.closedWith !== null, 'a criança saiu da sala')
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === other.actor.subjectId,
      'a vez com quem ficou',
    )
    expect(other.closedWith).toBeNull()
    expect(await seatOf(harness, roomId, child.actor.subjectId)).toBe('left')
    // Ela não volta pela reserva.
    const back = await child.reserve(roomId, generation)
    expect(back.status).toBe(403)
    expect(back.body.error?.code).toBe('SPACE_FORBIDDEN')
  },
  60_000,
)

dbTest(
  'a criança anfitriã caída (esperando voltar) sai também; a vez passa sem esperar o prazo',
  async () => {
    const childActor = teamActor()
    const { harness, guardian, owner, roomId, generation } = await setup(childActor)
    const child = new Player(harness, childActor)
    const other = new Player(harness)
    await owner.join(roomId, generation)
    await child.join(roomId, generation)
    // A vez passa a quem entrou antes (desempate pelo id): a criança entra 1 s antes do outro.
    harness.rig.clock.set(new Date(harness.rig.clock.now().getTime() + 1_000).toISOString())
    await other.join(roomId, generation)
    await owner.room!.leave(true)
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === child.actor.subjectId,
      'a vez com a criança',
    )
    // A criança cai (queda de rede): o lugar fica guardado para ela voltar.
    await child.room!.leave(false)
    await untilAsync(
      async () => (await seatOf(harness, roomId, child.actor.subjectId)) === 'reconnecting',
      'queda gravada',
    )
    const removed = await removeAsGuardian(harness, guardian, child.actor.subjectId, roomId)
    expect(removed.status).toBe(200)
    await untilAsync(
      async () => (await hostOf(harness, roomId)) === other.actor.subjectId,
      'a vez com quem ficou',
    )
    expect(await seatOf(harness, roomId, child.actor.subjectId)).toBe('left')
    expect(other.closedWith).toBeNull()
  },
  60_000,
)
