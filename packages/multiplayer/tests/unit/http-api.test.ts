import { describe, expect, test } from 'bun:test'
import { PROFILE_REVOCATION_PATH } from '@sistemazero/core/multiplayer/profile-revocation'
import { PUBLICATION_WITHDRAWAL_PATH } from '@sistemazero/core/multiplayer/publication-withdrawal'
import { SUBJECT_PURGE_PATH } from '@sistemazero/core/multiplayer/subject-purge'
import type { RoomService } from '../../src/application/rooms/room.service'
import { actorFirstName } from '../../src/domain/actor'
import { RoomOriginPreparing, RoomRefusal } from '../../src/domain/room-refusal'
import { ROOMS_HTTP_ROUTES } from '../../src/infrastructure/colyseus/server'
import { loadEnv } from '../../src/infrastructure/config/env'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { createHttpApi, type HttpApiDeps } from '../../src/interfaces/http/api'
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

function api(rooms: Partial<RoomService>, extra: Partial<HttpApiDeps> = {}) {
  return createHttpApi({
    rooms: rooms as RoomService,
    internalToken: TOKEN,
    ready: async () => true,
    ...extra,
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
  test('5.5: a sessão própria vem da borda (estudo na criança, regular no adulto); outra não', () => {
    const sid = '7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d'
    expect(
      actorFromGateway(gateway({ 'x-auth-regular-session-id': sid.toUpperCase() })).session,
    ).toEqual({
      kind: 'regular',
      sessionId: sid,
      accountId: USER,
    })
    expect(
      actorFromGateway(gateway({ 'x-auth-kids-context': 'student', 'x-auth-kids-session-id': sid }))
        .session,
    ).toEqual({ kind: 'study', sessionId: sid, accountId: USER })
    // A criança na sessão de perfil: a conta dona da sessão é a do responsável.
    const guardian = '9b8c7d6e-5f4a-4b3c-9d2e-1f0a9b8c7d6e'
    expect(
      actorFromGateway(
        gateway({
          'x-auth-kids-context': 'student',
          'x-auth-kids-session-id': sid,
          'x-auth-account-id': guardian,
        }),
      ).session,
    ).toEqual({ kind: 'study', sessionId: sid, accountId: guardian })
    // Contexto Kids que não é o do estudante (suporte, escola) não tem sessão própria, nem a regular.
    expect(
      actorFromGateway(
        gateway({
          'x-auth-kids-context': 'support',
          'x-auth-kids-session-id': sid,
          'x-auth-regular-session-id': sid,
        }),
      ).session,
    ).toBeUndefined()
    // Sem cabeçalho ou fora do formato: sem sessão (a reconferência nega).
    expect(actorFromGateway(gateway()).session).toBeUndefined()
    expect(
      actorFromGateway(gateway({ 'x-auth-regular-session-id': 'nao-e-uuid' })).session,
    ).toBeUndefined()
  })
  test('MP-45: o primeiro nome do adulto vem do nome da conta que a borda injeta', () => {
    // Na sessão regular do adulto a borda não põe `x-auth-profile-name` (só na sessão de perfil e
    // na do convidado): o nome dele chega em `x-auth-user-name` (`firstName lastName`, que a borda
    // codifica quando tem acento). Lendo só o primeiro, todo pedido do adulto de outra família era
    // recusado por falta de nome (`public_nickname_required`); visto ao montar o ensaio do Família.
    const sid = '7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d'
    const adult = (name: string) =>
      actorFromGateway(gateway({ 'x-auth-regular-session-id': sid, 'x-auth-user-name': name }))
    expect(actorFirstName(adult('Marcos Ensaio'))).toBe('Marcos')
    expect(actorFirstName(adult(encodeURIComponent('Júlia Araújo')))).toBe('Júlia')
    // Sem nome nenhum, o pedido continua não nascendo.
    expect(actorFirstName(actorFromGateway(gateway({ 'x-auth-regular-session-id': sid })))).toBe(
      null,
    )
    // O nome da conta não vai à regra de direitos (o contrato do Members segue o mesmo).
    expect(adult('Marcos Ensaio').edge).not.toHaveProperty('x-auth-user-name')
  })
  test('na sessão de perfil, a conta é a do responsável e o lugar é do perfil', () => {
    const guardian = '9b8c7d6e-5f4a-4b3c-9d2e-1f0a9b8c7d6e'
    const actor = actorFromGateway(gateway({ 'x-auth-account-id': guardian }))
    expect(actor).toEqual({
      subjectId: USER,
      accountId: guardian,
      role: 'admin',
      delegatedSession: true,
      // Só os x-auth-* de identidade, como a borda os deu, para a regra de direitos (5.1).
      edge: {
        'x-auth-user-id': USER,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
        'x-auth-account-id': guardian,
      },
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
          origin: { kind: 'publication', publicationId: 'p' },
          subjectId: 'outra-pessoa',
          role: 'superadmin',
        }),
      }),
    )
    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual({
      actor: {
        subjectId: USER,
        accountId: USER,
        role: 'admin',
        delegatedSession: false,
        // O corpo não entra na identidade da borda: só os cabeçalhos injetados pelo gateway.
        edge: {
          'x-auth-user-id': USER,
          'x-auth-user-role': 'admin',
          'x-auth-user-status': 'active',
        },
      },
      input: {
        origin: { kind: 'publication', publicationId: 'p' },
        idempotencyKey: 'chave-de-teste-00001',
      },
    })
  })

  test('a criação leva o sinal de quem pediu: a borda que desiste cancela a leitura e a transação', async () => {
    let seen: AbortSignal | undefined
    const handle = api({
      create: async (_actor, _input, options) => {
        seen = options?.signal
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
    const controller = new AbortController()
    const request = new Request('http://mp/v1/rooms', {
      method: 'POST',
      headers: gateway({ 'idempotency-key': 'chave-de-teste-00001' }),
      body: JSON.stringify({ origin: { kind: 'publication', publicationId: 'p' } }),
      signal: controller.signal,
    })
    expect((await handle(request)).status).toBe(201)
    expect(seen).toBeDefined()
    expect(seen?.aborted).toBe(false)
    controller.abort()
    expect(seen?.aborted).toBe(true)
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

  test('Mundo 3D: com o mapa em preparo, a criação responde 202 com o prazo (não é falha do serviço)', async () => {
    const created = (refusal: Error) =>
      api({
        create: async () => {
          throw refusal
        },
      })(
        new Request('http://mp/v1/rooms', {
          method: 'POST',
          headers: gateway({ 'idempotency-key': 'chave-de-teste-00001' }),
          body: JSON.stringify({ origin: { kind: 'publication', publicationId: 'p' } }),
        }),
      )
    const preparing = await created(new RoomOriginPreparing(3_000))
    // Um 503 contaria como falha do serviço no disjuntor e na saúde da borda, a cada repetição.
    expect(preparing.status).toBe(202)
    expect(await preparing.json()).toEqual({ preparing: { retryAfterMs: 3_000 } })
    const refused = await created(
      new RoomRefusal('RULES_INVALID', undefined, { hint: 'world-pending' }),
    )
    expect(refused.status).toBe(422)
    expect(await refused.json()).toEqual({
      error: { code: 'RULES_INVALID', hint: 'world-pending' },
    })
  })

  test('corpo grande ou que não é objeto é recusado antes do serviço', async () => {
    const room = '6f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f'
    let created = 0
    const handle = api({
      create: async () => {
        created++
        throw new RoomRefusal('OWNERSHIP_UNRESOLVED')
      },
    })
    // Lugar, conexão e fim leem até 4 KiB; só a criação (a cópia assinada do projeto) lê mais.
    const seat = await handle(
      new Request(`http://mp/v1/rooms/${room}/seats`, {
        method: 'POST',
        headers: gateway(),
        body: JSON.stringify({ generation: 1, pad: 'x'.repeat(5000) }),
      }),
    )
    expect(seat.status).toBe(422)
    const signedPlan = await handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway({ 'idempotency-key': 'chave-de-teste-00001' }),
        body: JSON.stringify({ origin: { kind: 'saved-project', pad: 'x'.repeat(60_000) } }),
      }),
    )
    expect(signedPlan.status).toBe(503)
    expect(created).toBe(1)
    const big = await handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway(),
        body: JSON.stringify({ origin: { pad: 'x'.repeat(300 * 1024) } }),
      }),
    )
    expect(big.status).toBe(422)
    expect(created).toBe(1)
    const list = await handle(
      new Request('http://mp/v1/rooms', { method: 'POST', headers: gateway(), body: '[1]' }),
    )
    expect(list.status).toBe(422)
  })

  test('o jogo da sala sai só por GET, com a identidade da borda, para quem tem lugar', async () => {
    const room = '6f1c2d3e-4b5a-4c6d-8e7f-0a1b2c3d4e5f'
    const seen: unknown[] = []
    const handle = api(
      {},
      {
        artifact: async (actor, roomId) => {
          seen.push([actor.subjectId, roomId])
          if (actor.role !== 'admin') throw new RoomRefusal('SPACE_FORBIDDEN')
          return { project: { id: 'p' }, rules: { r: 1 }, declarationRules: { d: 1 } }
        },
      },
    )
    const ok = await handle(
      new Request(`http://mp/v1/rooms/${room}/artifact`, { headers: gateway() }),
    )
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual({
      project: { id: 'p' },
      rules: { r: 1 },
      declarationRules: { d: 1 },
    })
    expect(seen).toEqual([[USER, room]])
    const refused = await handle(
      new Request(`http://mp/v1/rooms/${room}/artifact`, {
        headers: gateway({ 'x-auth-user-role': 'staff' }),
      }),
    )
    expect(refused.status).toBe(403)
    const posted = await handle(
      new Request(`http://mp/v1/rooms/${room}/artifact`, {
        method: 'POST',
        headers: gateway(),
        body: '{}',
      }),
    )
    expect(posted.status).toBe(405)
    const anonymous = gateway()
    anonymous.delete('x-internal-token')
    expect(
      (await handle(new Request(`http://mp/v1/rooms/${room}/artifact`, { headers: anonymous })))
        .status,
    ).toBe(401)
  })

  test('toda rota da API está no roteador do servidor das salas, com o método dela', () => {
    // O roteador do Colyseus só repassa o que está registrado: sem isso, a rota responde 404 no
    // serviço de verdade, mesmo com a API pronta (achado no ponta a ponta da 6.4).
    const expected: Array<readonly [string, 'POST' | 'GET']> = [
      ['/healthz', 'GET'],
      ['/readyz', 'GET'],
      ['/v1/rooms', 'POST'],
      ['/v1/rooms/:roomId/seats', 'POST'],
      ['/v1/rooms/:roomId/close', 'POST'],
      ['/v1/rooms/:roomId/connect', 'POST'],
      ['/v1/rooms/:roomId/artifact', 'GET'],
      ['/v1/rooms/:roomId/invitations', 'POST'],
      ['/v1/rooms/:roomId/admissions', 'GET'],
      ['/v1/rooms/:roomId/admissions/:requestId/:verdict', 'POST'],
      ['/v1/rooms/:roomId/participants', 'GET'],
      ['/v1/rooms/:roomId/participants/:profileId/kick', 'POST'],
      ['/v1/rooms/:roomId/reports', 'POST'],
      ['/v1/invitations/resolve', 'POST'],
      ['/v1/invitations/request', 'POST'],
      ['/v1/admissions/:requestId', 'GET'],
      // MP-45: quem pediu cancela; quem tem lugar vê os lugares.
      ['/v1/admissions/:requestId/cancel', 'POST'],
      ['/v1/rooms/:roomId/roster', 'GET'],
      // MP-63: como a sala acabou (a tela de fim).
      ['/v1/rooms/:roomId/outcome', 'GET'],
      // 5.3b: o responsável da criança de outra família.
      ['/v1/guardian/children/:profileId/admissions', 'GET'],
      ['/v1/guardian/children/:profileId/trusted-links', 'GET'],
      ['/v1/guardian/admissions/:requestId/:verdict', 'POST'],
      ['/v1/guardian/trusted-links/:linkId/revoke', 'POST'],
      ['/internal/v1/socket-route', 'POST'],
      ['/internal/v1/node', 'GET'],
      ['/internal/v1/metrics', 'GET'],
      ['/internal/v1/drain', 'POST'],
      ['/internal/v1/rooms/:roomId/recover', 'POST'],
      ['/internal/v1/rooms/:roomId/shutdown', 'POST'],
      ['/internal/v1/rooms/:roomId/remove', 'POST'],
      // 5.5c: o aviso imediato e o repasse ao nó dono.
      [PROFILE_REVOCATION_PATH, 'POST'],
      ['/internal/v1/rooms/:roomId/recheck', 'POST'],
      // MP-25: a publicação retirada (do Hub) e o repasse ao nó dono.
      [PUBLICATION_WITHDRAWAL_PATH, 'POST'],
      ['/internal/v1/rooms/:roomId/publication-check', 'POST'],
      // MP-55: a exclusão pedida pelo Members.
      [SUBJECT_PURGE_PATH, 'POST'],
    ]
    expect([...ROOMS_HTTP_ROUTES].sort()).toEqual(expected.sort())
  })

  test('6.6: rotas entre os nós só com o token interno; sem token configurado, nada', async () => {
    const internal = {
      recover: async () => ({ status: 'restored', generation: 2, cursor: 0 }),
      shutdown: async () => {},
      drain: async () => ({ nodeId: 'n' }),
      status: async () => ({ node: 'n' }),
    }
    const handle = api({}, { internal })
    const room = '3b2e8f2a-5d6c-4e7f-9a8b-1c2d3e4f5a6b'
    const post = (
      path: string,
      body: unknown,
      headers = new Headers({ 'x-internal-token': TOKEN }),
    ) =>
      handle(
        new Request(`http://mp${path}`, { method: 'POST', headers, body: JSON.stringify(body) }),
      )
    for (const path of [
      '/internal/v1/socket-route',
      '/internal/v1/drain',
      `/internal/v1/rooms/${room}/recover`,
      `/internal/v1/rooms/${room}/shutdown`,
    ]) {
      expect((await post(path, {}, new Headers())).status).toBe(401)
      expect((await post(path, {}, new Headers({ 'x-internal-token': 'errado' }))).status).toBe(401)
    }
    expect((await handle(new Request('http://mp/internal/v1/node'))).status).toBe(401)
    const unset = createHttpApi({
      rooms: {} as RoomService,
      internalToken: undefined,
      ready: async () => true,
      internal,
    })
    expect(
      (await unset(new Request('http://mp/internal/v1/node', { headers: new Headers() }))).status,
    ).toBe(503)
    // Réplica única (sem roteamento): o socket é sempre deste processo.
    const routed = await post('/internal/v1/socket-route', {
      binding: 'proc_a',
      roomId: room,
      generation: 1,
    })
    expect(await routed.json()).toEqual({ self: true })
    expect(
      await (await post(`/internal/v1/rooms/${room}/recover`, { generation: 1 })).json(),
    ).toEqual({ status: 'restored', generation: 2, cursor: 0 })
  })

  test('6.6: drenando, o nó não abre sala nem troca reserva por bilhete; repasse não repassa de novo', async () => {
    let created = 0
    const handle = api(
      {
        create: async () => {
          created++
          return {} as Awaited<ReturnType<RoomService['create']>>
        },
      },
      {
        accepting: () => false,
        connect: async () => ({ seat: {}, upgradeTicket: 't' }),
        routing: {
          owner: async () => ({
            ok: true,
            owner: {
              node: 'b',
              binding: 'proc_b',
              address: 'http://10.0.0.2:3019',
              release: 'r',
              kernelHash: 'a'.repeat(64),
              formats: { checkpoint: 1, journal: 1 },
              state: 'ready',
              rooms: 0,
              capacity: 1,
              expiresAt: 1,
            },
          }),
          forward: async () => new Response('{"repassado":true}', { status: 201 }),
          socketRoute: async () => ({ ok: true, route: 'self' }),
        },
      },
    )
    const create = await handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway({ 'idempotency-key': 'chave-de-idempotencia-0001' }),
        body: JSON.stringify({ origin: { kind: 'saved-project' } }),
      }),
    )
    expect(create.status).toBe(503)
    expect(created).toBe(0)
    const room = '3b2e8f2a-5d6c-4e7f-9a8b-1c2d3e4f5a6b'
    const connect = (headers: Headers) =>
      handle(
        new Request(`http://mp/v1/rooms/${room}/connect`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ generation: 1, reservationId: room }),
        }),
      )
    // O dono é outro nó: o pedido segue para ele (a drenagem deste não importa).
    expect(await (await connect(gateway())).json()).toEqual({ repassado: true })
    // Um pedido que já veio repassado nunca dá segundo salto.
    expect((await connect(gateway({ 'x-mp-forwarded': '1' }))).status).toBe(503)
  })

  test('corpo que para no meio, abaixo do teto, é recusado no prazo da leitura', async () => {
    let created = 0
    const handle = api(
      {
        create: async () => {
          created++
          throw new RoomRefusal('OWNERSHIP_UNRESOLVED')
        },
      },
      { bodyDeadlineMs: 200 },
    )
    let sent = 0
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent >= 16 * 1024) return new Promise(() => {})
        sent += 8 * 1024
        controller.enqueue(new Uint8Array(8 * 1024).fill(32))
      },
    })
    // O corpo em fluxo exige `duplex` (fora dos tipos do RequestInit do Bun).
    const init: RequestInit & { duplex: 'half' } = {
      method: 'POST',
      headers: gateway({ 'idempotency-key': 'chave-de-teste-00001' }),
      body,
      duplex: 'half',
    }
    const started = performance.now()
    const response = await handle(new Request('http://mp/v1/rooms', init))
    expect(response.status).toBe(422)
    expect(performance.now() - started).toBeLessThan(2_000)
    expect(created).toBe(0)
  })

  test('saúde responde sem identidade; rota desconhecida e método errado não', async () => {
    const handle = api({})
    expect((await handle(new Request('http://mp/healthz'))).status).toBe(200)
    expect((await handle(new Request('http://mp/readyz'))).status).toBe(200)
    expect((await handle(new Request('http://mp/v1/matchmake'))).status).toBe(404)
    expect((await handle(new Request('http://mp/v1/rooms'))).status).toBe(405)
  })
})

