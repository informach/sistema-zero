import { describe, expect, test } from 'bun:test'
import { multiplayerErrorView } from '@sistemazero/core/multiplayer'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/hosting-decision'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import { RoomRightsService } from '../../src/application/rooms/room-rights.service'
import type { OpenedRoom } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import type { HostingDecision } from '../../src/domain/ports/hosting-policy.port'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import {
  HostOrTeamSeats,
  MembersHostingPolicy,
} from '../../src/infrastructure/policy/members-hosting.policy'
import { actorFromGateway } from '../../src/interfaces/http/identity'

const ACCOUNT = '22222222-2222-4222-a222-222222222222'
const PROFILE = '33333333-3333-4333-a333-333333333333'
const OTHER = '44444444-4444-4444-a444-444444444444'
const TOKEN = 'k'.repeat(40)
/** A sessão de estudo que a sala guardou (5.5). */
const STUDY = {
  kind: 'study',
  sessionId: '66666666-6666-4666-a666-666666666666',
  accountId: '22222222-2222-4222-a222-222222222222',
} as const
const NOW = new Date('2027-01-10T00:00:00.000Z')
const saved: RoomOrigin = {
  kind: 'saved-project',
  projectId: 'projeto-1',
  revision: 3,
  sourceHash: 'a'.repeat(64),
  accountId: ACCOUNT,
  profileId: PROFILE,
  audience: 'kids',
}
/** MP-45: o jogo de OUTRO autor publicado no Mural (o vínculo é do autor). */
const AUTHOR_ACCOUNT = '55555555-5555-4555-a555-555555555555'
const othersPublication: RoomOrigin = {
  kind: 'publication',
  binding: {
    publicationId: OTHER,
    revision: 'b'.repeat(64),
    accountId: AUTHOR_ACCOUNT,
    profileId: OTHER,
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  },
}
const child: MultiplayerActor = actorFromGateway(
  new Headers({
    'x-auth-user-id': PROFILE,
    'x-auth-account-id': ACCOUNT,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'student',
    // Cabeçalho que não é de identidade não viaja.
    'x-request-id': 'r-1',
  }),
)

function policyWith(answer: (body: unknown) => Response | Promise<Response>) {
  const seen: { url: string; init: RequestInit; body: unknown }[] = []
  const unavailable: string[] = []
  const policy = new MembersHostingPolicy({
    membersUrl: new URL('http://members.internal:3003'),
    token: TOKEN,
    seats: new HostOrTeamSeats(new ConstructionTeamPolicy()),
    fetch: (async (url: URL, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      seen.push({ url: String(url), init, body })
      return answer(body)
    }) as typeof fetch,
    onUnavailable: (name) => unavailable.push(name),
  })
  return { policy, seen, unavailable }
}
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })

describe('abertura pela regra do editor', () => {
  test('pergunta ao Members com o token próprio e a identidade da borda, e guarda o prazo', async () => {
    const { policy, seen } = policyWith(() =>
      json({
        allowed: true,
        accessEnd: '2027-02-01T00:00:00.000Z',
        recheckAt: '2027-01-10T01:00:00.000Z',
        policyVersion: 2,
        rightsEpoch: 0,
      }),
    )
    const decision = await policy.authorizeRoom({
      actor: child,
      origin: saved,
      language: 'javascript',
      now: NOW,
    })
    expect(decision).toEqual({
      allowed: true,
      policyVersion: 2,
      rightsEpoch: 0,
      accessEnd: new Date('2027-02-01T00:00:00.000Z'),
      recheckAt: new Date('2027-01-10T01:00:00.000Z'),
    })
    expect(seen).toHaveLength(1)
    expect(seen[0]?.url).toBe(`http://members.internal:3003${HOSTING_DECISIONS_PATH}`)
    expect((seen[0]?.init.headers as Record<string, string>)[HOSTING_DECISIONS_TOKEN_HEADER]).toBe(
      TOKEN,
    )
    expect(seen[0]?.init.redirect).toBe('error')
    expect(seen[0]?.body).toEqual({
      purpose: 'host',
      author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
      language: 'javascript',
      edge: {
        'x-auth-user-id': PROFILE,
        'x-auth-account-id': ACCOUNT,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
      },
    })
  })

  test('recusa sem perguntar: projeto salvo de outro perfil e ator sem borda', async () => {
    const { policy, seen } = policyWith(() => json({ allowed: true }))
    const ask = (actor: MultiplayerActor, origin: RoomOrigin) =>
      policy.authorizeRoom({ actor, origin, language: 'javascript', now: NOW })
    expect(await ask({ ...child, subjectId: OTHER }, saved)).toEqual({
      allowed: false,
      reason: 'HOSTING_UNAVAILABLE',
    })
    const { edge: _edge, ...withoutEdge } = child
    expect(await ask(withoutEdge, saved)).toMatchObject({ allowed: false })
    const { edge: _edgeToo, ...othersWithoutEdge } = child
    expect(await ask(othersWithoutEdge, othersPublication)).toMatchObject({ allowed: false })
    // A equipe não abre a sala do jogo de outra pessoa por esta regra (a prévia é da conta dela).
    expect(await ask({ ...child, role: 'admin' }, othersPublication)).toEqual({
      allowed: false,
      reason: 'HOSTING_UNAVAILABLE',
    })
    expect(seen).toEqual([])
  })

  test('MP-45: a sala do jogo de outro autor pergunta o direito de hospedar de QUEM ABRE', async () => {
    const { policy, seen } = policyWith(() =>
      json({ allowed: true, policyVersion: 2, rightsEpoch: 0, accessEnd: null, recheckAt: null }),
    )
    expect(
      await policy.authorizeRoom({
        actor: child,
        origin: othersPublication,
        language: 'python',
        extensions: ['multiplayer'],
        now: NOW,
      }),
    ).toMatchObject({ allowed: true })
    expect(seen).toHaveLength(1)
    // Nunca pelo autor do post: a regra do editor, as chaves e o tempo do dia são de quem abre.
    expect(seen[0]?.body).toMatchObject({
      purpose: 'host',
      author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
      language: 'python',
      extensions: ['multiplayer'],
    })
    expect((seen[0]?.body as { edge: Record<string, string> }).edge['x-auth-user-id']).toBe(PROFILE)
  })

  test('MP-45: o lugar de quem abriu reconfere pelo direito dele, sem borda', async () => {
    const { policy, seen } = policyWith(() => json({ allowed: false, reason: 'guardian' }))
    expect(
      await policy.authorizeContinuation({
        origin: othersPublication,
        language: 'javascript',
        now: NOW,
        opener: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
      }),
    ).toEqual({ allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' })
    expect(seen[0]?.body).toMatchObject({
      purpose: 'host',
      author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
      edge: null,
    })
  })

  test('MP-27: a sala da publicação do próprio autor pergunta a regra do editor pelo autor do post', async () => {
    const { policy, seen } = policyWith(() =>
      json({
        allowed: true,
        policyVersion: 2,
        rightsEpoch: 1,
        accessEnd: null,
        recheckAt: null,
      }),
    )
    const publication: RoomOrigin = {
      kind: 'publication',
      binding: {
        publicationId: OTHER,
        revision: 'b'.repeat(64),
        accountId: ACCOUNT,
        profileId: PROFILE,
        audience: 'kids',
        ownershipVersion: 1,
        space: { kind: 'public', id: null },
      },
    }
    await policy.authorizeRoom({
      actor: child,
      origin: publication,
      language: 'javascript',
      now: NOW,
    })
    await policy.authorizeContinuation({ origin: publication, language: 'javascript', now: NOW })
    expect(seen).toHaveLength(2)
    expect(seen[0]?.body).toMatchObject({
      purpose: 'host',
      author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
    })
    expect(seen[1]?.body).toMatchObject({
      purpose: 'host',
      author: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
      edge: null,
    })
  })

  test('prova da staging (25/12/2026): manda as extensões do projeto e a recusa vira EXTENSION_LOCKED', async () => {
    const { policy, seen } = policyWith(() => json({ allowed: false, reason: 'extension_locked' }))
    expect(
      await policy.authorizeRoom({
        actor: child,
        origin: saved,
        language: 'javascript',
        extensions: ['game-2d', 'multiplayer'],
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'EXTENSION_LOCKED' })
    expect(seen[0]?.body).toMatchObject({
      purpose: 'host',
      extensions: ['game-2d', 'multiplayer'],
    })
    // A frase da criança é a do editor ("ainda vai ganhar"), na linguagem do Kids.
    expect(multiplayerErrorView('EXTENSION_LOCKED', 'child')).toEqual({
      code: 'EXTENSION_LOCKED',
      httpStatus: 403,
      message:
        'Este jogo usa ferramentas que você ainda vai ganhar nas aventuras. Ele continua guardado e vai abrir quando você ganhar essas ferramentas.',
    })
  })

  test('negado pelo Members não abre; Members fora ou resposta estranha é indisponível', async () => {
    const cases: [() => Response | Promise<Response>, HostingDecision][] = [
      [
        () => json({ allowed: false, reason: 'editor_rights' }),
        { allowed: false, reason: 'HOSTING_UNAVAILABLE' },
      ],
      [() => json({ erro: 'x' }, 500), { allowed: false, reason: 'SERVICE_UNAVAILABLE' }],
      [() => json({ allowed: true }), { allowed: false, reason: 'SERVICE_UNAVAILABLE' }],
      [
        () => new Response('não é json', { status: 200 }),
        { allowed: false, reason: 'SERVICE_UNAVAILABLE' },
      ],
      [
        () => Promise.reject(new TypeError('rede')),
        { allowed: false, reason: 'SERVICE_UNAVAILABLE' },
      ],
    ]
    for (const [answer, expected] of cases) {
      const { policy } = policyWith(answer)
      expect(
        await policy.authorizeRoom({ actor: child, origin: saved, language: 'python', now: NOW }),
      ).toEqual(expected)
    }
  })

  test('a reconferência da sala pergunta pelo autor, sem borda e sem sessão (5.5: a condição dele)', async () => {
    const { policy, seen } = policyWith(() =>
      json({ allowed: true, accessEnd: null, recheckAt: null, policyVersion: 2, rightsEpoch: 0 }),
    )
    expect(
      await policy.authorizeContinuation({ origin: saved, language: 'javascript', now: NOW }),
    ).toMatchObject({ allowed: true, accessEnd: null })
    expect(seen[0]?.body).toMatchObject({ edge: null, author: { profileId: PROFILE } })
    expect(seen[0]?.body).not.toHaveProperty('session')
  })
})

describe('lugares na 5.1', () => {
  test('o anfitrião autorizado e a equipe entram; outra pessoa não', async () => {
    const seats = new HostOrTeamSeats(new ConstructionTeamPolicy())
    const room = { roomId: OTHER, origin: saved, hostProfileId: PROFILE }
    expect(
      await seats.authorizeSeat({ actor: child, room, admitted: false, now: NOW }),
    ).toMatchObject({
      allowed: true,
    })
    expect(
      await seats.authorizeSeat({
        actor: { subjectId: OTHER, accountId: OTHER, role: 'customer', delegatedSession: false },
        room,
        admitted: false,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    expect(
      await seats.authorizeSeat({
        actor: { subjectId: OTHER, accountId: OTHER, role: 'admin', delegatedSession: false },
        room,
        admitted: false,
        now: NOW,
      }),
    ).toMatchObject({ allowed: true })
    // MP-45: quem abriu a sala do jogo de outro autor entra como o autor entraria.
    expect(
      await seats.authorizeSeat({
        actor: child,
        room: {
          roomId: OTHER,
          origin: othersPublication,
          hostProfileId: OTHER,
          opener: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
        },
        admitted: false,
        now: NOW,
      }),
    ).toMatchObject({ allowed: true })
    expect(
      await seats.authorizeSeat({
        actor: child,
        room: { roomId: OTHER, origin: othersPublication, hostProfileId: PROFILE, opener: null },
        admitted: false,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    // Quem herdou a vez de anfitrião (5.3c) não entra sem pergunta: só o autor tem passe livre.
    expect(
      await seats.authorizeSeat({
        actor: { subjectId: OTHER, accountId: OTHER, role: 'customer', delegatedSession: false },
        room: { ...room, hostProfileId: OTHER },
        admitted: false,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
  })
})

describe('reconferência de sala aberta', () => {
  const opened = {
    roomId: OTHER,
    generation: 2,
    origin: saved,
    manifest: { engine: { language: 'javascript' } },
    accessEnd: new Date('2027-01-10T00:00:30.000Z'),
  } as unknown as OpenedRoom

  function service(decision: HostingDecision | Error, stored: boolean | Error = true) {
    const writes: unknown[] = []
    const rights = new RoomRightsService({
      policy: {
        async authorizeContinuation(input) {
          expect(input.language).toBe('javascript')
          if (decision instanceof Error) throw decision
          return decision
        },
        async authorizeParticipationContinuation() {
          throw new Error('a reconferência da sala não pergunta por lugar')
        },
      },
      store: {
        async extendAccess(roomId, generation, value) {
          writes.push({ roomId, generation, value })
          if (stored instanceof Error) throw stored
          return stored
        },
      },
      clock: () => NOW,
    })
    return { rights, writes }
  }
  const HOUR_LATER = new Date(NOW.getTime() + 3_600_000)
  const allowed = (accessEnd: Date | null): HostingDecision => ({
    allowed: true,
    policyVersion: 2,
    rightsEpoch: 0,
    accessEnd,
    recheckAt: HOUR_LATER,
  })

  test('MP-24: a renovação não pode mudar o tipo da sala', async () => {
    const preview = { ...opened, teamPreview: true as const }
    const decision = allowed(HOUR_LATER)
    if (!decision.allowed) throw new Error('esperava decisão positiva')
    const team = { ...decision, policyVersion: 3 }
    expect((await service(decision).rights.recheck(preview)).kind).toBe('denied')
    expect((await service(team).rights.recheck(opened)).kind).toBe('denied')
    expect((await service(team).rights.recheck(preview)).kind).toBe('allowed')
  })

  test('renovado: guarda o prazo novo no banco antes de seguir', async () => {
    const next = new Date('2027-02-10T00:00:00.000Z')
    const { rights, writes } = service(allowed(next))
    expect(await rights.recheck(opened)).toEqual({
      kind: 'allowed',
      accessEnd: next,
      recheckAt: HOUR_LATER,
    })
    expect(writes).toEqual([
      {
        roomId: OTHER,
        generation: 2,
        value: {
          allowed: true,
          policyVersion: 2,
          rightsEpoch: 0,
          accessEnd: next,
          recheckAt: HOUR_LATER,
        },
      },
    ])
  })

  test('negado ou "permitido" já vencido encerram; nada é gravado', async () => {
    for (const decision of [
      { allowed: false, reason: 'HOSTING_UNAVAILABLE' } as const,
      allowed(NOW),
    ]) {
      const { rights, writes } = service(decision)
      expect(await rights.recheck(opened)).toEqual({ kind: 'denied', reason: 'access-ended' })
      expect(writes).toEqual([])
    }
  })

  test('Members fora, exceção ou banco sem a sala: indisponível, nunca permitido', async () => {
    const cases = [
      service({ allowed: false, reason: 'SERVICE_UNAVAILABLE' }),
      service(new Error('rede')),
      service(allowed(null), false),
      service(allowed(null), new Error('banco')),
    ]
    for (const { rights } of cases)
      expect(await rights.recheck(opened)).toEqual({ kind: 'unavailable' })
  })
})

/** O projeto de outra pessoa (a sala em que a criança participa). */
const othersProject: RoomOrigin = { ...saved, accountId: OTHER, profileId: OTHER }

describe('participar (5.3a)', () => {
  const room = { roomId: OTHER, origin: othersProject, hostProfileId: OTHER }

  test('quem tem o pedido aprovado entra pela decisão de participar, com a sessão da borda', async () => {
    const { policy, seen } = policyWith(() =>
      json({ allowed: true, accessEnd: null, recheckAt: null, policyVersion: 2, rightsEpoch: 0 }),
    )
    expect(
      await policy.authorizeSeat({ actor: child, room, admitted: true, now: NOW }),
    ).toMatchObject({ allowed: true })
    expect(seen[0]?.body).toEqual({
      purpose: 'participate',
      participant: { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' },
      edge: child.edge,
    })
  })

  test('a transferência de anfitrião não libera a reconexão sem a permissão dos pais', async () => {
    const { policy, seen } = policyWith(() =>
      json({ allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }),
    )
    expect(
      await policy.authorizeSeat({
        actor: child,
        room: { ...room, hostProfileId: PROFILE },
        admitted: true,
        now: NOW,
      }),
    ).toMatchObject({ allowed: false })
    expect(seen[0]?.body).toMatchObject({ purpose: 'participate' })
  })

  test('sem pedido aprovado, a criança de fora não entra (nem pergunta ao Members)', async () => {
    const { policy, seen } = policyWith(() => json({ allowed: true }))
    expect(await policy.authorizeSeat({ actor: child, room, admitted: false, now: NOW })).toEqual({
      allowed: false,
      reason: 'SPACE_FORBIDDEN',
    })
    expect(seen).toEqual([])
  })

  test('a chave dos pais e o limite do dia viram os códigos certos', async () => {
    const cases: [string, Extract<HostingDecision, { allowed: false }>['reason']][] = [
      ['guardian', 'PARENT_PERMISSION_REQUIRED'],
      ['daily_limit', 'ACCESS_ENDED'],
      ['session', 'SPACE_FORBIDDEN'],
    ]
    for (const [reason, code] of cases) {
      const { policy } = policyWith(() => json({ allowed: false, reason }))
      expect(await policy.authorizeParticipation({ actor: child, now: NOW })).toEqual({
        allowed: false,
        reason: code,
      })
    }
    // Ator sem a identidade da borda: nunca participa.
    const { policy, seen } = policyWith(() => json({ allowed: true }))
    const { edge: _edge, ...bare } = child
    expect(await policy.authorizeParticipation({ actor: bare, now: NOW })).toMatchObject({
      allowed: false,
    })
    expect(seen).toEqual([])
  })
})

describe('reconferência por lugar (5.3c)', () => {
  const opened = {
    roomId: OTHER,
    generation: 1,
    authorProfileId: OTHER,
    hostProfileId: OTHER,
    origin: othersProject,
    manifest: { engine: { language: 'javascript' } },
    accessEnd: null,
    recheckAt: null,
  } as unknown as OpenedRoom
  const participant = { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' as const }

  type Standing =
    | { state: 'removed' }
    | { state: 'exempt' }
    | { state: 'participant'; participant: typeof participant; session: typeof STUDY | null }
  function seats(
    decision: HostingDecision | Error,
    who: Standing | Error = { state: 'participant', participant, session: STUDY },
  ) {
    return new RoomRightsService({
      policy: {
        async authorizeContinuation() {
          throw new Error('não é desta prova')
        },
        async authorizeParticipationContinuation(input) {
          expect(input.participant).toEqual(participant)
          // A sessão com que a pessoa reservou o lugar vai junto (5.5).
          expect(input.session).toEqual(STUDY)
          if (decision instanceof Error) throw decision
          return decision
        },
      },
      store: {
        async extendAccess() {
          throw new Error('o lugar não grava o prazo da sala')
        },
      },
      participants: {
        async seatStanding(roomId, profileId) {
          expect([roomId, profileId]).toEqual([OTHER, PROFILE])
          if (who instanceof Error) throw who
          return who
        },
      },
      clock: () => NOW,
    })
  }
  const later = new Date(NOW.getTime() + 300_000)

  test('quem entrou por pedido é reconferido pela conta e público do pedido', async () => {
    expect(
      await seats({
        allowed: true,
        policyVersion: 2,
        rightsEpoch: 0,
        accessEnd: later,
        recheckAt: later,
      }).recheckSeat(opened, PROFILE),
    ).toEqual({ kind: 'allowed', accessEnd: later, recheckAt: later })
  })

  test('quem herdou a vez de anfitrião (5.3c) segue reconferido; o autor não', async () => {
    const inherited = { ...opened, hostProfileId: PROFILE } as OpenedRoom
    expect(
      await seats({ allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }).recheckSeat(
        inherited,
        PROFILE,
      ),
    ).toEqual({ kind: 'denied', code: 'PARENT_PERMISSION_REQUIRED' })
    const authored = { ...opened, authorProfileId: PROFILE } as OpenedRoom
    expect(await seats(new Error('não pergunta')).recheckSeat(authored, PROFILE)).toEqual({
      kind: 'exempt',
    })
  })

  test('MP-45: quem abriu a sala do jogo de outro autor é reconferido pelo direito de hospedar dele', async () => {
    const opener = { accountId: ACCOUNT, profileId: PROFILE, audience: 'kids' as const }
    const asked: unknown[] = []
    const rights = new RoomRightsService({
      policy: {
        async authorizeContinuation(input) {
          asked.push(input)
          return { allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }
        },
        async authorizeParticipationContinuation() {
          throw new Error('quem abriu não é reconferido como participante')
        },
      },
      store: {
        async extendAccess() {
          throw new Error('o lugar não grava o prazo da sala')
        },
      },
      participants: {
        async seatStanding() {
          return { state: 'exempt' }
        },
      },
      clock: () => NOW,
    })
    const room = { ...opened, origin: othersPublication, hostProfileId: PROFILE, opener }
    expect(await rights.recheckSeat(room as OpenedRoom, PROFILE)).toEqual({
      kind: 'denied',
      code: 'PARENT_PERMISSION_REQUIRED',
    })
    expect(asked).toEqual([{ origin: othersPublication, language: 'javascript', now: NOW, opener }])
  })

  test('sem pedido aprovado (anfitrião, equipe) o lugar fica fora da reconferência', async () => {
    expect(
      await seats(new Error('não pergunta'), { state: 'exempt' }).recheckSeat(opened, PROFILE),
    ).toEqual({ kind: 'exempt' })
  })

  test('quem foi expulso sai pela vigia, mesmo que o aviso da expulsão não tenha chegado', async () => {
    expect(
      await seats(new Error('não pergunta'), { state: 'removed' }).recheckSeat(opened, PROFILE),
    ).toEqual({ kind: 'denied', code: 'SPACE_FORBIDDEN' })
  })

  test('a chave dos pais desligada tira a pessoa com o código; prazo vencido também', async () => {
    expect(
      await seats({ allowed: false, reason: 'PARENT_PERMISSION_REQUIRED' }).recheckSeat(
        opened,
        PROFILE,
      ),
    ).toEqual({ kind: 'denied', code: 'PARENT_PERMISSION_REQUIRED' })
    expect(
      await seats({
        allowed: true,
        policyVersion: 2,
        rightsEpoch: 0,
        accessEnd: NOW,
        recheckAt: null,
      }).recheckSeat(opened, PROFILE),
    ).toEqual({ kind: 'denied', code: 'ACCESS_ENDED' })
  })

  test('Members fora, exceção ou banco fora: indisponível, nunca permitido', async () => {
    for (const service of [
      seats({ allowed: false, reason: 'SERVICE_UNAVAILABLE' }),
      seats(new Error('rede')),
      seats(new Error('não pergunta'), new Error('banco')),
    ])
      expect(await service.recheckSeat(opened, PROFILE)).toEqual({ kind: 'unavailable' })
  })

  test('a pergunta ao Members vai sem borda, pelo participante do pedido e com a sessão do lugar', async () => {
    const { policy, seen } = policyWith(() =>
      json({ allowed: true, accessEnd: null, recheckAt: null, policyVersion: 2, rightsEpoch: 0 }),
    )
    await policy.authorizeParticipationContinuation({ participant, session: STUDY, now: NOW })
    expect(seen[0]?.body).toEqual({
      purpose: 'participate',
      participant,
      edge: null,
      session: STUDY,
    })
  })
})

describe('convidado gratuito (5.4)', () => {
  const GUEST = '77777777-7777-4777-a777-777777777777'
  const SESSION = '88888888-8888-4888-a888-888888888888'
  const guest = actorFromGateway(
    new Headers({
      'x-auth-user-id': GUEST,
      'x-auth-account-id': ACCOUNT,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-profile-name': 'Raposa Roxa 14',
      'x-auth-guest-session-id': SESSION,
    }),
  )

  test('a borda identifica o convidado pela sessão de convidado, da conta do responsável', () => {
    expect(guest).toMatchObject({
      subjectId: GUEST,
      accountId: ACCOUNT,
      delegatedSession: true,
      session: { kind: 'guest', sessionId: SESSION, accountId: ACCOUNT },
    })
    expect(guest.edge?.['x-auth-guest-session-id']).toBe(SESSION)
    // Misturado com o contexto Kids ou sem a conta, não vira sessão.
    const mixed: Record<string, string>[] = [
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-account-id': '' },
    ]
    for (const extra of mixed)
      expect(
        actorFromGateway(
          new Headers({
            'x-auth-user-id': GUEST,
            'x-auth-account-id': ACCOUNT,
            'x-auth-user-role': 'customer',
            'x-auth-user-status': 'active',
            'x-auth-guest-session-id': SESSION,
            ...extra,
          }),
        ).session,
      ).toBeUndefined()
  })

  test('o convidado não abre sala: recusa sem perguntar ao Members (nem a da construção)', async () => {
    const { policy, seen } = policyWith(() => {
      throw new Error('não deveria perguntar')
    })
    const own: RoomOrigin = { ...saved, accountId: ACCOUNT, profileId: GUEST }
    expect(
      await policy.authorizeRoom({ actor: guest, origin: own, language: 'javascript', now: NOW }),
    ).toEqual({ allowed: false, reason: 'HOSTING_UNAVAILABLE' })
    expect(seen).toEqual([])
    expect(
      (
        await new ConstructionTeamPolicy().authorizeRoom({
          actor: { ...guest, role: 'admin' },
          origin: own,
          now: NOW,
        })
      ).allowed,
    ).toBe(false)
  })

  test('participar pergunta como convidado, com a borda dele', async () => {
    const { policy, seen } = policyWith(() =>
      json({
        allowed: true,
        accessEnd: '2027-01-10T00:15:00.000Z',
        recheckAt: '2027-01-10T00:05:00.000Z',
        policyVersion: 2,
        rightsEpoch: 0,
      }),
    )
    expect((await policy.authorizeParticipation({ actor: guest, now: NOW })).allowed).toBe(true)
    expect(seen[0]?.body).toMatchObject({
      purpose: 'participate',
      participant: { accountId: ACCOUNT, profileId: GUEST, audience: 'guest' },
      edge: { 'x-auth-guest-session-id': SESSION },
    })
  })

  test('convidado apagado: a reconferência do lugar é negada e a pessoa sai', async () => {
    const { policy, seen } = policyWith(() => json({ allowed: false, reason: 'session' }))
    expect(
      await policy.authorizeParticipationContinuation({
        participant: { accountId: ACCOUNT, profileId: GUEST, audience: 'guest' },
        session: { kind: 'guest', sessionId: SESSION, accountId: ACCOUNT },
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    expect(seen[0]?.body).toMatchObject({
      edge: null,
      session: { kind: 'guest', sessionId: SESSION, accountId: ACCOUNT },
    })
  })
})
