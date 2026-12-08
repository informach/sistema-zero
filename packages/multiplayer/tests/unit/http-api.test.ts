import { describe, expect, test } from 'bun:test'
import type { RoomService } from '../../src/application/rooms/room.service'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { loadEnv } from '../../src/infrastructure/config/env'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { createHttpApi } from '../../src/interfaces/http/api'
import { actorFromGateway } from '../../src/interfaces/http/identity'

const USER = '0d6c1c0e-2f4b-4a51-8a8e-6c7a1b2c3d4e'
const TOKEN = 'token-interno-de-teste-0001'
const gateway = (extra: Record<string, string> = {}) =>
  new Headers({
    'x-internal-token': TOKEN,
    'x-auth-user-id': USER,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'content-type': 'application/json',
    ...extra,
  })

function api(rooms: Partial<RoomService>) {
  return createHttpApi({
    rooms: rooms as RoomService,
    internalToken: TOKEN,
    ready: async () => true,
  })
}

describe('identidade da borda', () => {
  test('sem id, papel ou situação a chamada não tem identidade', () => {
    for (const missing of ['x-auth-user-id', 'x-auth-user-role', 'x-auth-user-status']) {
      const headers = gateway()
      headers.delete(missing)
      expect(() => actorFromGateway(headers)).toThrow('Autenticação necessária')
    }
  })
  test('conta inativa é recusada e sessão em nome de outro fica marcada', () => {
    expect(() => actorFromGateway(gateway({ 'x-auth-user-status': 'blocked' }))).toThrow(
      'Conta inativa',
    )
    for (const header of [
      'x-auth-impersonator-id',
      'x-auth-kids-context',
      'x-auth-desktop-device-id',
    ])
      expect(actorFromGateway(gateway({ [header]: 'x' })).delegatedSession).toBe(true)
    expect(actorFromGateway(gateway()).delegatedSession).toBe(false)
  })
  test('na sessão de perfil, a conta é a do responsável e o lugar é do perfil', () => {
    const guardian = '9b8c7d6e-5f4a-4b3c-9d2e-1f0a9b8c7d6e'
    const actor = actorFromGateway(gateway({ 'x-auth-account-id': guardian }))
    expect(actor).toEqual({
      subjectId: USER,
      accountId: guardian,
      role: 'admin',
      delegatedSession: true,
    })
    expect(() => actorFromGateway(gateway({ 'x-auth-account-id': 'nao-e-uuid' }))).toThrow(
      'Autenticação necessária',
    )
  })
})

describe('regra da construção', () => {
  const policy = new ConstructionTeamPolicy()
  const actor = (role: string, delegatedSession = false) => ({
    subjectId: USER,
    accountId: USER,
    role,
    delegatedSession,
  })
  test('a equipe abre sala e entra; o resto não', async () => {
    for (const role of ['superadmin', 'admin', 'staff']) {
      expect((await policy.authorizeRoom({ actor: actor(role) })).allowed).toBe(true)
      expect((await policy.authorizeSeat({ actor: actor(role) })).allowed).toBe(true)
    }
    for (const role of ['member', 'parent', 'teacher', 'student', '']) {
      expect(await policy.authorizeRoom({ actor: actor(role) })).toEqual({
        allowed: false,
        reason: 'HOSTING_UNAVAILABLE',
      })
      expect(await policy.authorizeSeat({ actor: actor(role) })).toEqual({
        allowed: false,
        reason: 'SPACE_FORBIDDEN',
      })
    }
    expect((await policy.authorizeRoom({ actor: actor('admin', true) })).allowed).toBe(false)
  })
})