/** MP-59: o que um ambiente implantado (`APP_ENV`) exige além do token: Redis dos nós e bucket. */
const DEPLOYED_DURABILITY = Object.freeze({
  MP_REDIS_URL: 'redis://default:segredo@redis.railway.internal:6379',
  MP_NODE_REGISTRY_KEY: 'r'.repeat(32),
  MP_NODE_ADDRESS: 'auto',
  MP_CHECKPOINT_R2_BUCKET: 'sz-multiplayer-checkpoints-staging',
  R2_ACCOUNT_ID: 'conta',
  R2_ACCESS_KEY_ID: 'chave',
  R2_SECRET_ACCESS_KEY: 'segredo',
  MP_JOURNAL_KEYS: `k1:${Buffer.alloc(32, 7).toString('base64')}`,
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
        ...DEPLOYED_DURABILITY,
      }).PORT,
    ).toBe(3019)
  })

  test('o Python do analisador (MP-22) é opcional e só por caminho absoluto', () => {
    const base = { MP_DATABASE_URL: 'postgres://x' }
    expect(loadEnv(base).MP_PYTHON_EXECUTABLE).toBeUndefined()
    expect(
      loadEnv({ ...base, MP_PYTHON_EXECUTABLE: '/opt/python/bin/python3.14' }).MP_PYTHON_EXECUTABLE,
    ).toBe('/opt/python/bin/python3.14')
    // Nada de procurar no PATH: o executável vem só da configuração confiável.
    expect(() => loadEnv({ ...base, MP_PYTHON_EXECUTABLE: 'python3' })).toThrow(
      'MP_PYTHON_EXECUTABLE',
    )
  })
})

