import { afterEach, describe, expect, test } from 'bun:test'
import { createHmac, randomUUID } from 'node:crypto'
import { type Socket, connect as tcpConnect } from 'node:net'
import type { Logger } from '@sistemazero/core/logging'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import type { ServerWebSocket } from 'bun'
import { Elysia } from 'elysia'
import { kidsMayAccess } from '../src/application/auth/kids-access-policy'
import { type Application, createApplication } from '../src/composition-root'
import type { GatewayStore } from '../src/domain/ports/gateway-store.port'
import { SOCKET_CLOSE_CODES, type SocketTransport } from '../src/domain/ws/socket-transport.port'
import { loadEnv } from '../src/infrastructure/config/env'
import {
  type GatewayConfigInput,
  socketRouteConfigSchema,
} from '../src/infrastructure/config/gateway-config.schema'
import {
  MULTIPLAYER_SOCKET_PATH_PREFIX,
  multiplayerGatewayFromEnv,
} from '../src/infrastructure/config/multiplayer-routes'
import { protectedGatewayEvent } from '../src/infrastructure/observability/sentry'
import { createInMemoryStore } from '../src/infrastructure/store/in-memory-store'
import { trustedNodeBaseUrl } from '../src/infrastructure/ws/multiplayer-node-resolver'
import { socketRoutes } from '../src/interfaces/ws/multiplayer.routes'
import { recordingLogger } from './helpers'

/**
 * MP-20: a borda WSS de verdade. O gateway sobe escutando numa porta e o "processo dono" é um
 * servidor WebSocket real em outra porta; o cliente é o WebSocket do Bun. Nada aqui simula o
 * handshake com `fetch`. A prova com o serviço de salas, o banco e o SDK pinado mora em
 * `packages/multiplayer/tests/integration/gateway-wss.test.ts`.
 */

const TOKEN = 'token-interno-de-teste-da-borda-0001'
const ORIGIN = 'https://kids.staging.sistemazero.test'
const NODE = 'proc_A1b2C3'

/** Uma porta livre: abre um socket TCP na porta 0, lê a porta e fecha. */
function availablePort(): number {
  const listener = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data() {} } })
  const port = listener.port
  listener.stop(true)
  return port
}

const b64url = (value: Buffer | string) => Buffer.from(value).toString('base64url')
const key = (purpose: string) =>
  createHmac('sha256', TOKEN).update(`sistemazero/multiplayer/${purpose}/v1`).digest()

interface TicketClaims {
  v: number
  aud: string
  jti: string
  sub: string
  room: string
  gen: number
  node: string
  sid: string
  iat: number
  exp: number
}

/** O mesmo formato que o serviço de salas emite, escrito à parte para conferir o contrato. */
function ticket(overrides: Partial<TicketClaims> = {}, secretKey = key('upgrade-ticket')) {
  const now = Date.now()
  const claims: TicketClaims = {
    v: 1,
    aud: 'multiplayer-socket',
    jti: randomUUID(),
    sub: randomUUID(),
    room: randomUUID(),
    gen: 1,
    node: NODE,
    sid: `sess_${randomUUID().slice(0, 8)}`,
    iat: now,
    exp: now + 15_000,
    ...overrides,
  }
  const payload = b64url(JSON.stringify(claims))
  const signature = b64url(
    createHmac('sha256', secretKey).update(`mp-upgrade-ticket.v1.${payload}`).digest(),
  )
  return { claims, value: `${payload}.${signature}` }
}

/** O que o serviço responde à pergunta "onde está o dono" (6.6): status e corpo JSON. */
type RouteAnswer = { status: number; body: unknown }
type RouteCall = { body: unknown; token: string | null }

interface Upstream {
  port: number
  /** As perguntas da borda pelo dono da sala (`/internal/v1/socket-route`), fora dos upgrades. */
  routeCalls: RouteCall[]
  upgrades: { url: string; headers: Record<string, string> }[]
  received: (string | Buffer)[]
  closes: { code: number; reason: string }[]
  sockets: ServerWebSocket<unknown>[]
  stop(): void
}

/**
 * O processo dono de mentira: aceita o upgrade, devolve o que recebe e registra tudo. Também faz o
 * papel do serviço quando a borda pergunta pelo dono da sala: por padrão, "é aqui mesmo".
 */
function upstream(
  answer: (call: RouteCall) => RouteAnswer = () => ({ status: 200, body: { self: true } }),
): Upstream {
  const state: Omit<Upstream, 'port' | 'stop'> = {
    routeCalls: [],
    upgrades: [],
    received: [],
    closes: [],
    sockets: [],
  }
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request, srv) {
      const url = new URL(request.url)
      if (url.pathname === '/healthz') return new Response('ok')
      if (url.pathname === '/internal/v1/socket-route' && request.method === 'POST')
        return request.json().then((body: unknown) => {
          const call = { body, token: request.headers.get('x-internal-token') }
          state.routeCalls.push(call)
          const answered = answer(call)
          return Response.json(answered.body, { status: answered.status })
        })
      state.upgrades.push({
        url: `${url.pathname}${url.search}`,
        headers: Object.fromEntries(request.headers),
      })
      if (srv.upgrade(request)) return undefined
      return new Response('não é websocket', { status: 400 })
    },
    websocket: {
      open(ws) {
        state.sockets.push(ws)
      },
      message(ws, message) {
        state.received.push(message)
        ws.send(message)
      },
      close(_ws, code, reason) {
        state.closes.push({ code, reason })
      },
    },
  })
  // A escuta para na hora; a promessa do `stop` do Bun 1.3.11 não resolve depois de um WebSocket.
  return {
    ...state,
    port: server.port ?? 0,
    stop: () => {
      void server.stop(true)
    },
  }
}

function socketRoute(overrides: Record<string, unknown> = {}) {
  return {
    id: 'multiplayer-socket',
    kind: 'multiplayer' as const,
    pathPrefix: MULTIPLAYER_SOCKET_PATH_PREFIX,
    service: 'multiplayer',
    origins: [ORIGIN],
    internalToken: TOKEN,
    ...overrides,
    limits: {
      maxFrameBytes: 4096,
      messagesPerSecond: 20,
      messageBurst: 20,
      upgradesPerMinutePerSubject: 30,
      upgradesPerMinutePerIp: 120,
      maxSocketsPerSubject: 2,
      upstreamOpenTimeoutMs: 2_000,
      ...((overrides.limits as Record<string, number> | undefined) ?? {}),
    },
  }
}

function configFor(
  port: number,
  socketOverrides: Record<string, unknown> = {},
): GatewayConfigInput {
  return {
    services: {
      multiplayer: {
        name: 'multiplayer',
        upstreamGroups: {
          default: [{ url: `http://127.0.0.1:${port}`, id: 'mp', healthCheckPath: '/healthz' }],
        },
        retry: { maxRetries: 0 },
      },
    },
    routes: [],
    sockets: [socketRoute(socketOverrides)],
  }
}

interface Harness {
  app: Application
  port: number
  logs: ReturnType<typeof recordingLogger>['entries']
}

const cleanup: (() => Promise<void> | void)[] = []
afterEach(async () => {
  for (const step of cleanup.splice(0).reverse()) await step()
})

