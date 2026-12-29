import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ADMISSION_REQUEST_TTL_MS } from '@sistemazero/core/multiplayer/invitation'
import type { ProfileRevocation } from '@sistemazero/core/multiplayer/profile-revocation'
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
  publicationRequest,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'

// Etapa 5.3b: a criança de OUTRA família pede, o responsável DELA aprova antes de quem hospeda, e o
// vínculo de confiança pula essa espera até ser desfeito. Banco real (opt-in, `MP_TEST_DATABASE_URL`).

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

/** Uma criança de outra conta, na sessão dela de estudante, com o nome REAL no perfil da sessão. */
function otherFamilyChild(guardianAccountId: string = randomUUID()): MultiplayerActor {
  const id = randomUUID()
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
      'x-auth-profile-name': encodeURIComponent('Ana Souza Lima'),
    },
  }
}

/** O adulto na própria sessão regular (quem decide pela criança). */
function adult(accountId: string = randomUUID()): MultiplayerActor {
  return {
    subjectId: accountId,
    accountId,
    role: 'customer',
    delegatedSession: false,
    session: { kind: 'regular', sessionId: randomUUID(), accountId },
  }
}

/** A fonte do apelido público e da guarda, controlada pelo teste. */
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
  const rechecks: ProfileRevocation[] = []
  const invitations = new InvitationService({
    db: rig.db.orm,
    policy: rules,
    clock: rig.clock.now,
    people: directory.source,
    recheck: async (notice) => {
      rechecks.push(notice)
    },
  })
  const host = teamActor()
  directory.nicknames.set(host.subjectId, 'Capitã Faísca')
  const binding = publications.register(
    publicationBinding({ accountId: host.accountId, profileId: host.subjectId }),
  )
  const room = await rooms.create(host, {
    origin: publicationRequest(binding),
    idempotencyKey: key(),
  })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  await store.open(room.roomId)
  const { invitation } = await invitations.issue(host, room.roomId)
  // A criança de outra família, com o apelido público e o responsável dela.
  const guardian = adult()
  const child = otherFamilyChild(guardian.accountId)
  directory.nicknames.set(child.subjectId, 'Raio Azul')
  directory.guardians.add(`${guardian.accountId}:${child.subjectId}`)
  return { rig, rooms, invitations, host, room, invitation, guardian, child, directory, rechecks }
}

dbTest(
  'sem apelido público, a criança de outra família não pede; adulto de outra conta também não',
  async () => {
    const { invitations, invitation, directory, child } = await setup()
    const nameless = otherFamilyChild()
    expect(await reasonOf(invitations.request(nameless, invitation.code))).toEqual([
      'SPACE_FORBIDDEN',
      'public_nickname_required',
    ])
    expect(await reasonOf(invitations.request(adult(), invitation.code))).toEqual([
      'SPACE_FORBIDDEN',
      'other_family_adult',
    ])
    // A fonte do apelido fora do ar: indisponível, nunca "sem apelido" nem liberado.
    directory.state.down = true
    expect(await refusalCode(invitations.request(child, invitation.code))).toBe(
      'SERVICE_UNAVAILABLE',
    )
  },
)

dbTest(
  'outra família sem a aprovação do responsável: quem hospeda não vê, não decide e a criança não entra',
  async () => {
    const { rooms, invitations, host, room, invitation, child } = await setup()
    const asked = await invitations.request(child, invitation.code)
    expect(asked.request).toMatchObject({ status: 'guardian_pending', room: null })
    // Repetir devolve o mesmo pedido, ainda esperando o responsável.
    expect((await invitations.request(child, invitation.code)).request.id).toBe(asked.request.id)
    expect((await invitations.pending(host, room.roomId)).requests).toEqual([])
    // Quem hospeda tentando decidir o pedido que espera o responsável: nada muda.
    expect(
      (await invitations.decide(host, room.roomId, asked.request.id, 'approve')).request.status,
    ).toBe('guardian_pending')
    expect(
      await refusalCode(
        rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation }),
      ),
    ).toBe('SPACE_FORBIDDEN')
    expect((await invitations.status(child, asked.request.id)).request.status).toBe(
      'guardian_pending',
    )
  },
)

