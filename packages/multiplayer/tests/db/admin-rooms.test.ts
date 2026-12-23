import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdminReportsPageSchema,
  AdminRoomsPageSchema,
  AdminUsageSchema,
} from '@sistemazero/core/multiplayer/admin-rooms'
import { eq } from 'drizzle-orm'
import {
  ADMIN_CLOSE_REASON,
  AdminRoomsService,
} from '../../src/application/admin/admin-rooms.service'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import { reports, rooms } from '../../src/infrastructure/persistence/drizzle/schema'
import { moderationDecisions } from '../../src/infrastructure/persistence/drizzle/schema-moderation'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'

// MP-48: o Admin lista as salas abertas, encerra com motivo, decide denúncias e lê o uso. Banco real
// (opt-in, `MP_TEST_DATABASE_URL`).

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

async function setup() {
  // Banco próprio: as listas e o uso contam todas as salas do banco.
  const rig = await createMultiplayerRig({ isolatedDatabase: true })
  rigs.push(rig)
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const policy = new ConstructionTeamPolicy()
  const roomsService = roomService(rig, { publications, policy, processId })
  const invitations = new InvitationService({ db: rig.db.orm, policy, clock: rig.clock.now })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  const told: string[] = []
  const admin = new AdminRoomsService({
    db: rig.db.orm,
    clock: rig.clock.now,
    notify: {
      locate: async (roomId) => ({
        closed: async () => {
          told.push(roomId)
        },
      }),
    },
  })
  async function openRoom(host: MultiplayerActor) {
    const binding = publications.register(
      publicationBinding({ accountId: host.accountId, profileId: host.subjectId }),
    )
    const room = await roomsService.create(host, {
      origin: { kind: 'publication', publicationId: binding.publicationId },
      idempotencyKey: key(),
    })
    await store.open(room.roomId)
    await roomsService.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
    return room
  }
  return { rig, admin, invitations, openRoom, told }
}

const moderator = () => teamActor('admin')
const reader = () => teamActor('staff')
const allRooms = { state: 'all', engine: 'all', limit: 50 } as const
const openReports = { status: 'open', reason: 'all', limit: 20 } as const

async function closeReason(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.orm
    .select({ status: rooms.status, reason: rooms.closeReason })
    .from(rooms)
    .where(eq(rooms.id, roomId))
  return row
}

dbTest('a equipe lista as salas abertas com filtros e páginas pelo cursor', async () => {
  const { rig, admin, openRoom } = await setup()
  const first = await openRoom(teamActor())
  rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
  const second = await openRoom(teamActor())
  const page = await admin.listRooms(reader(), { ...allRooms, limit: 1 })
  expect(AdminRoomsPageSchema.parse(page)).toEqual(page)
  expect(page.total).toBe(2)
  expect(page.rooms.map((room) => room.roomId)).toEqual([second.roomId])
  expect(page.rooms[0]).toMatchObject({
    code: second.roomId.slice(0, 8),
    engineId: 'game-2d',
    players: 1,
    capacity: 4,
    openReports: 0,
  })
  const next = await admin.listRooms(reader(), {
    ...allRooms,
    limit: 1,
    cursor: page.nextCursor ?? undefined,
  })
  expect(next.rooms.map((room) => room.roomId)).toEqual([first.roomId])
  expect(next.nextCursor).toBeNull()
  const byCode = await admin.listRooms(reader(), { ...allRooms, code: first.roomId.slice(0, 8) })
  expect(byCode.rooms.map((room) => room.roomId)).toEqual([first.roomId])
  expect((await admin.listRooms(reader(), { ...allRooms, engine: 'python-turtle' })).total).toBe(0)
  expect(await refusalCode(admin.listRooms(reader(), { ...allRooms, cursor: 'xx' }))).toBe(
    'RULES_INVALID',
  )
})

dbTest('encerrar pela equipe grava o motivo e quem decidiu; repetir não grava outro', async () => {
  const { rig, admin, openRoom, told } = await setup()
  const room = await openRoom(teamActor())
  const who = moderator()
  // A equipe sem administração não encerra.
  expect(await refusalCode(admin.closeRoom(reader(), room.roomId, 'Motivo.'))).toBe(
    'SPACE_FORBIDDEN',
  )
  expect(await admin.closeRoom(who, room.roomId, 'Denúncia confirmada.')).toEqual({
    closed: true,
    alreadyClosed: false,
  })
  expect(await closeReason(rig, room.roomId)).toEqual({
    status: 'closed',
    reason: ADMIN_CLOSE_REASON,
  })
  expect(told).toEqual([room.roomId])
  expect(await admin.closeRoom(who, room.roomId, 'De novo.')).toEqual({
    closed: true,
    alreadyClosed: true,
  })
  const decisions = await rig.db.orm
    .select()
    .from(moderationDecisions)
    .where(eq(moderationDecisions.roomId, room.roomId))
  expect(decisions.map((row) => [row.kind, row.reason, row.actorAccountId, row.actorRole])).toEqual(
    [['room-close', 'Denúncia confirmada.', who.accountId, 'admin']],
  )
  expect((await admin.listRooms(reader(), allRooms)).total).toBe(0)
  expect(await refusalCode(admin.closeRoom(who, randomUUID(), 'Motivo.'))).toBe('INVITE_INVALID')
})