async function gateway(
  config: GatewayConfigInput,
  options: {
    store?: GatewayStore
    logger?: Logger
    env?: Record<string, string>
    stopRequestsTimeoutMs?: number
  } = {},
): Promise<Harness> {
  const port = availablePort()
  const recorded = recordingLogger()
  const app = await createApplication(
    loadEnv({ LOG_LEVEL: 'debug', SHUTDOWN_DRAIN_MS: '0', PORT: String(port), ...options.env }),
    {
      rawConfig: config,
      store: options.store,
      logger: options.logger ?? recorded.logger,
      stopRequestsTimeoutMs: options.stopRequestsTimeoutMs,
    },
  )
  await app.start()
  cleanup.push(() => app.stop())
  return { app, port, logs: recorded.entries }
}

interface ClientSocket {
  ws: WebSocket
  opened: Promise<boolean>
  closed: Promise<{ code: number; reason: string }>
  messages: (string | ArrayBuffer)[]
}

function connect(
  port: number,
  path: string,
  headers: Record<string, string> = { origin: ORIGIN },
): ClientSocket {
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`, { headers })
  ws.binaryType = 'arraybuffer'
  const messages: (string | ArrayBuffer)[] = []
  const opened = new Promise<boolean>((resolve) => {
    ws.addEventListener('open', () => resolve(true), { once: true })
    ws.addEventListener('close', () => resolve(false), { once: true })
  })
  const closed = new Promise<{ code: number; reason: string }>((resolve) => {
    ws.addEventListener('close', (event) => resolve({ code: event.code, reason: event.reason }), {
      once: true,
    })
  })
  ws.addEventListener('message', (event) => messages.push(event.data as string | ArrayBuffer))
  cleanup.push(() => {
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close()
  })
  return { ws, opened, closed, messages }
}

const socketPath = (claims: { node: string; room: string }, value: string, extra = '') =>
  `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${claims.node}/${claims.room}?ticket=${encodeURIComponent(value)}${extra}`

/** O status do handshake, lido de um socket TCP cru (o WebSocket do navegador não mostra). */
async function handshakeStatus(
  port: number,
  path: string,
  headers: Record<string, string> = { origin: ORIGIN },
): Promise<number> {
  const lines = [
    `GET ${path} HTTP/1.1`,
    `host: 127.0.0.1:${port}`,
    'connection: Upgrade',
    'upgrade: websocket',
    'sec-websocket-version: 13',
    `sec-websocket-key: ${Buffer.from(randomUUID().slice(0, 16)).toString('base64')}`,
    ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
    '',
    '',
  ]
  const response = Promise.withResolvers<string>()
  let buffer = ''
  const socket = await Bun.connect({
    hostname: '127.0.0.1',
    port,
    socket: {
      data(_socket, data) {
        buffer += data.toString()
        if (buffer.includes('\r\n')) response.resolve(buffer)
      },
      close() {
        response.resolve(buffer)
      },
    },
  })
  socket.write(lines.join('\r\n'))
  const text = await response.promise
  socket.end()
  return Number(/^HTTP\/1\.1 (\d{3})/.exec(text)?.[1] ?? 0)
}

/**
 * Um cliente WebSocket cru (TCP) que faz o handshake e depois NÃO lê nem responde nada: o pong
 * nunca sai e, pausado, a fila do sistema enche. Prova a fila de envio e o prazo ocioso da borda.
 */
async function silentClient(port: number, path: string) {
  const socket: Socket = tcpConnect({ host: '127.0.0.1', port })
  await new Promise<void>((resolve, reject) => {
    socket.once('connect', () => resolve())
    socket.once('error', reject)
  })
  const closed = new Promise<void>((resolve) => socket.once('close', () => resolve()))
  socket.on('error', () => {})
  const head = Promise.withResolvers<string>()
  let buffer = ''
  const onData = (chunk: Buffer) => {
    buffer += chunk.toString('latin1')
    if (buffer.includes('\r\n\r\n')) head.resolve(buffer)
  }
  socket.on('data', onData)
  socket.write(
    [
      `GET ${path} HTTP/1.1`,
      `host: 127.0.0.1:${port}`,
      'connection: Upgrade',
      'upgrade: websocket',
      'sec-websocket-version: 13',
      `sec-websocket-key: ${Buffer.from(randomUUID().slice(0, 16)).toString('base64')}`,
      `origin: ${ORIGIN}`,
      '',
      '',
    ].join('\r\n'),
  )
  const status = Number(/^HTTP\/1\.1 (\d{3})/.exec(await head.promise)?.[1] ?? 0)
  // Daqui em diante o cliente não lê mais nada (nem os pings).
  socket.off('data', onData)
  socket.pause()
  cleanup.push(() => {
    socket.destroy()
  })
  return { status, closed, socket }
}

async function until(check: () => boolean, message: string, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (check()) return
    await Bun.sleep(10)
  }
  throw new Error(`Esperava: ${message}`)
}

describe('MP-20: a borda WSS do Multiplayer', () => {
  test('o túnel abre com o bilhete e a origem permitida; o processo dono recebe só o que a borda provou', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const client = connect(
      gw.port,
      socketPath(claims, value, '&sessionId=de-outra-pessoa&reconnectionToken=x'),
      {
        origin: ORIGIN,
        cookie: 'sid=roubado',
        authorization: 'Bearer forjado',
        'x-auth-user-id': randomUUID(),
        'x-auth-user-role': 'superadmin',
        'x-internal-token': 'forjado',
      },
    )
    expect(await client.opened).toBe(true)
    await until(() => up.sockets.length === 1, 'socket no processo dono')
    const [seen] = up.upgrades
    // O caminho e o sessionId vêm só do bilhete assinado; nada da query do cliente passa.
    expect(seen?.url).toBe(`/${claims.node}/${claims.room}?sessionId=${claims.sid}`)
    const headers = seen?.headers ?? {}
    for (const forbidden of [
      'cookie',
      'authorization',
      'x-auth-user-id',
      'x-auth-user-role',
      'origin',
    ])
      expect(headers[forbidden]).toBeUndefined()
    expect(headers['x-internal-token']).toBeUndefined()
    expect(headers['x-mp-upgrade-ticket']).toBe(value)
    expect(headers['x-mp-upgrade-origin']).toBe(ORIGIN)
    const at = headers['x-mp-upgrade-at'] ?? ''
    expect(headers['x-mp-upgrade-proof']).toBe(
      b64url(
        createHmac('sha256', key('upgrade-proof'))
          .update(`mp-upgrade-proof.v1.${claims.jti}.${ORIGIN}.${at}`)
          .digest(),
      ),
    )
    // Ida e volta em binário, sem mexer nos bytes.
    client.ws.send(new Uint8Array([10, 20, 30]))
    await until(() => client.messages.length === 1, 'eco do processo dono')
    expect([...new Uint8Array(client.messages[0] as ArrayBuffer)]).toEqual([10, 20, 30])
    // Nenhum log leva a query (bilhete) nem o sessionId.
    const logged = JSON.stringify(gw.logs)
    expect(logged.includes(value)).toBe(false)
    expect(logged.includes(claims.sid)).toBe(false)
    expect(logged.includes('ticket=')).toBe(false)
  })

  test('origem fora da lista, ausente ou falsa não faz upgrade nem chega ao processo dono', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const path = socketPath(claims, value)
    expect(await handshakeStatus(gw.port, path, { origin: 'https://evil.example' })).toBe(403)
    expect(await handshakeStatus(gw.port, path, {})).toBe(403)
    expect(await handshakeStatus(gw.port, path, { origin: `${ORIGIN}.evil.example` })).toBe(403)
    expect(await handshakeStatus(gw.port, path, { origin: 'null' })).toBe(403)
    expect(await connect(gw.port, path, { origin: 'https://evil.example' }).opened).toBe(false)
    expect(up.upgrades).toHaveLength(0)
  })

  test('bilhete ausente, adulterado, vencido, longo demais, de outra sala ou de outro nó é recusado antes do processo dono', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const good = ticket()
    const base = `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${good.claims.node}/${good.claims.room}`
    const tampered = `${good.value.slice(0, -2)}${good.value.endsWith('AA') ? 'AB' : 'AA'}`
    const otherSecret = ticket(
      { room: good.claims.room },
      Buffer.from('outro-segredo-qualquer-0000000000'),
    )
    const expired = ticket({
      room: good.claims.room,
      iat: Date.now() - 20_000,
      exp: Date.now() - 1,
    })
    const tooLong = ticket({ room: good.claims.room, exp: Date.now() + 60_000 })
    const otherRoom = ticket()
    const otherNode = ticket({ room: good.claims.room, node: 'proc_outro' })
    const wrongAudience = ticket({ room: good.claims.room, aud: 'outra-coisa' })
    const futureIssue = ticket({
      room: good.claims.room,
      iat: Date.now() + 60_000,
      exp: Date.now() + 70_000,
    })
    const extraClaim = (() => {
      const claims = { ...good.claims, jti: randomUUID(), admin: true }
      const payload = b64url(JSON.stringify(claims))
      const signature = b64url(
        createHmac('sha256', key('upgrade-ticket'))
          .update(`mp-upgrade-ticket.v1.${payload}`)
          .digest(),
      )
      return `${payload}.${signature}`
    })()
    const cases: [string, string][] = [
      ['sem bilhete', base],
      [
        'dois bilhetes',
        `${base}?ticket=${encodeURIComponent(good.value)}&ticket=${encodeURIComponent(good.value)}`,
      ],
      ['adulterado', `${base}?ticket=${encodeURIComponent(tampered)}`],
      ['outro segredo', `${base}?ticket=${encodeURIComponent(otherSecret.value)}`],
      ['vencido', `${base}?ticket=${encodeURIComponent(expired.value)}`],
      ['prazo acima de 30 s', `${base}?ticket=${encodeURIComponent(tooLong.value)}`],
      ['outra sala', `${base}?ticket=${encodeURIComponent(otherRoom.value)}`],
      ['outro nó', `${base}?ticket=${encodeURIComponent(otherNode.value)}`],
      ['outra audiência', `${base}?ticket=${encodeURIComponent(wrongAudience.value)}`],
      ['emitido no futuro', `${base}?ticket=${encodeURIComponent(futureIssue.value)}`],
      ['campo a mais', `${base}?ticket=${encodeURIComponent(extraClaim)}`],
      ['lixo enorme', `${base}?ticket=${'a'.repeat(4096)}`],
    ]
    for (const [name, path] of cases) {
      const status = await handshakeStatus(gw.port, path)
      expect({ name, status }).toEqual({ name, status: 401 })
    }
    expect(up.upgrades).toHaveLength(0)
    // O bilhete bom, no mesmo caminho, passa: a recusa acima era do bilhete.
    expect(await connect(gw.port, `${base}?ticket=${encodeURIComponent(good.value)}`).opened).toBe(
      true,
    )
  })

  test('nodeBinding nunca vira endereço: caminho estranho é 404 e o destino é sempre o upstream configurado', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const room = randomUUID()
    const { value } = ticket({ room })
    for (const node of ['..', '%2e%2e', 'evil.example:80', 'a%2Fb', '127.0.0.1', 'x'.repeat(65)]) {
      const status = await handshakeStatus(
        gw.port,
        `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${node}/${room}?ticket=${encodeURIComponent(value)}`,
      )
      expect({ node, status }).toEqual({ node, status: 404 })
    }
    expect(
      await handshakeStatus(
        gw.port,
        `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${NODE}/nao-e-uuid?ticket=x`,
      ),
    ).toBe(404)
    expect(
      await handshakeStatus(
        gw.port,
        `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${NODE}/${room}/extra?ticket=x`,
      ),
    ).toBe(404)
    expect(up.upgrades).toHaveLength(0)
  })

  test('o caminho do socket não é rota HTTP: GET sem upgrade recebe 426 e nunca vira proxy', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const response = await fetch(`http://127.0.0.1:${gw.port}${socketPath(claims, value)}`, {
      headers: { origin: ORIGIN },
    })
    expect(response.status).toBe(426)
    expect(up.upgrades).toHaveLength(0)
  })

  test('quadro acima do teto derruba só aquele socket, sem chegar ao processo dono', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const client = connect(gw.port, socketPath(claims, value))
    expect(await client.opened).toBe(true)
    await until(() => up.sockets.length === 1, 'socket no processo dono')
    client.ws.send(new Uint8Array(4097))
    expect((await client.closed).code).toBe(1009)
    await until(() => up.closes.length === 1, 'o processo dono soube do fechamento')
    expect(up.received.every((message) => message.length <= 4096)).toBe(true)
  })

  test('rajada de mensagens acima da taxa fecha com RATE_LIMITED tipado', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const client = connect(gw.port, socketPath(claims, value))
    expect(await client.opened).toBe(true)
    for (let n = 0; n < 60; n++) client.ws.send(new Uint8Array([n]))
    expect((await client.closed).code).toBe(SOCKET_CLOSE_CODES.rateLimited)
    expect(up.received.length).toBeLessThanOrEqual(20)
  })

  test('a vaga de socket simultâneo volta quando um socket fecha (isolada do limite de taxa)', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    // Taxa folgada: só a vaga de sockets simultâneos decide aqui.
    const gw = await gateway(
      configFor(up.port, { limits: { upgradesPerMinutePerSubject: 30, maxSocketsPerSubject: 2 } }),
    )
    const sub = randomUUID()
    const room = randomUUID()
    const [first, second, third, fourth] = [1, 2, 3, 4].map(() => ticket({ sub, room }))
    if (!first || !second || !third || !fourth) throw new Error('bilhetes')
    const a = connect(gw.port, socketPath(first.claims, first.value))
    const b = connect(gw.port, socketPath(second.claims, second.value))
    expect(await a.opened).toBe(true)
    expect(await b.opened).toBe(true)
    // Dois sockets abertos: o terceiro da mesma pessoa é recusado pela vaga.
    expect(await handshakeStatus(gw.port, socketPath(third.claims, third.value))).toBe(429)
    a.ws.close()
    await a.closed
    await until(
      () => gw.logs.filter((entry) => entry.message === 'gateway.socket_closed').length === 1,
      'o túnel fechado devolveu a vaga',
    )
    // A vaga voltou: o quarto abre (a taxa, de 30 por minuto, está longe).
    expect(await connect(gw.port, socketPath(fourth.claims, fourth.value)).opened).toBe(true)
  })

  test('a taxa de upgrades por pessoa vale mesmo com os sockets fechados', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(
      configFor(up.port, { limits: { upgradesPerMinutePerSubject: 2, maxSocketsPerSubject: 5 } }),
    )
    const sub = randomUUID()
    const room = randomUUID()
    for (let n = 0; n < 2; n++) {
      const { claims, value } = ticket({ sub, room })
      const client = connect(gw.port, socketPath(claims, value))
      expect(await client.opened).toBe(true)
      client.ws.close()
      await client.closed
    }
    const third = ticket({ sub, room })
    expect(await handshakeStatus(gw.port, socketPath(third.claims, third.value))).toBe(429)
  })

  test('limitador fora do ar ou pendurado recusa com 503 (falha fechada, com prazo)', async () => {
    const broken: GatewayStore = {
      ...createInMemoryStore(),
      async slidingWindow() {
        throw new Error('limitador fora do ar')
      },
    }
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port), { store: broken })
    const lone = ticket()
    expect(await handshakeStatus(gw.port, socketPath(lone.claims, lone.value))).toBe(503)
    // Redis que trava sem lançar: o upgrade não fica pendurado.
    const hanging: GatewayStore = {
      ...createInMemoryStore(),
      slidingWindow: () => new Promise(() => {}),
    }
    const gw2 = await gateway(configFor(up.port, { limits: { limiterTimeoutMs: 200 } }), {
      store: hanging,
    })
    const started = performance.now()
    const stuck = ticket()
    expect(await handshakeStatus(gw2.port, socketPath(stuck.claims, stuck.value))).toBe(503)
    expect(performance.now() - started).toBeLessThan(2_000)
    expect(up.upgrades).toHaveLength(0)
  })

  test('códigos de fechamento sanitizados: o tipado passa sem motivo; o resto vira SERVICE_UNAVAILABLE', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const outcomes: [number, string, number][] = [
      [4104, 'segredo interno do processo', 4104],
      [4000, '', 4000],
      [1011, 'stack trace', SOCKET_CLOSE_CODES.unavailable],
      [4999, 'qualquer', SOCKET_CLOSE_CODES.unavailable],
    ]
    for (const [sent, reason, expected] of outcomes) {
      const before = up.sockets.length
      const { claims, value } = ticket()
      const client = connect(gw.port, socketPath(claims, value))
      expect(await client.opened).toBe(true)
      await until(() => up.sockets.length === before + 1, 'socket no processo dono')
      up.sockets.at(-1)?.close(sent, reason)
      expect(await client.closed).toEqual({ code: expected, reason: '' })
    }
  })

  test('cancelamento dos dois lados: o cliente sai e o processo dono fecha; o processo cai e o cliente fecha tipado', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const leave = ticket()
    const leaver = connect(gw.port, socketPath(leave.claims, leave.value))
    expect(await leaver.opened).toBe(true)
    await until(() => up.sockets.length === 1, 'socket no processo dono')
    leaver.ws.close(4000)
    await until(() => up.closes.length === 1, 'o processo dono fechou junto')
    expect(up.closes[0]?.code).toBe(4000)
    const drop = ticket()
    const dropper = connect(gw.port, socketPath(drop.claims, drop.value))
    expect(await dropper.opened).toBe(true)
    await until(() => up.sockets.length === 2, 'segundo socket')
    dropper.ws.close()
    await until(() => up.closes.length === 2, 'o processo dono viu a queda')
    expect(up.closes[1]?.code).toBe(1000)

    const stay = ticket()
    const stayer = connect(gw.port, socketPath(stay.claims, stay.value))
    expect(await stayer.opened).toBe(true)
    await until(() => up.sockets.length === 3, 'terceiro socket')
    up.stop()
    expect((await stayer.closed).code).toBe(SOCKET_CLOSE_CODES.unavailable)
  })

  test('cliente que não lê: a fila de envio passa de 256 KiB e a borda fecha os dois lados', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const slow = await silentClient(gw.port, socketPath(claims, value))
    expect(slow.status).toBe(101)
    await until(() => up.sockets.length === 1, 'socket no processo dono')
    // O processo dono manda bem mais do que cabe na fila e nos buffers do sistema.
    const chunk = new Uint8Array(64 * 1024)
    for (let sent = 0; sent < 256 && up.closes.length === 0; sent++) {
      up.sockets[0]?.send(chunk)
      if (sent % 16 === 15) await Bun.sleep(5)
    }
    await until(
      () => gw.logs.some((entry) => JSON.stringify(entry).includes('client-backpressure')),
      'a borda fechou pela lentidão do cliente',
      15_000,
    )
    // O processo dono perde o túnel (no meio da rajada, o aperto de mão do fechamento pode não
    // completar: 1000 ou 1006), e nada mais vai ao cliente lento.
    await until(() => up.closes.length === 1, 'o processo dono soube do fechamento', 15_000)
    expect([1000, 1006]).toContain(up.closes[0]?.code ?? 0)
  }, 30_000)

  test('cliente mudo (sem pong nem bytes): a borda fecha no prazo ocioso e avisa o processo dono', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port, { limits: { idleTimeoutSeconds: 10 } }))
    const { claims, value } = ticket()
    const mute = await silentClient(gw.port, socketPath(claims, value))
    expect(mute.status).toBe(101)
    await until(() => up.sockets.length === 1, 'socket no processo dono')
    const openedAt = Date.now()
    await until(() => up.closes.length === 1, 'o túnel fechou pelo prazo ocioso', 40_000)
    // Nem antes do prazo, nem muito depois dele (o ping sai no meio; sem pong, fecha).
    expect(Date.now() - openedAt).toBeGreaterThanOrEqual(5_000)
    expect(Date.now() - openedAt).toBeLessThan(35_000)
  }, 60_000)

  test('processo dono fora do ar: o cliente fecha com SERVICE_UNAVAILABLE, sem tentar de novo por conta própria', async () => {
    // O serviço responde que o dono é outro nó, mas esse nó já não escuta (caiu depois do anúncio).
    const dead = availablePort()
    const up = upstream(() => ({
      status: 200,
      body: { route: { node: randomUUID(), address: `http://127.0.0.1:${dead}` } },
    }))
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const client = connect(gw.port, socketPath(claims, value))
    expect((await client.closed).code).toBe(SOCKET_CLOSE_CODES.unavailable)
    expect(up.upgrades).toHaveLength(0)
  })

  test('o desligamento da borda fecha os túneis abertos dos dois lados', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    const client = connect(gw.port, socketPath(claims, value))
    expect(await client.opened).toBe(true)
    await until(() => up.sockets.length === 1, 'socket no processo dono')
    await gw.app.stop()
    expect((await client.closed).code).toBe(SOCKET_CLOSE_CODES.unavailable)
    await until(() => up.closes.length === 1, 'o processo dono fechou junto')
  })

  test('durante o dreno do desligamento, a rota do socket não aceita upgrade novo', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port), { env: { SHUTDOWN_DRAIN_MS: '800' } })
    const stopping = gw.app.stop()
    const { claims, value } = ticket()
    expect(await handshakeStatus(gw.port, socketPath(claims, value))).toBe(503)
    await stopping
    expect(up.upgrades).toHaveLength(0)
  })

  test('upgrade esperando o limitador no desligamento não vira túnel órfão', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const entered = Promise.withResolvers<void>()
    const release = Promise.withResolvers<void>()
    const base = createInMemoryStore()
    const slow: GatewayStore = {
      ...base,
      async slidingWindow(key, windowMs, now) {
        entered.resolve()
        await release.promise
        return base.slidingWindow(key, windowMs, now)
      },
    }
    const gw = await gateway(configFor(up.port), { store: slow })
    const { claims, value } = ticket()
    const pending = handshakeStatus(gw.port, socketPath(claims, value))
    await entered.promise
    // O desligamento fecha os túneis na hora; o upgrade que ainda esperava o limitador continua.
    const stopping = gw.app.stop()
    release.resolve()
    expect(await pending).toBe(503)
    await stopping
    expect(up.upgrades).toHaveLength(0)
  })

  test('o desligamento espera o HTTP em voo só até o teto, e registra o que ficou', async () => {
    const hang = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: (request) =>
        new URL(request.url).pathname === '/healthz'
          ? new Response('ok')
          : new Promise<Response>(() => {}),
    })
    cleanup.push(() => {
      void hang.stop(true)
    })
    const config = configFor(hang.port ?? 0)
    config.services.multiplayer = {
      ...config.services.multiplayer,
      name: 'multiplayer',
      upstreamGroups: config.services.multiplayer?.upstreamGroups ?? {},
      timeoutMs: 30_000,
    }
    config.routes = [
      {
        id: 'lenta',
        methods: ['GET'],
        pathPattern: '/lenta',
        service: 'multiplayer',
        auth: 'public',
      },
    ]
    const gw = await gateway(config, { stopRequestsTimeoutMs: 300 })
    const inFlight = fetch(`http://127.0.0.1:${gw.port}/lenta`).catch(() => null)
    await Bun.sleep(100)
    const started = performance.now()
    await gw.app.stop()
    expect(performance.now() - started).toBeLessThan(2_000)
    expect(gw.logs.some((entry) => entry.message === 'gateway.stop_requests_pending')).toBe(true)
    void inFlight
  })

  test('falha inesperada no upgrade responde 503 sem levar a query (bilhete) ao log nem ao Sentry', async () => {
    const recorded = recordingLogger()
    const route = socketRouteConfigSchema.parse(socketRoute())
    const throwing: SocketTransport = {
      activeTunnels: 0,
      async upgrade() {
        throw new Error('falha inesperada no transporte')
      },
      closeAll() {},
    }
    const port = availablePort()
    const app = new Elysia()
      .use(
        socketRoutes({
          env: { TRUST_PROXY: false, TRUSTED_PROXY_HOPS: 1 },
          sockets: [route],
          transport: throwing,
          logger: recorded.logger,
          getDraining: () => false,
        }),
      )
      .listen(port)
    cleanup.push(() => {
      void app.server?.stop(true)
    })
    const { claims, value } = ticket()
    expect(await handshakeStatus(port, socketPath(claims, value))).toBe(503)
    const logged = JSON.stringify(recorded.entries)
    expect(logged.includes('gateway.socket_failed')).toBe(true)
    expect(logged.includes(value)).toBe(false)
    expect(logged.includes('ticket=')).toBe(false)
    // O evento do Sentry de um pedido do socket sai mínimo: sem URL, query nem mensagem.
    const event = protectedGatewayEvent({
      type: undefined,
      event_id: 'a'.repeat(32),
      message: 'falha',
      request: {
        url: `http://gw.local${socketPath(claims, value)}`,
        query_string: `ticket=${value}`,
      },
      breadcrumbs: [{ message: `GET ${socketPath(claims, value)}` }],
    })
    expect(JSON.stringify(event).includes(value)).toBe(false)
    expect(JSON.stringify(event).includes('ticket')).toBe(false)
    // Evento de outra rota segue como era.
    const other = protectedGatewayEvent({
      type: undefined,
      message: 'outra',
      request: { url: 'http://gw.local/members/x' },
    })
    expect(other.message).toBe('outra')
  })
})