dbTest(
  'só o responsável DAQUELA criança vê e decide; o de outra criança recebe o mesmo que nada',
  async () => {
    const { invitations, invitation, child, guardian, directory } = await setup()
    const asked = await invitations.request(child, invitation.code)
    // O responsável de OUTRA criança (responsável de verdade, mas não desta).
    const otherGuardian = adult()
    const otherChild = otherFamilyChild(otherGuardian.accountId)
    directory.guardians.add(`${otherGuardian.accountId}:${otherChild.subjectId}`)
    expect(await refusalCode(invitations.guardianPending(otherGuardian, child.subjectId))).toBe(
      'INVITE_INVALID',
    )
    expect(
      await refusalCode(invitations.guardianDecide(otherGuardian, asked.request.id, 'approve')),
    ).toBe('INVITE_INVALID')
    // A própria criança, ou o perfil dentro da conta, não decide por si.
    expect(await refusalCode(invitations.guardianDecide(child, asked.request.id, 'approve'))).toBe(
      'SPACE_FORBIDDEN',
    )
    // O responsável dela vê o pedido só com o apelido de quem convida.
    const list = await invitations.guardianPending(guardian, child.subjectId)
    expect(list.requests).toEqual([
      {
        id: asked.request.id,
        profileId: child.subjectId,
        hostLabel: 'Capitã Faísca',
        audience: 'kids',
        createdAt: expect.any(String),
        expiresAt: expect.any(String),
      },
    ])
    expect((await invitations.status(child, asked.request.id)).request.status).toBe(
      'guardian_pending',
    )
  },
)

dbTest(
  'aprovado pelo responsável, vai a quem hospeda, que vê só o apelido, e a criança entra',
  async () => {
    const { rooms, invitations, host, room, invitation, child, guardian } = await setup()
    const asked = await invitations.request(child, invitation.code)
    const approved = await invitations.guardianDecide(guardian, asked.request.id, 'approve')
    expect(approved.request).toEqual({ id: asked.request.id, status: 'pending', room: null })
    const pending = await invitations.pending(host, room.roomId)
    expect(pending.requests).toEqual([
      {
        id: asked.request.id,
        label: 'Raio Azul',
        otherFamily: true,
        createdAt: expect.any(String),
      },
    ])
    // Nada do nome real que a sessão da criança trazia.
    expect(JSON.stringify(pending)).not.toContain('Ana')
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    expect(
      await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation }),
    ).toBeTruthy()
  },
)

dbTest('o responsável recusa: o pedido acaba e não chega a quem hospeda', async () => {
  const { invitations, host, room, invitation, child, guardian } = await setup()
  const asked = await invitations.request(child, invitation.code)
  const denied = await invitations.guardianDecide(guardian, asked.request.id, 'deny')
  expect(denied.request.status).toBe('denied')
  expect((await invitations.pending(host, room.roomId)).requests).toEqual([])
  // Decidir de novo não muda o que foi decidido.
  expect(
    (await invitations.guardianDecide(guardian, asked.request.id, 'approve')).request.status,
  ).toBe('denied')
})

dbTest('pedido vencido não é aprovado pelo responsável', async () => {
  const { rig, invitations, invitation, child, guardian } = await setup()
  const asked = await invitations.request(child, invitation.code)
  rig.clock.set(new Date(rig.clock.now().getTime() + ADMISSION_REQUEST_TTL_MS + 1).toISOString())
  expect((await invitations.guardianPending(guardian, child.subjectId)).requests).toEqual([])
  expect(
    (await invitations.guardianDecide(guardian, asked.request.id, 'approve')).request.status,
  ).toBe('expired')
})

