import { describe, expect, test } from 'bun:test'
import type { MultiplayerActor } from '../../src/domain/actor'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { SERVED_HTTP_ROUTES } from '../../src/infrastructure/colyseus/server'
import {
  createSupervisionApi,
  SUPERVISION_HTTP_ROUTES,
  type SupervisionApiDeps,
} from '../../src/interfaces/http/supervision-api'

const TOKEN = 'token-interno-de-teste-0001'
const ADULT = '0d6c1c0e-2f4b-4a51-8a8e-6c7a1b2c3d4e'
const CHILD = '7b0e1c52-6f1a-4d7e-9a0c-1f2e3d4c5b6a'
const ROOM = '5f1c2a90-1111-4222-8333-944455566677'
const SESSION = '7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d'

const adultHeaders = (extra: Record<string, string> = {}) =>
  new Headers({
    'x-internal-token': TOKEN,
    'x-auth-user-id': ADULT,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-regular-session-id': SESSION,
    ...extra,
  })

function fake() {
  const calls: { op: string; actor: MultiplayerActor; args: string[] }[] = []
  const guardianRooms: NonNullable<SupervisionApiDeps['guardianRooms']> = {
    async view(actor, profileId) {
      calls.push({ op: 'view', actor, args: [profileId] })
      return { profileId, hosting: { limit: 3, rooms: [] }, playing: [] }
    },
    async close(actor, profileId, roomId) {
      calls.push({ op: 'close', actor, args: [profileId, roomId] })
      return { closed: true }
    },
    async remove(actor, profileId, roomId) {
      calls.push({ op: 'remove', actor, args: [profileId, roomId] })
      return { removed: true }
    },
  }
  return { calls, guardianRooms }
}

const at = (path: string) => `http://mp.internal${path}`

describe('rotas do responsável (MP-47)', () => {
  test('o roteador do Colyseus repassa as rotas da supervisão', () => {
    expect(SUPERVISION_HTTP_ROUTES).toEqual([
      ['/v1/guardian/children/:profileId/rooms', 'GET'],
      ['/v1/guardian/children/:profileId/rooms/:roomId/:action', 'POST'],
      ['/v1/admin/rooms', 'GET'],
      ['/v1/admin/rooms/:roomId/close', 'POST'],
      ['/v1/admin/rooms/:roomId/rights', 'GET'],
      ['/v1/admin/reports', 'GET'],
      ['/v1/admin/reports/:reportId/decision', 'POST'],
      ['/v1/admin/usage', 'GET'],
      ['/v1/admin/capacity', 'GET'],
    ])
    for (const route of SUPERVISION_HTTP_ROUTES) expect(SERVED_HTTP_ROUTES).toContainEqual(route)
  })

  test('lê, encerra e tira com a identidade da borda (o corpo não diz quem pede)', async () => {
    const { calls, guardianRooms } = fake()
    const handle = createSupervisionApi({ internalToken: TOKEN, guardianRooms })
    const list = await handle(
      new Request(at(`/v1/guardian/children/${CHILD}/rooms`), { headers: adultHeaders() }),
    )
    expect(list?.status).toBe(200)
    for (const verb of ['close', 'remove']) {
      const response = await handle(
        new Request(at(`/v1/guardian/children/${CHILD}/rooms/${ROOM}/${verb}`), {
          method: 'POST',
          headers: adultHeaders({ 'content-type': 'application/json' }),
          body: JSON.stringify({ accountId: CHILD }),
        }),
      )
      expect(response?.status).toBe(200)
    }
    expect(calls.map((call) => [call.op, call.actor.accountId, call.actor.session?.kind])).toEqual([
      ['view', ADULT, 'regular'],
      ['close', ADULT, 'regular'],
      ['remove', ADULT, 'regular'],
    ])
  })

  test('sem o token interno, verbo desconhecido ou método errado, nada chega ao serviço', async () => {
    const { calls, guardianRooms } = fake()
    const handle = createSupervisionApi({ internalToken: TOKEN, guardianRooms })
    const noToken = adultHeaders()
    noToken.delete('x-internal-token')
    expect(
      (await handle(new Request(at(`/v1/guardian/children/${CHILD}/rooms`), { headers: noToken })))
        ?.status,
    ).toBe(401)
    expect(
      (
        await handle(
          new Request(at(`/v1/guardian/children/${CHILD}/rooms/${ROOM}/delete`), {
            method: 'POST',
            headers: adultHeaders(),
          }),
        )
      )?.status,
    ).toBe(404)
    expect(
      (
        await handle(
          new Request(at(`/v1/guardian/children/${CHILD}/rooms/${ROOM}/close`), {
            headers: adultHeaders(),
          }),
        )
      )?.status,
    ).toBe(405)
    expect(calls).toEqual([])
    // Caminho de outra API: não é desta (segue para as rotas das salas).
    expect(await handle(new Request(at(`/v1/rooms/${ROOM}/close`), { method: 'POST' }))).toBe(null)
  })

  test('a recusa do serviço sai com o código do contrato; erro inesperado, indisponível', async () => {
    const errors: unknown[] = []
    const handle = createSupervisionApi({
      internalToken: TOKEN,
      guardianRooms: {
        view: async () => {
          throw new RoomRefusal('INVITE_INVALID')
        },
        close: async () => {
          throw new Error('banco')
        },
        remove: async () => {
          throw new RoomRefusal('SPACE_FORBIDDEN')
        },
      },
      onError: (error) => errors.push(error),
    })
    const view = await handle(
      new Request(at(`/v1/guardian/children/${CHILD}/rooms`), { headers: adultHeaders() }),
    )
    expect(view?.status).toBe(404)
    expect(await view?.json()).toEqual({ error: { code: 'INVITE_INVALID' } })
    const close = await handle(
      new Request(at(`/v1/guardian/children/${CHILD}/rooms/${ROOM}/close`), {
        method: 'POST',
        headers: adultHeaders(),
      }),
    )
    expect(close?.status).toBe(503)
    expect(errors).toHaveLength(1)
    const remove = await handle(
      new Request(at(`/v1/guardian/children/${CHILD}/rooms/${ROOM}/remove`), {
        method: 'POST',
        headers: adultHeaders({ 'x-auth-kids-context': 'student' }),
      }),
    )
    expect(remove?.status).toBe(403)
  })

  test('sem o serviço configurado, indisponível', async () => {
    const handle = createSupervisionApi({ internalToken: TOKEN })
    const response = await handle(
      new Request(at(`/v1/guardian/children/${CHILD}/rooms`), { headers: adultHeaders() }),
    )
    expect(response?.status).toBe(503)
  })
})