describe('6.6 (MP-24): a borda leva o socket ao processo dono da sala', () => {
  test('o serviço é perguntado pelo dono e o túnel abre no nó do registro, não no upstream', async () => {
    const nodeB = upstream()
    cleanup.push(() => nodeB.stop())
    const nodeA = upstream(() => ({
      status: 200,
      body: { route: { node: randomUUID(), address: `http://127.0.0.1:${nodeB.port}` } },
    }))
    cleanup.push(() => nodeA.stop())
    const gw = await gateway(configFor(nodeA.port))
    const { claims, value } = ticket({ gen: 3 })
    const client = connect(gw.port, socketPath(claims, value))
    expect(await client.opened).toBe(true)
    await until(() => nodeB.sockets.length === 1, 'socket no nó dono')
    // A pergunta leva só o que o bilhete assinado diz, com o token interno.
    expect(nodeA.routeCalls).toEqual([
      { body: { binding: claims.node, roomId: claims.room, generation: 3 }, token: TOKEN },
    ])
    expect(nodeA.upgrades).toHaveLength(0)
    expect(nodeB.upgrades[0]?.url).toBe(`/${claims.node}/${claims.room}?sessionId=${claims.sid}`)
    expect(nodeB.upgrades[0]?.headers['x-mp-upgrade-ticket']).toBe(value)
  })

  test('geração velha ou sala que mudou de dono: 409 antes do túnel, sem chegar a nó nenhum', async () => {
    const up = upstream(() => ({
      status: 409,
      body: { error: { code: 'STALE_GENERATION', reason: 'room-moved' } },
    }))
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    expect(await handshakeStatus(gw.port, socketPath(claims, value))).toBe(409)
    expect(up.upgrades).toHaveLength(0)
    expect(up.routeCalls).toHaveLength(1)
  })

  test('registro dos nós fora do ar: 503 com motivo no log, sem rota fantasma nem réplica ao acaso', async () => {
    const up = upstream(() => ({
      status: 503,
      body: { error: { code: 'SERVICE_UNAVAILABLE', reason: 'registry-unavailable' } },
    }))
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    const { claims, value } = ticket()
    expect(await handshakeStatus(gw.port, socketPath(claims, value))).toBe(503)
    expect(up.upgrades).toHaveLength(0)
    const refused = gw.logs.find((entry) => entry.message === 'gateway.socket_route_refused')
    expect(refused?.context?.reason).toBe('registry-unavailable')
  })

  test('serviço de salas fora do ar: 503 antes do upgrade', async () => {
    const gw = await gateway(configFor(availablePort()))
    const { claims, value } = ticket()
    expect(await handshakeStatus(gw.port, socketPath(claims, value))).toBe(503)
  })

  test('endereço fora da rede privada nunca vira destino do socket', async () => {
    const bad = [
      'http://evil.example:80',
      'http://8.8.8.8:80',
      'https://10.0.0.1:443',
      'http://10.0.0.1:80/x',
      'http://user:senha@10.0.0.1:80',
      'http://10.0.0.1',
      'http://[2001:db8::1]:80',
      'ws://10.0.0.1:80',
      42,
    ]
    let next = 0
    const up = upstream(() => ({
      status: 200,
      body: { route: { node: randomUUID(), address: bad[next++] } },
    }))
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port))
    for (const address of bad) {
      const { claims, value } = ticket()
      expect({
        address,
        status: await handshakeStatus(gw.port, socketPath(claims, value)),
      }).toEqual({ address, status: 503 })
    }
    expect(up.upgrades).toHaveLength(0)
  })

  test('a régua do endereço: IP privado com porta; loopback só fora da produção', () => {
    expect(trustedNodeBaseUrl('http://10.1.2.3:3019', false)).toBe('http://10.1.2.3:3019')
    expect(trustedNodeBaseUrl('http://[fd12:3456::7]:3019', false)).toBe(
      'http://[fd12:3456::7]:3019',
    )
    expect(trustedNodeBaseUrl('http://100.64.0.9:3019', false)).toBe('http://100.64.0.9:3019')
    expect(trustedNodeBaseUrl('http://127.0.0.1:3019', false)).toBeNull()
    expect(trustedNodeBaseUrl('http://[::1]:3019', false)).toBeNull()
    expect(trustedNodeBaseUrl('http://127.0.0.1:3019', true)).toBe('http://127.0.0.1:3019')
    expect(trustedNodeBaseUrl('http://172.32.0.1:3019', false)).toBeNull()
    expect(trustedNodeBaseUrl('http://multiplayer.railway.internal:3019', false)).toBeNull()
  })
})

