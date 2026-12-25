import { describe, expect, test } from 'bun:test'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import {
  SCHOOL_ROOM_STANDING_PATH,
  SCHOOL_ROOMS_TOKEN_HEADER,
  type SchoolRoomStanding,
} from '@sistemazero/core/multiplayer/school-rooms'
import { RoomRightsService } from '../../src/application/rooms/room-rights.service'
import type { OpenedRoom } from '../../src/application/rooms/room-runtime.store'
import { type MultiplayerActor, seatSessionOf } from '../../src/domain/actor'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import {
  type SchoolPlay,
  SchoolPlayUnavailable,
  type SchoolStandingProof,
} from '../../src/domain/ports/school-play.port'
import { InstitutionsSchoolPlay } from '../../src/infrastructure/policy/institutions-school-play'
import {
  SCHOOL_PROOF_TTL_MS,
  SCHOOL_RECHECK_INTERVAL_MS,
  SchoolHostingPolicy,
} from '../../src/infrastructure/policy/school-hosting.policy'
import { actorFromGateway } from '../../src/interfaces/http/identity'

const SCHOOL = '11111111-1111-4111-a111-111111111111'
const OTHER_SCHOOL = '12121212-1212-4212-a212-121212121212'
const CLASS_A = '22222222-2222-4222-a222-222222222222'
const CLASS_B = '23232323-2323-4323-a323-232323232323'
const BRUNO = '33333333-3333-4333-a333-333333333333'
const JULIA = '44444444-4444-4444-a444-444444444444'
const SESSION = '55555555-5555-4555-a555-555555555555'
const ACCOUNT = '66666666-6666-4666-a666-666666666666'
const NOW = new Date('2026-12-23T13:00:00.000Z')
const TOKEN = 't'.repeat(40)

const schoolActor = (profileId: string, institutionId = SCHOOL): MultiplayerActor =>
  actorFromGateway(
    new Headers({
      'x-auth-user-id': profileId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
      'x-auth-kids-session-id': SESSION,
      'x-auth-kids-institution-id': institutionId,
    }),
  )
const familyChild = actorFromGateway(
  new Headers({
    'x-auth-user-id': JULIA,
    'x-auth-account-id': ACCOUNT,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'student',
    'x-auth-kids-session-id': SESSION,
  }),
)
const origin = (profileId: string): RoomOrigin => ({
  kind: 'saved-project',
  projectId: 'jogo-1',
  revision: 1,
  sourceHash: 'a'.repeat(64),
  accountId: profileId,
  profileId,
  audience: 'kids',
})
/** O rascunho do bloco do Estúdio da aula (Multiplayer na escola). */
const draftOrigin = (profileId: string, institutionId = SCHOOL, classId = CLASS_A): RoomOrigin => ({
  kind: 'school-lesson-draft',
  institutionId,
  classId,
  lessonId: '88888888-8888-4888-a888-888888888888',
  blockId: '99999999-9999-4999-a999-999999999999',
  revision: 3,
  sourceHash: 'c'.repeat(64),
  profileId,
})
const classRoom = (classId = CLASS_A, institutionId = SCHOOL) => ({
  roomId: '77777777-7777-4777-a777-777777777777',
  origin: origin(BRUNO),
  hostProfileId: BRUNO,
  school: { institutionId, classId },
})

const allowed = (
  classId = CLASS_A,
  endsInMs = 3 * 3_600_000,
): Extract<SchoolRoomStanding, { allowed: true }> => ({
  allowed: true,
  classId,
  className: '5º A',
  label: 'Júlia M.',
  sessionEndsAt: new Date(NOW.getTime() + endsInMs).toISOString(),
})

function playWith(answer: SchoolRoomStanding | Error) {
  const asked: unknown[] = []
  const play: SchoolPlay = {
    async standing(request) {
      asked.push(request)
      if (answer instanceof Error) throw answer
      return answer
    },
  }
  return { play, asked }
}

