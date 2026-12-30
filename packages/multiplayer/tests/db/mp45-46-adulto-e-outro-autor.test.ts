import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { and, eq, isNotNull } from 'drizzle-orm'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import type { PlayPeople } from '../../src/domain/ports/play-people.port'
import { authorRoomSlots, rooms } from '../../src/infrastructure/persistence/drizzle/schema'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { HostOrTeamSeats } from '../../src/infrastructure/policy/members-hosting.policy'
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

// MP-45 e MP-46 (28/12/2026), banco real (opt-in, `MP_TEST_DATABASE_URL`):
// - a sala do jogo de OUTRO autor: o autor fica no vínculo e numa das três salas dele; quem abriu
//   fica guardado (conta e perfil, nunca do corpo), imutável; a família da sala é a de quem abriu;
//   quem tem lugar vê o crédito do autor (o apelido público dele);
// - o adulto de outra família entra pelo convite com o primeiro nome, esperando quem abriu a sala:
//   na sala de criança, só o responsável de alguém que já tem lugar aprovado nela.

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

/**
 * A regra de hospedagem do teste: o Members (de mentira) deixa abrir; os lugares são os da regra
 * real (`HostOrTeamSeats`: o autor, quem abriu o jogo de outro autor e a equipe entram sem pedido).
 */
function policy(): HostingPolicy {
  const team = new ConstructionTeamPolicy()
  const seats = new HostOrTeamSeats(team)
  return {
    authorizeRoom: async () => allowed,
    authorizeContinuation: () => team.authorizeContinuation(),
    authorizeParticipation: async () => allowed,
    authorizeParticipationContinuation: () => team.authorizeParticipationContinuation(),
    authorizeSeat: async (input) =>
      input.admitted && input.actor.subjectId !== input.room.hostProfileId
        ? allowed
        : seats.authorizeSeat(input),
  }
}

/**
 * O adulto na própria sessão regular, com o nome de exibição que a borda injeta: o da conta
 * (`x-auth-user-name`, que vira `accountName`); a sessão regular não tem `x-auth-profile-name`.
 */
function adult(
  name: string | null = 'Marta Souza Lima',
  accountId = randomUUID(),
): MultiplayerActor {
  return {
    subjectId: accountId,
    accountId,
    role: 'customer',
    delegatedSession: false,
    session: { kind: 'regular', sessionId: randomUUID(), accountId },
    edge: {
      'x-auth-user-id': accountId,
      'x-auth-account-id': accountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
    },
    ...(name ? { accountName: encodeURIComponent(name) } : {}),
  }
}

function child(accountId: string): MultiplayerActor {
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
      'x-auth-profile-name': encodeURIComponent('Theo Lima'),
    },
  }
}

function people() {
  const nicknames = new Map<string, string | null>()
  const guardians = new Set<string>()
  const source: PlayPeople = {
    async publicNicknames(ids) {
      return new Map(ids.map((id) => [id, nicknames.get(id) ?? null]))
    },
    async isGuardian({ accountId, profileId }) {
      return guardians.has(`${accountId}:${profileId}`)
    },
  }
  return { source, nicknames, guardians }
}

async function setup(
  options: { audience?: 'kids' | 'adult'; otherAuthor?: boolean; teamOpens?: boolean } = {},
) {
  const rig = await createMultiplayerRig()
  rigs.push(rig)
  const rules = policy()
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const service = roomService(rig, { publications, policy: rules, processId })
  const directory = people()
  const invitations = new InvitationService({
    db: rig.db.orm,
    policy: rules,
    clock: rig.clock.now,
    people: directory.source,
  })
  // A sala do jogo de outro autor aberta por uma criança de outra conta (não a equipe).
  const host = options.otherAuthor && !options.teamOpens ? child(randomUUID()) : teamActor()
  const audience = options.audience ?? 'kids'
  const author = { accountId: randomUUID(), profileId: randomUUID() }
  const binding = publications.register(
    publicationBinding({
      audience,
      ...(options.otherAuthor || options.teamOpens
        ? author
        : { accountId: host.accountId, profileId: host.subjectId }),
    }),
  )
  directory.nicknames.set(host.subjectId, 'Capitã Faísca')
  directory.nicknames.set(author.profileId, 'Bia Inventora')
  const room = await service.create(host, {
    origin: publicationRequest({ publicationId: binding.publicationId, audience }),
    idempotencyKey: key(),
  })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  await store.open(room.roomId)
  const { invitation } = await invitations.issue(host, room.roomId)
  await service.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
  return { rig, service, invitations, host, room, invitation, directory, author, binding }
}

