import { describe, expect, test } from 'bun:test'
import { SCHOOL_ROOMS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/school-rooms'
import { InstitutionAdminService } from '../../src/application/institution-admin.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolGameRoomsService } from '../../src/application/institution-school-game-rooms.service'
import type { SchoolRoomsGateway } from '../../src/domain/school-game-rooms'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeInstitutionsGateway,
  InMemoryInvitationStore,
  InMemoryStaffRepository,
  inMemoryEnrollments,
  silentLogger,
} from '../fakes/in-memory'
import { FakeActivitiesGateway, InMemoryActivitiesWorld } from '../fakes/in-memory-activities'
import { inMemoryIdentity } from '../fakes/in-memory-identity'

/**
 * Multiplayer na escola (23/12/2026): as salas de jogo da turma pelas rotas do app Escola e a
 * pergunta do serviço de salas (rota privada, token do par).
 */

const TOKEN = 'token-interno-de-teste-123'
const PAIR = 'p'.repeat(40)
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const CARLA = '22222222-2222-4222-8222-000000000001'
const RAFAEL = '22222222-2222-4222-8222-000000000002'
const MARINA = '22222222-2222-4222-8222-000000000003'
const GINA = '22222222-2222-4222-8222-000000000004'
const JULIA = '33333333-3333-4333-8333-000000000001'
const ROOM = '44444444-4444-4444-8444-000000000001'
const SESSAO = '55555555-5555-4555-8555-555555555555'

function montar() {
  const staff = new InMemoryStaffRepository()
  const store = new InMemoryInvitationStore(staff)
  const legacy = new FakeInstitutionsGateway()
  const world = new InMemoryActivitiesWorld()
  const links = new FakeActivitiesGateway()
  world.addSchool(A)
  world.addMember(A, CARLA, ['professor'], 'Carla Souza')
  world.addMember(A, RAFAEL, ['professor'], 'Rafael Lima')
  world.addMember(A, MARINA, ['coordenacao'], 'Marina Alves')
  world.addMember(A, GINA, ['gestao'], 'Gina')
  const turma = world.addClass(A, { name: '5º A', multiplayerEnabled: true }, [CARLA])
  world.addStudent(A, turma, 'Júlia Martins', { profileId: JULIA })
  const calls: { op: string; input: unknown }[] = []
  const rooms: SchoolRoomsGateway = {
    async query(input) {
      calls.push({ op: 'query', input })
      return { classes: [{ classId: turma, rooms: [], log: [] }] }
    },
    async close(roomId, input) {
      calls.push({ op: `close:${roomId}`, input })
    },
    async remove(roomId, input) {
      calls.push({ op: `remove:${roomId}`, input })
    },
    async switchOff(input) {
      calls.push({ op: 'switchOff', input })
      return 1
    },
  }
  const gameRooms = new InstitutionSchoolGameRoomsService({
    school: (id) => world.gameRoomsTenant(id),
    activities: (id) => world.tenant(id),
    gateway: {
      checkStaffLink: links.checkStaffLink.bind(links),
      schoolPlaySession: async () => ({
        status: 200,
        body: { open: true, endsAt: '2027-03-01T16:00:00.000Z' },
      }),
    },
    rooms,
    logger: silentLogger,
    clock: () => new Date('2027-03-01T13:00:00.000Z'),
  })
  const server = createServer({
    logger: silentLogger,
    service: new InstitutionAdminService(staff),
    people: new InstitutionPeopleService({
      identity: inMemoryIdentity(store, legacy),
      tenant: (id) => store.tenant(id),
      lookup: store,
      gateway: legacy,
      communityUrl: null,
      logger: silentLogger,
    }),
    enrollments: inMemoryEnrollments(staff, store, legacy).service,
    gameRooms,
    gameRoomsToken: PAIR,
    requireAdminEnabled: true,
    internalToken: TOKEN,
    readiness: async () => {},
  })
  return { server, turma, calls }
}

type Server = ReturnType<typeof montar>['server']