describe('rotas do Admin (MP-48)', () => {
  const REPORT = '9c0e1c52-6f1a-4d7e-9a0c-1f2e3d4c5b6a'
  const staff = (extra: Record<string, string> = {}) =>
    new Headers({
      'x-internal-token': TOKEN,
      'x-auth-user-id': ADULT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      ...extra,
    })
  function fakeAdmin() {
    const calls: { op: string; args: unknown[] }[] = []
    const adminRooms: NonNullable<SupervisionApiDeps['adminRooms']> = {
      async listRooms(_actor, query) {
        calls.push({ op: 'listRooms', args: [query] })
        return { rooms: [], total: 0, nextCursor: null }
      },
      async closeRoom(_actor, roomId, reason) {
        calls.push({ op: 'closeRoom', args: [roomId, reason] })
        return { closed: true, alreadyClosed: false }
      },
      async listReports(_actor, query) {
        calls.push({ op: 'listReports', args: [query] })
        return { reports: [], openCount: 0, nextCursor: null }
      },
      async decideReport(_actor, reportId, input) {
        calls.push({ op: 'decideReport', args: [reportId, input] })
        throw new RoomRefusal('INVITE_INVALID')
      },
      async usage(_actor, query) {
        calls.push({ op: 'usage', args: query && Object.keys(query).length ? [query] : [] })
        throw new RoomRefusal('SPACE_FORBIDDEN')
      },
      async roomRights(_actor, roomId) {
        calls.push({ op: 'roomRights', args: [roomId] })
        return {
          roomId,
          code: roomId.slice(0, 8),
          author: { profileId: CHILD, accountId: ADULT, audience: 'kids' },
          open: true,
          recorded: {
            accessEnd: null,
            recheckAt: null,
            policyVersion: 2,
            rightsEpoch: 0,
            origin: 'saved-project',
            space: null,
            school: false,
          },
          current: null,
          currentSkipped: null,
        }
      },
    }
    return { calls, adminRooms }
  }
  const post = (path: string, body: unknown) =>
    new Request(at(path), {
      method: 'POST',
      headers: staff({ 'content-type': 'application/json' }),
      body: JSON.stringify(body),
    })

  test('o roteador repassa só as cinco operações cadastradas', () => {
    for (const route of [
      ['/v1/admin/rooms', 'GET'],
      ['/v1/admin/rooms/:roomId/close', 'POST'],
      ['/v1/admin/rooms/:roomId/rights', 'GET'],
      ['/v1/admin/reports', 'GET'],
      ['/v1/admin/reports/:reportId/decision', 'POST'],
      ['/v1/admin/usage', 'GET'],
      ['/v1/admin/capacity', 'GET'],
    ] as const)
      expect(SERVED_HTTP_ROUTES).toContainEqual(route)
  })

  test('listas com filtros conferidos; chave desconhecida ou repetida é recusada', async () => {
    const { calls, adminRooms } = fakeAdmin()
    const handle = createSupervisionApi({ internalToken: TOKEN, adminRooms })
    const ok = await handle(
      new Request(at('/v1/admin/rooms?state=playing&engine=game-2d&code=5f1c&limit=20'), {
        headers: staff(),
      }),
    )
    expect(ok?.status).toBe(200)
    expect((await handle(new Request(at('/v1/admin/reports'), { headers: staff() })))?.status).toBe(
      200,
    )
    for (const query of ['?sql=1', '?state=playing&state=all', '?limit=5000', "?code=5f'"])
      expect(
        (await handle(new Request(at(`/v1/admin/rooms${query}`), { headers: staff() })))?.status,
      ).toBe(422)
    expect(calls).toEqual([
      {
        op: 'listRooms',
        args: [
          {
            status: 'open',
            state: 'playing',
            engine: 'game-2d',
            origin: 'all',
            code: '5f1c',
            limit: 20,
          },
        ],
      },
      { op: 'listReports', args: [{ status: 'open', reason: 'all', limit: 20 }] },
    ])
  })

  test('encerrar e decidir pedem o motivo; outro método ou caminho não chega ao serviço', async () => {
    const { calls, adminRooms } = fakeAdmin()
    const handle = createSupervisionApi({ internalToken: TOKEN, adminRooms })
    expect((await handle(post(`/v1/admin/rooms/${ROOM}/close`, {})))?.status).toBe(422)
    expect(
      (await handle(post(`/v1/admin/rooms/${ROOM}/close`, { reason: 'ok', accountId: ADULT })))
        ?.status,
    ).toBe(422)
    expect(
      (await handle(post(`/v1/admin/rooms/${ROOM}/close`, { reason: '  Denúncia confirmada. ' })))
        ?.status,
    ).toBe(200)
    expect(
      (
        await handle(
          post(`/v1/admin/reports/${REPORT}/decision`, { decision: 'delete', reason: 'x' }),
        )
      )?.status,
    ).toBe(422)
    expect(
      (
        await handle(
          post(`/v1/admin/reports/${REPORT}/decision`, {
            decision: 'resolve',
            reason: 'Tudo certo.',
          }),
        )
      )?.status,
    ).toBe(404)
    expect(
      (await handle(new Request(at(`/v1/admin/rooms/${ROOM}/close`), { headers: staff() })))
        ?.status,
    ).toBe(405)
    expect((await handle(new Request(at('/v1/admin/usage'), { headers: staff() })))?.status).toBe(
      403,
    )
    expect(
      (await handle(new Request(at('/v1/admin/internal/grant'), { headers: staff() })))?.status,
    ).toBe(404)
    expect(calls).toEqual([
      { op: 'closeRoom', args: [ROOM, 'Denúncia confirmada.'] },
      { op: 'decideReport', args: [REPORT, { decision: 'resolve', reason: 'Tudo certo.' }] },
      { op: 'usage', args: [] },
    ])
  })

  test('busca por pessoas e nome do jogo, e o uso sem as contas de teste', async () => {
    const { calls, adminRooms } = fakeAdmin()
    const handle = createSupervisionApi({ internalToken: TOKEN, adminRooms })
    const people = `${ADULT},${ROOM}`
    expect(
      (
        await handle(
          new Request(at(`/v1/admin/reports?title=Coleta&people=${people}`), { headers: staff() }),
        )
      )?.status,
    ).toBe(200)
    expect(
      (await handle(new Request(at('/v1/admin/rooms?people=nao-e-id'), { headers: staff() })))
        ?.status,
    ).toBe(422)
    await handle(
      new Request(at(`/v1/admin/usage?excludeAccountIds=${ADULT}`), { headers: staff() }),
    )
    expect(
      (await handle(new Request(at('/v1/admin/usage?outra=1'), { headers: staff() })))?.status,
    ).toBe(422)
    expect(calls).toEqual([
      {
        op: 'listReports',
        args: [
          {
            status: 'open',
            reason: 'all',
            title: 'Coleta',
            people: [ADULT, ROOM],
            limit: 20,
          },
        ],
      },
      { op: 'usage', args: [{ excludeAccountIds: [ADULT] }] },
    ])
  })
})