describe('MP-59: anel com kid do bilhete na borda', () => {
  const K1 = Buffer.alloc(32, 7)
  const K2 = Buffer.alloc(32, 9)
  const ringKey = (secret: Buffer, kid: string, purpose: string) =>
    createHmac('sha256', secret).update(`sistemazero/multiplayer/${purpose}/v2/${kid}`).digest()
  /** O bilhete com kid, escrito à parte (o contrato: `kid.payload.assinatura`, mensagem v2). */
  function kidTicket(kid: string, secret: Buffer) {
    const now = Date.now()
    const claims: TicketClaims = {
      v: 1,
      aud: 'multiplayer-socket',
      jti: randomUUID(),
      sub: randomUUID(),
      room: randomUUID(),
      gen: 1,
      node: NODE,
      sid: `sess_${randomUUID().slice(0, 8)}`,
      iat: now,
      exp: now + 15_000,
    }
    const payload = b64url(JSON.stringify(claims))
    const signature = b64url(
      createHmac('sha256', ringKey(secret, kid, 'upgrade-ticket'))
        .update(`mp-upgrade-ticket.v2.${kid}.${payload}`)
        .digest(),
    )
    return { claims, value: `${kid}.${payload}.${signature}` }
  }

  test('passo 2 (`k2,k1`): aceita o bilhete das duas chaves, assina a prova com a nova (kid.assinatura)', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const ring = `k2:${K2.toString('base64')},k1:${K1.toString('base64')}`
    const gw = await gateway(configFor(up.port, { ticketKeys: ring }))
    for (const [kid, secret] of [
      ['k1', K1],
      ['k2', K2],
    ] as const) {
      const { claims, value } = kidTicket(kid, secret)
      const client = connect(gw.port, socketPath(claims, value))
      expect(await client.opened).toBe(true)
      await until(
        () => up.upgrades.some((seen) => seen.headers['x-mp-upgrade-ticket'] === value),
        'upgrade no processo dono',
      )
      const headers =
        up.upgrades.find((seen) => seen.headers['x-mp-upgrade-ticket'] === value)?.headers ?? {}
      const at = headers['x-mp-upgrade-at'] ?? ''
      expect(headers['x-mp-upgrade-proof']).toBe(
        `k2.${b64url(
          createHmac('sha256', ringKey(K2, 'k2', 'upgrade-proof'))
            .update(`mp-upgrade-proof.v2.k2.${claims.jti}.${ORIGIN}.${at}`)
            .digest(),
        )}`,
      )
    }
  })

  test('sem `legado` no anel, o bilhete sem kid e o de chave fora do anel são recusados (401)', async () => {
    const up = upstream()
    cleanup.push(() => up.stop())
    const gw = await gateway(configFor(up.port, { ticketKeys: `k1:${K1.toString('base64')}` }))
    const legacy = ticket()
    expect(await handshakeStatus(gw.port, socketPath(legacy.claims, legacy.value))).toBe(401)
    const foreign = kidTicket('k2', K2)
    expect(await handshakeStatus(gw.port, socketPath(foreign.claims, foreign.value))).toBe(401)
    // O kid de uma chave do anel na assinatura de outra.
    const swapped = kidTicket('k2', K1)
    expect(await handshakeStatus(gw.port, socketPath(swapped.claims, swapped.value))).toBe(401)
    expect(up.upgrades).toEqual([])
  })

  test('a variável lida do ambiente: vale, `pendente` é ausente e a inválida desliga a borda sem mostrar o valor', () => {
    const resilience = {
      loadBalancer: 'round-robin' as const,
      timeoutMs: 15_000,
      circuitBreaker: { enabled: true, failureRate: 0.5, minThroughput: 20, cooldownMs: 10_000 },
      retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
    }
    const env = {
      MULTIPLAYER_URL: 'http://multiplayer.railway.internal:3019',
      MULTIPLAYER_INTERNAL_TOKEN: TOKEN,
      MULTIPLAYER_SOCKET_ORIGINS: ORIGIN,
    }
    const ring = `legado,k1:${K1.toString('base64')}`
    expect(
      multiplayerGatewayFromEnv(
        { ...env, MULTIPLAYER_SOCKET_TICKET_KEYS: ring },
        resilience,
        () => {},
      )?.socket.ticketKeys,
    ).toBe(ring)
    for (const absent of ['', 'pendente', undefined])
      expect(
        multiplayerGatewayFromEnv(
          { ...env, MULTIPLAYER_SOCKET_TICKET_KEYS: absent },
          resilience,
          () => {},
        )?.socket.ticketKeys,
      ).toBeUndefined()
    const secret = Buffer.alloc(16, 3).toString('base64')
    const warnings: string[] = []
    expect(
      multiplayerGatewayFromEnv(
        { ...env, MULTIPLAYER_SOCKET_TICKET_KEYS: `k1:${secret}` },
        resilience,
        (m) => warnings.push(m),
      ),
    ).toBeNull()
    expect(warnings.length).toBe(1)
    expect(warnings.join(' ').includes(secret)).toBe(false)
    // O schema da rota também recusa o anel inválido.
    expect(() =>
      socketRouteConfigSchema.parse(socketRoute({ ticketKeys: `k1:${secret}` })),
    ).toThrow()
  })
})