/** A regra da família que nunca pode ser perguntada pelo aluno da escola. */
function familyPolicy(): HostingPolicy & { calls: string[] } {
  const calls: string[] = []
  const yes: HostingDecision = {
    allowed: true,
    policyVersion: 1,
    rightsEpoch: 0,
    accessEnd: null,
    recheckAt: null,
  }
  return {
    calls,
    async authorizeRoom() {
      calls.push('room')
      return yes
    },
    async authorizeContinuation() {
      calls.push('continuation')
      return yes
    },
    async authorizeSeat() {
      calls.push('seat')
      return yes
    },
    async authorizeParticipation() {
      calls.push('participation')
      return yes
    },
    async authorizeParticipationContinuation() {
      calls.push('participation-continuation')
      return yes
    },
  }
}

describe('a identidade do aluno da escola (sessão do crachá)', () => {
  test('a escola vem da claim e a sessão vai para o lugar', () => {
    const actor = schoolActor(BRUNO)
    expect(actor.school).toEqual({ institutionId: SCHOOL, sessionId: SESSION })
    expect(actor.session).toBeUndefined()
    expect(actor.delegatedSession).toBe(true)
    expect(seatSessionOf(actor)).toEqual({ kind: 'school', sessionId: SESSION, accountId: BRUNO })
  })

  test('sem a escola, sem a sessão ou com conta junto não vira aluno da escola', () => {
    const base = {
      'x-auth-user-id': BRUNO,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
    }
    expect(
      actorFromGateway(new Headers({ ...base, 'x-auth-kids-session-id': SESSION })).school,
    ).toBeUndefined()
    expect(
      actorFromGateway(new Headers({ ...base, 'x-auth-kids-institution-id': SCHOOL })).school,
    ).toBeUndefined()
    expect(
      actorFromGateway(
        new Headers({
          ...base,
          'x-auth-kids-session-id': SESSION,
          'x-auth-kids-institution-id': SCHOOL,
          'x-auth-account-id': ACCOUNT,
        }),
      ).school,
    ).toBeUndefined()
    // A sessão de estudo da família não é a da escola.
    expect(familyChild.school).toBeUndefined()
  })
})