describe('HTTP das salas', () => {
  test('sem o token interno da borda nada chega ao serviço', async () => {
    let called = false
    const handle = api({
      create: async () => {
        called = true
        throw new Error('não deveria chegar')
      },
    })
    const headers = gateway()
    headers.delete('x-internal-token')
    const response = await handle(
      new Request('http://mp/v1/rooms', { method: 'POST', headers, body: '{}' }),
    )
    expect(response.status).toBe(401)
    const wrong = gateway({ 'x-internal-token': 'outro-token-qualquer-000' })
    expect(
      (await handle(new Request('http://mp/v1/rooms', { method: 'POST', headers: wrong }))).status,
    ).toBe(401)
    expect(called).toBe(false)
  })

  test('a identidade vem só da borda, nunca do corpo', async () => {
    let seen: unknown
    const handle = api({
      create: async (actor, input) => {
        seen = { actor, input }
        return {
          roomId: 'r',
          generation: 1,
          authorSlot: 1,
          revision: 'r1',
          status: 'reserved',
          reservedUntil: '2026-12-07T12:00:30.000Z',
        }
      },
    })
    const response = await handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway({ 'idempotency-key': 'chave-de-teste-00001' }),
        body: JSON.stringify({
          publicationId: 'p',
          subjectId: 'outra-pessoa',
          role: 'superadmin',
        }),
      }),
    )
    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual({
      actor: { subjectId: USER, accountId: USER, role: 'admin', delegatedSession: false },
      input: { publicationId: 'p', revision: undefined, idempotencyKey: 'chave-de-teste-00001' },
    })
  })

  test('a recusa tipada sai com o código do contrato e o status dele, sem detalhe interno', async () => {
    const handle = api({
      reserveSeat: async () => {
        throw new RoomRefusal('PLAYER_LIMIT')
      },
      close: async () => {
        throw new Error('postgres://segredo@host/db caiu')
      },
    })
    const room = '6f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f'
    const seat = await handle(
      new Request(`http://mp/v1/rooms/${room}/seats`, {
        method: 'POST',
        headers: gateway(),
        body: JSON.stringify({ generation: 1 }),
      }),
    )
    expect(seat.status).toBe(409)
    expect(await seat.json()).toEqual({ error: { code: 'PLAYER_LIMIT' } })
    const close = await handle(
      new Request(`http://mp/v1/rooms/${room}/close`, {
        method: 'POST',
        headers: gateway(),
        body: JSON.stringify({ generation: 1 }),
      }),
    )
    expect(close.status).toBe(503)
    expect(await close.text()).not.toContain('postgres')
  })

  test('corpo grande ou que não é objeto é recusado antes do serviço', async () => {
    const handle = api({})
    const big = await handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway(),
        body: JSON.stringify({ publicationId: 'x'.repeat(5000) }),
      }),
    )
    expect(big.status).toBe(422)
    const list = await handle(
      new Request('http://mp/v1/rooms', { method: 'POST', headers: gateway(), body: '[1]' }),
    )
    expect(list.status).toBe(422)
  })

  test('saúde responde sem identidade; rota desconhecida e método errado não', async () => {
    const handle = api({})
    expect((await handle(new Request('http://mp/healthz'))).status).toBe(200)
    expect((await handle(new Request('http://mp/readyz'))).status).toBe(200)
    expect((await handle(new Request('http://mp/v1/matchmake'))).status).toBe(404)
    expect((await handle(new Request('http://mp/v1/rooms'))).status).toBe(405)
  })
})

describe('configuração', () => {
  test('em produção o token interno e o ambiente são obrigatórios; o banco é só o do serviço', () => {
    expect(() => loadEnv({ NODE_ENV: 'production', MP_DATABASE_URL: 'postgres://x' })).toThrow(
      'INTERNAL_API_TOKEN',
    )
    expect(() => loadEnv({ DATABASE_URL: 'postgres://outro-servico' })).toThrow('MP_DATABASE_URL')
    expect(
      loadEnv({
        NODE_ENV: 'production',
        APP_ENV: 'staging',
        MP_DATABASE_URL: 'postgres://x',
        INTERNAL_API_TOKEN: TOKEN,
      }).PORT,
    ).toBe(3019)
  })
})