dbTest(
  'o vínculo de confiança pula a espera; desfeito, volta a pedir aprovação e o lugar sai',
  async () => {
    const { rooms, invitations, host, room, invitation, child, guardian, rechecks } = await setup()
    const first = await invitations.request(child, invitation.code)
    // O responsável aprova e marca quem hospeda como criança amiga.
    await invitations.guardianDecide(guardian, first.request.id, 'approve', { trust: true })
    const links = await invitations.trustedLinks(guardian, child.subjectId)
    expect(links.links).toEqual([
      {
        id: expect.any(String),
        profileId: child.subjectId,
        friendLabel: 'Capitã Faísca',
        createdAt: expect.any(String),
      },
    ])
    // O vínculo nunca diz quem é a criança amiga, só o apelido.
    expect(JSON.stringify(links)).not.toContain(host.subjectId)
    const linkId = links.links[0]?.id as string
    // Quem hospeda recusa este; o próximo pedido da criança para a mesma pessoa pula a espera.
    await invitations.decide(host, room.roomId, first.request.id, 'deny')
    const second = await invitations.request(child, invitation.code)
    expect(second.request.status).toBe('pending')
    // Desfeito antes de quem hospeda decidir: o pedido volta a esperar o responsável.
    await invitations.untrust(guardian, linkId)
    expect((await invitations.status(child, second.request.id)).request.status).toBe(
      'guardian_pending',
    )
    expect(rechecks).toEqual([
      { accountId: null, profileIds: [child.subjectId], reason: 'guardian_changed' },
    ])
    expect((await invitations.trustedLinks(guardian, child.subjectId)).links).toEqual([])
    // Confiar de novo, entrar pelo vínculo e desfazer com a criança jogando: o lugar sai.
    await invitations.guardianDecide(guardian, second.request.id, 'approve', { trust: true })
    await invitations.decide(host, room.roomId, second.request.id, 'deny')
    const third = await invitations.request(child, invitation.code)
    expect(third.request.status).toBe('pending')
    await invitations.decide(host, room.roomId, third.request.id, 'approve')
    await rooms.reserveSeat(child, { roomId: room.roomId, generation: room.generation })
    expect(await invitations.admitted(room.roomId, child.subjectId)).toBe(true)
    const [again] = (await invitations.trustedLinks(guardian, child.subjectId)).links
    // O responsável de outra criança não desfaz o vínculo de ninguém.
    expect(await refusalCode(invitations.untrust(adult(), again?.id as string))).toBe(
      'INVITE_INVALID',
    )
    await invitations.untrust(guardian, again?.id as string)
    expect(await invitations.admitted(room.roomId, child.subjectId)).toBe(false)
    expect(await invitations.seatStanding(room.roomId, child.subjectId)).toEqual({
      state: 'removed',
    })
    // O pedido aprovado só pelo vínculo desfeito não vale mais: pedir de novo espera o responsável.
    const fourth = await invitations.request(child, invitation.code)
    expect(fourth.request).toMatchObject({ status: 'guardian_pending', room: null })
    expect(fourth.request.id).not.toBe(third.request.id)
  },
)

/**
 * 5.4: o convidado gratuito, como a borda o injeta: o convidado no `sub`, a conta do responsável
 * que o criou, o apelido montado (assinado no token) e a sessão de convidado.
 */
function freeGuest(sponsorAccountId: string, nickname = 'Raposa Roxa 14'): MultiplayerActor {
  const id = randomUUID()
  const sessionId = randomUUID()
  return {
    subjectId: id,
    accountId: sponsorAccountId,
    role: 'customer',
    delegatedSession: true,
    edge: {
      'x-auth-user-id': id,
      'x-auth-account-id': sponsorAccountId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-profile-name': encodeURIComponent(nickname),
      'x-auth-guest-session-id': sessionId,
    },
    session: { kind: 'guest', sessionId, accountId: sponsorAccountId },
  }
}

