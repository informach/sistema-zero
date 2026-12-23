import { describe, expect, test } from 'bun:test'
import { SCHOOL_ROOMS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/school-rooms'
import type { MultiplayerActor } from '../../src/domain/actor'
import { SERVED_HTTP_ROUTES } from '../../src/infrastructure/colyseus/server'
import {
  createSchoolApi,
  SCHOOL_HTTP_ROUTES,
  type SchoolApiDeps,
} from '../../src/interfaces/http/school-api'

const TOKEN = 'token-interno-de-teste-0001'
const SCHOOL_TOKEN = 's'.repeat(40)
const SCHOOL = '11111111-1111-4111-a111-111111111111'
const CLASS_A = '22222222-2222-4222-a222-222222222222'
const PUPIL = '33333333-3333-4333-a333-333333333333'
const ROOM = '5f1c2a90-1111-4222-8333-944455566677'
const SESSION = '7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d'
const STAFF = '0d6c1c0e-2f4b-4a51-8a8e-6c7a1b2c3d4e'
const actor = { accountId: STAFF, role: 'professor', label: 'Carla' }

const at = (path: string) => `http://mp.internal${path}`
const pupilHeaders = () =>
  new Headers({
    'x-internal-token': TOKEN,
    'x-auth-user-id': PUPIL,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'school',
    'x-auth-kids-session-id': SESSION,
    'x-auth-kids-institution-id': SCHOOL,
  })
const staffPost = (path: string, body: unknown, extra: Record<string, string> = {}) =>
  new Request(at(path), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [SCHOOL_ROOMS_TOKEN_HEADER]: SCHOOL_TOKEN,
      ...extra,
    },
    body: JSON.stringify(body),
  })

function fake() {
  const calls: { op: string; actor?: MultiplayerActor; args: unknown[] }[] = []
  const school: NonNullable<SchoolApiDeps['school']> = {
    async classRooms(who) {
      calls.push({ op: 'classRooms', actor: who, args: [] })
      return { enabled: false }
    },
    async outcome(who, roomId) {
      calls.push({ op: 'outcome', actor: who, args: [roomId] })
      return { closedBySchool: true, removedBySchool: false }
    },
    async query(input) {
      calls.push({ op: 'query', args: [input] })
      return { classes: [] }
    },
    async close(roomId, input) {
      calls.push({ op: 'close', args: [roomId, input] })
      return { closed: true }
    },
    async remove(roomId, input) {
      calls.push({ op: 'remove', args: [roomId, input] })
      return { removed: true }
    },
    async switchOff(input) {
      calls.push({ op: 'switchOff', args: [input] })
      return { closed: 2 }
    },
  }
  const invitations: NonNullable<SchoolApiDeps['invitations']> = {
    async requestInClass(who, roomId) {
      calls.push({ op: 'request', actor: who, args: [roomId] })
      return { request: { id: ROOM, status: 'pending', room: null } }
    },
  }
  return {
    calls,
    handle: createSchoolApi({
      internalToken: TOKEN,
      schoolToken: SCHOOL_TOKEN,
      school,
      invitations,
    }),
  }
}

