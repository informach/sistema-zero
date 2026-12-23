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