describe('a regra de entrada na sala da turma', () => {
  test('colega da mesma turma, com o pedido aprovado, entra até o fim do tempo do tablet', async () => {
    const { play, asked } = playWith(allowed(CLASS_A, 10 * 60_000))
    const policy = new SchoolHostingPolicy({ base: familyPolicy(), school: play })
    const decision = await policy.authorizeSeat({
      actor: schoolActor(JULIA),
      room: classRoom(),
      admitted: true,
      now: NOW,
    })
    expect(decision.allowed).toBe(true)
    if (!decision.allowed) return
    // O tempo do tablet (10 min) vem antes do teto da prova (15 min).
    expect(decision.accessEnd?.toISOString()).toBe(
      new Date(NOW.getTime() + 10 * 60_000).toISOString(),
    )
    expect(decision.recheckAt?.toISOString()).toBe(
      new Date(NOW.getTime() + SCHOOL_RECHECK_INTERVAL_MS).toISOString(),
    )
    expect(asked).toEqual([{ institutionId: SCHOOL, profileId: JULIA, sessionId: SESSION }])
  })

  test('o prazo do lugar nunca passa do teto da prova', async () => {
    const { play } = playWith(allowed(CLASS_A, 4 * 3_600_000))
    const policy = new SchoolHostingPolicy({ base: familyPolicy(), school: play })
    const decision = await policy.authorizeSeat({
      actor: schoolActor(JULIA),
      room: classRoom(),
      admitted: true,
      now: NOW,
    })
    expect(decision.allowed && decision.accessEnd?.getTime()).toBe(
      NOW.getTime() + SCHOOL_PROOF_TTL_MS,
    )
  })

  test('aluno de OUTRA turma é recusado, mesmo com o pedido aprovado', async () => {
    const { play } = playWith(allowed(CLASS_B))
    const policy = new SchoolHostingPolicy({ base: familyPolicy(), school: play })
    expect(
      await policy.authorizeSeat({
        actor: schoolActor(JULIA),
        room: classRoom(CLASS_A),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
  })

  test('aluno de OUTRA escola é recusado (a escola é a da claim, não a da sala)', async () => {
    const { play } = playWith(allowed(CLASS_A))
    const policy = new SchoolHostingPolicy({ base: familyPolicy(), school: play })
    expect(
      await policy.authorizeSeat({
        actor: schoolActor(JULIA, OTHER_SCHOOL),
        room: classRoom(CLASS_A, SCHOOL),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
  })

  test('sem o pedido aprovado, só o autor entra', async () => {
    const { play } = playWith(allowed(CLASS_A))
    const policy = new SchoolHostingPolicy({ base: familyPolicy(), school: play })
    expect(
      await policy.authorizeSeat({
        actor: schoolActor(JULIA),
        room: classRoom(),
        admitted: false,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    expect(
      (
        await policy.authorizeSeat({
          actor: schoolActor(BRUNO),
          room: classRoom(),
          admitted: false,
          now: NOW,
        })
      ).allowed,
    ).toBe(true)
  })

  test('combinado desligado recusa entrar; a sessão encerrada acaba o tempo', async () => {
    const off = new SchoolHostingPolicy({
      base: familyPolicy(),
      school: playWith({ allowed: false, reason: 'switched_off' }).play,
    })
    expect(
      await off.authorizeSeat({
        actor: schoolActor(JULIA),
        room: classRoom(),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    const ended = new SchoolHostingPolicy({
      base: familyPolicy(),
      school: playWith({ allowed: false, reason: 'session_ended' }).play,
    })
    expect(
      await ended.authorizeSeat({
        actor: schoolActor(JULIA),
        room: classRoom(),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'ACCESS_ENDED' })
  })

  test('ninguém de fora da escola entra na sala da turma, e o Members nem é perguntado', async () => {
    const base = familyPolicy()
    const policy = new SchoolHostingPolicy({ base, school: playWith(allowed()).play })
    expect(
      await policy.authorizeSeat({
        actor: familyChild,
        room: classRoom(),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    expect(base.calls).toEqual([])
  })

  test('o aluno da escola nunca entra na sala da família', async () => {
    const base = familyPolicy()
    const policy = new SchoolHostingPolicy({ base, school: playWith(allowed()).play })
    expect(
      await policy.authorizeSeat({
        actor: schoolActor(JULIA),
        room: { ...classRoom(), school: null },
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    expect(await policy.authorizeParticipation({ actor: schoolActor(JULIA), now: NOW })).toEqual({
      allowed: false,
      reason: 'SPACE_FORBIDDEN',
    })
    expect(base.calls).toEqual([])
  })

  test('a família segue pela regra dela', async () => {
    const base = familyPolicy()
    const policy = new SchoolHostingPolicy({ base })
    await policy.authorizeSeat({
      actor: familyChild,
      room: { ...classRoom(), school: null },
      admitted: true,
      now: NOW,
    })
    await policy.authorizeParticipation({ actor: familyChild, now: NOW })
    expect(base.calls).toEqual(['seat', 'participation'])
  })

  test('serviço das escolas fora ou sem configuração: indisponível, nunca liberado', async () => {
    const down = new SchoolHostingPolicy({
      base: familyPolicy(),
      school: playWith(new SchoolPlayUnavailable('status-503')).play,
    })
    expect(
      await down.authorizeSeat({
        actor: schoolActor(JULIA),
        room: classRoom(),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SERVICE_UNAVAILABLE' })
    const none = new SchoolHostingPolicy({ base: familyPolicy() })
    expect(
      await none.authorizeSeat({
        actor: schoolActor(JULIA),
        room: classRoom(),
        admitted: true,
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SERVICE_UNAVAILABLE' })
  })

  test('o crachá não abre sala com o projeto de casa nem com rascunho de outro aluno ou escola', async () => {
    const base = familyPolicy()
    const policy = new SchoolHostingPolicy({ base, school: playWith(allowed()).play })
    for (const [actor, roomOrigin] of [
      // O projeto salvo na conta (de casa) nunca vira sala da escola.
      [schoolActor(BRUNO), origin(BRUNO)],
      // O rascunho de outro aluno, ou de outra escola, também não.
      [schoolActor(BRUNO), draftOrigin(JULIA)],
      [schoolActor(BRUNO), draftOrigin(BRUNO, OTHER_SCHOOL)],
    ] as const)
      expect(
        await policy.authorizeRoom({
          actor,
          origin: roomOrigin,
          language: 'javascript',
          now: NOW,
        }),
      ).toEqual({ allowed: false, reason: 'HOSTING_UNAVAILABLE' })
    // O rascunho da aula nunca abre a sala da família (nem pergunta à regra da família).
    expect(
      await policy.authorizeRoom({
        actor: familyChild,
        origin: draftOrigin(JULIA),
        language: 'javascript',
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'HOSTING_UNAVAILABLE' })
    expect(base.calls).toEqual([])
  })

  test('abrir com o próprio rascunho exige a turma de agora: combinado, matrícula e sessão', async () => {
    for (const [answer, reason] of [
      [{ allowed: false, reason: 'switched_off' }, 'SPACE_FORBIDDEN'],
      [{ allowed: false, reason: 'not_enrolled' }, 'SPACE_FORBIDDEN'],
      [{ allowed: false, reason: 'session_ended' }, 'ACCESS_ENDED'],
      [allowed(CLASS_A, -1), 'ACCESS_ENDED'],
      [new SchoolPlayUnavailable('down'), 'SERVICE_UNAVAILABLE'],
    ] as const) {
      const policy = new SchoolHostingPolicy({
        base: familyPolicy(),
        school: playWith(answer).play,
      })
      expect(
        await policy.authorizeRoom({
          actor: schoolActor(BRUNO),
          origin: draftOrigin(BRUNO),
          language: 'javascript',
          now: NOW,
        }),
      ).toEqual({ allowed: false, reason })
    }
    // A cópia de outra turma (o aluno mudou de turma depois de copiar): a sala não nasce.
    const moved = new SchoolHostingPolicy({
      base: familyPolicy(),
      school: playWith(allowed()).play,
    })
    expect(
      await moved.authorizeRoom({
        actor: schoolActor(BRUNO),
        origin: draftOrigin(BRUNO, SCHOOL, CLASS_B),
        language: 'javascript',
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
    const none = new SchoolHostingPolicy({ base: familyPolicy() })
    expect(
      await none.authorizeRoom({
        actor: schoolActor(BRUNO),
        origin: draftOrigin(BRUNO),
        language: 'javascript',
        now: NOW,
      }),
    ).toEqual({ allowed: false, reason: 'SERVICE_UNAVAILABLE' })
  })

  test('com o próprio rascunho e a turma de agora, a sala nasce com a turma e o apelido', async () => {
    const base = familyPolicy()
    const { play, asked } = playWith({ ...allowed(CLASS_A), label: 'Bruno T.' })
    const policy = new SchoolHostingPolicy({ base, school: play })
    const decision = await policy.authorizeRoom({
      actor: schoolActor(BRUNO),
      origin: draftOrigin(BRUNO),
      language: 'python',
      now: NOW,
    })
    expect(decision).toMatchObject({
      allowed: true,
      accessEnd: new Date(NOW.getTime() + SCHOOL_PROOF_TTL_MS),
      recheckAt: new Date(NOW.getTime() + SCHOOL_RECHECK_INTERVAL_MS),
      school: { institutionId: SCHOOL, classId: CLASS_A, label: 'Bruno T.' },
    })
    expect(asked).toEqual([{ institutionId: SCHOOL, profileId: BRUNO, sessionId: SESSION }])
    expect(base.calls).toEqual([])
  })
})

describe('abrir a sala da turma com uma consulta só', () => {
  test('a resposta que a fonte da cópia obteve vale só para a mesma sessão, e decide igual', async () => {
    const proof: SchoolStandingProof = {
      institutionId: SCHOOL,
      profileId: BRUNO,
      sessionId: SESSION,
      standing: allowed(CLASS_A),
    }
    const { play, asked } = playWith(allowed(CLASS_A))
    const policy = new SchoolHostingPolicy({ base: familyPolicy(), school: play })
    const open = (schoolStanding: typeof proof, origin = draftOrigin(BRUNO)) =>
      policy.authorizeRoom({
        actor: schoolActor(BRUNO),
        origin,
        language: 'javascript',
        now: NOW,
        schoolStanding,
      })
    expect(await open(proof)).toMatchObject({ allowed: true, school: { classId: CLASS_A } })
    expect(asked).toEqual([])
    // A mesma resposta não abre a cópia de outra turma nem com o tempo do tablet acabado.
    expect(await open(proof, draftOrigin(BRUNO, SCHOOL, CLASS_B))).toEqual({
      allowed: false,
      reason: 'SPACE_FORBIDDEN',
    })
    expect(await open({ ...proof, standing: allowed(CLASS_A, -1) })).toEqual({
      allowed: false,
      reason: 'ACCESS_ENDED',
    })
    expect(await open({ ...proof, standing: { allowed: false, reason: 'switched_off' } })).toEqual({
      allowed: false,
      reason: 'SPACE_FORBIDDEN',
    })
    expect(asked).toEqual([])
    // De outra sessão, outro aluno ou outra escola: a regra pergunta de novo.
    for (const other of [
      { ...proof, sessionId: JULIA },
      { ...proof, profileId: JULIA },
      { ...proof, institutionId: OTHER_SCHOOL },
    ])
      await open(other)
    expect(asked).toHaveLength(3)
  })
})

describe('a reconferência da sala da turma', () => {
  const opened = (school: OpenedRoom['school']): OpenedRoom => ({
    roomId: '77777777-7777-4777-a777-777777777777',
    generation: 1,
    authorProfileId: BRUNO,
    hostProfileId: BRUNO,
    origin: origin(BRUNO),
    manifest: { engine: { language: 'javascript' } } as OpenedRoom['manifest'],
    rulesHash: 'a'.repeat(64),
    kernelHash: 'b'.repeat(64),
    accessEnd: null,
    recheckAt: null,
    hostlessSince: null,
    school,
  })

  test('pelo autor com a sessão do crachá dele: o tempo do tablet acabando fecha a sala', async () => {
    const { play, asked } = playWith({ allowed: false, reason: 'session_ended' })
    const rights = new RoomRightsService({
      policy: new SchoolHostingPolicy({ base: familyPolicy(), school: play }),
      store: { extendAccess: async () => true },
      participants: {
        seatStanding: async () => ({ state: 'exempt' }),
        seatSession: async () => ({ kind: 'school', sessionId: SESSION, accountId: BRUNO }),
      },
      clock: () => NOW,
    })
    expect(await rights.recheck(opened({ institutionId: SCHOOL, classId: CLASS_A }))).toEqual({
      kind: 'denied',
      reason: 'access-ended',
    })
    expect(asked).toEqual([{ institutionId: SCHOOL, profileId: BRUNO, sessionId: SESSION }])
  })

  test('sem a sessão do crachá do autor, a sala da turma não se prova', async () => {
    const rights = new RoomRightsService({
      policy: new SchoolHostingPolicy({ base: familyPolicy(), school: playWith(allowed()).play }),
      store: { extendAccess: async () => true },
      participants: {
        seatStanding: async () => ({ state: 'exempt' }),
        seatSession: async () => null,
      },
      clock: () => NOW,
    })
    expect(await rights.recheck(opened({ institutionId: SCHOOL, classId: CLASS_A }))).toEqual({
      kind: 'denied',
      reason: 'access-ended',
    })
  })

  test('o combinado desligado tira o colega na reconferência do lugar', async () => {
    const rights = new RoomRightsService({
      policy: new SchoolHostingPolicy({
        base: familyPolicy(),
        school: playWith({ allowed: false, reason: 'switched_off' }).play,
      }),
      store: { extendAccess: async () => true },
      participants: {
        seatStanding: async () => ({
          state: 'participant',
          participant: { accountId: JULIA, profileId: JULIA, audience: 'school' },
          session: { kind: 'school', sessionId: SESSION, accountId: JULIA },
        }),
        seatSession: async () => null,
      },
      clock: () => NOW,
    })
    expect(
      await rights.recheckSeat(opened({ institutionId: SCHOOL, classId: CLASS_A }), JULIA),
    ).toEqual({ kind: 'denied', code: 'SPACE_FORBIDDEN' })
  })

  test('o aluno de outra turma sai na reconferência do lugar', async () => {
    const policy = new SchoolHostingPolicy({
      base: familyPolicy(),
      school: playWith(allowed(CLASS_B)).play,
    })
    expect(
      await policy.authorizeParticipationContinuation({
        participant: { accountId: JULIA, profileId: JULIA, audience: 'school' },
        session: { kind: 'school', sessionId: SESSION, accountId: JULIA },
        now: NOW,
        school: { institutionId: SCHOOL, classId: CLASS_A },
      }),
    ).toEqual({ allowed: false, reason: 'SPACE_FORBIDDEN' })
  })
})

describe('a pergunta ao serviço das escolas', () => {
  test('vai pela rota privada com o token do par e lê o contrato', async () => {
    const seen: { url: string; headers: Headers; body: unknown }[] = []
    const client = new InstitutionsSchoolPlay({
      institutionsUrl: new URL('http://institutions.internal:3020'),
      token: TOKEN,
      fetch: (async (url: URL, init: RequestInit) => {
        seen.push({
          url: String(url),
          headers: new Headers(init.headers),
          body: JSON.parse(String(init.body)),
        })
        return Response.json(allowed())
      }) as unknown as typeof fetch,
    })
    const request = { institutionId: SCHOOL, profileId: JULIA, sessionId: SESSION }
    expect(await client.standing(request)).toEqual(allowed())
    expect(seen[0]?.url).toBe(`http://institutions.internal:3020${SCHOOL_ROOM_STANDING_PATH}`)
    expect(seen[0]?.headers.get(SCHOOL_ROOMS_TOKEN_HEADER)).toBe(TOKEN)
    expect(seen[0]?.body).toEqual(request)
  })

  test('status estranho ou resposta fora do contrato: indisponível', async () => {
    for (const answer of [
      new Response('{}', { status: 503 }),
      Response.json({ allowed: true }),
      new Response('não é json', { status: 200 }),
    ]) {
      const failures: string[] = []
      const client = new InstitutionsSchoolPlay({
        institutionsUrl: new URL('http://institutions.internal:3020'),
        token: TOKEN,
        fetch: (async () => answer) as unknown as typeof fetch,
        onUnavailable: (name) => failures.push(name),
      })
      await expect(
        client.standing({ institutionId: SCHOOL, profileId: JULIA, sessionId: SESSION }),
      ).rejects.toBeInstanceOf(SchoolPlayUnavailable)
      expect(failures.length).toBe(1)
    }
  })
})
