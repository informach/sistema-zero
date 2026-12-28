import { describe, expect, test } from 'bun:test'
import {
  createGuestPlayRoutes,
  GUEST_ROOM_PATHS,
  guestRoomUpstream,
} from '../src/server/guest-play'

// MP-46: a sessão do convidado no app Kids é um caminho PRÓPRIO (cookie próprio, Bearer próprio):
// só troca o código, lê o próprio perfil e alcança a sala (convite, pedido, lugar, jogo, lugares e
// denúncia). Nunca vira sessão de app (o `claimsToUser` continua recusando o token \`guest\`).

const ROOM = 'a0000000-0000-4000-8000-0000000000aa'
const REQ = 'b0000000-0000-4000-8000-0000000000bb'
const CODE = 'G'.repeat(43)

function rig(token: string | null = 'token-do-convidado') {
  const calls: { path: string; method: string; token: string | null; body?: unknown }[] = []
  const cookie = { value: token as string | null, sets: [] as unknown[] }
  const routes = createGuestPlayRoutes({
    readToken: async () => cookie.value,
    writeToken: async (value, expiresAt) => {
      cookie.value = value
      cookie.sets.push([value, expiresAt])
    },
    clearToken: async () => {
      cookie.value = null
      cookie.sets.push(null)
    },
    exchange: async (code) => {
      calls.push({ path: '/auth/guest/session', method: 'POST', token: null, body: { code } })
      return code === CODE
        ? {
            status: 200,
            body: {
              accessToken: 'novo-token',
              expiresAt: '2026-12-24T14:10:00.000Z',
              guest: { id: REQ, nickname: 'Raposa Roxa 14' },
            },
          }
        : { status: 404, body: { error: { code: 'NOT_FOUND' } } }
    },
    gateway: async (path, opts, bearer) => {
      calls.push({ path, method: opts.method ?? 'GET', token: bearer, body: opts.body })
      if (path.endsWith('/seats'))
        return { status: 201, body: { seat: { reservationId: 'r1', generation: 3 } } }
      if (path.endsWith('/connect'))
        return { status: 201, body: { seat: { name: 'mp', sessionId: 's' }, upgradeTicket: 't' } }
      return { status: 200, body: { ok: true } }
    },
    socketUrl: () => 'wss://borda.test',
  })
  return { routes, calls, cookie }
}

