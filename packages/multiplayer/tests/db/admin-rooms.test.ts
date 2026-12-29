import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdminReportsPageSchema,
  AdminRoomRightsSchema,
  AdminRoomsPageSchema,
  AdminUsageSchema,
} from '@sistemazero/core/multiplayer/admin-rooms'
import type { HostingRightsRequest } from '@sistemazero/core/multiplayer/hosting-rights'
import { eq } from 'drizzle-orm'
import {
  ADMIN_CLOSE_REASON,
  AdminRoomsService,
} from '../../src/application/admin/admin-rooms.service'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import {
  type HostingRightsReader,
  HostingRightsUnavailable,
} from '../../src/domain/ports/hosting-rights.port'
import { reports, rooms } from '../../src/infrastructure/persistence/drizzle/schema'
import { moderationDecisions } from '../../src/infrastructure/persistence/drizzle/schema-moderation'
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

// MP-48: o Admin lista as salas abertas, encerra com motivo, decide denúncias e lê o uso. Banco real
// (opt-in, `MP_TEST_DATABASE_URL`).

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

async function setup(options: { rights?: HostingRightsReader } = {}) {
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
    ...(options.rights ? { rights: options.rights } : {}),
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
      origin: publicationRequest(binding),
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
const allRooms = { status: 'open', state: 'all', engine: 'all', origin: 'all', limit: 50 } as const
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

// MP-48: muitas salas, várias abertas no MESMO instante. O cursor `(created_at, id)` percorre todas
// as páginas sem repetir nem pular nenhuma, e o total não muda entre as páginas.
dbTest(
  'muitas salas no mesmo instante: as páginas pelo cursor cobrem todas, sem repetir',
  async () => {
    const { rig, admin, openRoom } = await setup()
    const opened: string[] = []
    for (let index = 0; index < 48; index++) {
      // Três salas por instante: o desempate pelo id é o que separa as páginas.
      if (index % 3 === 0) rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
      opened.push((await openRoom(teamActor())).roomId)
    }
    const seen: string[] = []
    let cursor: string | undefined
    for (let page = 0; page < 20; page++) {
      const result = await admin.listRooms(reader(), {
        ...allRooms,
        limit: 7,
        ...(cursor ? { cursor } : {}),
      })
      expect(result.total).toBe(48)
      expect(result.rooms.length).toBeLessThanOrEqual(7)
      seen.push(...result.rooms.map((room) => room.roomId))
      if (!result.nextCursor) break
      cursor = result.nextCursor
    }
    expect(new Set(seen).size).toBe(seen.length)
    expect([...seen].sort()).toEqual([...opened].sort())
  },
)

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

dbTest(
  'busca no servidor: pessoas, nome do jogo (com % literal) e código, em todas as páginas',
  async () => {
    const { rig, admin, openRoom } = await setup()
    const ana = teamActor()
    const first = await openRoom(ana)
    rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
    const second = await openRoom(teamActor())
    rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
    const third = await openRoom(teamActor())
    await rig.db
      .sql`update multiplayer.rooms set title='Coleta 100% na floresta' where id=${first.roomId}`
    await rig.db.sql`update multiplayer.rooms set title='Corrida' where id=${third.roomId}`
    // Pela pessoa achada no Auth (a conta de quem abriu): só a sala dela, mesmo na página 2.
    const byPerson = await admin.listRooms(reader(), { ...allRooms, people: [ana.accountId] })
    expect(byPerson.rooms.map((room) => room.roomId)).toEqual([first.roomId])
    expect(byPerson.rooms[0]?.title).toBe('Coleta 100% na floresta')
    // Nome do jogo: o `%` vale como letra.
    const byTitle = await admin.listRooms(reader(), { ...allRooms, title: '100%' })
    expect(byTitle.rooms.map((room) => room.roomId)).toEqual([first.roomId])
    expect((await admin.listRooms(reader(), { ...allRooms, title: '%' })).total).toBe(1)
    // OU entre os critérios, com páginas pelo cursor.
    const either = { ...allRooms, title: 'corrida', people: [ana.accountId], limit: 1 }
    const page1 = await admin.listRooms(reader(), either)
    expect(page1.total).toBe(2)
    const page2 = await admin.listRooms(reader(), {
      ...either,
      cursor: page1.nextCursor ?? undefined,
    })
    expect([...page1.rooms, ...page2.rooms].map((room) => room.roomId)).toEqual([
      third.roomId,
      first.roomId,
    ])
    expect(page2.nextCursor).toBeNull()
    expect(
      (await admin.listRooms(reader(), { ...allRooms, code: second.roomId.slice(0, 6) })).rooms.map(
        (room) => room.roomId,
      ),
    ).toEqual([second.roomId])
  },
)

dbTest('denúncias pela pessoa que denunciou ou pelo nome do jogo', async () => {
  const { rig, admin, invitations, openRoom } = await setup()
  const host = teamActor()
  const room = await openRoom(host)
  await rig.db.sql`update multiplayer.rooms set title='Labirinto' where id=${room.roomId}`
  await invitations.report(host, room.roomId, 'other')
  const other = await openRoom(teamActor())
  expect(other.roomId).not.toBe(room.roomId)
  expect(
    (await admin.listReports(reader(), { ...openReports, people: [host.subjectId] })).reports,
  ).toHaveLength(1)
  expect(
    (await admin.listReports(reader(), { ...openReports, title: 'labir' })).reports,
  ).toHaveLength(1)
  expect(
    (await admin.listReports(reader(), { ...openReports, people: [teamActor().accountId] }))
      .reports,
  ).toHaveLength(0)
})

dbTest('uso sem as contas de teste: as salas delas não contam', async () => {
  const { admin, openRoom } = await setup()
  const qa = teamActor()
  await openRoom(qa)
  await openRoom(teamActor())
  const all = await admin.usage(reader())
  const real = await admin.usage(reader(), { excludeAccountIds: [qa.accountId] })
  expect(all.openRooms).toBe(2)
  expect(real.openRooms).toBe(1)
  expect(real.playersNow).toBe(all.playersNow - 1)
  expect(real.excludedAccounts).toBe(1)
  expect(real.roomHoursToday).toBeLessThanOrEqual(all.roomHoursToday)
})

// MP-48 (28/12/2026): as salas encerradas com a causa gravada, a fila das publicações e o direito de
// quem abriu (o gravado na sala e o resolvido agora pelo Members).
const closedRooms = { ...allRooms, status: 'closed' } as const

dbTest(
  'as encerradas: a causa gravada, da mais recente para a mais antiga, só os últimos 30 dias',
  async () => {
    const { rig, admin, openRoom } = await setup()
    const old = await openRoom(teamActor())
    await admin.closeRoom(moderator(), old.roomId, 'Teste antigo.')
    rig.clock.set(new Date(rig.clock.now().getTime() + 31 * 86_400_000).toISOString())
    const first = await openRoom(teamActor())
    const second = await openRoom(teamActor())
    const still = await openRoom(teamActor())
    await admin.closeRoom(moderator(), first.roomId, 'Primeira.')
    rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
    await admin.closeRoom(moderator(), second.roomId, 'Segunda.')
    const page = await admin.listRooms(reader(), { ...closedRooms, limit: 1 })
    expect(AdminRoomsPageSchema.parse(page)).toEqual(page)
    // A sala fechada há mais de 30 dias e a aberta não entram.
    expect(page.total).toBe(2)
    expect(page.rooms[0]).toMatchObject({
      roomId: second.roomId,
      state: 'closed',
      closeReason: ADMIN_CLOSE_REASON,
      origin: { kind: 'publication' },
    })
    expect(page.rooms[0]?.closedAt).toBe(rig.clock.now().toISOString())
    const next = await admin.listRooms(reader(), {
      ...closedRooms,
      limit: 1,
      cursor: page.nextCursor ?? undefined,
    })
    expect(next.rooms.map((room) => [room.roomId, room.closeReason])).toEqual([
      [first.roomId, ADMIN_CLOSE_REASON],
    ])
    expect(next.nextCursor).toBeNull()
    // A aberta continua na lista das abertas, sem causa.
    const open = await admin.listRooms(reader(), allRooms)
    expect(open.rooms.map((room) => [room.roomId, room.closedAt, room.closeReason])).toEqual([
      [still.roomId, null, null],
    ])
    expect(open.rooms[0]?.state === 'closed').toBe(false)
  },
)

dbTest('a fila das publicações: só as salas de publicação, com o post e a revisão', async () => {
  const { admin, openRoom } = await setup()
  const room = await openRoom(teamActor())
  const publications = await admin.listRooms(reader(), { ...allRooms, origin: 'publication' })
  expect(publications.rooms.map((item) => item.roomId)).toEqual([room.roomId])
  expect(publications.rooms[0]?.origin.publicationId).not.toBeNull()
  expect(publications.rooms[0]?.origin.revision.length).toBeGreaterThan(0)
  expect((await admin.listRooms(reader(), { ...allRooms, origin: 'saved-project' })).total).toBe(0)
})

dbTest('o direito de quem abriu: o gravado na sala e o que o Members resolve agora', async () => {
  const asked: HostingRightsRequest[] = []
  let down = false
  let invite = false
  const rights: HostingRightsReader = {
    async rightsOf(subject) {
      asked.push(subject)
      if (down) throw new HostingRightsUnavailable('fora')
      return invite
        ? {
            state: 'covered',
            accessEnd: '2027-03-31T03:00:00.000Z',
            sources: ['invite'],
            inviterFirstName: 'Pedro',
          }
        : { state: 'covered', accessEnd: '2027-03-31T03:00:00.000Z', sources: ['family-plan'] }
    },
  }
  const { rig, admin, openRoom } = await setup({ rights })
  const room = await openRoom(teamActor())
  const [saved] = await rig.db.orm.select().from(rooms).where(eq(rooms.id, room.roomId))
  if (!saved) throw new Error('A sala não foi gravada.')
  const view = await admin.roomRights(reader(), room.roomId)
  expect(AdminRoomRightsSchema.parse(view)).toEqual(view)
  expect(view).toMatchObject({
    roomId: room.roomId,
    open: true,
    recorded: {
      accessEnd: saved.accessEnd?.toISOString() ?? null,
      recheckAt: saved.rightsRecheckAt?.toISOString() ?? null,
      policyVersion: saved.policyVersion,
      rightsEpoch: saved.rightsEpoch,
      origin: 'publication',
      school: false,
    },
  })
  // A regra da construção (versão 1) depende da fonte de quem abriu: o Members é perguntado.
  expect(view.currentSkipped).toBeNull()
  expect(view.current).toEqual({
    state: 'covered',
    accessEnd: '2027-03-31T03:00:00.000Z',
    sources: ['family-plan'],
  })
  expect(asked).toEqual([{ audience: saved.audience, profileId: saved.authorProfileId }])
  // MP-47 (29/12): o nome de quem convidou é só do responsável; a equipe vê o convite sem ele.
  invite = true
  const withInvite = await admin.roomRights(reader(), room.roomId)
  expect(AdminRoomRightsSchema.parse(withInvite)).toEqual(withInvite)
  expect(withInvite.current).toEqual({
    state: 'covered',
    accessEnd: '2027-03-31T03:00:00.000Z',
    sources: ['invite'],
  })
  expect(JSON.stringify(withInvite).includes('Pedro')).toBe(false)
  invite = false
  // O Members fora do ar: só o gravado, nunca um direito inventado.
  down = true
  expect((await admin.roomRights(reader(), room.roomId)).current).toBeNull()
  // A sala encerrada continua com o direito gravado para a consulta.
  await admin.closeRoom(moderator(), room.roomId, 'Fim do teste.')
  expect((await admin.roomRights(reader(), room.roomId)).open).toBe(false)
  expect(await refusalCode(admin.roomRights(reader(), randomUUID()))).toBe('INVITE_INVALID')
  expect(await refusalCode(admin.roomRights(reader(), 'sala'))).toBe('RULES_INVALID')
})