async function reasonOf(promise: Promise<unknown>): Promise<[string, string | undefined]> {
  try {
    await promise
  } catch (error) {
    const refusal = error as { code: string; reason?: string }
    return [refusal.code, refusal.reason]
  }
  throw new Error('esperava recusa')
}

dbTest(
  'MP-45: a sala do jogo de outro autor guarda o autor no vínculo e numa das três salas dele, e quem abriu',
  async () => {
    const { rig, host, room, author } = await setup({ otherAuthor: true })
    const [row] = await rig.db.orm.select().from(rooms).where(eq(rooms.id, room.roomId))
    expect(row?.authorProfileId).toBe(author.profileId)
    expect(row?.authorAccountId).toBe(author.accountId)
    expect(row?.hostProfileId).toBe(host.subjectId)
    expect(row?.openerProfileId).toBe(host.subjectId)
    expect(row?.openerAccountId).toBe(host.accountId)
    // A cota é a do autor (três salas somadas entre os jogos dele), não a de quem abriu.
    const slots = await rig.db.orm
      .select()
      .from(authorRoomSlots)
      .where(
        and(eq(authorRoomSlots.profileId, author.profileId), isNotNull(authorRoomSlots.roomId)),
      )
    expect(slots.map((slot) => slot.roomId)).toEqual([room.roomId])
    // Quem abriu não pode ser trocado depois (o vínculo da sala é imutável).
    let blocked = false
    try {
      await rig.db.orm
        .update(rooms)
        .set({ openerProfileId: randomUUID() })
        .where(eq(rooms.id, room.roomId))
    } catch {
      blocked = true
    }
    expect(blocked).toBe(true)
  },
)

dbTest(
  'MP-45: a equipe abrindo o jogo de alguém (a prévia da staging) segue como antes, sem "quem abriu"',
  async () => {
    const { rig, room, author } = await setup({ teamOpens: true })
    const [row] = await rig.db.orm.select().from(rooms).where(eq(rooms.id, room.roomId))
    expect(row?.authorProfileId).toBe(author.profileId)
    expect(row?.openerProfileId).toBeNull()
  },
)

dbTest('MP-45: o próprio autor abrindo não guarda "quem abriu"', async () => {
  const { rig, room } = await setup()
  const [row] = await rig.db.orm.select().from(rooms).where(eq(rooms.id, room.roomId))
  expect(row?.openerProfileId).toBeNull()
  expect(row?.openerAccountId).toBeNull()
})

dbTest(
  'MP-45: quem tem lugar na sala do jogo de outro autor vê o crédito (o apelido público do autor)',
  async () => {
    const { service, invitations, host, room } = await setup({ otherAuthor: true })
    const seen = await invitations.roster(host, room.roomId)
    expect(seen.credit).toBe('Bia Inventora')
    // Na sala que o próprio autor abriu, nenhum crédito à parte.
    const own = await setup()
    expect((await own.invitations.roster(own.host, own.room.roomId)).credit).toBeUndefined()
    expect(service).toBeTruthy()
  },
)

dbTest(
  'MP-45: a família da sala do jogo de outro autor é a de quem abriu, não a do autor',
  async () => {
    const { invitations, host, invitation, directory, author } = await setup({ otherAuthor: true })
    // A criança da conta de quem abriu pede como família (sem esperar responsável).
    const ofOpener = child(host.accountId)
    expect((await invitations.request(ofOpener, invitation.code)).request.status).toBe('pending')
    // A criança da conta do autor é de outra família nesta sala: espera o responsável dela.
    const ofAuthor = child(author.accountId)
    directory.nicknames.set(ofAuthor.subjectId, 'Lua Clara')
    expect((await invitations.request(ofAuthor, invitation.code)).request.status).toBe(
      'guardian_pending',
    )
  },
)

