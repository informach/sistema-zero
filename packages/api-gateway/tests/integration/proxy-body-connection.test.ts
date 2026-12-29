import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { connect, type Socket } from 'node:net'
import { type Application, createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import type { GatewayConfigInput } from '../../src/infrastructure/config/gateway-config.schema'
import { recordingLogger } from '../helpers'

/**
 * A borda escuta numa porta de verdade e repassa a um upstream Bun de verdade (sem forwarder
 * falso), pela mesma conexão keep-alive. No Bun 1.3.11 o `fetch` com corpo em stream
 * (`duplex: 'half'`) que recebe a resposta antes de terminar de mandar o corpo devolve a conexão
 * ao pool sem mandar o resto: o upstream lê o pedido SEGUINTE como pedaço do corpo anterior e
 * responde 400 (e o pedido seguinte pode ser de outra pessoa). A borda lê o corpo antes de
 * repassar; este arquivo prova que a recusa cedo do upstream não estraga o pedido seguinte.
 */
let upstream: ReturnType<typeof Bun.serve>
let app: Application
let gateway: string
let gatewayPort: number
const logs = recordingLogger()
const upstreamSaw: { path: string; contentLength: string | null; chunked: boolean }[] = []

/** Uma porta livre: abre um socket TCP na porta 0, lê a porta e fecha. */
function availablePort(): number {
  const listener = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data() {} } })
  const port = listener.port
  listener.stop(true)
  return port
}

const ROUTE_CAP = 64 * 1024

beforeAll(async () => {
  upstream = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      const path = new URL(request.url).pathname
      upstreamSaw.push({
        path,
        contentLength: request.headers.get('content-length'),
        chunked: (request.headers.get('transfer-encoding') ?? '').includes('chunked'),
      })
      // Recusas cedo, SEM ler o corpo (token interno errado, rota que o serviço não tem...).
      if (path === '/svc/recusa') return Response.json({ error: 'FORBIDDEN' }, { status: 403 })
      if (path === '/svc/nao-existe') return Response.json({ error: 'NOT_FOUND' }, { status: 404 })
      if (path === '/svc/resposta-em-stream') {
        const encoder = new TextEncoder()
        return new Response(
          new ReadableStream({
            async start(controller) {
              for (const part of ['um,', 'dois,', 'três']) {
                controller.enqueue(encoder.encode(part))
                await Bun.sleep(30)
              }
              controller.close()
            },
          }),
        )
      }
      const bytes = new Uint8Array(await request.arrayBuffer())
      return Response.json({
        path,
        length: bytes.byteLength,
        sha256: createHash('sha256').update(bytes).digest('hex'),
      })
    },
  })

  const port = availablePort()
  const config: GatewayConfigInput = {
    services: {
      svc: {
        name: 'svc',
        upstreamGroups: { default: [{ url: `http://127.0.0.1:${upstream.port}`, id: 'a' }] },
      },
    },
    routes: [
      {
        id: 'svc-any',
        methods: ['GET', 'POST', 'PUT'],
        pathPattern: '/svc/*',
        service: 'svc',
        auth: 'public',
      },
      {
        id: 'svc-pequena',
        methods: ['POST'],
        pathPattern: '/svc/pequena',
        service: 'svc',
        auth: 'public',
        maxBodyBytes: ROUTE_CAP,
      },
      {
        // Rota auditada com alvo no corpo: a borda lê o corpo como texto (`ensureRawBody`).
        id: 'svc-auditada',
        methods: ['POST'],
        pathPattern: '/svc/auditada',
        service: 'svc',
        auth: 'public',
        maxBodyBytes: ROUTE_CAP,
        audit: { targetField: 'alvo' },
      },
    ],
  }
  app = await createApplication(
    loadEnv({ LOG_LEVEL: 'error', SHUTDOWN_DRAIN_MS: '0', PORT: String(port) }),
    { rawConfig: config, logger: logs.logger, stopRequestsTimeoutMs: 1000 },
  )
  await app.start()
  gatewayPort = port
  gateway = `http://127.0.0.1:${port}`
})

afterAll(async () => {
  await app.stop().catch(() => {})
  upstream.stop(true)
})

/** Corpo em stream (chunked), em pedaços com pausa: chega à borda sem Content-Length. */
function chunked(bytes: Uint8Array, pieces = 4): ReadableStream<Uint8Array> {
  const size = Math.ceil(bytes.byteLength / pieces)
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let offset = 0; offset < bytes.byteLength; offset += size) {
        controller.enqueue(bytes.slice(offset, offset + size))
        await Bun.sleep(5)
      }
      controller.close()
    },
  })
}

function post(path: string, bytes: Uint8Array, method = 'POST'): Promise<Response> {
  return fetch(`${gateway}${path}`, {
    method,
    headers: { 'content-type': 'application/octet-stream' },
    body: chunked(bytes),
    duplex: 'half',
  } as RequestInit)
}

/** Abre um socket TCP cru com a borda, roda `talk` e devolve o que a borda respondeu. */
async function rawExchange(talk: (socket: Socket) => Promise<void>): Promise<string> {
  const socket = connect(gatewayPort, '127.0.0.1')
  let received = ''
  socket.on('data', (data) => {
    received += data.toString('latin1')
  })
  socket.on('error', () => {})
  await new Promise<void>((resolve) => socket.once('connect', () => resolve()))
  await talk(socket)
  socket.destroy()
  return received
}

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const text = (value: string) => new TextEncoder().encode(value)

