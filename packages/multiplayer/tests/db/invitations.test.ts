import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import {
  ADMISSION_REQUEST_TTL_MS,
  INVITATION_IDLE_MS,
  MAX_PENDING_ADMISSIONS_PER_ROOM,
} from '@sistemazero/core/multiplayer/invitation'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RevocationService } from '../../src/application/rooms/revocation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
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

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

/**
 * A regra da equipe para abrir e para lugares sem pedido; quem tem pedido aprovado entra pela
 * decisão de participar, que o teste controla (`participation`).
 */
function policyWith(participation: { decision: HostingDecision }): HostingPolicy {
  const team = new ConstructionTeamPolicy()
  return {
    authorizeRoom: (input) => team.authorizeRoom(input),
    authorizeContinuation: () => team.authorizeContinuation(),
    authorizeParticipation: async () => participation.decision,
    authorizeParticipationContinuation: () => team.authorizeParticipationContinuation(),
    authorizeSeat: async (input) =>
      input.admitted && input.actor.subjectId !== input.room.hostProfileId
        ? participation.decision
        : team.authorizeSeat(input),
  }
}

const allowed: HostingDecision = {
  allowed: true,
  policyVersion: 2,
  rightsEpoch: 0,
  accessEnd: null,
  recheckAt: null,
}

/** Um perfil de criança da conta de quem hospeda (a mesma família). */
function childOf(host: MultiplayerActor, name = 'Gabriel'): MultiplayerActor {
  const id = randomUUID()
  return {
    subjectId: id,
    accountId: host.accountId,
    role: 'customer',
    delegatedSession: true,
    edge: {
      'x-auth-user-id': id,
      'x-auth-account-id': host.accountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-profile-name': encodeURIComponent(name),
    },
  }
}

async function setup() {
  const rig = await createMultiplayerRig()
  rigs.push(rig)
  const participation = { decision: allowed }
  const policy = policyWith(participation)
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const rooms = roomService(rig, { publications, policy, processId })
  const invitations = new InvitationService({ db: rig.db.orm, policy, clock: rig.clock.now })
  const host = teamActor()
  // A sala é de quem hospeda (como no projeto salvo, autor e anfitrião são a mesma conta):
  // a família, nesta etapa, é a conta da autora da sala.
  const binding = publications.register(
    publicationBinding({ accountId: host.accountId, profileId: host.subjectId }),
  )
  const room = await rooms.create(host, {
    origin: publicationRequest(binding),
    idempotencyKey: key(),
  })
  // A sala aberta (saguão): adiantar o relógio não a fecha por reserva vencida, então os prazos
  // do convite e do pedido são provados por si.
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  await store.open(room.roomId)
  return { rig, rooms, invitations, host, room, participation, store, publications, processId }
}

async function seatsOf(rig: MultiplayerRig, profileId: string) {
  const rows = await rig.db.sql<{ n: string }[]>`
    select count(*)::text as n from multiplayer.room_participants where profile_id=${profileId}`
  return Number(rows[0]?.n ?? 0)
}

