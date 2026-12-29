import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GuardianRoomsSchema } from '@sistemazero/core/multiplayer/guardian-rooms'
import { eq } from 'drizzle-orm'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import {
  GUARDIAN_CLOSE_REASON,
  GuardianRoomsService,
} from '../../src/application/supervision/guardian-rooms.service'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import {
  type HostingRightsReader,
  HostingRightsUnavailable,
} from '../../src/domain/ports/hosting-rights.port'
import { type PlayPeople, PlayPeopleUnavailable } from '../../src/domain/ports/play-people.port'
import { roomBlocks, rooms } from '../../src/infrastructure/persistence/drizzle/schema'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  publicationRequest,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'

// MP-47: o responsável vê as salas abertas pela criança e as salas em que ela joga, encerra a sala
// dela e a tira da sala de outra pessoa. Banco real (opt-in, `MP_TEST_DATABASE_URL`).

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

const allowed: HostingDecision = {
  allowed: true,
  policyVersion: 2,
  rightsEpoch: 0,
  accessEnd: null,
  recheckAt: null,
}

function policy(): HostingPolicy {
  const team = new ConstructionTeamPolicy()
  return {
    authorizeRoom: (input) => team.authorizeRoom(input),
    authorizeContinuation: () => team.authorizeContinuation(),
    authorizeParticipation: async () => allowed,
    authorizeParticipationContinuation: () => team.authorizeParticipationContinuation(),
    authorizeSeat: async (input) =>
      input.admitted && input.actor.subjectId !== input.room.hostProfileId
        ? allowed
        : team.authorizeSeat(input),
  }
}

/** O adulto na própria sessão regular. */
function adult(accountId: string = randomUUID()): MultiplayerActor {
  return {
    subjectId: accountId,
    accountId,
    role: 'customer',
    delegatedSession: false,
    session: { kind: 'regular', sessionId: randomUUID(), accountId },
  }
}

/** Uma criança de outra conta, na sessão de estudante dela. */
function child(guardianAccountId: string): MultiplayerActor {
  const id = randomUUID()
  const sessionId = randomUUID()
  return {
    subjectId: id,
    accountId: guardianAccountId,
    role: 'customer',
    delegatedSession: true,
    edge: {
      'x-auth-user-id': id,
      'x-auth-account-id': guardianAccountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-profile-name': encodeURIComponent('Ana Souza'),
    },
    session: { kind: 'study', sessionId, accountId: guardianAccountId },
  }
}

function people() {
  const nicknames = new Map<string, string | null>()
  const guardians = new Set<string>()
  const state = { down: false }
  const source: PlayPeople = {
    async publicNicknames(ids) {
      if (state.down) throw new PlayPeopleUnavailable('teste')
      return new Map(ids.map((id) => [id, nicknames.get(id) ?? null]))
    },
    async isGuardian({ accountId, profileId }) {
      if (state.down) throw new PlayPeopleUnavailable('teste')
      return guardians.has(`${accountId}:${profileId}`)
    },
  }
  return { source, nicknames, guardians, state }
}