dbTest('denúncia: a equipe vê a sala e quem estava nela; resolver sem encerrar', async () => {
  const { rig, admin, invitations, openRoom, told } = await setup()
  const host = teamActor()
  const room = await openRoom(host)
  await invitations.report(host, room.roomId, 'unexpected-player')
  const list = await admin.listReports(reader(), openReports)
  expect(AdminReportsPageSchema.parse(list)).toEqual(list)
  expect(list.openCount).toBe(1)
  const [report] = list.reports
  expect(report).toMatchObject({
    reason: 'unexpected-player',
    status: 'open',
    decision: null,
    reporter: { profileId: host.subjectId, slot: 1 },
    room: {
      roomId: room.roomId,
      open: true,
      participants: [
        {
          slot: 1,
          profileId: host.subjectId,
          author: true,
          host: true,
          present: true,
          entry: { via: 'host', guardianAccountId: null },
        },
      ],
    },
  })
  const who = moderator()
  const decided = await admin.decideReport(who, report?.id as string, {
    decision: 'resolve',
    reason: 'Convidado com aprovação válida.',
  })
  expect(decided.alreadyDecided).toBe(false)
  expect(decided.report).toMatchObject({
    status: 'closed',
    decision: {
      kind: 'resolve',
      reason: 'Convidado com aprovação válida.',
      decidedByAccountId: who.accountId,
    },
    room: { open: true },
  })
  expect(told).toEqual([])
  // Outra pessoa decidindo depois recebe a decisão gravada.
  const again = await admin.decideReport(moderator(), report?.id as string, {
    decision: 'close-room',
    reason: 'Tarde demais.',
  })
  expect(again.alreadyDecided).toBe(true)
  expect(again.report.decision?.kind).toBe('resolve')
  expect((await closeReason(rig, room.roomId))?.status).not.toBe('closed')
  expect((await admin.listReports(reader(), openReports)).openCount).toBe(0)
  const [stored] = await rig.db.orm
    .select()
    .from(reports)
    .where(eq(reports.id, report?.id as string))
  expect(stored?.closedByAccountId).toBe(who.accountId)
})

dbTest('denúncia: encerrar a sala fecha a sala e a denúncia juntas', async () => {
  const { rig, admin, invitations, openRoom, told } = await setup()
  const host = teamActor()
  const room = await openRoom(host)
  await invitations.report(host, room.roomId, 'unsafe-content')
  const [report] = (await admin.listReports(reader(), openReports)).reports
  expect(
    await refusalCode(
      admin.decideReport(reader(), report?.id as string, {
        decision: 'close-room',
        reason: 'Sem papel.',
      }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  const decided = await admin.decideReport(moderator(), report?.id as string, {
    decision: 'close-room',
    reason: 'Conteúdo impróprio confirmado.',
  })
  expect(decided.report).toMatchObject({
    status: 'closed',
    decision: { kind: 'close-room', reason: 'Conteúdo impróprio confirmado.' },
    room: { open: false },
  })
  expect(await closeReason(rig, room.roomId)).toEqual({
    status: 'closed',
    reason: ADMIN_CLOSE_REASON,
  })
  expect(told).toEqual([room.roomId])
})

dbTest('uso: salas e pessoas agora, horas de hoje e por motor, sem dado de pessoa', async () => {
  const { rig, admin, openRoom } = await setup()
  await openRoom(teamActor())
  await openRoom(teamActor())
  rig.clock.set(new Date(rig.clock.now().getTime() + 30 * 60_000).toISOString())
  const usage = await admin.usage(reader())
  expect(AdminUsageSchema.parse(usage)).toEqual(usage)
  expect(usage.openRooms).toBeGreaterThanOrEqual(0)
  expect(usage.maxRoomsPerProfile).toBe(3)
  expect(usage.hoursByEngine.every((row) => row.hours >= 0)).toBe(true)
  expect(JSON.stringify(usage)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
})
