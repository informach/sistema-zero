import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ADMISSION_REQUEST_TTL_MS } from '@sistemazero/core/multiplayer/invitation'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import { type PlayPeople, PlayPeopleUnavailable } from '../../src/domain/ports/play-people.port'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  RegisteredPublications,
  refusalCode,
  roomService,
} from '../helpers/room-service'

// MP-45: a criança cancela o próprio pedido, e quem tem lugar vê os lugares da sala (nomes só para
// a família da sala; apelidos para quem é de fora). Banco real (opt-in, `MP_TEST_DATABASE_URL`).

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

/** Quem abre a sala: a equipe (a regra da construção), com o nome na sessão. */
function hostActor(): MultiplayerActor {
  const id = randomUUID()
  return {
    subjectId: id,
    accountId: id,
    role: 'admin',
    delegatedSession: false,
    edge: {
      'x-auth-user-id': id,
      'x-auth-account-id': id,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      'x-auth-profile-name': encodeURIComponent('Marina Costa'),
    },
  }
}

/** Uma criança na sessão de estudante, da conta dada, com o nome REAL no perfil. */
function child(accountId: string, name: string): MultiplayerActor {
  const id = randomUUID()
  return {
    subjectId: id,
    accountId,
    role: 'customer',
    delegatedSession: true,
    edge: {
      'x-auth-user-id': id,
      'x-auth-account-id': accountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      'x-auth-profile-name': encodeURIComponent(name),
    },
  }
}