const json = (body: unknown) =>
  new Request('https://kids.test/api/convidado', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

describe('MP-45: o ambiente Python do jogo da sala para o convidado', () => {
  test('lê o jogo da sala com o Bearer do convidado; sem lugar ou de outra geração, o Members nem é perguntado', async () => {
    const asked: unknown[] = []
    const replies: Record<string, { status: number; body: unknown }> = {
      [`/multiplayer/v1/rooms/${ROOM}/artifact`]: {
        status: 403,
        body: { error: { code: 'SPACE_FORBIDDEN' } },
      },
    }
    const calls: string[] = []
    const routes = createGuestPlayRoutes({
      readToken: async () => 'token-do-convidado',
      writeToken: async () => {},
      clearToken: async () => {},
      exchange: async () => ({ status: 404, body: null }),
      gateway: async (path, opts, bearer) => {
        calls.push(`${opts.method} ${path} ${bearer}`)
        return replies[path] ?? { status: 503, body: null }
      },
      members: {
        authorizeMultiplayerRoomRuntime: async (input) => {
          asked.push(input)
          return { status: 503, body: null }
        },
      },
    })
    const ask = (body: unknown) =>
      routes.room.POST(json(body), ctx(['salas', ROOM, 'ambiente-python']))
    expect((await ask({ generation: 2 })).status).toBe(403)
    replies[`/multiplayer/v1/rooms/${ROOM}/artifact`] = {
      status: 200,
      body: { project: {}, generation: 5 },
    }
    expect((await ask({ generation: 2 })).status).toBe(409)
    expect((await ask({ generation: 'x' })).status).toBe(400)
    expect(calls).toEqual([
      `GET /multiplayer/v1/rooms/${ROOM}/artifact token-do-convidado`,
      `GET /multiplayer/v1/rooms/${ROOM}/artifact token-do-convidado`,
    ])
    expect(asked).toEqual([])
    // Por GET, não existe.
    expect(
      (
        await routes.room.GET(
          new Request('https://kids.test'),
          ctx(['salas', ROOM, 'ambiente-python']),
        )
      ).status,
    ).toBe(404)
  })
})

describe('a sessão do convidado (só a sala)', () => {
  test('o código de entrada vira o cookie próprio; o token nunca volta ao navegador', async () => {
    const { routes, cookie, calls } = rig(null)
    const response = await routes.session.POST(json({ code: CODE }))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toEqual({ guest: { nickname: 'Raposa Roxa 14' } })
    expect(JSON.stringify(body).includes('novo-token')).toBe(false)
    expect(cookie.value).toBe('novo-token')
    expect(calls).toEqual([
      { path: '/auth/guest/session', method: 'POST', token: null, body: { code: CODE } },
    ])
  })

  test('código fora da forma não chega ao Auth; o recusado não grava nada', async () => {
    const { routes, cookie, calls } = rig(null)
    expect((await routes.session.POST(json({ code: 'curto' }))).status).toBe(400)
    expect((await routes.session.POST(json({ code: CODE, extra: 1 }))).status).toBe(400)
    expect(calls).toEqual([])
    expect((await routes.session.POST(json({ code: 'H'.repeat(43) }))).status).toBe(404)
    expect(cookie.value).toBeNull()
  })

  test('sair apaga a sessão do convidado neste aparelho', async () => {
    const { routes, cookie } = rig()
    expect((await routes.leave.POST()).status).toBe(200)
    expect(cookie.value).toBeNull()
  })

  test('sem o cookie do convidado, nada segue para a borda', async () => {
    const { routes, calls } = rig(null)
    expect((await routes.me.GET()).status).toBe(401)
    expect(
      (await routes.room.GET(new Request('https://kids.test'), ctx(['salas', ROOM, 'jogo'])))
        .status,
    ).toBe(401)
    expect(calls).toEqual([])
  })

  test('cada rota da sala segue com o Bearer do convidado, só as da lista', async () => {
    const { routes, calls } = rig()
    await routes.me.GET()
    await routes.room.POST(json({ code: CODE }), ctx(['convites', 'consulta']))
    await routes.room.POST(json({ code: CODE }), ctx(['convites', 'pedido']))
    await routes.room.GET(new Request('https://kids.test'), ctx(['pedidos', REQ]))
    await routes.room.POST(json({}), ctx(['pedidos', REQ, 'cancelar']))
    const entrada = await routes.room.POST(json({ generation: 2 }), ctx(['salas', ROOM, 'entrada']))
    expect(await entrada.json()).toEqual({
      seat: { name: 'mp', sessionId: 's' },
      upgradeTicket: 't',
      socketUrl: 'wss://borda.test',
      generation: 3,
    })
    await routes.room.GET(new Request('https://kids.test'), ctx(['salas', ROOM, 'jogo']))
    await routes.room.GET(new Request('https://kids.test'), ctx(['salas', ROOM, 'lugares']))
    await routes.room.POST(json({ reason: 'other' }), ctx(['salas', ROOM, 'denuncia']))
    expect(calls.map((call) => [call.method, call.path, call.token])).toEqual([
      ['GET', '/auth/guest/me', 'token-do-convidado'],
      ['POST', '/multiplayer/v1/invitations/resolve', 'token-do-convidado'],
      ['POST', '/multiplayer/v1/invitations/request', 'token-do-convidado'],
      ['GET', `/multiplayer/v1/admissions/${REQ}`, 'token-do-convidado'],
      ['POST', `/multiplayer/v1/admissions/${REQ}/cancel`, 'token-do-convidado'],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/seats`, 'token-do-convidado'],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/connect`, 'token-do-convidado'],
      ['GET', `/multiplayer/v1/rooms/${ROOM}/artifact`, 'token-do-convidado'],
      ['GET', `/multiplayer/v1/rooms/${ROOM}/roster`, 'token-do-convidado'],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/reports`, 'token-do-convidado'],
    ])
  })

  test('fora da lista (abrir sala, fechar, convidar, decidir, tirar, curso) não sai daqui', async () => {
    const { routes, calls } = rig()
    for (const [method, parts] of [
      ['POST', ['salas']],
      ['POST', ['salas', ROOM, 'fim']],
      ['POST', ['salas', ROOM, 'convite']],
      ['GET', ['salas', ROOM, 'pedidos']],
      ['POST', ['salas', ROOM, 'pedidos', REQ, 'aprovar']],
      ['POST', ['salas', ROOM, 'participantes', REQ, 'expulsar']],
      ['GET', ['cursos', 'cade']],
      ['GET', ['salas', 'nao-e-uuid', 'jogo']],
      ['GET', ['salas', ROOM, 'entrada']],
      ['POST', ['salas', ROOM, 'jogo']],
    ] as const) {
      const request = method === 'GET' ? new Request('https://kids.test') : json({ generation: 1 })
      const handler = method === 'GET' ? routes.room.GET : routes.room.POST
      expect((await handler(request, ctx([...parts]))).status).toBe(404)
    }
    expect(calls).toEqual([])
    // Texto livre na denúncia não chega.
    expect(
      (
        await routes.room.POST(
          json({ reason: 'other', text: 'oi' }),
          ctx(['salas', ROOM, 'denuncia']),
        )
      ).status,
    ).toBe(400)
    expect(calls).toEqual([])
  })

  test('a lista das rotas é a mesma que a borda deixa o convidado alcançar', () => {
    expect(GUEST_ROOM_PATHS.length).toBe(11)
    // MP-50: o jogo Pro da sala lê o jogo da sala (só quem tem lugar), por POST.
    expect(guestRoomUpstream('POST', ['salas', ROOM, 'jogo-pro'])).toBe(
      `/multiplayer/v1/rooms/${ROOM}/artifact`,
    )
    expect(guestRoomUpstream('GET', ['salas', ROOM, 'jogo-pro'])).toBeNull()
    expect(guestRoomUpstream('GET', ['salas', ROOM, 'jogo'])).toBe(
      `/multiplayer/v1/rooms/${ROOM}/artifact`,
    )
    // MP-63: como a sala acabou, só por GET.
    expect(guestRoomUpstream('GET', ['salas', ROOM, 'como-acabou'])).toBe(
      `/multiplayer/v1/rooms/${ROOM}/outcome`,
    )
    expect(guestRoomUpstream('POST', ['salas', ROOM, 'como-acabou'])).toBeNull()
    expect(guestRoomUpstream('GET', ['salas', ROOM, 'pedidos'])).toBeNull()
  })
})

function ctx(path: string[]) {
  return { params: Promise.resolve({ path }) }
}