describe('a recusa cedo do upstream não estraga o pedido seguinte na conexão', () => {
  test('403 e 404 sem ler o corpo, seguidos de outro pedido: nenhum 400 e nada misturado', async () => {
    const outcomes: string[] = []
    for (let round = 0; round < 6; round++) {
      const refusalPath = round % 2 === 0 ? '/svc/recusa' : '/svc/nao-existe'
      const refused = await post(refusalPath, text(JSON.stringify({ round, seconds: 15 })))
      await refused.text()
      const payload = text(JSON.stringify({ round, de: 'outra pessoa' }))
      const next = await post('/svc/eco', payload)
      const echoed = (await next.json().catch(() => null)) as {
        path?: string
        sha256?: string
      } | null
      outcomes.push(
        `${refused.status} ${next.status} ${echoed?.path === '/svc/eco' && echoed?.sha256 === sha256(payload)}`,
      )
    }
    expect(outcomes).toEqual([
      '403 200 true',
      '404 200 true',
      '403 200 true',
      '404 200 true',
      '403 200 true',
      '404 200 true',
    ])
  })

  test('corpo grande (acima do buffer do socket) recusado cedo também não estraga o seguinte', async () => {
    const big = new Uint8Array(3 * 1024 * 1024).map((_, i) => i % 251)
    for (let round = 0; round < 3; round++) {
      const refused = await post('/svc/recusa', big)
      expect(refused.status).toBe(403)
      await refused.text()
      const next = await fetch(`${gateway}/svc/depois`)
      expect(next.status).toBe(200)
      expect(((await next.json()) as { path: string }).path).toBe('/svc/depois')
    }
  })
})

describe('o que precisa continuar funcionando', () => {
  test('upload grande em stream chega inteiro, com Content-Length no upstream', async () => {
    const big = new Uint8Array(5 * 1024 * 1024).map((_, i) => (i * 7) % 256)
    upstreamSaw.length = 0
    const response = await post('/svc/upload', big, 'PUT')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      path: '/svc/upload',
      length: big.byteLength,
      sha256: sha256(big),
    })
    expect(upstreamSaw).toEqual([
      { path: '/svc/upload', contentLength: String(big.byteLength), chunked: false },
    ])
  })

  test('o teto da rota vale também para o corpo em stream (sem Content-Length)', async () => {
    upstreamSaw.length = 0
    // A borda lê o corpo inteiro antes de recusar: quem chama (aqui o `fetch` do Bun, que tem o
    // mesmo defeito) termina de mandar e pode reaproveitar a conexão no pedido seguinte.
    const tooBig = await post('/svc/pequena', new Uint8Array(ROUTE_CAP + 1))
    expect(tooBig.status).toBe(413)
    await tooBig.text()
    const fits = await post('/svc/pequena', new Uint8Array(ROUTE_CAP))
    expect(fits.status).toBe(200)
    expect(((await fits.json()) as { length: number }).length).toBe(ROUTE_CAP)
    expect(upstreamSaw.map((seen) => seen.path)).toEqual(['/svc/pequena'])
  })

  test('a rota auditada respeita o limite em bytes UTF-8 mesmo com o corpo já lido', async () => {
    upstreamSaw.length = 0
    const payload = (length: number) =>
      text(JSON.stringify({ alvo: 'ação', dados: 'x'.repeat(length) }))
    const fill = ROUTE_CAP - payload(0).byteLength
    const tooBig = await post('/svc/auditada', payload(fill + 1))
    expect(tooBig.status).toBe(413)
    await tooBig.text()
    const fits = await post('/svc/auditada', payload(fill))
    expect(fits.status).toBe(200)
    expect(((await fits.json()) as { length: number }).length).toBe(ROUTE_CAP)
    expect(upstreamSaw.map((seen) => seen.path)).toEqual(['/svc/auditada'])
  })

  test('cliente que cai no meio do corpo: nada chega ao upstream e a borda segue atendendo', async () => {
    upstreamSaw.length = 0
    for (const path of ['/svc/metade', '/svc/auditada']) {
      await rawExchange(async (socket) => {
        socket.write(
          `POST ${path} HTTP/1.1\r\nHost: gw\r\nTransfer-Encoding: chunked\r\n\r\n5\r\nhello\r\n`,
        )
        await Bun.sleep(100)
      })
    }
    await Bun.sleep(200)
    const next = await post('/svc/depois-da-queda', text('{}'))
    expect(next.status).toBe(200)
    expect(upstreamSaw.map((seen) => seen.path)).toEqual(['/svc/depois-da-queda'])
  })

  test('a resposta do upstream continua em stream (o primeiro pedaço chega antes do último)', async () => {
    const response = await fetch(`${gateway}/svc/resposta-em-stream`)
    expect(response.status).toBe(200)
    const reader = (response.body as ReadableStream<Uint8Array>).getReader()
    const decoder = new TextDecoder()
    const first = await reader.read()
    expect(decoder.decode(first.value)).toBe('um,')
    let rest = ''
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      rest += decoder.decode(chunk.value, { stream: true })
    }
    expect(rest).toBe('dois,três')
  })

  test('POST sem corpo continua chegando ao upstream', async () => {
    const response = await fetch(`${gateway}/svc/vazio`, { method: 'POST' })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { length: number }).length).toBe(0)
  })
})

test('nenhum pedido fica pendente na borda (nem o do cliente que caiu no meio do corpo)', async () => {
  await app.stop()
  expect(logs.entries.filter((entry) => entry.message === 'gateway.stop_requests_pending')).toEqual(
    [],
  )
})