function adult(accountId: string = randomUUID()): MultiplayerActor {
  return {
    subjectId: accountId,
    accountId,
    role: 'customer',
    delegatedSession: false,
    session: { kind: 'regular', sessionId: randomUUID(), accountId },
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

async function setup() {
  const rig = await createMultiplayerRig()
  rigs.push(rig)
  const rules = policy()
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const rooms = roomService(rig, { publications, policy: rules, processId })
  const directory = people()
  const invitations = new InvitationService({
    db: rig.db.orm,
    policy: rules,
    clock: rig.clock.now,
    people: directory.source,
  })
  const host = hostActor()
  directory.nicknames.set(host.subjectId, 'Tigre Azul 12')
  const binding = publications.register(
    publicationBinding({ accountId: host.accountId, profileId: host.subjectId }),
  )
  const room = await rooms.create(host, {
    origin: { kind: 'publication', publicationId: binding.publicationId },
    idempotencyKey: key(),
  })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  await store.open(room.roomId)
  const { invitation } = await invitations.issue(host, room.roomId)
  return { rig, rooms, invitations, host, room, invitation, directory }
}

dbTest('a criança cancela o próprio pedido que espera, e só o dela', async () => {
  const { rig, rooms, invitations, host, room, invitation } = await setup()
  const sibling = child(host.accountId, 'Leo')
  const asked = await invitations.request(sibling, invitation.code)
  expect(asked.request.status).toBe('pending')
  // Outra pessoa (até quem hospeda) não cancela o pedido de ninguém: o mesmo que nada existir.
  expect(await refusalCode(invitations.cancel(host, asked.request.id))).toBe('INVITE_INVALID')
  expect(
    await refusalCode(invitations.cancel(child(host.accountId, 'Bia'), asked.request.id)),
  ).toBe('INVITE_INVALID')
  expect(await refusalCode(invitations.cancel(sibling, randomUUID()))).toBe('INVITE_INVALID')
  expect(await refusalCode(invitations.cancel(sibling, 'nao-e-uuid'))).toBe('INVITE_INVALID')
  const cancelled = await invitations.cancel(sibling, asked.request.id)
  expect(cancelled.request).toMatchObject({ status: 'cancelled', room: null })
  // Quem hospeda não vê mais o pedido e não consegue aprovar o cancelado.
  expect((await invitations.pending(host, room.roomId)).requests).toEqual([])
  expect(
    (await invitations.decide(host, room.roomId, asked.request.id, 'approve')).request.status,
  ).toBe('cancelled')
  expect(
    await refusalCode(
      rooms.reserveSeat(sibling, { roomId: room.roomId, generation: room.generation }),
    ),
  ).toBe('SPACE_FORBIDDEN')
  // Cancelar de novo é a mesma resposta; pedir de novo é um pedido novo.
  expect((await invitations.cancel(sibling, asked.request.id)).request.status).toBe('cancelled')
  const again = await invitations.request(sibling, invitation.code)
  expect(again.request.id).not.toBe(asked.request.id)
  expect(again.request.status).toBe('pending')
  const rows = await rig.db.sql<{ status: string }[]>`
    select status from multiplayer.admission_requests where id=${asked.request.id}`
  expect(rows[0]?.status).toBe('cancelled')
})

dbTest('cancelar não desfaz o que já foi decidido nem o pedido vencido', async () => {
  const { rig, invitations, host, room, invitation } = await setup()
  const sibling = child(host.accountId, 'Leo')
  const asked = await invitations.request(sibling, invitation.code)
  await invitations.decide(host, room.roomId, asked.request.id, 'approve')
  expect((await invitations.cancel(sibling, asked.request.id)).request).toMatchObject({
    status: 'approved',
    room: { roomId: room.roomId },
  })
  const late = child(host.accountId, 'Bia')
  const waiting = await invitations.request(late, invitation.code)
  rig.clock.set(new Date(rig.clock.now().getTime() + ADMISSION_REQUEST_TTL_MS + 1).toISOString())
  expect((await invitations.cancel(late, waiting.request.id)).request.status).toBe('expired')
})

dbTest('o pedido de outra família também se cancela enquanto espera o responsável', async () => {
  const { invitations, invitation, directory } = await setup()
  const guardian = adult()
  const outsider = child(guardian.accountId, 'Ana Souza Lima')
  directory.nicknames.set(outsider.subjectId, 'Coruja Verde 7')
  directory.guardians.add(`${guardian.accountId}:${outsider.subjectId}`)
  const asked = await invitations.request(outsider, invitation.code)
  expect(asked.request.status).toBe('guardian_pending')
  expect((await invitations.cancel(outsider, asked.request.id)).request.status).toBe('cancelled')
  // O responsável não acha mais o pedido para decidir.
  expect((await invitations.guardianPending(guardian, outsider.subjectId)).requests).toEqual([])
})

dbTest('os lugares: a família vê nomes, quem é de fora vê apelidos, e sem lugar nada', async () => {
  const { rooms, invitations, host, room, invitation, directory } = await setup()
  // Quem hospeda entra no próprio lugar.
  await rooms.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
  // Uma criança da família da sala.
  const sibling = child(host.accountId, 'Leo')
  directory.nicknames.set(sibling.subjectId, 'Raposa Roxa 3')
  const own = await invitations.request(sibling, invitation.code)
  await invitations.decide(host, room.roomId, own.request.id, 'approve')
  await rooms.reserveSeat(sibling, { roomId: room.roomId, generation: room.generation })
  // Uma criança de outra família, com a aprovação do responsável dela e de quem hospeda.
  const guardian = adult()
  const outsider = child(guardian.accountId, 'Ana Souza Lima')
  directory.nicknames.set(outsider.subjectId, 'Coruja Verde 7')
  directory.guardians.add(`${guardian.accountId}:${outsider.subjectId}`)
  const asked = await invitations.request(outsider, invitation.code)
  await invitations.guardianDecide(guardian, asked.request.id, 'approve', {})
  await invitations.decide(host, room.roomId, asked.request.id, 'approve')
  await rooms.reserveSeat(outsider, { roomId: room.roomId, generation: room.generation })

  // A família da sala: o nome de quem abriu e de quem é da família, o apelido de quem é de fora.
  const seenBySibling = await invitations.roster(sibling, room.roomId)
  expect(seenBySibling.players.map((p) => [p.label, p.host, p.you])).toEqual([
    ['Marina Costa', true, false],
    [null, false, true],
    ['Coruja Verde 7', false, false],
  ])
  // De fora: só apelidos públicos. O nome real de ninguém da família da sala aparece.
  const seenByOutsider = await invitations.roster(outsider, room.roomId)
  expect(seenByOutsider.players.map((p) => [p.label, p.host, p.you])).toEqual([
    ['Tigre Azul 12', true, false],
    ['Raposa Roxa 3', false, false],
    [null, false, true],
  ])
  const text = JSON.stringify(seenByOutsider)
  for (const secret of ['Marina', 'Leo', 'Ana Souza', host.subjectId, sibling.subjectId])
    expect(text.includes(secret)).toBe(false)
  // Quem não tem lugar (ou pediu e não entrou) recebe o mesmo que uma sala que não existe.
  expect(await refusalCode(invitations.roster(adult(), room.roomId))).toBe('INVITE_INVALID')
  expect(await refusalCode(invitations.roster(child(host.accountId, 'Bia'), room.roomId))).toBe(
    'INVITE_INVALID',
  )
  expect(await refusalCode(invitations.roster(sibling, randomUUID()))).toBe('INVITE_INVALID')
  // Sem a fonte dos apelidos, quem é de fora recebe "indisponível", nunca o nome real.
  directory.state.down = true
  expect(await refusalCode(invitations.roster(outsider, room.roomId))).toBe('SERVICE_UNAVAILABLE')
})