dbTest('conhecer o convite não dá lugar: sem pedido aprovado, ninguém entra', async () => {
  const { rig, rooms, invitations, host, room } = await setup()
  const { invitation } = await invitations.issue(host, room.roomId)
  // Um adulto de outra conta com o código: não pede (5.3b: só a criança de outra família pede) e
  // não ocupa lugar.
  const stranger: MultiplayerActor = {
    subjectId: randomUUID(),
    accountId: randomUUID(),
    role: 'customer',
    delegatedSession: false,
  }
  expect(await refusalCode(invitations.request(stranger, invitation.code))).toBe('SPACE_FORBIDDEN')
  expect(
    await refusalCode(
      rooms.reserveSeat(stranger, { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  // A criança da família com o código, mas sem a aprovação de quem hospeda: também não entra.
  const child = childOf(host)
  await invitations.request(child, invitation.code)
  expect(
    await refusalCode(
      rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  expect(await seatsOf(rig, stranger.subjectId)).toBe(0)
  expect(await seatsOf(rig, child.subjectId)).toBe(0)
})

dbTest('só quem hospeda gera o convite, e gerar outro revoga o anterior', async () => {
  const { invitations, host, room } = await setup()
  expect(await refusalCode(invitations.issue(childOf(host), room.roomId))).toBe('INVITE_INVALID')
  const first = await invitations.issue(host, room.roomId)
  const second = await invitations.issue(host, room.roomId)
  expect(first.invitation.code).not.toBe(second.invitation.code)
  expect(await refusalCode(invitations.resolve(first.invitation.code))).toBe('INVITE_INVALID')
  expect((await invitations.resolve(second.invitation.code)).invitation.audience).toBe('kids')
})

dbTest('código inválido, desconhecido, vencido ou de sala fechada responde igual', async () => {
  const { rig, rooms, invitations, host, room } = await setup()
  const { invitation } = await invitations.issue(host, room.roomId)
  for (const code of ['curto', 'a'.repeat(43), 42, null])
    expect(await refusalCode(invitations.resolve(code))).toBe('INVITE_INVALID')
  rig.clock.set(new Date(rig.clock.now().getTime() + INVITATION_IDLE_MS + 1).toISOString())
  expect(await refusalCode(invitations.resolve(invitation.code))).toBe('INVITE_INVALID')
  // Sala fechada: o convite novo some junto.
  const fresh = await invitations.issue(host, room.roomId)
  expect((await invitations.resolve(fresh.invitation.code)).invitation.audience).toBe('kids')
  await rooms.close(host, { roomId: room.roomId, generation: room.generation })
  expect(await refusalCode(invitations.resolve(fresh.invitation.code))).toBe('INVITE_INVALID')
})

dbTest('a família pede, quem hospeda vê o nome e aprova, e a criança entra', async () => {
  const { rooms, invitations, host, room } = await setup()
  const { invitation } = await invitations.issue(host, room.roomId)
  const child = childOf(host, 'Ana Júlia')
  // Quem hospeda não pede para entrar na própria sala.
  expect(await refusalCode(invitations.request(host, invitation.code))).toBe('INVITE_INVALID')
  const asked = await invitations.request(child, invitation.code)
  expect(asked.request).toMatchObject({ status: 'pending', room: null })
  // Repetir o pedido devolve o mesmo pedido.
  expect((await invitations.request(child, invitation.code)).request.id).toBe(asked.request.id)
  // Só quem hospeda vê e decide.
  expect(await refusalCode(invitations.pending(child, room.roomId))).toBe('INVITE_INVALID')
  expect(
    await refusalCode(invitations.decide(child, room.roomId, asked.request.id, 'approve')),
  ).toBe('INVITE_INVALID')
  // Uma sala que não existe responde igual a uma sala de outra pessoa.
  expect(await refusalCode(invitations.pending(host, randomUUID()))).toBe('INVITE_INVALID')
  const pending = await invitations.pending(host, room.roomId)
  expect(pending.requests.map((item) => item.label)).toEqual(['Ana Júlia'])
  const approved = await invitations.decide(host, room.roomId, asked.request.id, 'approve')
  expect(approved.request).toEqual({
    id: asked.request.id,
    status: 'approved',
    room: { roomId: room.roomId, generation: room.generation },
  })
  // Outra pessoa não lê o pedido de ninguém.
  expect(await refusalCode(invitations.status(childOf(host), asked.request.id))).toBe(
    'INVITE_INVALID',
  )
  expect((await invitations.status(child, asked.request.id)).request.status).toBe('approved')
  // Decidir de novo não muda o que foi decidido.
  expect(
    (await invitations.decide(host, room.roomId, asked.request.id, 'deny')).request.status,
  ).toBe('approved')
  const seat = await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation })
  expect(seat).toBeTruthy()
})

dbTest(
  '"Na sala": só quem hospeda vê quem está em cada lugar, com o rótulo do pedido',
  async () => {
    const { rooms, invitations, host, room } = await setup()
    const { invitation } = await invitations.issue(host, room.roomId)
    const child = childOf(host, 'Ana Júlia')
    const asked = await invitations.request(child, invitation.code)
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation })
    // Quem não hospeda recebe o mesmo que uma sala que não existe.
    expect(await refusalCode(invitations.participants(child, room.roomId))).toBe('INVITE_INVALID')
    expect(await refusalCode(invitations.participants(host, randomUUID()))).toBe('INVITE_INVALID')
    const { participants } = await invitations.participants(host, room.roomId)
    const mine = participants.find((item) => item.you)
    const theirs = participants.find((item) => item.profileId === child.subjectId.toLowerCase())
    expect(theirs).toMatchObject({ label: 'Ana Júlia', host: false, you: false })
    if (mine) expect(mine).toMatchObject({ host: true, you: true })
    // Tirada da sala, a pessoa some da lista.
    await invitations.kick(host, room.roomId, child.subjectId)
    const after = await invitations.participants(host, room.roomId)
    expect(
      after.participants.some((item) => item.profileId === child.subjectId.toLowerCase()),
    ).toBe(false)
  },
)

dbTest('a chave dos pais desligada barra o pedido e o lugar', async () => {
  const { rooms, invitations, host, room, participation } = await setup()
  const { invitation } = await invitations.issue(host, room.roomId)
  const child = childOf(host)
  participation.decision = { allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }
  expect(await refusalCode(invitations.request(child, invitation.code))).toBe(
    'PARENT_PERMISSION_REQUIRED',
  )
  // Aprovado antes, a chave desligada depois: o lugar pergunta de novo e recusa.
  participation.decision = allowed
  const asked = await invitations.request(child, invitation.code)
  await invitations.decide(host, room.roomId, asked.request.id, 'approve')
  participation.decision = { allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }
  expect(
    await refusalCode(
      rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('PARENT_PERMISSION_REQUIRED')
})

dbTest('pedido recusado não entra; pedido esquecido vence em 10 minutos', async () => {
  const { rig, rooms, invitations, host, room } = await setup()
  const { invitation } = await invitations.issue(host, room.roomId)
  const denied = childOf(host)
  const asked = await invitations.request(denied, invitation.code)
  expect(
    (await invitations.decide(host, room.roomId, asked.request.id, 'deny')).request.status,
  ).toBe('denied')
  expect(
    await refusalCode(
      rooms.reserveSeat(denied, { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  const late = childOf(host)
  const waiting = await invitations.request(late, invitation.code)
  rig.clock.set(new Date(rig.clock.now().getTime() + ADMISSION_REQUEST_TTL_MS).toISOString())
  expect((await invitations.status(late, waiting.request.id)).request.status).toBe('expired')
  expect(
    (await invitations.decide(host, room.roomId, waiting.request.id, 'approve')).request.status,
  ).toBe('expired')
})

dbTest('gerar outro convite derruba os pedidos que esperavam pelo anterior', async () => {
  const { invitations, host, room } = await setup()
  const leaked = await invitations.issue(host, room.roomId)
  const approved = childOf(host)
  const kept = await invitations.request(approved, leaked.invitation.code)
  await invitations.decide(host, room.roomId, kept.request.id, 'approve')
  const waiting = childOf(host)
  const asked = await invitations.request(waiting, leaked.invitation.code)
  await invitations.issue(host, room.roomId)
  // O pedido que esperava não é mais aprovável; quem já foi aprovado segue (tirar é expulsar).
  expect((await invitations.status(waiting, asked.request.id)).request.status).toBe('revoked')
  expect(
    (await invitations.decide(host, room.roomId, asked.request.id, 'approve')).request.status,
  ).toBe('revoked')
  expect((await invitations.status(approved, kept.request.id)).request.status).toBe('approved')
  // O código vazado também não serve para pedir.
  expect(await refusalCode(invitations.request(childOf(host), leaked.invitation.code))).toBe(
    'INVITE_INVALID',
  )
})

dbTest('pedir com código inválido responde igual à consulta', async () => {
  const { invitations, host } = await setup()
  for (const code of ['curto', 'a'.repeat(43), 42, null])
    expect(await refusalCode(invitations.request(childOf(host), code))).toBe('INVITE_INVALID')
})

dbTest('no máximo oito pedidos esperando por sala', async () => {
  const { invitations, host, room } = await setup()
  const { invitation } = await invitations.issue(host, room.roomId)
  for (let i = 0; i < MAX_PENDING_ADMISSIONS_PER_ROOM; i++)
    await invitations.request(childOf(host, `Criança ${i}`), invitation.code)
  expect(await refusalCode(invitations.request(childOf(host), invitation.code))).toBe(
    'RATE_LIMITED',
  )
})

dbTest(
  'expulsar: só quem hospeda tira, a pessoa sai, fica bloqueada nesta sala e o convite gira',
  async () => {
    const { rig, rooms, invitations, host, room } = await setup()
    const { invitation } = await invitations.issue(host, room.roomId)
    const child = childOf(host)
    const asked = await invitations.request(child, invitation.code)
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation })
    expect(await seatsOf(rig, child.subjectId)).toBe(1)
    // Quem não hospeda não expulsa (e não descobre a sala); quem hospeda não se expulsa.
    expect(await refusalCode(invitations.kick(child, room.roomId, host.subjectId))).toBe(
      'INVITE_INVALID',
    )
    expect(await refusalCode(invitations.kick(host, room.roomId, host.subjectId))).toBe(
      'RULES_INVALID',
    )
    expect(await invitations.kick(host, room.roomId, child.subjectId)).toEqual({ kicked: true })
    // Repetir não muda nada.
    expect(await invitations.kick(host, room.roomId, child.subjectId)).toEqual({ kicked: true })
    const [seat] = await rig.db.sql<{ status: string }[]>`
    select status from multiplayer.room_participants where room_id=${room.roomId} and profile_id=${child.subjectId}`
    expect(seat?.status).toBe('left')
    expect((await invitations.status(child, asked.request.id)).request.status).toBe('revoked')
    expect(await invitations.blocked(room.roomId, child.subjectId)).toBe(true)
    // A vigia do lugar a tira mesmo que o aviso à sala se perca.
    expect(await invitations.seatStanding(room.roomId, child.subjectId)).toEqual({
      state: 'removed',
    })
    // Quem hospeda e quem entrou sem pedido ficam isentos da pergunta ao Members.
    expect(await invitations.seatStanding(room.roomId, host.subjectId)).toEqual({ state: 'exempt' })
    // Não reserva de novo, o código antigo não vale e nem com o convite novo ela pede.
    expect(
      await refusalCode(
        rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation }),
      ),
    ).toBe('SPACE_FORBIDDEN')
    expect(await refusalCode(invitations.resolve(invitation.code))).toBe('INVITE_INVALID')
    const fresh = await invitations.issue(host, room.roomId)
    expect(await refusalCode(invitations.request(child, fresh.invitation.code))).toBe(
      'INVITE_INVALID',
    )
    // Outra pessoa da família segue podendo pedir com o convite novo.
    expect((await invitations.request(childOf(host), fresh.invitation.code)).request.status).toBe(
      'pending',
    )
  },
)

dbTest('denunciar: só quem esteve na sala, motivo pronto e limite por pessoa', async () => {
  const { rig, rooms, invitations, host, room } = await setup()
  // Quem nunca esteve na sala recebe o mesmo que uma sala inexistente; motivo fora da lista, não.
  expect(await refusalCode(invitations.report(childOf(host), room.roomId, 'other'))).toBe(
    'INVITE_INVALID',
  )
  expect(await refusalCode(invitations.report(host, room.roomId, 'xingou'))).toBe('RULES_INVALID')
  const { invitation } = await invitations.issue(host, room.roomId)
  const child = childOf(host)
  const asked = await invitations.request(child, invitation.code)
  await invitations.decide(host, room.roomId, asked.request.id, 'approve')
  await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation })
  const simultaneous = await Promise.allSettled(
    ['unsafe-content', 'unexpected-player', 'other', 'other'].map((reason) =>
      invitations.report(child, room.roomId, reason),
    ),
  )
  expect(simultaneous.filter((result) => result.status === 'fulfilled')).toHaveLength(3)
  expect(simultaneous.find((result) => result.status === 'rejected')?.reason.code).toBe(
    'RATE_LIMITED',
  )
  // A janela diária se encerrou, mas as três denúncias continuam abertas.
  await rig.db
    .sql`update multiplayer.reports set created_at=created_at-interval '25 hours' where room_id=${room.roomId}`
  expect(await refusalCode(invitations.report(child, room.roomId, 'other'))).toBe('RATE_LIMITED')
  expect(await invitations.report(host, room.roomId, 'unsafe-content')).toEqual({ reported: true })
  const rows = await rig.db.sql<{ reporter_profile_id: string; status: string }[]>`
    select reporter_profile_id, status from multiplayer.reports where room_id=${room.roomId}`
  expect(rows).toHaveLength(4)
  expect(rows.every((row) => row.status === 'open')).toBe(true)
  // As abertas contam até a equipe fechar, mesmo depois de um dia.
  rig.clock.set(new Date(rig.clock.now().getTime() + 25 * 60 * 60_000).toISOString())
  expect(await refusalCode(invitations.report(child, room.roomId, 'other'))).toBe('RATE_LIMITED')
  await rig.db.sql`
    update multiplayer.reports set status='closed', closed_at=now(), closed_by_account_id=${host.accountId}
    where room_id=${room.roomId} and reporter_profile_id=${child.subjectId}`
  expect(await invitations.report(child, room.roomId, 'other')).toEqual({ reported: true })
})

dbTest('denunciar: dez por dia por pessoa, e pedidos juntos não passam do limite', async () => {
  const { rig, invitations, host, room } = await setup()
  // Nove denúncias já fechadas hoje (de outras salas na vida real; aqui, a mesma).
  for (let index = 0; index < 9; index++)
    await rig.db.sql`
      insert into multiplayer.reports (id, room_id, reporter_profile_id, reason, status, correlation_id,
        created_at, closed_at, closed_by_account_id)
      values (${randomUUID()}, ${room.roomId}, ${host.subjectId}, 'other', 'closed', ${randomUUID()},
        ${rig.clock.now().toISOString()}, ${rig.clock.now().toISOString()}, ${host.accountId})`
  // Cinco pedidos ao mesmo tempo: só um cabe no dia.
  const results = await Promise.allSettled(
    Array.from({ length: 5 }, () => invitations.report(host, room.roomId, 'unsafe-content')),
  )
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
  const [count] = await rig.db.sql<{ n: string }[]>`
    select count(*)::text as n from multiplayer.reports where reporter_profile_id=${host.subjectId}`
  expect(count?.n).toBe('10')
  expect(await refusalCode(invitations.report(host, room.roomId, 'other'))).toBe('RATE_LIMITED')
})

/** Entra na sala por pedido aprovado e fica conectada (como o socket faria). */
async function seated(
  ctx: Awaited<ReturnType<typeof setup>>,
  person: MultiplayerActor,
  code: string,
) {
  const asked = await ctx.invitations.request(person, code)
  await ctx.invitations.decide(ctx.host, ctx.room.roomId, asked.request.id, 'approve')
  await ctx.rooms.reserveSeat(person, { roomId: ctx.room.roomId, generation: ctx.room.generation })
  await ctx.rig.db.sql`
    update multiplayer.room_participants set status='connected', reservation_id=null,
      reservation_until=null where room_id=${ctx.room.roomId} and profile_id=${person.subjectId}`
}

dbTest('MP-19: no empate de chegada, a vez de anfitrião vai ao menor profileId', async () => {
  const ctx = await setup()
  const { rig, invitations, host, room, store } = ctx
  const { invitation } = await invitations.issue(host, room.roomId)
  const one = childOf(host, 'Uma')
  const two = childOf(host, 'Duas')
  await seated(ctx, one, invitation.code)
  await seated(ctx, two, invitation.code)
  // As duas chegaram no mesmo instante: o desempate é o id, nunca a ordem da lista.
  await rig.db.sql`
    update multiplayer.room_participants set joined_at = ${rig.clock.now().toISOString()}
     where room_id = ${room.roomId} and profile_id in (${one.subjectId}, ${two.subjectId})`
  const first = one.subjectId < two.subjectId ? one.subjectId : two.subjectId
  expect(
    await store.transferHost(room.roomId, room.generation, host.subjectId, [
      two.subjectId,
      one.subjectId,
    ]),
  ).toEqual({ kind: 'transferred', profileId: first })
})

dbTest(
  'a vez de anfitrião passa a quem está há mais tempo, sem expulso nem quem já hospeda',
  async () => {
    const ctx = await setup()
    const { rig, invitations, host, room, store, rooms, publications } = ctx
    const { invitation } = await invitations.issue(host, room.roomId)
    const tick = () => rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
    const blocked = childOf(host, 'Bloqueada')
    // Da mesma conta, da equipe, e já hospeda outra sala.
    const hostingId = randomUUID()
    const hosting: MultiplayerActor = {
      subjectId: hostingId,
      accountId: host.accountId,
      role: 'admin',
      delegatedSession: false,
    }
    const plain = childOf(host, 'Segunda')
    await seated(ctx, blocked, invitation.code)
    tick()
    await seated(ctx, hosting, invitation.code)
    tick()
    await seated(ctx, plain, invitation.code)
    const own = publications.register(
      publicationBinding({ accountId: host.accountId, profileId: hostingId }),
    )
    await rooms.create(hosting, {
      origin: publicationRequest(own),
      idempotencyKey: key(),
    })
    // Bloqueada sem a saída gravada (o aviso da expulsão se perdeu): continua "conectada" no banco.
    await rig.db.sql`
      insert into multiplayer.room_blocks (room_id, profile_id, blocked_by_profile_id, created_at)
      values (${room.roomId}, ${blocked.subjectId}, ${host.subjectId}, ${rig.clock.now().toISOString()})`
    const everyone = [blocked.subjectId, hostingId, plain.subjectId]
    // Quem não é o anfitrião atual não troca nada.
    expect(
      await store.transferHost(room.roomId, room.generation, plain.subjectId, everyone),
    ).toEqual({ kind: 'stale' })
    // Só conta quem a sala tem conectado agora: sem a Segunda, ninguém serve.
    expect(
      await store.transferHost(room.roomId, room.generation, host.subjectId, [
        blocked.subjectId,
        hostingId,
      ]),
    ).toEqual({ kind: 'none' })
    expect(
      await store.transferHost(room.roomId, room.generation, host.subjectId, everyone),
    ).toEqual({ kind: 'transferred', profileId: plain.subjectId })
    const second = plain
    const [row] = await rig.db.sql<{ host_profile_id: string }[]>`
    select host_profile_id from multiplayer.rooms where id=${room.roomId}`
    expect(row?.host_profile_id).toBe(second.subjectId)
    // A vaga de anfitrião acompanhou a sala; autor e slot não mudaram.
    const leases = await rig.db.sql<{ host_profile_id: string }[]>`
    select host_profile_id from multiplayer.host_room_leases where room_id=${room.roomId}`
    expect(leases.map((lease) => lease.host_profile_id)).toEqual([second.subjectId])
    const [author] = await rig.db.sql<{ author_profile_id: string }[]>`
    select author_profile_id from multiplayer.rooms where id=${room.roomId}`
    expect(author?.author_profile_id).toBe(host.subjectId)
    // Quem herdou a vez não expulsa o autor.
    expect(await refusalCode(invitations.kick(second, room.roomId, host.subjectId))).toBe(
      'RULES_INVALID',
    )
    // Quem hospeda ainda tem lugar no banco: não passa a vez (a sala confere de novo depois).
    expect(
      await store.transferHost(room.roomId, room.generation, second.subjectId, [hostingId]),
    ).toEqual({ kind: 'stale' })
    // Sem mais ninguém conectado: não troca.
    expect(await store.transferHost(room.roomId, room.generation, second.subjectId, [])).toEqual({
      kind: 'none',
    })
  },
)

dbTest(
  'revisão da 5.3b: quem entrou como outra família nunca recebe a vez de anfitrião',
  async () => {
    const ctx = await setup()
    const { rig, invitations, host, room, store } = ctx
    const { invitation } = await invitations.issue(host, room.roomId)
    const friend = childOf(host, 'Amiga')
    await seated(ctx, friend, invitation.code)
    // O pedido dela foi aprovado pelo responsável de OUTRA família (5.3b).
    await rig.db.sql`
    update multiplayer.admission_requests set guardian_via='guardian',
      guardian_account_id=${randomUUID()}, guardian_decided_at=now()
    where room_id=${room.roomId} and profile_id=${friend.subjectId}`
    expect(
      await store.transferHost(room.roomId, room.generation, host.subjectId, [friend.subjectId]),
    ).toEqual({ kind: 'none' })
  },
)

dbTest('5.4: o convidado gratuito nunca recebe a vez de anfitrião', async () => {
  const ctx = await setup()
  const { rig, invitations, host, room, store } = ctx
  const { invitation } = await invitations.issue(host, room.roomId)
  const visitor = childOf(host, 'Convidada')
  await seated(ctx, visitor, invitation.code)
  // O lugar foi reservado pela sessão de convidado (como a borda a injeta para o convidado).
  await rig.db.sql`
    update multiplayer.room_participants set session_kind='guest', session_id=${randomUUID()},
      session_account_id=${host.accountId}
    where room_id=${room.roomId} and profile_id=${visitor.subjectId}`
  expect(
    await store.transferHost(room.roomId, room.generation, host.subjectId, [visitor.subjectId]),
  ).toEqual({ kind: 'none' })
})

dbTest(
  'sem anfitrião (5.5): a reserva recusa gente nova; quem tem lugar e quem hospedava voltam',
  async () => {
    const ctx = await setup()
    const { rig, invitations, host, room, store, rooms } = ctx
    const { invitation } = await invitations.issue(host, room.roomId)
    const seatedChild = childOf(host, 'Sentada')
    const newcomer = childOf(host, 'Chegando')
    const onlyReserved = childOf(host, 'Reservou')
    await seated(ctx, seatedChild, invitation.code)
    for (const person of [newcomer, onlyReserved]) {
      const asked = await invitations.request(person, invitation.code)
      await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    }
    // Recebeu a reserva antes, mas nunca conectou (nunca entrou no jogo).
    await rooms.reserveSeat(onlyReserved, { roomId: room.roomId, generation: room.generation })
    const hostlessOf = async () => {
      const [row] = await rig.db.sql<{ since: string | null }[]>`
        select hostless_since::text as since from multiplayer.rooms where id=${room.roomId}`
      return row?.since === null || row?.since === undefined ? null : new Date(row.since).getTime()
    }
    const since = rig.clock.now()
    // Só quem hospeda, nesta geração e neste processo, grava o estado.
    expect(
      await store.markHostless(room.roomId, room.generation, seatedChild.subjectId, since),
    ).toBe(false)
    expect(await store.markHostless(room.roomId, room.generation + 1, host.subjectId, since)).toBe(
      false,
    )
    const other = new RoomRuntimeStore({
      db: rig.db.orm,
      clock: rig.clock.now,
      processId: randomUUID(),
    })
    expect(await other.markHostless(room.roomId, room.generation, host.subjectId, since)).toBe(
      false,
    )
    expect(await hostlessOf()).toBeNull()
    expect(await store.markHostless(room.roomId, room.generation, host.subjectId, since)).toBe(true)
    // O banco guarda o valor exato que a sala manda (um começo por episódio).
    const later = new Date(since.getTime() + 5_000)
    expect(await store.markHostless(room.roomId, room.generation, host.subjectId, later)).toBe(true)
    expect(await hostlessOf()).toBe(later.getTime())
    expect(await store.markHostless(room.roomId, room.generation, host.subjectId, since)).toBe(true)
    expect(await hostlessOf()).toBe(since.getTime())
    const seat = (person: MultiplayerActor) =>
      rooms.reserveSeat(person, { roomId: room.roomId, generation: room.generation })
    // Gente nova não recebe reserva, mesmo com o pedido aprovado.
    expect(await refusalCode(seat(newcomer))).toBe('INVITE_INVALID')
    expect(await seatsOf(rig, newcomer.subjectId)).toBe(0)
    // Quem só reservou conta como novo (a sala recusaria a conexão): a reserva não é renovada.
    expect(await refusalCode(seat(onlyReserved))).toBe('INVITE_INVALID')
    // Quem já tem lugar volta (reconexão), e quem hospedava também.
    const back = await seat(seatedChild)
    expect(back.playerSlot).toBeGreaterThan(0)
    const hostBack = await seat(host)
    expect(hostBack.playerSlot).toBeGreaterThan(0)
    // Apagar (quem hospedava voltou): gente nova entra de novo.
    expect(await store.markHostless(room.roomId, room.generation, host.subjectId, null)).toBe(true)
    expect(await hostlessOf()).toBeNull()
    expect(await store.markHostless(room.roomId, room.generation, host.subjectId, since)).toBe(true)
    // Quem hospedava saiu de vez: a vez passa e a troca apaga o estado na mesma transação.
    expect(await store.left(room.roomId, host.subjectId)).toBe(true)
    expect(
      await store.transferHost(room.roomId, room.generation, host.subjectId, [
        seatedChild.subjectId,
      ]),
    ).toEqual({ kind: 'transferred', profileId: seatedChild.subjectId })
    expect(await hostlessOf()).toBeNull()
    // A gravação atrasada em nome de quem hospedava não vale mais.
    expect(await store.markHostless(room.roomId, room.generation, host.subjectId, since)).toBe(
      false,
    )
    expect(await hostlessOf()).toBeNull()
    const entered = await seat(newcomer)
    expect(entered.playerSlot).toBeGreaterThan(0)
    // A sala retomada por outro processo recebe o mesmo começo (o prazo continua).
    expect(
      await store.markHostless(room.roomId, room.generation, seatedChild.subjectId, since),
    ).toBe(true)
    rig.clock.set(new Date(rig.clock.now().getTime() + limits.processLeaseMs + 1_000).toISOString())
    const claim = await other.claimRecovery(room.roomId, room.generation)
    expect(claim.kind).toBe('claimed')
    if (claim.kind !== 'claimed') return
    expect(claim.opened.hostlessSince?.getTime()).toBe(since.getTime())
    expect(claim.opened.hostProfileId).toBe(seatedChild.subjectId)
  },
)

dbTest(
  '5.5: a sala guarda a sessão de cada lugar e a conta dona dela, para a reconferência do lugar',
  async () => {
    const ctx = await setup()
    const { rig, invitations, host, room, rooms } = ctx
    const { invitation } = await invitations.issue(host, room.roomId)
    const base = childOf(host, 'Com sessão')
    const first = { kind: 'study', sessionId: randomUUID(), accountId: base.accountId } as const
    // A outra responsável: a criança entra de novo pelo aparelho dela.
    const coGuardian = randomUUID()
    const second = { kind: 'study', sessionId: randomUUID(), accountId: coGuardian } as const
    const child: MultiplayerActor = { ...base, session: first }
    const asked = await invitations.request(child, invitation.code)
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    const seat = (person: MultiplayerActor) =>
      rooms.reserveSeat(person, { roomId: room.roomId, generation: room.generation })
    const seatSession = async () => {
      const [row] = await rig.db.sql<
        { kind: string | null; id: string | null; account: string | null }[]
      >`select session_kind as kind, session_id::text as id, session_account_id::text as account
          from multiplayer.room_participants
         where room_id=${room.roomId} and profile_id=${child.subjectId}`
      return row
    }
    await seat(child)
    expect(await seatSession()).toEqual({
      kind: 'study',
      id: first.sessionId,
      account: first.accountId,
    })
    // A reconferência do lugar recebe a sessão gravada e a conta dona dela.
    expect(await invitations.seatStanding(room.roomId, child.subjectId)).toMatchObject({
      state: 'participant',
      session: first,
    })
    // Voltou por outra sessão (o aparelho da outra responsável): vale a mais recente, com a conta.
    await seat({ ...child, session: second })
    expect(await seatSession()).toEqual({
      kind: 'study',
      id: second.sessionId,
      account: coGuardian,
    })
    expect(await invitations.seatStanding(room.roomId, child.subjectId)).toMatchObject({
      session: second,
    })
    // Sem sessão própria: a gravação apaga (a reconferência nega, em vez de provar a antiga).
    await seat({ ...child, session: undefined })
    expect(await seatSession()).toEqual({ kind: null, id: null, account: null })
    expect(await invitations.seatStanding(room.roomId, child.subjectId)).toMatchObject({
      session: null,
    })
  },
)

dbTest(
  '5.5c: o aviso alcança as salas da conta e os lugares das pessoas, e só as abertas',
  async () => {
    const ctx = await setup()
    const { rig, invitations, host, room, rooms, store, publications } = ctx
    const { invitation } = await invitations.issue(host, room.roomId)
    // A criança entrou pelo aparelho de outra responsável (a sessão é da conta dela).
    const coGuardian = randomUUID()
    const child: MultiplayerActor = {
      ...childOf(host, 'Avisada'),
      session: { kind: 'study', sessionId: randomUUID(), accountId: coGuardian },
    }
    const asked = await invitations.request(child, invitation.code)
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation })
    // Outra sala aberta, de outra pessoa, sem nada a ver com o aviso: tem de ficar de fora.
    const stranger = teamActor()
    const own = publications.register(
      publicationBinding({ accountId: stranger.accountId, profileId: stranger.subjectId }),
    )
    const other = await rooms.create(stranger, {
      origin: publicationRequest(own),
      idempotencyKey: key(),
    })
    await store.open(other.roomId)
    const reached: string[] = []
    const service = new RevocationService({
      db: rig.db.orm,
      clock: rig.clock.now,
      owner: async () => 'self' as const,
      recheck: async (roomId) => {
        reached.push(roomId)
      },
    })
    const notify = async (accountId: string | null, profileIds: string[]) => {
      reached.length = 0
      const receipt = await service.notify({ accountId, profileIds, reason: 'account_status' })
      return { receipt, reached: [...reached].sort() }
    }
    // A conta autora da sala, e o perfil autor.
    expect(await notify(host.accountId, [])).toEqual({
      receipt: { rooms: 1 },
      reached: [room.roomId],
    })
    expect((await notify(null, [host.subjectId])).reached).toEqual([room.roomId])
    // O perfil de quem tem lugar, e a conta dona da sessão com que ele entrou.
    expect((await notify(null, [child.subjectId])).reached).toEqual([room.roomId])
    expect((await notify(coGuardian, [])).reached).toEqual([room.roomId])
    // Quem não tem nada nas salas não alcança nenhuma; o outro autor só a dele.
    expect(await notify(randomUUID(), [randomUUID()])).toEqual({
      receipt: { rooms: 0 },
      reached: [],
    })
    expect((await notify(stranger.accountId, [])).reached).toEqual([other.roomId])
    // A sala sem dono vivo (voltando em outro nó): não é alcançada ao vivo, mas o prazo
    // guardado vira "agora", e a retomada reconfere ao abrir.
    const recheckOf = async (roomId: string) => {
      const [row] = await rig.db.sql<{ at: string | null }[]>`
        select rights_recheck_at::text as at from multiplayer.rooms where id=${roomId}`
      return row?.at ?? null
    }
    await rig.db.sql`
      update multiplayer.rooms set rights_recheck_at=${new Date(rig.clock.now().getTime() + 3_600_000).toISOString()}
      where id=${room.roomId}`
    const ownerless = new RevocationService({
      db: rig.db.orm,
      clock: rig.clock.now,
      owner: async () => null,
      recheck: async () => {
        throw new Error('sem dono não chama')
      },
    })
    expect(
      await ownerless.notify({
        accountId: host.accountId,
        profileIds: [],
        reason: 'account_status',
      }),
    ).toEqual({ rooms: 0 })
    expect(Date.parse(String(await recheckOf(room.roomId)))).toBe(rig.clock.now().getTime())
    // A sala sem reconferência (a outra, da equipe) não ganha prazo.
    expect(await recheckOf(other.roomId)).toBeNull()
    // Quem saiu da sala não a alcança mais pelo lugar.
    expect(await store.left(room.roomId, child.subjectId)).toBe(true)
    expect((await notify(coGuardian, [child.subjectId])).reached).toEqual([])
    // Sala fechada não é avisada.
    await store.close(room.roomId, room.generation, 'host-closed')
    expect((await notify(host.accountId, [])).reached).toEqual([])
  },
)