dbTest(
  '5.4: o convidado pede como criança de outra família; quem hospeda vê o apelido e ele entra',
  async () => {
    const { rooms, invitations, host, room, invitation, guardian, directory } = await setup()
    const guest = freeGuest(guardian.accountId)
    // A guarda do convidado é a da conta que o criou (o Members responde pelo Auth).
    directory.guardians.add(`${guardian.accountId}:${guest.subjectId}`)
    const asked = await invitations.request(guest, invitation.code)
    expect(asked.request).toMatchObject({ status: 'guardian_pending', room: null })
    expect((await invitations.pending(host, room.roomId)).requests).toEqual([])
    const list = await invitations.guardianPending(guardian, guest.subjectId)
    expect(list.requests.map((item) => item.id)).toEqual([asked.request.id])
    await invitations.guardianDecide(guardian, asked.request.id, 'approve')
    const pending = await invitations.pending(host, room.roomId)
    expect(pending.requests).toEqual([
      {
        id: asked.request.id,
        label: 'Raposa Roxa 14',
        otherFamily: true,
        createdAt: expect.any(String),
      },
    ])
    await invitations.decide(host, room.roomId, asked.request.id, 'approve')
    await rooms.reserveSeat(guest, { roomId: room.roomId, generation: room.generation })
    // A reconferência do lugar pergunta pelo convidado, com a sessão de convidado guardada.
    expect(await invitations.seatStanding(room.roomId, guest.subjectId)).toEqual({
      state: 'participant',
      participant: { accountId: guardian.accountId, profileId: guest.subjectId, audience: 'guest' },
      session: {
        kind: 'guest',
        sessionId: guest.session?.sessionId as string,
        accountId: guardian.accountId,
      },
    })
  },
)

dbTest(
  '5.4: convidado do responsável da própria sala também espera; apelido fora da forma não pede',
  async () => {
    const { invitations, host, invitation, directory } = await setup()
    // O responsável que criou o convidado é a própria conta de quem abriu a sala.
    const own = freeGuest(host.accountId)
    directory.guardians.add(`${host.accountId}:${own.subjectId}`)
    expect((await invitations.request(own, invitation.code)).request.status).toBe(
      'guardian_pending',
    )
    // Rótulo livre (nunca deveria vir da borda): o pedido não nasce.
    expect(
      await reasonOf(invitations.request(freeGuest(randomUUID(), 'Ana Souza'), invitation.code)),
    ).toEqual(['SPACE_FORBIDDEN', 'public_nickname_required'])
    // Responsável de outra conta não vê nem decide pelo convidado alheio.
    const stranger = adult()
    expect(await refusalCode(invitations.guardianPending(stranger, own.subjectId))).toBe(
      'INVITE_INVALID',
    )
  },
)

dbTest(
  'MP-15 (Passo 2): gerar outro convite derruba o pedido do convidado, esperando o responsável ou quem hospeda',
  async () => {
    const { invitations, host, room, invitation, guardian, directory } = await setup()
    const waitingGuardian = freeGuest(guardian.accountId, 'Raposa Roxa 21')
    const waitingHost = freeGuest(guardian.accountId, 'Panda Azul 22')
    for (const guest of [waitingGuardian, waitingHost])
      directory.guardians.add(`${guardian.accountId}:${guest.subjectId}`)
    const first = await invitations.request(waitingGuardian, invitation.code)
    const second = await invitations.request(waitingHost, invitation.code)
    await invitations.guardianDecide(guardian, second.request.id, 'approve')
    expect((await invitations.pending(host, room.roomId)).requests.map((r) => r.id)).toEqual([
      second.request.id,
    ])
    // O convite girou: nenhum dos dois pedidos é mais aprovável, por ninguém.
    await invitations.issue(host, room.roomId)
    for (const [guest, asked] of [
      [waitingGuardian, first],
      [waitingHost, second],
    ] as const)
      expect((await invitations.status(guest, asked.request.id)).request.status).toBe('revoked')
    expect((await invitations.pending(host, room.roomId)).requests).toEqual([])
    expect(
      (await invitations.decide(host, room.roomId, second.request.id, 'approve')).request.status,
    ).toBe('revoked')
    expect(
      (await invitations.guardianPending(guardian, waitingGuardian.subjectId)).requests,
    ).toEqual([])
    // O código antigo também não serve para o convidado pedir de novo.
    expect(await refusalCode(invitations.request(waitingGuardian, invitation.code))).toBe(
      'INVITE_INVALID',
    )
  },
)

async function reasonOf(promise: Promise<unknown>): Promise<[string, string | undefined]> {
  try {
    await promise
  } catch (error) {
    const refusal = error as { code: string; reason?: string }
    return [refusal.code, refusal.reason]
  }
  throw new Error('esperava recusa')
}
