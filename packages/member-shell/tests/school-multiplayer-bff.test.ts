import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { SignJWT } from 'jose'

/**
 * Multiplayer na escola (23/12/2026): o BFF da sala da turma no tablet (`/api/escola/salas/*`). A
 * sessão do crachá, a prova da página nas mutações, o que vai para a borda e o que nunca vai (convite,
 * identidade no corpo). Abrir a sala e o ambiente Python: `school-multiplayer-open-bff.test.ts`.
 */
mock.module('server-only', () => ({}))
const jar = new Map<string, string>()
const cookieWrites: string[] = []
mock.module('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => {
      cookieWrites.push(`${name}=${value ? 'set' : 'clear'}`)
      if (value) jar.set(name, value)
      else jar.delete(name)
    },
  }),
}))
process.env.GATEWAY_URL = 'http://gateway.test'
process.env.JWT_HS256_SECRET = 'segredo-de-teste-com-32-caracteres!'
delete process.env.JWT_JWKS_URL
const { getEnv } = await import('../src/lib/env')
const { createShell } = await import('../src/index')
const { createSchoolMultiplayerRoutes } = await import('../src/routes/school-multiplayer')
const { encodeSchoolNickname } = await import('../src/lib/school-tablet')
const shell = createShell({ cookieBase: 'test_kids', audience: 'kids', serviceName: 'kids-test' })
const routes = shell.routes
const names = shell.schoolTablet.names

const PERFIL = '22222222-2222-4222-8222-222222222222'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const OUTRA = '33333333-3333-4333-8333-000000000009'
const TABLET = '44444444-4444-4444-8444-444444444444'
const ESCOLA = '55555555-5555-4555-8555-555555555555'
const CRACHA = '66666666-6666-4666-8666-666666666666'
const SALA = '77777777-7777-4777-8777-777777777777'
const PEDIDO = '88888888-8888-4888-8888-888888888888'
const DEVICE_TOKEN = 'a'.repeat(43)

type Sent = { method: string; path: string; headers: Headers; body: unknown }
const sent: Sent[] = []
let reply: (call: Sent) => Response = () => Response.json({ ok: true })
const originalFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = originalFetch
})