/**
 * Run 52898618997 do CI (a sala online do Turtle no WebKit, recibo
 * `docs/qa/multiplayer/TURTLE-WEBKIT-20261231.md`): a operação que começa enquanto a vez de
 * anfitrião passa adiante (`transferHost`) lia o anfitrião sem trava, esperava as travas que a troca
 * segurava e depois procurava a sala no escopo do anfitrião VELHO. A sala sumia do escopo: a posse
 * renovada pela sala (a cada 3 s) dizia "não é mais sua" e a sala acabava (`lease-lost`) com quem
 * ficou nela; a volta e o pedido de entrada eram recusados como se a sala não existisse.
 *
 * Aqui a troca é a de verdade e para no meio de propósito: a trava de quem recebe a vez fica com o
 * teste, então a troca segura a do autor e espera. A operação começa nesse intervalo (lê o
 * anfitrião de antes e espera a trava do autor) e o teste solta a troca.
 */
async function duringHostTransfer<T>(
  ctx: Awaited<ReturnType<typeof setup>>,
  heir: MultiplayerActor,
  operation: () => Promise<T>,
): Promise<T> {
  const { rig, host, room, store } = ctx
  const waiting = async () => {
    const [row] = await rig.db.sql<{ n: string }[]>`
      select count(*)::text as n from pg_locks where locktype = 'advisory' and not granted`
    return Number(row?.n ?? 0)
  }
  // Cada espera fica bem abaixo do `lock_timeout` (1,5 s) das transações de sala.
  const until = async (count: number) => {
    const deadline = performance.now() + 1_000
    while ((await waiting()) < count) {
      if (performance.now() > deadline) throw new Error(`Esperava ${count} travas em espera.`)
      await Bun.sleep(5)
    }
  }
  const locked = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const holder = rig.db.sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${`mp.host:${heir.subjectId}`}, 0))`
    locked.resolve()
    await release.promise
  })
  await locked.promise
  const transfer = store.transferHost(room.roomId, room.generation, host.subjectId, [
    heir.subjectId,
  ])
  try {
    await until(1)
    const started = operation()
    // Sem rejeição solta enquanto a troca não termina; o resultado é conferido abaixo.
    started.catch(() => undefined)
    await until(2)
    release.resolve()
    await holder
    expect(await transfer).toEqual({ kind: 'transferred', profileId: heir.subjectId })
    return await started
  } finally {
    release.resolve()
    await holder
  }
}

dbTest('a posse que a sala renova durante a troca de anfitrião continua com a sala', async () => {
  const ctx = await setup()
  const { rig, invitations, host, room, store } = ctx
  const { invitation } = await invitations.issue(host, room.roomId)
  const heir = childOf(host, 'Herdeira')
  await seated(ctx, heir, invitation.code)
  const [before] = await rig.db.sql<{ lease_until: Date }[]>`
    select lease_until from multiplayer.rooms where id=${room.roomId}`
  rig.clock.set(new Date(rig.clock.now().getTime() + 1_000).toISOString())
  expect(await duringHostTransfer(ctx, heir, () => store.renew(room.roomId, room.generation))).toBe(
    true,
  )
  const [after] = await rig.db.sql<{ lease_until: Date; host_profile_id: string }[]>`
    select lease_until, host_profile_id from multiplayer.rooms where id=${room.roomId}`
  expect(after?.host_profile_id).toBe(heir.subjectId)
  expect(new Date(after!.lease_until).getTime()).toBeGreaterThan(
    new Date(before!.lease_until).getTime(),
  )
})

dbTest('quem já joga volta durante a troca de anfitrião e conserva o lugar', async () => {
  const ctx = await setup()
  const { invitations, host, room, rooms } = ctx
  const { invitation } = await invitations.issue(host, room.roomId)
  const heir = childOf(host, 'Herdeira')
  const player = childOf(host, 'Jogadora')
  await seated(ctx, heir, invitation.code)
  await seated(ctx, player, invitation.code)
  const seat = await duringHostTransfer(ctx, heir, () =>
    rooms.reserveSeat(player, { roomId: room.roomId, generation: room.generation }),
  )
  expect(seat.generation).toBe(room.generation)
})

dbTest('o pedido de entrada feito durante a troca de anfitrião chega à sala', async () => {
  const ctx = await setup()
  const { invitations, host } = ctx
  const { invitation } = await invitations.issue(host, ctx.room.roomId)
  const heir = childOf(host, 'Herdeira')
  await seated(ctx, heir, invitation.code)
  const newcomer = childOf(host, 'Recém-chegada')
  const asked = await duringHostTransfer(ctx, heir, () =>
    invitations.request(newcomer, invitation.code),
  )
  expect(asked.request.status).toBe('pending')
})