async function setup(options: { rights?: HostingRightsReader } = {}) {
  const rig = await createMultiplayerRig()
  rigs.push(rig)
  const rules = policy()
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const roomsService = roomService(rig, { publications, policy: rules, processId })
  const directory = people()
  const invitations = new InvitationService({
    db: rig.db.orm,
    policy: rules,
    clock: rig.clock.now,
    people: directory.source,
  })
  const told: string[] = []
  const supervision = new GuardianRoomsService({
    db: rig.db.orm,
    clock: rig.clock.now,
    people: directory.source,
    ...(options.rights ? { rights: options.rights } : {}),
    notify: {
      locate: async (roomId) => ({
        closed: async () => {
          told.push(`closed:${roomId}`)
        },
        removed: async (profileId) => {
          told.push(`removed:${roomId}:${profileId}`)
        },
      }),
    },
  })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  async function openRoom(host: MultiplayerActor) {
    const binding = publications.register(
      publicationBinding({ accountId: host.accountId, profileId: host.subjectId }),
    )
    const room = await roomsService.create(host, {
      origin: publicationRequest(binding),
      idempotencyKey: key(),
    })
    await store.open(room.roomId)
    await roomsService.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
    return room
  }
  // Ana (a criança) abre uma sala com um jogo dela. Na construção, quem abre fala por si.
  const ana = teamActor()
  const guardian = adult()
  directory.guardians.add(`${guardian.accountId}:${ana.subjectId}`)
  const anaRoom = await openRoom(ana)
  // Outra pessoa (Tigre Azul 12) abre uma sala; Leo, de outra família, entra nela.
  const tigre = teamActor()
  directory.nicknames.set(tigre.subjectId, 'Tigre Azul 12')
  const tigreRoom = await openRoom(tigre)
  const leoGuardian = adult()
  const leo = child(leoGuardian.accountId)
  directory.nicknames.set(leo.subjectId, 'Raio Azul')
  directory.guardians.add(`${leoGuardian.accountId}:${leo.subjectId}`)
  const { invitation } = await invitations.issue(tigre, tigreRoom.roomId)
  const asked = await invitations.request(leo, invitation.code)
  await invitations.guardianDecide(leoGuardian, asked.request.id, 'approve')
  await invitations.decide(tigre, tigreRoom.roomId, asked.request.id, 'approve')
  await roomsService.reserveSeat(leo, {
    roomId: tigreRoom.roomId,
    generation: tigreRoom.generation,
  })
  return {
    rig,
    store,
    invitations,
    roomsService,
    supervision,
    told,
    directory,
    ana,
    anaRoom,
    guardian,
    tigre,
    tigreRoom,
    leo,
    leoGuardian,
  }
}

async function statusOf(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.orm
    .select({ status: rooms.status, reason: rooms.closeReason })
    .from(rooms)
    .where(eq(rooms.id, roomId))
  return row
}

dbTest('o responsável vê a sala aberta pela criança e a sala em que ela joga', async () => {
  const { supervision, ana, anaRoom, guardian, leo, leoGuardian, tigreRoom } = await setup()
  const view = await supervision.view(guardian, ana.subjectId)
  expect(GuardianRoomsSchema.parse(view)).toEqual(view)
  expect(view.hosting.rooms).toEqual([
    {
      roomId: anaRoom.roomId,
      generation: anaRoom.generation,
      projectId: null,
      title: null,
      engineId: 'game-2d',
      openedAt: expect.any(String),
      players: 1,
    },
  ])
  expect(view.playing).toEqual([])
  // Leo joga na sala de Tigre Azul 12: o responsável dele vê só o apelido de quem abriu.
  const leoView = await supervision.view(leoGuardian, leo.subjectId)
  expect(leoView.hosting.rooms).toEqual([])
  expect(leoView.playing).toEqual([
    {
      roomId: tigreRoom.roomId,
      generation: tigreRoom.generation,
      host: { label: 'Tigre Azul 12', sameFamilyProfileId: null },
      joinedAt: expect.any(String),
      entry: { via: 'guardian', byYou: true },
    },
  ])
})

dbTest('responsável de outra família não vê, não encerra nem tira ninguém', async () => {
  const { rig, supervision, ana, anaRoom, leo, tigreRoom, told, directory } = await setup()
  const stranger = adult()
  const strangerChild = teamActor()
  directory.guardians.add(`${stranger.accountId}:${strangerChild.subjectId}`)
  expect(await refusalCode(supervision.view(stranger, ana.subjectId))).toBe('INVITE_INVALID')
  expect(await refusalCode(supervision.close(stranger, ana.subjectId, anaRoom.roomId))).toBe(
    'INVITE_INVALID',
  )
  expect(await refusalCode(supervision.remove(stranger, leo.subjectId, tigreRoom.roomId))).toBe(
    'INVITE_INVALID',
  )
  // Responsável de verdade de OUTRA criança, apontando a sala de Ana pela criança dele: nada.
  expect(
    await refusalCode(supervision.close(stranger, strangerChild.subjectId, anaRoom.roomId)),
  ).toBe('INVITE_INVALID')
  expect(await statusOf(rig, anaRoom.roomId)).toMatchObject({ reason: null })
  expect(told).toEqual([])
})