async function schoolToken(
  options: { kids?: Record<string, unknown>; extra?: Record<string, unknown>; exp?: string } = {},
) {
  const env = getEnv()
  let jwt = new SignJWT({
    role: 'customer',
    status: 'active',
    typ: 'access',
    kids: options.kids ?? {
      kind: 'school',
      sessionId: SESSAO,
      deviceId: TABLET,
      institutionId: ESCOLA,
      badgeId: CRACHA,
    },
    ...options.extra,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(PERFIL)
    .setIssuedAt()
    .setExpirationTime(options.exp ?? '10m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}

function req(path: string, init: { method?: string; body?: unknown; session?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' })
  if (init.session) headers.set('x-sz-session', init.session)
  return new Request(`http://kids.test${path}`, {
    method: init.method ?? 'GET',
    headers,
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  })
}
const sala = (roomId: string) => ({ params: Promise.resolve({ roomId }) })
const pedido = (requestId: string) => ({ params: Promise.resolve({ requestId }) })

async function json(res: Response) {
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

async function signedIn() {
  jar.set(names.deviceCookie, DEVICE_TOKEN)
  jar.set(names.accessCookie, await schoolToken())
  jar.set(names.nicknameCookie, encodeSchoolNickname(SESSAO, 'Raio Azul'))
}

beforeEach(() => {
  jar.clear()
  sent.length = 0
  cookieWrites.length = 0
  reply = () => Response.json({ ok: true })
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    const call: Sent = {
      method: init?.method ?? 'GET',
      path: `${url.pathname}${url.search}`,
      headers: new Headers(init?.headers),
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    sent.push(call)
    return reply(call)
  }) as typeof fetch
})

describe('a sala da turma pelo crachá', () => {
  test('lê as salas da turma pela borda com o Bearer do tablet e confere a forma', async () => {
    await signedIn()
    reply = () =>
      Response.json({
        enabled: true,
        className: '5º A',
        rooms: [
          {
            roomId: SALA,
            generation: 2,
            hostLabel: 'Bruno T.',
            title: 'Corrida no espaço',
            players: 2,
            full: false,
          },
        ],
      })
    const ok = await json(
      await routes.schoolMultiplayer.classRooms.GET(req('/api/escola/salas', { session: SESSAO })),
    )
    expect(ok.status).toBe(200)
    expect(ok.body.className).toBe('5º A')
    expect(sent.map((c) => [c.method, c.path])).toEqual([
      ['GET', '/multiplayer/v1/school/class-rooms'],
    ])
    expect(sent[0]?.headers.get('authorization')?.startsWith('Bearer ')).toBe(true)
    // A resposta torta da borda não chega à tela.
    reply = () => Response.json({ enabled: true, rooms: 'não' })
    const torta = await routes.schoolMultiplayer.classRooms.GET(req('/api/escola/salas'))
    expect(torta.status).toBe(503)
  })

  test('sem a sessão do crachá, nada sai daqui', async () => {
    const res = await routes.schoolMultiplayer.classRooms.GET(req('/api/escola/salas'))
    expect(res.status).toBe(401)
    expect(sent.length).toBe(0)
  })

  test('pedir exige a prova da página; o corpo nunca diz a turma nem quem pede', async () => {
    await signedIn()
    const semProva = await routes.schoolMultiplayer.requestEntry.POST(
      req(`/api/escola/salas/${SALA}/pedir`, { method: 'POST', body: {} }),
      sala(SALA),
    )
    expect(semProva.status).toBe(409)
    const outra = await routes.schoolMultiplayer.requestEntry.POST(
      req(`/api/escola/salas/${SALA}/pedir`, { method: 'POST', body: {}, session: OUTRA }),
      sala(SALA),
    )
    expect(outra.status).toBe(409)
    expect(sent.length).toBe(0)
    reply = () => Response.json({ request: { id: PEDIDO, status: 'pending', room: null } })
    const res = await routes.schoolMultiplayer.requestEntry.POST(
      req(`/api/escola/salas/${SALA}/pedir`, {
        method: 'POST',
        body: { classId: SALA, profileId: PERFIL },
        session: SESSAO,
      }),
      sala(SALA),
    )
    expect(res.status).toBe(200)
    expect(sent.map((c) => [c.method, c.path, c.body])).toEqual([
      ['POST', `/multiplayer/v1/school/rooms/${SALA}/requests`, {}],
    ])
  })

  test('entrar pega o lugar e o bilhete numa ida só; o pedido e o fim seguem pela borda', async () => {
    await signedIn()
    reply = (call) =>
      call.path.endsWith('/seats')
        ? Response.json({ seat: { reservationId: 'r-1', generation: 3 } }, { status: 201 })
        : Response.json({ seat: { name: 'mp' }, upgradeTicket: 't-1' }, { status: 201 })
    // O endereço do socket entra direto (o env do processo é lido uma vez e é de todos os arquivos).
    // Entrar nunca lê o rascunho da aula (HMAC) nem pergunta ao Members do ambiente Python.
    const privados: string[] = []
    const comSocket = createSchoolMultiplayerRoutes({
      tablet: shell.schoolTablet,
      socketUrl: () => 'wss://borda.test',
      gateway: {
        gatewayFetchHmac: async (path) => {
          privados.push(path)
          return { status: 500, body: null }
        },
      },
      members: {
        authorizeMultiplayerRoomRuntime: async () => {
          privados.push('members')
          return { status: 500, body: null }
        },
      },
    }).schoolMultiplayer
    const entrada = await json(
      await comSocket.admission.POST(
        req(`/api/escola/salas/${SALA}/entrada`, {
          method: 'POST',
          body: { generation: 2 },
          session: SESSAO,
        }),
        sala(SALA),
      ),
    )
    expect(entrada.status).toBe(201)
    expect(entrada.body.generation).toBe(3)
    expect(sent.map((c) => [c.path, c.body])).toEqual([
      [`/multiplayer/v1/rooms/${SALA}/seats`, { generation: 2 }],
      [`/multiplayer/v1/rooms/${SALA}/connect`, { generation: 3, reservationId: 'r-1' }],
    ])
    expect(privados).toEqual([])
    sent.length = 0
    reply = () => Response.json({ closedBySchool: true, removedBySchool: false })
    const fim = await json(
      await routes.schoolMultiplayer.outcome.GET(
        req(`/api/escola/salas/${SALA}/como-acabou`),
        sala(SALA),
      ),
    )
    expect(fim.body).toEqual({ closedBySchool: true, removedBySchool: false })
    reply = () => Response.json({ request: { id: PEDIDO, status: 'cancelled', room: null } })
    await routes.schoolMultiplayer.cancelAdmission.POST(
      req(`/api/escola/pedidos/${PEDIDO}/cancelar`, { method: 'POST', session: SESSAO }),
      pedido(PEDIDO),
    )
    expect(sent.map((c) => c.path)).toEqual([
      `/multiplayer/v1/school/rooms/${SALA}/outcome`,
      `/multiplayer/v1/admissions/${PEDIDO}/cancel`,
    ])
  })

  test('convite não existe no tablet; abrir é só com o rascunho da aula (createRoom)', () => {
    const rotas = routes.schoolMultiplayer as Record<string, unknown>
    expect('rooms' in rotas).toBe(false)
    expect('createRoom' in rotas).toBe(true)
    expect('invitation' in rotas).toBe(false)
    expect('requestAdmission' in rotas).toBe(false)
  })
})