describe('configuração da foto do Mundo 3D', () => {
  test('o studio-runtime e o segredo próprio são opcionais; pendente conta como ausente; produção só https', () => {
    const base = { MP_DATABASE_URL: 'postgres://x' }
    const secret = 's'.repeat(32)
    expect(loadEnv(base).MP_WORLD_MAP_SECRET).toBeUndefined()
    expect(
      loadEnv({ ...base, MP_WORLD_MAP_RUNTIME_URL: 'pendente', MP_WORLD_MAP_SECRET: 'pendente' }),
    ).toMatchObject({ MP_WORLD_MAP_RUNTIME_URL: undefined, MP_WORLD_MAP_SECRET: undefined })
    expect(() => loadEnv({ ...base, MP_WORLD_MAP_SECRET: 'curto' })).toThrow('MP_WORLD_MAP_SECRET')
    const production = {
      ...base,
      NODE_ENV: 'production',
      APP_ENV: 'staging',
      INTERNAL_API_TOKEN: 't'.repeat(32),
      ...DEPLOYED_DURABILITY,
      MP_WORLD_MAP_SECRET: secret,
    }
    expect(() =>
      loadEnv({ ...production, MP_WORLD_MAP_RUNTIME_URL: 'http://runtime.interno' }),
    ).toThrow('MP_WORLD_MAP_RUNTIME_URL')
    expect(
      loadEnv({ ...production, MP_WORLD_MAP_RUNTIME_URL: 'https://runtime.example' })
        .MP_WORLD_MAP_RUNTIME_URL,
    ).toBe('https://runtime.example')
  })
})