dbTest(
  'a criança, o perfil dentro da conta e o convidado não alcançam as rotas do responsável',
  async () => {
    const { supervision, ana, anaRoom, leo, leoGuardian } = await setup()
    expect(await refusalCode(supervision.view(leo, leo.subjectId))).toBe('SPACE_FORBIDDEN')
    expect(await refusalCode(supervision.close(leo, ana.subjectId, anaRoom.roomId))).toBe(
      'SPACE_FORBIDDEN',
    )
    const insideAccount: MultiplayerActor = {
      subjectId: leo.subjectId,
      accountId: leoGuardian.accountId,
      role: 'customer',
      delegatedSession: true,
      session: { kind: 'regular', sessionId: randomUUID(), accountId: leoGuardian.accountId },
    }
    expect(await refusalCode(supervision.view(insideAccount, leo.subjectId))).toBe(
      'SPACE_FORBIDDEN',
    )
    const noSession: MultiplayerActor = { ...leoGuardian, session: undefined }
    expect(await refusalCode(supervision.view(noSession, leo.subjectId))).toBe('SPACE_FORBIDDEN')
  },
)

// MP-47 (28/12/2026): o cartão leva o direito da criança como o Members resolve, só depois da
// guarda conferida; com o Members fora, as salas saem sem prazo (nunca um prazo inventado).
dbTest('o direito da criança vem do Members só para o responsável dela', async () => {
  const asked: string[] = []
  let down = false
  const rights: HostingRightsReader = {
    async rightsOf(subject) {
      asked.push(`${subject.audience}:${subject.profileId}`)
      if (down) throw new HostingRightsUnavailable('fora')
      return {
        state: 'ended',
        endedAt: '2027-01-10T15:00:00.000Z',
        saveUntil: '2027-02-09T15:00:00.000Z',
        openUntil: '2027-04-10T15:00:00.000Z',
        sources: ['family-plan', 'invite'],
        // MP-47 (29/12): o primeiro nome de quem convidou chega ao responsável da criança.
        inviterFirstName: 'Pedro',
      }
    },
  }
  const { supervision, ana, guardian } = await setup({ rights })
  const stranger = adult()
  expect(await refusalCode(supervision.view(stranger, ana.subjectId))).toBe('INVITE_INVALID')
  expect(asked).toEqual([])
  const view = await supervision.view(guardian, ana.subjectId)
  expect(GuardianRoomsSchema.parse(view)).toEqual(view)
  expect(view.rights).toEqual({
    state: 'ended',
    endedAt: '2027-01-10T15:00:00.000Z',
    saveUntil: '2027-02-09T15:00:00.000Z',
    openUntil: '2027-04-10T15:00:00.000Z',
    sources: ['family-plan', 'invite'],
    inviterFirstName: 'Pedro',
  })
  expect(asked).toEqual([`kids:${ana.subjectId.toLowerCase()}`])
  down = true
  const without = await supervision.view(guardian, ana.subjectId)
  expect(without.rights).toBeNull()
  expect(without.hosting.rooms.length).toBe(1)
})

dbTest('sem a fonte da guarda, indisponível (nunca liberado)', async () => {
  const { supervision, ana, guardian, directory } = await setup()
  directory.state.down = true
  expect(await refusalCode(supervision.view(guardian, ana.subjectId))).toBe('SERVICE_UNAVAILABLE')
})

dbTest('o responsável encerra a sala da criança; repetir responde o mesmo', async () => {
  const { rig, supervision, ana, anaRoom, guardian, told } = await setup()
  expect(await supervision.close(guardian, ana.subjectId, anaRoom.roomId)).toEqual({
    closed: true,
  })
  expect(await statusOf(rig, anaRoom.roomId)).toEqual({
    status: 'closed',
    reason: GUARDIAN_CLOSE_REASON,
  })
  expect(told).toEqual([`closed:${anaRoom.roomId}`])
  expect(await supervision.close(guardian, ana.subjectId, anaRoom.roomId)).toEqual({
    closed: true,
  })
  expect(told).toHaveLength(1)
  expect((await supervision.view(guardian, ana.subjectId)).hosting.rooms).toEqual([])
})