async function call(
  server: Server,
  method: string,
  path: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const res = await server.handle(
    new Request(`http://local${path}`, {
      method,
      headers: body === undefined ? headers : { ...headers, 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )
  const text = await res.text()
  return {
    status: res.status,
    cache: res.headers.get('cache-control'),
    body: (text ? JSON.parse(text) : null) as Record<string, unknown> | null,
  }
}

function equipe(userId: string, role: string, name = 'Carla Souza') {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-user-name': name,
    'x-auth-institutions': `${A}:escola:${role}`,
  }
}

const salas = (classId: string) => `/institutions/space/${A}/school/classes/${classId}/game-rooms`

describe('as salas de jogo da turma no app Escola', () => {
  test('a professora da turma lê; a de outra turma recebe 404; a gestão, 403', async () => {
    const { server, turma } = montar()
    const ok = await call(server, 'GET', salas(turma), equipe(CARLA, 'professor'))
    expect([ok.status, ok.cache, ok.body]).toEqual([
      200,
      'private, no-store',
      { enabled: true, rooms: [], today: [] },
    ])
    expect((await call(server, 'GET', salas(turma), equipe(RAFAEL, 'professor'))).status).toBe(404)
    expect((await call(server, 'GET', salas(turma), equipe(GINA, 'gestao'))).status).toBe(403)
  })

  test('sem o token interno da borda, nada', async () => {
    const { server, turma } = montar()
    const headers = equipe(CARLA, 'professor') as Record<string, string>
    delete headers['x-internal-token']
    expect((await call(server, 'GET', salas(turma), headers)).status).toBe(401)
  })

  test('encerrar e tirar sem motivo: 400; com motivo, o registro leva quem fez', async () => {
    const { server, turma, calls } = montar()
    const fechar = `${salas(turma)}/${ROOM}/close`
    const tirar = `${salas(turma)}/${ROOM}/players/${JULIA}/remove`
    expect((await call(server, 'POST', fechar, equipe(CARLA, 'professor'), {})).status).toBe(400)
    expect(
      (await call(server, 'POST', tirar, equipe(MARINA, 'coordenacao'), { reason: 'other' }))
        .status,
    ).toBe(400)
    expect(calls).toEqual([])
    expect(
      (
        await call(server, 'POST', fechar, equipe(CARLA, 'professor'), {
          reason: 'other-activity',
        })
      ).body,
    ).toEqual({ closed: true })
    expect(
      (
        await call(server, 'POST', tirar, equipe(MARINA, 'coordenacao', 'Marina Alves'), {
          reason: 'other',
          text: 'Briga no recreio',
        })
      ).body,
    ).toEqual({ removed: true })
    expect(calls.map((entry) => entry.op)).toEqual([`close:${ROOM}`, `remove:${ROOM}`])
    expect((calls[1]?.input as { actor: unknown }).actor).toEqual({
      accountId: MARINA,
      role: 'coordenacao',
      label: 'Marina',
    })
  })

  test('a gestão não encerra, não tira e não liga o combinado', async () => {
    const { server, turma, calls } = montar()
    const motivo = { reason: 'room-behavior' }
    expect(
      (await call(server, 'POST', `${salas(turma)}/${ROOM}/close`, equipe(GINA, 'gestao'), motivo))
        .status,
    ).toBe(403)
    expect(
      (
        await call(
          server,
          'POST',
          `${salas(turma)}/${ROOM}/players/${JULIA}/remove`,
          equipe(GINA, 'gestao'),
          motivo,
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await call(server, 'PUT', `${salas(turma)}/switch`, equipe(GINA, 'gestao'), {
          enabled: false,
        })
      ).status,
    ).toBe(403)
    expect(calls).toEqual([])
  })

  test('desligar o combinado encerra as salas da turma', async () => {
    const { server, turma, calls } = montar()
    const res = await call(server, 'PUT', `${salas(turma)}/switch`, equipe(CARLA, 'professor'), {
      enabled: false,
    })
    expect([res.status, res.body]).toEqual([200, { enabled: false, closedRooms: 1 }])
    expect(calls.map((entry) => entry.op)).toEqual(['switchOff'])
  })

  test('a Visão da unidade: gestão lê; professor não', async () => {
    const { server } = montar()
    const path = `/institutions/space/${A}/school/game-rooms`
    expect((await call(server, 'GET', path, equipe(GINA, 'gestao', 'Gina'))).status).toBe(200)
    expect((await call(server, 'GET', path, equipe(CARLA, 'professor'))).status).toBe(403)
  })
})

describe('a pergunta do serviço de salas', () => {
  const path = '/institutions/internal/multiplayer/school-standing'
  const body = { institutionId: A, profileId: JULIA, sessionId: SESSAO }

  test('com o token do par: a turma de agora do aluno', async () => {
    const { server, turma } = montar()
    const res = await call(server, 'POST', path, { [SCHOOL_ROOMS_TOKEN_HEADER]: PAIR }, body)
    expect([res.status, res.cache, res.body]).toEqual([
      200,
      'private, no-store',
      {
        allowed: true,
        classId: turma,
        className: '5º A',
        label: 'Júlia M.',
        sessionEndsAt: '2027-03-01T16:00:00.000Z',
      },
    ])
  })

  test('sem o token do par, com o errado ou com identidade da borda: 401', async () => {
    const { server } = montar()
    const variants: Record<string, string>[] = [
      {},
      { [SCHOOL_ROOMS_TOKEN_HEADER]: 'x'.repeat(40) },
      { [SCHOOL_ROOMS_TOKEN_HEADER]: PAIR, 'x-auth-user-id': JULIA },
      { [SCHOOL_ROOMS_TOKEN_HEADER]: PAIR, authorization: 'Bearer x' },
    ]
    for (const headers of variants)
      expect((await call(server, 'POST', path, headers, body)).status).toBe(401)
  })
})