describe('as rotas da sala da turma', () => {
  test('o roteador do Colyseus repassa todas', () => {
    for (const route of SCHOOL_HTTP_ROUTES) expect(SERVED_HTTP_ROUTES).toContainEqual(route)
  })

  test('o aluno lista, pede e vê o fim pela identidade da borda (o corpo não diz quem pede)', async () => {
    const { calls, handle } = fake()
    expect(
      (await handle(new Request(at('/v1/school/class-rooms'), { headers: pupilHeaders() })))
        ?.status,
    ).toBe(200)
    const ask = await handle(
      new Request(at(`/v1/school/rooms/${ROOM}/requests`), {
        method: 'POST',
        headers: pupilHeaders(),
        body: JSON.stringify({ classId: CLASS_A, profileId: STAFF }),
      }),
    )
    expect(ask?.status).toBe(200)
    expect(
      (
        await handle(
          new Request(at(`/v1/school/rooms/${ROOM}/outcome`), { headers: pupilHeaders() }),
        )
      )?.status,
    ).toBe(200)
    expect(calls.map((call) => [call.op, call.actor?.subjectId, call.actor?.school])).toEqual([
      ['classRooms', PUPIL, { institutionId: SCHOOL, sessionId: SESSION }],
      ['request', PUPIL, { institutionId: SCHOOL, sessionId: SESSION }],
      ['outcome', PUPIL, { institutionId: SCHOOL, sessionId: SESSION }],
    ])
  })

  test('sem o token interno da borda, o aluno não chega', async () => {
    const { calls, handle } = fake()
    const headers = pupilHeaders()
    headers.delete('x-internal-token')
    const response = await handle(new Request(at('/v1/school/class-rooms'), { headers }))
    expect(response?.status).toBe(401)
    expect(calls.length).toBe(0)
  })

  test('a equipe chega só com o token do par, sem identidade da borda', async () => {
    const { calls, handle } = fake()
    const body = {
      institutionId: SCHOOL,
      classId: CLASS_A,
      actor,
      reason: 'other-activity',
      text: null,
    }
    expect((await handle(staffPost(`/internal/v1/school/rooms/${ROOM}/close`, body)))?.status).toBe(
      200,
    )
    // Sem o token do par, com o token errado, ou com identidade da borda junto: 401.
    for (const request of [
      new Request(at(`/internal/v1/school/rooms/${ROOM}/close`), {
        method: 'POST',
        body: JSON.stringify(body),
      }),
      staffPost(`/internal/v1/school/rooms/${ROOM}/close`, body, {
        [SCHOOL_ROOMS_TOKEN_HEADER]: 'x'.repeat(40),
      }),
      staffPost(`/internal/v1/school/rooms/${ROOM}/close`, body, { 'x-auth-user-id': STAFF }),
      staffPost(`/internal/v1/school/rooms/${ROOM}/close`, body, { authorization: 'Bearer x' }),
    ])
      expect((await handle(request))?.status).toBe(401)
    expect(calls.map((call) => call.op)).toEqual(['close'])
  })

  test('encerrar ou tirar sem motivo é recusado antes de olhar a sala', async () => {
    const { calls, handle } = fake()
    const base = { institutionId: SCHOOL, classId: CLASS_A, actor }
    for (const [path, body] of [
      [`/internal/v1/school/rooms/${ROOM}/close`, base],
      [`/internal/v1/school/rooms/${ROOM}/close`, { ...base, reason: 'other', text: null }],
      [`/internal/v1/school/rooms/${ROOM}/close`, { ...base, reason: 'castigo', text: null }],
      [`/internal/v1/school/rooms/${ROOM}/remove`, { ...base, profileId: PUPIL, text: null }],
      [
        `/internal/v1/school/rooms/${ROOM}/remove`,
        { ...base, profileId: PUPIL, reason: 'other', text: 'x'.repeat(201) },
      ],
    ] as const) {
      const response = await handle(staffPost(path, body))
      expect(response?.status).toBe(422)
    }
    expect(calls.length).toBe(0)
  })

  test('a gestão não age: o papel do registro é só professor ou coordenação', async () => {
    const { calls, handle } = fake()
    const response = await handle(
      staffPost(`/internal/v1/school/rooms/${ROOM}/close`, {
        institutionId: SCHOOL,
        classId: CLASS_A,
        actor: { ...actor, role: 'gestao' },
        reason: 'other-activity',
        text: null,
      }),
    )
    expect(response?.status).toBe(422)
    expect(calls.length).toBe(0)
  })

  test('tirar, desligar o combinado e ler passam com o corpo conferido', async () => {
    const { calls, handle } = fake()
    const base = { institutionId: SCHOOL, classId: CLASS_A, actor }
    expect(
      (
        await handle(
          staffPost(`/internal/v1/school/rooms/${ROOM}/remove`, {
            ...base,
            profileId: PUPIL,
            reason: 'other',
            text: 'Briga no recreio',
          }),
        )
      )?.status,
    ).toBe(200)
    expect((await handle(staffPost('/internal/v1/school/classes/switch-off', base)))?.status).toBe(
      200,
    )
    expect(
      (
        await handle(
          staffPost('/internal/v1/school/rooms/query', {
            institutionId: SCHOOL,
            classIds: [CLASS_A],
            since: '2026-12-23T03:00:00.000Z',
          }),
        )
      )?.status,
    ).toBe(200)
    expect(calls.map((call) => call.op)).toEqual(['remove', 'switchOff', 'query'])
  })

  test('caminho de outra API passa adiante', async () => {
    const { handle } = fake()
    expect(await handle(new Request(at('/v1/rooms'), { method: 'POST' }))).toBeNull()
  })
})