dbTest('encerrar só vale para a sala da criança; na sala de outra pessoa, é tirar', async () => {
  const { rig, supervision, leo, leoGuardian, tigreRoom } = await setup()
  expect(await refusalCode(supervision.close(leoGuardian, leo.subjectId, tigreRoom.roomId))).toBe(
    'INVITE_INVALID',
  )
  expect((await statusOf(rig, tigreRoom.roomId))?.status).not.toBe('closed')
})

dbTest('tirar a criança: só ela sai, fica bloqueada naquela sala e a sala continua', async () => {
  const { rig, roomsService, supervision, leo, leoGuardian, tigreRoom, told } = await setup()
  expect(await supervision.remove(leoGuardian, leo.subjectId, tigreRoom.roomId)).toEqual({
    removed: true,
  })
  expect(told).toEqual([`removed:${tigreRoom.roomId}:${leo.subjectId}`])
  expect((await statusOf(rig, tigreRoom.roomId))?.status).not.toBe('closed')
  expect((await supervision.view(leoGuardian, leo.subjectId)).playing).toEqual([])
  const blocks = await rig.db.orm
    .select({ by: roomBlocks.blockedByProfileId })
    .from(roomBlocks)
    .where(eq(roomBlocks.roomId, tigreRoom.roomId))
  expect(blocks).toEqual([{ by: leoGuardian.accountId }])
  // Ela não volta pela reserva de lugar.
  expect(
    await refusalCode(
      roomsService.reserveSeat(leo, { roomId: tigreRoom.roomId, generation: tigreRoom.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
})

dbTest('tirar não vale na sala da própria criança nem para quem nunca esteve lá', async () => {
  const { supervision, ana, anaRoom, guardian, tigreRoom } = await setup()
  expect(await refusalCode(supervision.remove(guardian, ana.subjectId, anaRoom.roomId))).toBe(
    'RULES_INVALID',
  )
  expect(await refusalCode(supervision.remove(guardian, ana.subjectId, tigreRoom.roomId))).toBe(
    'INVITE_INVALID',
  )
})

dbTest('tirar a criança que recebeu a vez de anfitriã na sala de outra pessoa', async () => {
  const { rig, store, roomsService, invitations, directory, supervision, tigre, tigreRoom, told } =
    await setup()
  // Bia é da família de quem abriu (só quem é da família recebe a vez): pede, entra e joga.
  const bia = child(tigre.accountId)
  const biaGuardian = adult(tigre.accountId)
  directory.guardians.add(`${biaGuardian.accountId}:${bia.subjectId}`)
  const { invitation } = await invitations.issue(tigre, tigreRoom.roomId)
  const asked = await invitations.request(bia, invitation.code)
  await invitations.decide(tigre, tigreRoom.roomId, asked.request.id, 'approve')
  await roomsService.reserveSeat(bia, {
    roomId: tigreRoom.roomId,
    generation: tigreRoom.generation,
  })
  await rig.db.sql`update multiplayer.room_participants
    set status='connected', reservation_id=null, reservation_until=null
    where room_id=${tigreRoom.roomId} and profile_id=${bia.subjectId}`
  // Quem abriu sai e a vez passa a Bia (o caminho da sala de verdade).
  await rig.db.sql`update multiplayer.room_participants
    set status='left', left_at=now(), reserved_seat_epoch=null, reservation_id=null, reservation_until=null
    where room_id=${tigreRoom.roomId} and profile_id=${tigre.subjectId}`
  expect(
    await store.transferHost(tigreRoom.roomId, tigreRoom.generation, tigre.subjectId, [
      bia.subjectId,
    ]),
  ).toEqual({ kind: 'transferred', profileId: bia.subjectId })
  expect(await supervision.remove(biaGuardian, bia.subjectId, tigreRoom.roomId)).toEqual({
    removed: true,
  })
  // O banco tira o lugar e bloqueia; a sala aberta passa a vez adiante (o aviso abaixo).
  expect(told).toEqual([`removed:${tigreRoom.roomId}:${bia.subjectId}`])
  const [seat] = await rig.db.sql<{ status: string }[]>`select status
    from multiplayer.room_participants where room_id=${tigreRoom.roomId} and profile_id=${bia.subjectId}`
  expect(seat?.status).toBe('left')
  expect((await supervision.view(biaGuardian, bia.subjectId)).playing).toEqual([])
})