dbTest(
  'MP-46: na sala de criança, o responsável de quem já tem lugar pede com o primeiro nome e espera quem abriu',
  async () => {
    const { service, invitations, host, room, invitation, directory } = await setup()
    // A criança de outra família já entrou (aprovada pelo responsável dela e por quem abriu).
    const guardian = adult('Marta Souza Lima')
    const kid = child(guardian.accountId)
    directory.nicknames.set(kid.subjectId, 'Raio Azul')
    directory.guardians.add(`${guardian.accountId}:${kid.subjectId}`)
    const kidAsked = await invitations.request(kid, invitation.code)
    await invitations.guardianDecide(guardian, kidAsked.request.id, 'approve')
    await invitations.decide(host, room.roomId, kidAsked.request.id, 'approve')
    await service.reserveSeat(kid, { roomId: room.roomId, generation: room.generation })

    // Um adulto sem vínculo com ninguém da sala: o mesmo "adulto de outra família" de antes.
    expect(await reasonOf(invitations.request(adult('Carlos Mendes'), invitation.code))).toEqual([
      'SPACE_FORBIDDEN',
      'other_family_adult',
    ])
    // O responsável, mas pelo perfil dentro da conta ou pelo suporte: não pede.
    expect(
      await reasonOf(invitations.request({ ...guardian, delegatedSession: true }, invitation.code)),
    ).toEqual(['SPACE_FORBIDDEN', 'other_family_adult'])

    // O responsável da criança, na própria sessão: o pedido espera quem abriu (não o responsável).
    const asked = await invitations.request(guardian, invitation.code)
    expect(asked.request).toMatchObject({ status: 'pending', room: null })
    const pending = await invitations.pending(host, room.roomId)
    expect(pending.requests).toEqual([
      { id: asked.request.id, label: 'Marta', otherFamily: true, createdAt: expect.any(String) },
    ])
    // Só o primeiro nome: nada do sobrenome.
    expect(JSON.stringify(pending)).not.toContain('Souza')
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    expect(
      await service.reserveSeat(guardian, { roomId: room.roomId, generation: room.generation }),
    ).toBeTruthy()
    // A criança vê o adulto com o primeiro nome na lista dos lugares.
    const roster = await invitations.roster(kid, room.roomId)
    expect(roster.players.some((player) => player.label === 'Marta')).toBe(true)
  },
)

dbTest('MP-46: o adulto sem nome não pede (a tela pede para completar o nome)', async () => {
  const { service, invitations, host, room, invitation, directory } = await setup()
  const guardian = adult(null)
  const kid = child(guardian.accountId)
  directory.nicknames.set(kid.subjectId, 'Raio Azul')
  directory.guardians.add(`${guardian.accountId}:${kid.subjectId}`)
  const kidAsked = await invitations.request(kid, invitation.code)
  await invitations.guardianDecide(guardian, kidAsked.request.id, 'approve')
  await invitations.decide(host, room.roomId, kidAsked.request.id, 'approve')
  await service.reserveSeat(kid, { roomId: room.roomId, generation: room.generation })
  expect(await reasonOf(invitations.request(guardian, invitation.code))).toEqual([
    'SPACE_FORBIDDEN',
    'public_nickname_required',
  ])
})

dbTest(
  'MP-45: na sala de adulto, o adulto de outra família pede e quem abriu decide; a sala cheia recusa o lugar',
  async () => {
    const { service, invitations, host, room, invitation } = await setup({ audience: 'adult' })
    const guests = [adult('Ana Paula'), adult('Bruno Reis'), adult('Clara Dias'), adult('Davi Luz')]
    for (const guest of guests) {
      const asked = await invitations.request(guest, invitation.code)
      expect(asked.request.status).toBe('pending')
      await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    }
    for (const guest of guests.slice(0, 3))
      await service.reserveSeat(guest, { roomId: room.roomId, generation: room.generation })
    // Quatro lugares ocupados (quem abriu e três): o quarto aprovado ouve que a sala está cheia,
    // sem lugar preso.
    expect(
      await refusalCode(
        service.reserveSeat(guests[3] as MultiplayerActor, {
          roomId: room.roomId,
          generation: room.generation,
        }),
      ),
    ).toBe('PLAYER_LIMIT')
  },
)
