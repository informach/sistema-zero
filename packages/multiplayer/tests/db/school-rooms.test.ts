import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  SchoolClassRoomsSchema,
  type SchoolRoomStanding,
  SchoolRoomsQueryResultSchema,
} from '@sistemazero/core/multiplayer/school-rooms'
import { eq } from 'drizzle-orm'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import {
  SCHOOL_CLOSE_REASON,
  SCHOOL_SWITCH_OFF_REASON,
  SchoolRoomsService,
} from '../../src/application/school/school-rooms.service'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import type { SchoolPlay } from '../../src/domain/ports/school-play.port'
import {
  admissionRequests,
  roomBlocks,
  rooms,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { schoolRoomActions } from '../../src/infrastructure/persistence/drizzle/schema-moderation'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { SchoolHostingPolicy } from '../../src/infrastructure/policy/school-hosting.policy'
import { actorFromGateway } from '../../src/interfaces/http/identity'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { key, RegisteredSchoolDrafts, refusalCode, roomService } from '../helpers/room-service'
import { sqlRejection } from '../helpers/sql-error'

// Multiplayer na escola (23/12/2026): a sala da turma no banco real (opt-in,
// `MP_TEST_DATABASE_URL`). A regra de entrada (só a mesma escola e a mesma turma), a lista da turma,
// o pedido sem convite, a equipe encerrando e tirando com o registro, e o combinado desligado.

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

// A escola e as turmas de cada teste são novas (o banco do arquivo é um só: a sala de um teste não
// aparece na turma do outro).
let SCHOOL = randomUUID()
let OTHER_SCHOOL = randomUUID()
let CLASS_A = randomUUID()
let CLASS_B = randomUUID()
const STAFF = { accountId: randomUUID(), role: 'professor' as const, label: 'Carla' }

/** O aluno na sessão do crachá, como a borda o entrega. */
function pupil(institutionId = SCHOOL): MultiplayerActor {
  return actorFromGateway(
    new Headers({
      'x-auth-user-id': randomUUID(),
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
      'x-auth-kids-session-id': randomUUID(),
      'x-auth-kids-institution-id': institutionId,
    }),
  )
}

/** O serviço das escolas de mentira: a turma de agora de cada aluno. */
function schoolOf() {
  const standings = new Map<string, SchoolRoomStanding>()
  const play: SchoolPlay = {
    async standing({ profileId }) {
      return standings.get(profileId) ?? { allowed: false, reason: 'not_enrolled' }
    },
  }
  const enroll = (actor: MultiplayerActor, classId: string, label: string) =>
    standings.set(actor.subjectId, {
      allowed: true,
      classId,
      className: classId === CLASS_A ? '5º A' : '4º B',
      label,
      sessionEndsAt: new Date(Date.now() + 3 * 3_600_000).toISOString(),
    })
  return { play, standings, enroll }
}

async function setup() {
  SCHOOL = randomUUID()
  OTHER_SCHOOL = randomUUID()
  CLASS_A = randomUUID()
  CLASS_B = randomUUID()
  const rig = await createMultiplayerRig()
  rigs.push(rig)
  const school = schoolOf()
  const schoolPolicy = new SchoolHostingPolicy({
    base: new ConstructionTeamPolicy(),
    school: school.play,
  })
  // A sala da turma nasce do rascunho do bloco do Estúdio da aula (origem `school-lesson-draft`),
  // pela regra da escola de verdade: a turma de agora e o apelido do crachá.
  const policy: HostingPolicy = schoolPolicy
  const drafts = new RegisteredSchoolDrafts((profileId) => {
    const standing = school.standings.get(profileId)
    return standing?.allowed ? standing.classId : null
  })
  const processId = randomUUID()
  const roomsService = roomService(rig, { publications: drafts, policy, processId })
  const invitations = new InvitationService({
    db: rig.db.orm,
    policy,
    clock: rig.clock.now,
    school: schoolPolicy,
  })
  const told: string[] = []
  const schoolRooms = new SchoolRoomsService({
    db: rig.db.orm,
    clock: rig.clock.now,
    school: schoolPolicy,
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
    const room = await roomsService.create(host, {
      origin: drafts.request(),
      idempotencyKey: key(),
    })
    await store.open(room.roomId)
    await roomsService.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
    return room
  }
  const bruno = pupil()
  const julia = pupil()
  const caio = pupil()
  const outsider = pupil(OTHER_SCHOOL)
  school.enroll(bruno, CLASS_A, 'Bruno T.')
  school.enroll(julia, CLASS_A, 'Júlia M.')
  school.enroll(caio, CLASS_B, 'Caio L.')
  school.enroll(outsider, CLASS_A, 'Rui P.')
  const room = await openRoom(bruno)
  return {
    rig,
    school,
    roomsService,
    invitations,
    schoolRooms,
    told,
    openRoom,
    bruno,
    julia,
    caio,
    outsider,
    room,
  }
}

async function statusOf(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.orm
    .select({ status: rooms.status, reason: rooms.closeReason })
    .from(rooms)
    .where(eq(rooms.id, roomId))
  return row
}

const action = (
  reason: 'other-activity' | 'room-behavior' | 'other',
  text: string | null = null,
) => ({
  institutionId: SCHOOL,
  classId: CLASS_A,
  actor: STAFF,
  reason,
  text,
})

dbTest('só o rascunho da aula abre a sala da turma, e ele só abre a sala da turma', async () => {
  const { rig, room } = await setup()
  const [row] = await rig.db.orm.select().from(rooms).where(eq(rooms.id, room.roomId))
  if (!row) throw new Error('sala ausente')
  expect([row.originKind, row.authorAccountId, row.audience]).toEqual([
    'school-lesson-draft',
    row.authorProfileId,
    'kids',
  ])
  // A forma da origem no banco: o projeto de casa com a turma, e o rascunho sem a turma, recusam.
  const { id: _id, ...base } = row
  for (const values of [
    {
      ...base,
      originKind: 'saved-project' as const,
      projectId: 'jogo-de-casa',
      schoolLessonId: null,
      schoolBlockId: null,
    },
    { ...base, schoolInstitutionId: null, schoolClassId: null },
    { ...base, authorAccountId: randomUUID() },
  ])
    expect(
      await sqlRejection(rig.db.orm.insert(rooms).values({ ...values, id: randomUUID() })),
    ).toMatchObject({ code: '23514', constraint: 'rooms_origin_shape' })
})

dbTest('a sala da turma nasce com a escola, a turma e o apelido do crachá', async () => {
  const { rig, room } = await setup()
  const [row] = await rig.db.orm.select().from(rooms).where(eq(rooms.id, room.roomId))
  expect([row?.schoolInstitutionId, row?.schoolClassId, row?.hostLabel]).toEqual([
    SCHOOL,
    CLASS_A,
    'Bruno T.',
  ])
})

dbTest('colega da mesma turma vê a sala, pede sem convite, é aprovado e entra', async () => {
  const { invitations, roomsService, schoolRooms, bruno, julia, room } = await setup()
  const list = await schoolRooms.classRooms(julia)
  expect(SchoolClassRoomsSchema.parse(list)).toEqual(list)
  expect(list).toEqual({
    enabled: true,
    className: '5º A',
    rooms: [
      {
        roomId: room.roomId,
        generation: room.generation,
        hostLabel: 'Bruno T.',
        title: null,
        players: 1,
        full: false,
      },
    ],
  })
  // Quem abriu não vê a própria sala na lista da turma.
  expect(await schoolRooms.classRooms(bruno)).toEqual({
    enabled: true,
    className: '5º A',
    rooms: [],
  })
  const asked = await invitations.requestInClass(julia, room.roomId)
  expect(asked.request.status).toBe('pending')
  // Repetir enquanto espera devolve o mesmo pedido.
  expect((await invitations.requestInClass(julia, room.roomId)).request.id).toBe(asked.request.id)
  expect(await invitations.pending(bruno, room.roomId)).toEqual({
    requests: [{ id: asked.request.id, label: 'Júlia M.', createdAt: expect.any(String) }],
  })
  const approved = await invitations.decide(bruno, room.roomId, asked.request.id, 'approve')
  expect(approved.request.status).toBe('approved')
  const seat = await roomsService.reserveSeat(julia, {
    roomId: room.roomId,
    generation: room.generation,
  })
  expect(seat.playerSlot).toBe(2)
  // Na sala da turma todo mundo vê o apelido do crachá de cada um.
  expect((await invitations.roster(julia, room.roomId)).players).toEqual([
    { slot: 1, label: 'Bruno T.', host: true, you: false },
    { slot: 2, label: null, host: false, you: true },
  ])
})

dbTest(
  'aluno de OUTRA turma e de OUTRA escola é recusado no pedido, na lista e no lugar',
  async () => {
    const { rig, invitations, roomsService, schoolRooms, caio, outsider, room } = await setup()
    expect(await schoolRooms.classRooms(caio)).toEqual({
      enabled: true,
      className: '4º B',
      rooms: [],
    })
    expect(await refusalCode(invitations.requestInClass(caio, room.roomId))).toBe('INVITE_INVALID')
    expect(await refusalCode(invitations.requestInClass(outsider, room.roomId))).toBe(
      'INVITE_INVALID',
    )
    // Nem um pedido aprovado à força leva o aluno de outra turma ao lugar.
    await rig.db.orm.insert(admissionRequests).values({
      id: randomUUID(),
      roomId: room.roomId,
      profileId: caio.subjectId,
      status: 'approved',
      approvedByAccountId: randomUUID(),
      consentVersion: 1,
      consentHash: 'e'.repeat(64),
      displayLabel: 'Caio L.',
      participantAccountId: caio.subjectId,
      participantAudience: 'school',
      guardianVia: 'school_class',
      createdAt: rig.clock.now(),
      expiresAt: new Date(rig.clock.now().getTime() + 60_000),
      decidedAt: rig.clock.now(),
    })
    expect(
      await refusalCode(
        roomsService.reserveSeat(caio, { roomId: room.roomId, generation: room.generation }),
      ),
    ).toBe('SPACE_FORBIDDEN')
  },
)

dbTest('o combinado desligado recusa a lista e o pedido', async () => {
  const { school, invitations, schoolRooms, julia, room } = await setup()
  school.standings.set(julia.subjectId, { allowed: false, reason: 'switched_off' })
  expect(await schoolRooms.classRooms(julia)).toEqual({ enabled: false })
  expect(await refusalCode(invitations.requestInClass(julia, room.roomId))).toBe('SPACE_FORBIDDEN')
})

dbTest('a sala da turma não tem convite, e o aluno da escola não usa convite', async () => {
  const { invitations, bruno, julia, room } = await setup()
  expect(await refusalCode(invitations.issue(bruno, room.roomId))).toBe('SPACE_FORBIDDEN')
  expect(await refusalCode(invitations.request(julia, 'a'.repeat(43)))).toBe('SPACE_FORBIDDEN')
})

dbTest('a equipe encerra com motivo, todo mundo sai e o registro guarda quem fez', async () => {
  const { rig, invitations, roomsService, schoolRooms, told, bruno, julia, room } = await setup()
  const asked = await invitations.requestInClass(julia, room.roomId)
  await invitations.decide(bruno, room.roomId, asked.request.id, 'approve')
  await roomsService.reserveSeat(julia, { roomId: room.roomId, generation: room.generation })
  expect(await schoolRooms.close(room.roomId, action('other-activity'))).toEqual({ closed: true })
  expect(await statusOf(rig, room.roomId)).toEqual({
    status: 'closed',
    reason: SCHOOL_CLOSE_REASON,
  })
  expect(told).toEqual([`closed:${room.roomId}`])
  // Encerrar de novo não grava outra linha.
  await schoolRooms.close(room.roomId, action('other-activity'))
  const since = new Date(rig.clock.now().getTime() - 60_000).toISOString()
  const read = await schoolRooms.query({ institutionId: SCHOOL, classIds: [CLASS_A], since })
  expect(SchoolRoomsQueryResultSchema.parse(read)).toEqual(read)
  expect(read.classes[0]?.rooms).toEqual([])
  expect(read.classes[0]?.log).toEqual([
    {
      id: expect.any(String),
      kind: 'close',
      at: expect.any(String),
      roomLabel: 'Bruno T.',
      title: null,
      targetLabel: null,
      actor: { label: 'Carla', role: 'professor' },
      reason: 'other-activity',
      text: null,
    },
  ])
  // O fim do período (Relatórios) corta o registro.
  const cut = await schoolRooms.query({
    institutionId: SCHOOL,
    classIds: [CLASS_A],
    since,
    until: since,
  })
  expect(cut.classes[0]?.log).toEqual([])
  // O aluno vê só que foi a escola (nunca o motivo nem quem fez).
  expect(await schoolRooms.outcome(julia, room.roomId)).toEqual({
    closedBySchool: true,
    removedBySchool: false,
  })
})

dbTest(
  'tirar bloqueia o aluno naquela sala e fica no registro; quem abriu não sai por tirar',
  async () => {
    const { rig, invitations, roomsService, schoolRooms, told, bruno, julia, room } = await setup()
    const asked = await invitations.requestInClass(julia, room.roomId)
    await invitations.decide(bruno, room.roomId, asked.request.id, 'approve')
    await roomsService.reserveSeat(julia, { roomId: room.roomId, generation: room.generation })
    const before = await schoolRooms.query({
      institutionId: SCHOOL,
      classIds: [CLASS_A],
      since: new Date(rig.clock.now().getTime() - 60_000).toISOString(),
    })
    expect(before.classes[0]?.rooms[0]?.players).toEqual([
      { profileId: bruno.subjectId, label: 'Bruno T.', author: true },
      { profileId: julia.subjectId, label: 'Júlia M.', author: false },
    ])
    expect(
      await refusalCode(
        schoolRooms.remove(room.roomId, { ...action('room-behavior'), profileId: bruno.subjectId }),
      ),
    ).toBe('RULES_INVALID')
    expect(
      await schoolRooms.remove(room.roomId, {
        ...action('other', 'Briga no recreio'),
        profileId: julia.subjectId,
      }),
    ).toEqual({ removed: true })
    expect(told).toEqual([`removed:${room.roomId}:${julia.subjectId}`])
    const [blocked] = await rig.db.orm
      .select()
      .from(roomBlocks)
      .where(eq(roomBlocks.roomId, room.roomId))
    expect(blocked?.blockedByProfileId).toBe(STAFF.accountId)
    // Não volta: nem pede de novo, nem reserva lugar.
    expect(await refusalCode(invitations.requestInClass(julia, room.roomId))).toBe('INVITE_INVALID')
    expect(
      await refusalCode(
        roomsService.reserveSeat(julia, { roomId: room.roomId, generation: room.generation }),
      ),
    ).toBe('SPACE_FORBIDDEN')
    expect(await schoolRooms.outcome(julia, room.roomId)).toEqual({
      closedBySchool: false,
      removedBySchool: true,
    })
    const [logged] = await rig.db.orm
      .select()
      .from(schoolRoomActions)
      .where(eq(schoolRoomActions.roomId, room.roomId))
    expect([logged?.kind, logged?.targetLabel, logged?.reason, logged?.reasonText]).toEqual([
      'remove',
      'Júlia M.',
      'other',
      'Briga no recreio',
    ])
    // A sala continua aberta para os outros.
    expect((await statusOf(rig, room.roomId))?.status).not.toBe('closed')
  },
)

dbTest(
  'sala de outra turma ou de outra escola é o mesmo que não existir para a equipe',
  async () => {
    const { rig, schoolRooms, told, julia, room } = await setup()
    expect(
      await refusalCode(
        schoolRooms.close(room.roomId, { ...action('other-activity'), classId: CLASS_B }),
      ),
    ).toBe('INVITE_INVALID')
    expect(
      await refusalCode(
        schoolRooms.close(room.roomId, {
          ...action('other-activity'),
          institutionId: OTHER_SCHOOL,
        }),
      ),
    ).toBe('INVITE_INVALID')
    expect(
      await refusalCode(
        schoolRooms.remove(room.roomId, {
          ...action('room-behavior'),
          classId: CLASS_B,
          profileId: julia.subjectId,
        }),
      ),
    ).toBe('INVITE_INVALID')
    const read = await schoolRooms.query({
      institutionId: OTHER_SCHOOL,
      classIds: [CLASS_A],
      since: new Date(rig.clock.now().getTime() - 60_000).toISOString(),
    })
    expect(read.classes[0]?.rooms).toEqual([])
    expect((await statusOf(rig, room.roomId))?.status).not.toBe('closed')
    expect(told).toEqual([])
  },
)

dbTest('desligar o combinado encerra todas as salas abertas da turma, e só dela', async () => {
  const { rig, school, schoolRooms, openRoom, julia, caio, room } = await setup()
  school.enroll(julia, CLASS_A, 'Júlia M.')
  const second = await openRoom(julia)
  const otherClass = await openRoom(caio)
  expect(
    await schoolRooms.switchOff({ institutionId: SCHOOL, classId: CLASS_A, actor: STAFF }),
  ).toEqual({ closed: 2 })
  for (const id of [room.roomId, second.roomId])
    expect(await statusOf(rig, id)).toEqual({ status: 'closed', reason: SCHOOL_SWITCH_OFF_REASON })
  expect((await statusOf(rig, otherClass.roomId))?.status).not.toBe('closed')
  const logged = await rig.db.orm
    .select({ reason: schoolRoomActions.reason })
    .from(schoolRoomActions)
    .where(eq(schoolRoomActions.classId, CLASS_A))
  expect(logged.map((row) => row.reason)).toEqual(['switched-off', 'switched-off'])
})

dbTest('a turma da sala não muda, e o registro exige motivo', async () => {
  const { rig, room } = await setup()
  expect(
    await sqlRejection(
      rig.db.orm.update(rooms).set({ schoolClassId: CLASS_B }).where(eq(rooms.id, room.roomId)),
    ),
  ).toMatchObject({ code: '23514', constraint: 'room_binding_immutable' })
  // O rascunho da aula de onde a sala nasceu também não muda (a aula e o bloco).
  for (const change of [{ schoolLessonId: randomUUID() }, { schoolBlockId: randomUUID() }])
    expect(
      await sqlRejection(rig.db.orm.update(rooms).set(change).where(eq(rooms.id, room.roomId))),
    ).toMatchObject({ code: '23514', constraint: 'room_binding_immutable' })
  expect(
    await sqlRejection(
      rig.db.orm.insert(schoolRoomActions).values({
        id: randomUUID(),
        kind: 'close',
        institutionId: SCHOOL,
        classId: CLASS_A,
        roomId: room.roomId,
        roomLabel: 'Bruno T.',
        actorAccountId: STAFF.accountId,
        actorRole: 'professor',
        actorLabel: 'Carla',
        reason: 'other',
        reasonText: null,
      }),
    ),
  ).toMatchObject({ code: '23514', constraint: 'school_room_action_reason_shape' })
})