describe('HTTP dos convites (5.3a)', () => {
  const ROOM = '2b7748bc-d3e3-4aff-bd94-3f514b53c44f'
  const REQUEST = '9df1b493-4cea-4b36-bec8-7299f054c17d'
  function invitations(calls: unknown[]) {
    return {
      issue: async (actor: { subjectId: string }, roomId: string) => {
        calls.push(['issue', actor.subjectId, roomId])
        return { invitation: { id: REQUEST, code: 'c', expiresAt: 'x' } }
      },
      resolve: async (code: unknown) => {
        calls.push(['resolve', code])
        return { invitation: { audience: 'kids', expiresAt: 'x' } }
      },
      request: async (actor: { subjectId: string }, code: unknown) => {
        calls.push(['request', actor.subjectId, code])
        return { request: { id: REQUEST, status: 'pending', room: null } }
      },
      status: async (_actor: unknown, id: string) => {
        calls.push(['status', id])
        return { request: { id, status: 'pending', room: null } }
      },
      pending: async (_actor: unknown, roomId: string) => {
        calls.push(['pending', roomId])
        return { requests: [] }
      },
      decide: async (_actor: unknown, roomId: string, id: string, verdict: string) => {
        calls.push(['decide', roomId, id, verdict])
        return { request: { id, status: 'approved', room: null } }
      },
      cancel: async (actor: { subjectId: string }, id: string) => {
        calls.push(['cancel', actor.subjectId, id])
        return { request: { id, status: 'cancelled', room: null } }
      },
      roster: async (actor: { subjectId: string }, roomId: string) => {
        calls.push(['roster', actor.subjectId, roomId])
        return { players: [] }
      },
      outcome: async (actor: { subjectId: string }, roomId: string) => {
        calls.push(['outcome', actor.subjectId, roomId])
        return { outcome: 'staff' }
      },
    } as unknown as NonNullable<HttpApiDeps['invitations']>
  }
  const send = (handle: ReturnType<typeof api>, method: string, path: string, body?: unknown) =>
    handle(
      new Request(`http://mp${path}`, {
        method,
        headers: gateway(),
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )

  test('cada rota chama a operação certa, com a identidade da borda', async () => {
    const calls: unknown[] = []
    const handle = api({}, { invitations: invitations(calls) })
    expect((await send(handle, 'POST', `/v1/rooms/${ROOM}/invitations`, {})).status).toBe(201)
    expect((await send(handle, 'POST', '/v1/invitations/resolve', { code: 'abc' })).status).toBe(
      200,
    )
    expect((await send(handle, 'POST', '/v1/invitations/request', { code: 'abc' })).status).toBe(
      201,
    )
    expect((await send(handle, 'GET', `/v1/admissions/${REQUEST}`)).status).toBe(200)
    expect((await send(handle, 'GET', `/v1/rooms/${ROOM}/admissions`)).status).toBe(200)
    expect(
      (await send(handle, 'POST', `/v1/rooms/${ROOM}/admissions/${REQUEST}/approve`, {})).status,
    ).toBe(200)
    expect(calls).toEqual([
      ['issue', USER, ROOM],
      ['resolve', 'abc'],
      ['request', USER, 'abc'],
      ['status', REQUEST],
      ['pending', ROOM],
      ['decide', ROOM, REQUEST, 'approve'],
    ])
  })

  test('MP-45: cancelar o próprio pedido e ver os lugares, com a identidade da borda', async () => {
    const calls: unknown[] = []
    const handle = api({}, { invitations: invitations(calls) })
    const cancelled = await send(handle, 'POST', `/v1/admissions/${REQUEST}/cancel`, {})
    expect(cancelled.status).toBe(200)
    expect(await cancelled.json()).toEqual({
      request: { id: REQUEST, status: 'cancelled', room: null },
    })
    expect((await send(handle, 'GET', `/v1/rooms/${ROOM}/roster`)).status).toBe(200)
    // Método errado não chama nada.
    expect((await send(handle, 'GET', `/v1/admissions/${REQUEST}/cancel`)).status).toBe(405)
    expect((await send(handle, 'POST', `/v1/rooms/${ROOM}/roster`, {})).status).toBe(405)
    // Outra grafia não é a rota.
    expect((await send(handle, 'POST', `/v1/admissions/${REQUEST}/Cancelar`, {})).status).toBe(404)
    expect(calls).toEqual([
      ['cancel', USER, REQUEST],
      ['roster', USER, ROOM],
    ])
  })

  test('MP-63: como a sala acabou, só por GET e com a identidade da borda', async () => {
    const calls: unknown[] = []
    const handle = api({}, { invitations: invitations(calls) })
    const answer = await send(handle, 'GET', `/v1/rooms/${ROOM}/outcome`)
    expect(answer.status).toBe(200)
    expect(await answer.json()).toEqual({ outcome: 'staff' })
    expect((await send(handle, 'POST', `/v1/rooms/${ROOM}/outcome`, {})).status).toBe(405)
    expect((await send(handle, 'GET', `/v1/rooms/${ROOM}/outcomes`)).status).toBe(404)
    expect(calls).toEqual([['outcome', USER, ROOM]])
  })

  test('método errado, token ausente e serviço desligado recusam sem chamar nada', async () => {
    const calls: unknown[] = []
    const handle = api({}, { invitations: invitations(calls) })
    expect((await send(handle, 'GET', `/v1/rooms/${ROOM}/invitations`)).status).toBe(405)
    expect((await send(handle, 'POST', `/v1/admissions/${REQUEST}`, {})).status).toBe(405)
    expect((await send(handle, 'GET', '/v1/invitations/request')).status).toBe(405)
    // Outra grafia do verbo não decide nada (nem vira recusa).
    for (const verb of ['Approve', 'DENY', 'aprovar'])
      expect(
        (await send(handle, 'POST', `/v1/rooms/${ROOM}/admissions/${REQUEST}/${verb}`, {})).status,
      ).toBe(404)
    const headers = gateway()
    headers.delete('x-internal-token')
    expect(
      (
        await handle(
          new Request('http://mp/v1/invitations/resolve', {
            method: 'POST',
            headers,
            body: '{"code":"abc"}',
          }),
        )
      ).status,
    ).toBe(401)
    expect(calls).toEqual([])
    const off = api({})
    expect((await send(off, 'POST', '/v1/invitations/resolve', { code: 'abc' })).status).toBe(503)
  })
})

describe('HTTP do responsável da criança de outra família (5.3b)', () => {
  const CHILD = '5c4b3a29-1817-4615-a413-121110090807'
  const REQUEST = '9df1b493-4cea-4b36-bec8-7299f054c17d'
  const LINK = 'b1a2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'
  function guardian(calls: unknown[]) {
    return {
      guardianPending: async (actor: { subjectId: string }, profileId: string) => {
        calls.push(['pending', actor.subjectId, profileId])
        return { requests: [] }
      },
      trustedLinks: async (actor: { subjectId: string }, profileId: string) => {
        calls.push(['links', actor.subjectId, profileId])
        return { links: [] }
      },
      guardianDecide: async (
        actor: { subjectId: string },
        id: string,
        verdict: string,
        options: unknown,
      ) => {
        calls.push(['decide', actor.subjectId, id, verdict, options])
        return { request: { id, status: 'pending', room: null } }
      },
      untrust: async (actor: { subjectId: string }, id: string) => {
        calls.push(['untrust', actor.subjectId, id])
        return { revoked: true }
      },
      request: async () => {
        throw new RoomRefusal('SPACE_FORBIDDEN', 'public_nickname_required')
      },
    } as unknown as NonNullable<HttpApiDeps['invitations']>
  }
  const send = (handle: ReturnType<typeof api>, method: string, path: string, body?: unknown) =>
    handle(
      new Request(`http://mp${path}`, {
        method,
        headers: gateway(),
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )

  test('cada rota chama a operação certa, com a identidade da borda e só o "confiar" do corpo', async () => {
    const calls: unknown[] = []
    const handle = api({}, { invitations: guardian(calls) })
    expect((await send(handle, 'GET', `/v1/guardian/children/${CHILD}/admissions`)).status).toBe(
      200,
    )
    expect((await send(handle, 'GET', `/v1/guardian/children/${CHILD}/trusted-links`)).status).toBe(
      200,
    )
    expect(
      (await send(handle, 'POST', `/v1/guardian/admissions/${REQUEST}/approve`, { trust: true }))
        .status,
    ).toBe(200)
    expect((await send(handle, 'POST', `/v1/guardian/admissions/${REQUEST}/deny`)).status).toBe(200)
    expect(
      (await send(handle, 'POST', `/v1/guardian/trusted-links/${LINK}/revoke`, {})).status,
    ).toBe(200)
    expect(calls).toEqual([
      ['pending', USER, CHILD],
      ['links', USER, CHILD],
      ['decide', USER, REQUEST, 'approve', { trust: true }],
      ['decide', USER, REQUEST, 'deny', {}],
      ['untrust', USER, LINK],
    ])
  })

  test('identidade no corpo, outro verbo ou outro método não decidem nada', async () => {
    const calls: unknown[] = []
    const handle = api({}, { invitations: guardian(calls) })
    for (const body of [{ trust: 'sim' }, { guardianAccountId: USER }, { profileId: CHILD }])
      expect(
        (await send(handle, 'POST', `/v1/guardian/admissions/${REQUEST}/approve`, body)).status,
      ).toBe(422)
    for (const verb of ['Approve', 'aprovar', 'trust'])
      expect(
        (await send(handle, 'POST', `/v1/guardian/admissions/${REQUEST}/${verb}`, {})).status,
      ).toBe(404)
    expect(
      (await send(handle, 'POST', `/v1/guardian/children/${CHILD}/admissions`, {})).status,
    ).toBe(405)
    expect((await send(handle, 'GET', `/v1/guardian/trusted-links/${LINK}/revoke`)).status).toBe(
      405,
    )
    expect(calls).toEqual([])
  })

  test('a recusa do pedido de outra família diz o motivo para a tela', async () => {
    const handle = api({}, { invitations: guardian([]) })
    const response = await send(handle, 'POST', '/v1/invitations/request', { code: 'abc' })
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({
      error: { code: 'SPACE_FORBIDDEN', reason: 'public_nickname_required' },
    })
  })
})

describe('HTTP da denúncia (5.3c)', () => {
  test('a denúncia leva só o motivo do corpo e a identidade da borda', async () => {
    const calls: unknown[] = []
    const handle = api(
      {},
      {
        invitations: {
          report: async (actor: { subjectId: string }, roomId: string, reason: unknown) => {
            calls.push([actor.subjectId, roomId, reason])
            return { reported: true }
          },
        } as unknown as NonNullable<HttpApiDeps['invitations']>,
      },
    )
    const ROOM = '2b7748bc-d3e3-4aff-bd94-3f514b53c44f'
    const report = (body: unknown) =>
      handle(
        new Request(`http://mp/v1/rooms/${ROOM}/reports`, {
          method: 'POST',
          headers: gateway(),
          body: JSON.stringify(body),
        }),
      )
    expect((await report({ reason: 'other', reporterProfileId: 'outra' })).status).toBe(422)
    expect((await report({ reason: 'texto livre' })).status).toBe(422)
    expect(calls).toEqual([])
    expect((await report({ reason: 'other' })).status).toBe(201)
    expect(calls).toEqual([[USER, ROOM, 'other']])
  })
})

describe('HTTP da expulsão (5.3c)', () => {
  const ROOM = '2b7748bc-d3e3-4aff-bd94-3f514b53c44f'
  const PERSON = 'fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f'

  test('quem hospeda expulsa e a sala aberta é avisada; outro método não chama nada', async () => {
    const calls: unknown[] = []
    const handle = api(
      {},
      {
        invitations: {
          kick: async (actor: { subjectId: string }, roomId: string, profileId: string) => {
            calls.push(['kick', actor.subjectId, roomId, profileId])
            return { kicked: true }
          },
        } as unknown as NonNullable<HttpApiDeps['invitations']>,
        onParticipantRemoved: async (roomId, profileId, owner) => {
          calls.push(['removed', roomId, profileId, owner])
        },
      },
    )
    const path = `http://mp/v1/rooms/${ROOM}/participants/${PERSON}/kick`
    expect(
      (await handle(new Request(path, { method: 'POST', headers: gateway(), body: '{}' }))).status,
    ).toBe(200)
    expect((await handle(new Request(path, { method: 'GET', headers: gateway() }))).status).toBe(
      405,
    )
    expect(calls).toEqual([
      ['kick', USER, ROOM, PERSON],
      ['removed', ROOM, PERSON, 'self'],
    ])
  })

  test('o aviso interno de outro nó tira a pessoa só com id válido', async () => {
    const removed: unknown[] = []
    const handle = api(
      {},
      {
        internal: {
          recover: async () => ({}),
          shutdown: async () => {},
          remove: async (roomId, profileId) => {
            removed.push([roomId, profileId])
          },
          drain: async () => ({}),
          status: async () => ({}),
        },
      },
    )
    const send = (body: unknown) =>
      handle(
        new Request(`http://mp/internal/v1/rooms/${ROOM}/remove`, {
          method: 'POST',
          headers: gateway(),
          body: JSON.stringify(body),
        }),
      )
    expect((await send({ profileId: PERSON })).status).toBe(200)
    expect((await send({ profileId: 'não-é-id' })).status).toBe(422)
    expect(removed).toEqual([[ROOM, PERSON]])
  })
})

describe('aviso imediato do Members e do Auth (5.5c)', () => {
  const REVOCATION = 'r'.repeat(40)
  const notice = { accountId: USER, profileIds: [], reason: 'account_status' }
  const send = (
    handle: (request: Request) => Promise<Response>,
    headers: Record<string, string>,
    body: unknown,
    path = '/internal/v1/revocations',
  ) =>
    handle(
      new Request(`http://mp.test${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )

  test('só com o token próprio do aviso, corpo estrito; o token entre os nós não serve', async () => {
    const seen: unknown[] = []
    const handle = api(
      {},
      {
        revocations: {
          token: REVOCATION,
          service: {
            async notify(input) {
              seen.push(input)
              return { rooms: 2 }
            },
          },
        },
      },
    )
    const ok = await send(handle, { 'x-multiplayer-revocation-token': REVOCATION }, notice)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ rooms: 2 })
    expect(seen).toEqual([notice])
    expect((await send(handle, {}, notice)).status).toBe(401)
    expect((await send(handle, { 'x-internal-token': TOKEN }, notice)).status).toBe(401)
    expect(
      (await send(handle, { 'x-multiplayer-revocation-token': 'outro'.repeat(8) }, notice)).status,
    ).toBe(401)
    for (const body of [
      { ...notice, extra: true },
      { accountId: null, profileIds: [], reason: 'account_status' },
      { ...notice, reason: 'qualquer' },
    ])
      expect(
        (await send(handle, { 'x-multiplayer-revocation-token': REVOCATION }, body)).status,
      ).toBe(422)
    expect(seen).toHaveLength(1)
  })

  test('sem o token configurado, a rota do aviso não existe', async () => {
    const handle = api({}, {})
    expect(
      (await send(handle, { 'x-multiplayer-revocation-token': REVOCATION }, notice)).status,
    ).toBe(404)
  })

  test('entre os nós, a sala dona recebe o aviso pela rota interna', async () => {
    const seen: unknown[] = []
    const room = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
    const handle = api(
      {},
      {
        internal: {
          recover: async () => ({}),
          shutdown: async () => {},
          drain: async () => ({}),
          status: async () => ({}),
          async recheck(roomId, input) {
            seen.push([roomId, input])
          },
        },
      },
    )
    const path = `/internal/v1/rooms/${room}/recheck`
    expect((await send(handle, { 'x-internal-token': TOKEN }, notice, path)).status).toBe(200)
    expect(seen).toEqual([[room, notice]])
    expect((await send(handle, { 'x-internal-token': TOKEN }, { reason: 'x' }, path)).status).toBe(
      422,
    )
  })
})

describe('MP-25: aviso de publicação retirada do Hub', () => {
  const REVOCATION = 'r'.repeat(40)
  const PUBLICATION = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
  const notice = { publicationId: PUBLICATION, reason: 'hidden' }
  const send = (
    handle: (request: Request) => Promise<Response>,
    headers: Record<string, string>,
    body: unknown,
    path = PUBLICATION_WITHDRAWAL_PATH,
  ) =>
    handle(
      new Request(`http://mp.test${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )
  const withPublications = (seen: unknown[]) =>
    api(
      {},
      {
        revocations: {
          token: REVOCATION,
          service: { notify: async () => ({ rooms: 0 }) },
          publications: {
            async notify(input) {
              seen.push(input)
              return { rooms: 3 }
            },
          },
        },
      },
    )

  test('só com o token próprio do aviso e o corpo do contrato; o token entre os nós não serve', async () => {
    const seen: unknown[] = []
    const handle = withPublications(seen)
    const ok = await send(handle, { 'x-multiplayer-revocation-token': REVOCATION }, notice)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ rooms: 3 })
    expect(seen).toEqual([notice])
    expect((await send(handle, {}, notice)).status).toBe(401)
    expect((await send(handle, { 'x-internal-token': TOKEN }, notice)).status).toBe(401)
    for (const body of [
      { ...notice, authorId: USER },
      { publicationId: 'post-1', reason: 'hidden' },
      { publicationId: PUBLICATION, reason: 'qualquer' },
    ])
      expect(
        (await send(handle, { 'x-multiplayer-revocation-token': REVOCATION }, body)).status,
      ).toBe(422)
    expect(seen).toHaveLength(1)
  })

  test('sem o token ou sem o serviço da publicação, a rota não existe', async () => {
    expect(
      (await send(api({}, {}), { 'x-multiplayer-revocation-token': REVOCATION }, notice)).status,
    ).toBe(404)
    const onlyRevocations = api(
      {},
      { revocations: { token: REVOCATION, service: { notify: async () => ({ rooms: 0 }) } } },
    )
    expect(
      (await send(onlyRevocations, { 'x-multiplayer-revocation-token': REVOCATION }, notice))
        .status,
    ).toBe(404)
  })

  test('entre os nós, a sala dona confere a publicação pela rota interna', async () => {
    const seen: string[] = []
    const room = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
    const handle = api(
      {},
      {
        internal: {
          recover: async () => ({}),
          shutdown: async () => {},
          drain: async () => ({}),
          status: async () => ({}),
          async checkPublication(roomId) {
            seen.push(roomId)
          },
        },
      },
    )
    const path = `/internal/v1/rooms/${room}/publication-check`
    expect((await send(handle, { 'x-internal-token': TOKEN }, {}, path)).status).toBe(200)
    expect(seen).toEqual([room])
    expect((await send(handle, {}, {}, path)).status).toBe(401)
  })
})

describe('MP-54: recusa por capacidade e métricas', () => {
  const create = (handle: ReturnType<typeof api>) =>
    handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway({ 'idempotency-key': 'k-1234567890abcdef' }),
        body: JSON.stringify({ origin: { kind: 'publication' } }),
      }),
    )

  test('capacidade cheia: 503 com o código, o marcador de recusa de propósito e o prazo', async () => {
    const handle = api({
      create: async () => {
        throw new RoomRefusal('CAPACITY_REACHED', undefined, { capacityCause: 'global-rooms' })
      },
    })
    const response = await create(handle)
    expect(response.status).toBe(503)
    expect(response.headers.get('x-sz-planned-pause')).toBe('multiplayer-capacity')
    expect(response.headers.get('retry-after')).toBe('60')
    // A causa é da operação: a resposta leva só o código do contrato.
    expect(await response.json()).toEqual({ error: { code: 'CAPACITY_REACHED' } })
  })

  test('outro 503 não leva o marcador (continua falha para a borda)', async () => {
    const handle = api({
      create: async () => {
        throw new RoomRefusal('SERVICE_UNAVAILABLE')
      },
    })
    const response = await create(handle)
    expect(response.status).toBe(503)
    expect(response.headers.get('x-sz-planned-pause')).toBeNull()
  })

  test('as métricas só com o token interno, em texto do Prometheus', async () => {
    const handle = api(
      {},
      {
        internal: {
          recover: async () => ({}),
          shutdown: async () => {},
          drain: async () => ({}),
          status: async () => ({}),
          metrics: () => 'mp_rooms_local 2\n',
        },
      },
    )
    const denied = await handle(new Request('http://mp/internal/v1/metrics'))
    expect(denied.status).toBe(401)
    const response = await handle(
      new Request('http://mp/internal/v1/metrics', {
        headers: new Headers({ 'x-internal-token': TOKEN }),
      }),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/plain')
    expect(await response.text()).toBe('mp_rooms_local 2\n')
  })
})

describe('configuração da capacidade (MP-54)', () => {
  const base = { MP_DATABASE_URL: 'postgres://x' }
  test('sem valor (ou pendente), vale o teto da versão; o valor só baixa', () => {
    expect(loadEnv(base).MP_MAX_ACTIVE_ROOMS).toBeUndefined()
    expect(
      loadEnv({ ...base, MP_MAX_ACTIVE_ROOMS: 'pendente' }).MP_MAX_ACTIVE_ROOMS,
    ).toBeUndefined()
    expect(loadEnv({ ...base, MP_MAX_ACTIVE_ROOMS: '12' }).MP_MAX_ACTIVE_ROOMS).toBe(12)
    // Acima do teto sem certificado de carga: o serviço não sobe.
    expect(() => loadEnv({ ...base, MP_MAX_ACTIVE_ROOMS: '30' })).toThrow('MP_MAX_ACTIVE_ROOMS')
    for (const invalid of ['0', '-1', '2.5', 'muitas'])
      expect(() => loadEnv({ ...base, MP_MAX_ACTIVE_ROOMS: invalid })).toThrow(
        'MP_MAX_ACTIVE_ROOMS',
      )
  })

  test('o orçamento é em reais, maior que zero; ausente, o painel fica sem orçamento', () => {
    expect(loadEnv(base).MP_MONTHLY_BUDGET_BRL).toBeUndefined()
    expect(loadEnv({ ...base, MP_MONTHLY_BUDGET_BRL: '99,90' }).MP_MONTHLY_BUDGET_BRL).toBe(99.9)
    expect(loadEnv({ ...base, MP_MONTHLY_BUDGET_BRL: '100' }).MP_MONTHLY_BUDGET_BRL).toBe(100)
    for (const invalid of ['0', 'cem', '-5'])
      expect(() => loadEnv({ ...base, MP_MONTHLY_BUDGET_BRL: invalid })).toThrow(
        'MP_MONTHLY_BUDGET_BRL',
      )
  })
})