describe('MP-20: configuração da borda do Multiplayer', () => {
  const resilience = {
    loadBalancer: 'round-robin' as const,
    timeoutMs: 15_000,
    circuitBreaker: { enabled: true, failureRate: 0.5, minThroughput: 20, cooldownMs: 10_000 },
    retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
  }
  const env = {
    MULTIPLAYER_URL: 'http://multiplayer.railway.internal:3019',
    MULTIPLAYER_INTERNAL_TOKEN: TOKEN,
    MULTIPLAYER_SOCKET_ORIGINS: `${ORIGIN}, https://admin.staging.sistemazero.test`,
  }

  test('fora da onda (sem MULTIPLAYER_URL), nada do Multiplayer existe na borda', () => {
    const warnings: string[] = []
    expect(multiplayerGatewayFromEnv({}, resilience, (m) => warnings.push(m))).toBeNull()
    expect(warnings).toHaveLength(0)
  })

  test('token curto, origens ausentes ou com curinga desligam a borda inteira com aviso', () => {
    for (const broken of [
      { ...env, MULTIPLAYER_INTERNAL_TOKEN: 'curto' },
      { ...env, MULTIPLAYER_SOCKET_ORIGINS: '' },
      { ...env, MULTIPLAYER_SOCKET_ORIGINS: '*' },
      { ...env, MULTIPLAYER_SOCKET_ORIGINS: 'http://evil.example' },
      { ...env, MULTIPLAYER_SOCKET_ORIGINS: 'https://ok.example/caminho' },
      { ...env, NODE_ENV: 'production', MULTIPLAYER_URL: 'http://localhost:3019' },
    ]) {
      const warnings: string[] = []
      expect(multiplayerGatewayFromEnv(broken, resilience, (m) => warnings.push(m))).toBeNull()
      expect(warnings.length).toBeGreaterThan(0)
    }
  })

  test('rotas HTTP de conta ativa (sem a trava da equipe), com token interno, sem nova tentativa e com teto de corpo', () => {
    const multiplayer = multiplayerGatewayFromEnv(env, resilience, () => {})
    if (!multiplayer) throw new Error('borda do Multiplayer ausente')
    expect(multiplayer.service.retry?.maxRetries).toBe(0)
    expect(multiplayer.routes.map((route) => route.pathPattern).sort()).toEqual([
      '/multiplayer/v1/admissions/:requestId',
      '/multiplayer/v1/admissions/:requestId/cancel',
      '/multiplayer/v1/guardian/admissions/:requestId/:verdict',
      '/multiplayer/v1/guardian/children/:profileId/admissions',
      '/multiplayer/v1/guardian/children/:profileId/trusted-links',
      '/multiplayer/v1/guardian/trusted-links/:linkId/revoke',
      '/multiplayer/v1/invitations/request',
      '/multiplayer/v1/invitations/resolve',
      '/multiplayer/v1/rooms',
      '/multiplayer/v1/rooms/:roomId/admissions',
      '/multiplayer/v1/rooms/:roomId/admissions/:requestId/:verdict',
      '/multiplayer/v1/rooms/:roomId/artifact',
      '/multiplayer/v1/rooms/:roomId/close',
      '/multiplayer/v1/rooms/:roomId/connect',
      '/multiplayer/v1/rooms/:roomId/invitations',
      // MP-63: como a sala acabou (a tela de fim).
      '/multiplayer/v1/rooms/:roomId/outcome',
      '/multiplayer/v1/rooms/:roomId/participants',
      '/multiplayer/v1/rooms/:roomId/participants/:profileId/kick',
      '/multiplayer/v1/rooms/:roomId/reports',
      '/multiplayer/v1/rooms/:roomId/roster',
      '/multiplayer/v1/rooms/:roomId/seats',
      // Multiplayer na escola: a lista da turma, o pedido sem convite e como a sala acabou.
      '/multiplayer/v1/school/class-rooms',
      '/multiplayer/v1/school/rooms/:roomId/outcome',
      '/multiplayer/v1/school/rooms/:roomId/requests',
    ])
    for (const route of multiplayer.routes) {
      // Sem a trava da equipe (22/12/2026): a borda exige conta ativa; quem joga é o serviço.
      expect(route.authorize).toEqual({ statuses: ['active'] })
      expect(route.retries).toBe(0)
      expect(route.rateLimit?.by).toBe('principal')
      expect(route.transforms).toContainEqual({
        type: 'header-inject',
        options: { headers: { 'x-internal-token': TOKEN } },
      })
    }
    const byPath = new Map(multiplayer.routes.map((route) => [route.pathPattern, route]))
    // Criar a sala do projeto salvo: só o BFF (prova HMAC do member-shell) falando pela pessoa (JWT),
    // com a cópia assinada no corpo. As regras nunca passam por aqui.
    const create = byPath.get('/multiplayer/v1/rooms')
    expect(create?.methods).toEqual(['POST'])
    expect(create?.auth).toEqual({
      required: true,
      mode: 'all',
      strategies: ['jwt', 'hmac'],
      allowedConsumers: ['member-shell'],
    })
    expect(create?.maxBodyBytes).toBe(256 * 1024)
    for (const path of [
      '/multiplayer/v1/rooms/:roomId/seats',
      '/multiplayer/v1/rooms/:roomId/connect',
      '/multiplayer/v1/rooms/:roomId/close',
    ]) {
      const route = byPath.get(path)
      expect(route?.methods).toEqual(['POST'])
      expect(route?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(route?.maxBodyBytes).toBe(4096)
    }
    // O jogo da sala (projeto conferido e regras do servidor) só por GET, sem corpo.
    const artifact = byPath.get('/multiplayer/v1/rooms/:roomId/artifact')
    expect(artifact?.methods).toEqual(['GET'])
    expect(artifact?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
    // Convites e pedidos (5.3a): leitura por GET; o resto por POST com corpo pequeno.
    for (const path of [
      '/multiplayer/v1/rooms/:roomId/admissions',
      '/multiplayer/v1/admissions/:requestId',
      // 5.3b: o responsável lê os pedidos e os vínculos de confiança de uma criança.
      '/multiplayer/v1/guardian/children/:profileId/admissions',
      '/multiplayer/v1/guardian/children/:profileId/trusted-links',
      '/multiplayer/v1/rooms/:roomId/participants',
      // MP-45: os lugares da sala, para quem tem lugar.
      '/multiplayer/v1/rooms/:roomId/roster',
      // MP-63: como a sala acabou, para quem teve lugar.
      '/multiplayer/v1/rooms/:roomId/outcome',
    ])
      expect(byPath.get(path)?.methods).toEqual(['GET'])
    for (const path of [
      '/multiplayer/v1/guardian/admissions/:requestId/:verdict',
      '/multiplayer/v1/guardian/trusted-links/:linkId/revoke',
      '/multiplayer/v1/rooms/:roomId/invitations',
      '/multiplayer/v1/rooms/:roomId/admissions/:requestId/:verdict',
      '/multiplayer/v1/rooms/:roomId/participants/:profileId/kick',
      '/multiplayer/v1/invitations/resolve',
      '/multiplayer/v1/invitations/request',
      // MP-45: quem pediu cancela o próprio pedido.
      '/multiplayer/v1/admissions/:requestId/cancel',
    ]) {
      expect(byPath.get(path)?.methods).toEqual(['POST'])
      expect(byPath.get(path)?.maxBodyBytes).toBe(4096)
    }
    expect(multiplayer.socket.origins).toEqual([ORIGIN, 'https://admin.staging.sistemazero.test'])
    expect(multiplayer.socket.pathPrefix).toBe(MULTIPLAYER_SOCKET_PATH_PREFIX)
  })

  test('MP-45: a criança (sessão de aluno) alcança só as rotas da sala que ela usa, cada uma com o método', () => {
    const student: KidsSessionClaim = {
      kind: 'student',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      grantId: randomUUID(),
    }
    const room = randomUUID()
    const allowed: readonly (readonly [string, string])[] = [
      // Quem abre a sala do próprio jogo.
      ['POST', '/multiplayer/v1/rooms'],
      ['POST', `/multiplayer/v1/rooms/${room}/seats`],
      ['POST', `/multiplayer/v1/rooms/${room}/connect`],
      ['POST', `/multiplayer/v1/rooms/${room}/close`],
      ['GET', `/multiplayer/v1/rooms/${room}/artifact`],
      ['POST', `/multiplayer/v1/rooms/${room}/invitations`],
      ['GET', `/multiplayer/v1/rooms/${room}/admissions`],
      ['POST', `/multiplayer/v1/rooms/${room}/admissions/${room}/approve`],
      ['POST', `/multiplayer/v1/rooms/${room}/admissions/${room}/deny`],
      ['GET', `/multiplayer/v1/rooms/${room}/participants`],
      ['POST', `/multiplayer/v1/rooms/${room}/participants/${room}/kick`],
      // Quem é chamado.
      ['POST', '/multiplayer/v1/invitations/resolve'],
      ['POST', '/multiplayer/v1/invitations/request'],
      ['GET', `/multiplayer/v1/admissions/${room}`],
      ['POST', `/multiplayer/v1/admissions/${room}/cancel`],
      ['GET', `/multiplayer/v1/rooms/${room}/roster`],
      ['POST', `/multiplayer/v1/rooms/${room}/reports`],
      // MP-63: como a sala acabou (a tela de fim).
      ['GET', `/multiplayer/v1/rooms/${room}/outcome`],
    ]
    for (const [method, path] of allowed)
      expect({ path, method, ok: kidsMayAccess(student, path, method, room) }).toEqual({
        path,
        method,
        ok: true,
      })
    const refused: readonly (readonly [string, string])[] = [
      // As rotas do responsável nunca são da criança.
      ['GET', `/multiplayer/v1/guardian/children/${room}/admissions`],
      ['GET', `/multiplayer/v1/guardian/children/${room}/trusted-links`],
      ['POST', `/multiplayer/v1/guardian/admissions/${room}/approve`],
      ['POST', `/multiplayer/v1/guardian/trusted-links/${room}/revoke`],
      // Método trocado.
      ['GET', '/multiplayer/v1/rooms'],
      ['GET', `/multiplayer/v1/rooms/${room}/seats`],
      ['POST', `/multiplayer/v1/rooms/${room}/artifact`],
      ['POST', `/multiplayer/v1/rooms/${room}/roster`],
      ['POST', `/multiplayer/v1/rooms/${room}/outcome`],
      ['GET', `/multiplayer/v1/admissions/${room}/cancel`],
      ['POST', `/multiplayer/v1/admissions/${room}`],
      // Verbo fora da lista, caminho ambíguo e rota que não existe.
      ['POST', `/multiplayer/v1/rooms/${room}/admissions/${room}/Approve`],
      ['POST', `/multiplayer/v1/rooms/${room}/%2e%2e/close`],
      ['POST', `/multiplayer/v1/rooms/${room}%2fclose`],
      ['GET', '/multiplayer/v1/rooms/nao-e-uuid/roster'],
      ['POST', '/multiplayer/internal/v1/drain'],
      ['GET', `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${NODE}/${room}`],
    ]
    for (const [method, path] of refused)
      expect({ path, method, ok: kidsMayAccess(student, path, method, room) }).toEqual({
        path,
        method,
        ok: false,
      })
    // O suporte na área da criança (só leitura) também não abre nem lê nada da sala.
    const support: KidsSessionClaim = { kind: 'support', sessionId: randomUUID() }
    for (const [method, path] of allowed)
      expect(kidsMayAccess(support, path, method, room)).toBe(false)
  })

  test('o crachá da escola alcança só a sala da turma, cada rota com o seu método', () => {
    // Multiplayer na escola (23/12/2026): antes o crachá não alcançava nada; agora só a sala da
    // turma (a lista, o pedido sem convite, o fim, o lugar e a sala). Abrir sala, convites, a
    // supervisão do responsável e o socket por HTTP continuam fechados.
    const claim: KidsSessionClaim = {
      kind: 'school',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      institutionId: randomUUID(),
      badgeId: randomUUID(),
    }
    const room = randomUUID()
    const allowed = [
      // Abrir a sala da turma (o serviço só aceita o rascunho da aula do crachá).
      ['POST', '/multiplayer/v1/rooms'],
      ['GET', '/multiplayer/v1/school/class-rooms'],
      ['POST', `/multiplayer/v1/school/rooms/${room}/requests`],
      ['GET', `/multiplayer/v1/school/rooms/${room}/outcome`],
      ['POST', `/multiplayer/v1/rooms/${room}/seats`],
      ['POST', `/multiplayer/v1/rooms/${room}/connect`],
      ['POST', `/multiplayer/v1/rooms/${room}/close`],
      ['GET', `/multiplayer/v1/rooms/${room}/artifact`],
      ['GET', `/multiplayer/v1/rooms/${room}/admissions`],
      ['POST', `/multiplayer/v1/rooms/${room}/admissions/${room}/approve`],
      ['POST', `/multiplayer/v1/rooms/${room}/participants/${room}/kick`],
      ['POST', `/multiplayer/v1/rooms/${room}/reports`],
      ['GET', `/multiplayer/v1/admissions/${room}`],
      ['POST', `/multiplayer/v1/admissions/${room}/cancel`],
    ] as const
    for (const [method, path] of allowed)
      expect({ path, method, ok: kidsMayAccess(claim, path, method, room) }).toEqual({
        path,
        method,
        ok: true,
      })
    for (const path of [
      `/multiplayer/v1/rooms/${room}/invitations`,
      '/multiplayer/v1/invitations/resolve',
      '/multiplayer/v1/invitations/request',
      `/multiplayer/v1/guardian/children/${room}/admissions`,
      `/multiplayer/v1/guardian/children/${room}/trusted-links`,
      `/multiplayer/v1/guardian/admissions/${room}/approve`,
      `/multiplayer/v1/guardian/trusted-links/${room}/revoke`,
      `${MULTIPLAYER_SOCKET_PATH_PREFIX}/${NODE}/${room}`,
    ])
      for (const method of ['GET', 'POST'])
        expect({ path, method, ok: kidsMayAccess(claim, path, method, room) }).toEqual({
          path,
          method,
          ok: false,
        })
    // Listar salas não existe para o crachá.
    expect(kidsMayAccess(claim, '/multiplayer/v1/rooms', 'GET', room)).toBe(false)
    // O método trocado também fecha.
    for (const [method, path] of allowed)
      expect(kidsMayAccess(claim, path, method === 'GET' ? 'POST' : 'GET', room)).toBe(false)
  })

  test('socket com serviço inexistente ou origem curinga não sobe', async () => {
    const port = availablePort()
    const env2 = loadEnv({ LOG_LEVEL: 'error', SHUTDOWN_DRAIN_MS: '0', PORT: String(port) })
    await expect(
      createApplication(env2, {
        rawConfig: { ...configFor(port), sockets: [socketRoute({ service: 'fantasma' })] },
      }),
    ).rejects.toThrow()
    await expect(
      createApplication(env2, {
        rawConfig: { ...configFor(port), sockets: [socketRoute({ origins: ['*'] })] },
      }),
    ).rejects.toThrow()
    await expect(
      createApplication(env2, {
        rawConfig: { ...configFor(port), sockets: [socketRoute({ internalToken: 'curto' })] },
      }),
    ).rejects.toThrow()
  })
})