describe('MP-48 (28/12): encerradas, a fila das publicações e o direito de quem abriu', () => {
  const staff = () =>
    new Headers({
      'x-internal-token': TOKEN,
      'x-auth-user-id': ADULT,
      'x-auth-user-role': 'staff',
      'x-auth-user-status': 'active',
    })
  function fakeAdmin() {
    const calls: { op: string; args: unknown[] }[] = []
    const never = async (): Promise<never> => {
      throw new RoomRefusal('SERVICE_UNAVAILABLE')
    }
    const adminRooms: NonNullable<SupervisionApiDeps['adminRooms']> = {
      async listRooms(_actor, query) {
        calls.push({ op: 'listRooms', args: [query] })
        return { rooms: [], total: 0, nextCursor: null }
      },
      closeRoom: never,
      listReports: never,
      decideReport: never,
      usage: never,
      async roomRights(_actor, roomId) {
        calls.push({ op: 'roomRights', args: [roomId] })
        throw new RoomRefusal('INVITE_INVALID')
      },
    }
    return { calls, adminRooms }
  }

  test('as encerradas e a origem chegam conferidas; o estado de sala aberta não filtra encerradas', async () => {
    const { calls, adminRooms } = fakeAdmin()
    const handle = createSupervisionApi({ internalToken: TOKEN, adminRooms })
    expect(
      (
        await handle(
          new Request(at('/v1/admin/rooms?status=closed&origin=publication'), {
            headers: staff(),
          }),
        )
      )?.status,
    ).toBe(200)
    for (const query of ['?status=closed&state=playing', '?status=todas', '?origin=qualquer'])
      expect(
        (await handle(new Request(at(`/v1/admin/rooms${query}`), { headers: staff() })))?.status,
      ).toBe(422)
    expect(calls).toEqual([
      {
        op: 'listRooms',
        args: [{ status: 'closed', state: 'all', engine: 'all', origin: 'publication', limit: 50 }],
      },
    ])
  })

  test('o direito: só GET, sem consulta, id de sala; a recusa sai com o código', async () => {
    const { calls, adminRooms } = fakeAdmin()
    const handle = createSupervisionApi({ internalToken: TOKEN, adminRooms })
    const gone = await handle(
      new Request(at(`/v1/admin/rooms/${ROOM}/rights`), { headers: staff() }),
    )
    expect(gone?.status).toBe(404)
    expect(await gone?.json()).toEqual({ error: { code: 'INVITE_INVALID' } })
    expect(
      (
        await handle(
          new Request(at(`/v1/admin/rooms/${ROOM}/rights`), { method: 'POST', headers: staff() }),
        )
      )?.status,
    ).toBe(405)
    expect(
      (await handle(new Request(at(`/v1/admin/rooms/${ROOM}/rights?x=1`), { headers: staff() })))
        ?.status,
    ).toBe(422)
    expect(
      (await handle(new Request(at('/v1/admin/rooms/sala/rights'), { headers: staff() })))?.status,
    ).toBe(404)
    expect(calls).toEqual([{ op: 'roomRights', args: [ROOM] }])
  })
})

describe('capacidade e custo no Admin (MP-54)', () => {
  const staff = () =>
    new Headers({
      'x-internal-token': TOKEN,
      'x-auth-user-id': ADULT,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    })
  test('só GET, sem consulta, pela identidade da borda; sem o serviço, indisponível', async () => {
    const seen: unknown[] = []
    const capacity = {
      report: async (actor: unknown) => {
        seen.push(actor)
        return { ok: true } as never
      },
    }
    const handle = createSupervisionApi({ internalToken: TOKEN, capacity })
    expect(
      (await handle(new Request(at('/v1/admin/capacity'), { headers: staff() })))?.status,
    ).toBe(200)
    expect(
      (await handle(new Request(at('/v1/admin/capacity?roomId=1'), { headers: staff() })))?.status,
    ).toBe(422)
    expect(
      (await handle(new Request(at('/v1/admin/capacity'), { method: 'POST', headers: staff() })))
        ?.status,
    ).toBe(405)
    expect(seen).toHaveLength(1)
    const none = createSupervisionApi({ internalToken: TOKEN })
    expect((await none(new Request(at('/v1/admin/capacity'), { headers: staff() })))?.status).toBe(
      503,
    )
  })
})
