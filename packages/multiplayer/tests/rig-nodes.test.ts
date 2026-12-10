import { expect, test } from 'bun:test'
import { type RigNodeFactory, RigServiceNodes } from './helpers/service-nodes'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function httpFactory(fetch: (request: Request) => Response | Promise<Response>): RigNodeFactory {
  return async () => {
    const server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch })
    return {
      url: server.url.origin,
      stop: async () => {
        await server.stop(true)
      },
    }
  }
}

test('factory é copiada e não há identidade, rota ou nó implícitos', async () => {
  const factories = new Map([
    [
      'one',
      httpFactory((request) =>
        Response.json({
          token: request.headers.get('x-internal-token'),
          body: request.method,
        }),
      ),
    ],
  ])
  const nodes = new RigServiceNodes(factories)
  factories.clear()
  try {
    await expect(nodes.startNode('missing')).rejects.toThrow('implementação real')
    await expect(nodes.startNode('../one')).rejects.toThrow('inválido')
    await nodes.startNode('one')
    await expect(nodes.startNode('one')).rejects.toThrow('já está')
    expect(await (await nodes.request('GET', '/')).json()).toEqual({ token: null, body: 'GET' })
    expect(
      await (
        await nodes.request('POST', '/', {
          actor: { headers: { 'x-internal-token': 'explicit-fixture' } },
          body: {},
        })
      ).json(),
    ).toEqual({ token: 'explicit-fixture', body: 'POST' })
    for (const path of ['https://example.invalid', '//example.invalid', '/\\example.invalid'])
      await expect(nodes.request('GET', path)).rejects.toThrow()
  } finally {
    await nodes.dispose()
  }
  await nodes.dispose()
  await expect(nodes.request('GET', '/')).rejects.toThrow('encerrando')
})

test('encerrar durante startup espera o recurso e retira seu listener', async () => {
  const release = deferred<void>()
  const started = deferred<void>()
  let url = ''
  const factory = httpFactory(() => new Response('owned'))
  const nodes = new RigServiceNodes(
    new Map([
      [
        'one',
        async () => {
          const resource = await factory()
          url = resource.url
          started.resolve()
          await release.promise
          return resource
        },
      ],
    ]),
  )
  const starting = nodes.startNode('one').then(
    () => null,
    (error: unknown) => error,
  )
  await started.promise
  const stopping = nodes.stopNode('one')
  release.resolve()
  try {
    expect(await starting).toBeInstanceOf(Error)
    await stopping
    await expect(fetch(url)).rejects.toThrow()
  } finally {
    await nodes.dispose()
  }
})

test('URL recusada também descarta o recurso adquirido e permite nova tentativa', async () => {
  let stopped = 0
  const nodes = new RigServiceNodes(
    new Map([
      [
        'one',
        async () => ({
          url: 'https://example.invalid',
          stop: async () => {
            stopped++
          },
        }),
      ],
    ]),
  )
  try {
    await expect(nodes.startNode('one')).rejects.toThrow('loopback')
    await expect(nodes.startNode('one')).rejects.toThrow('loopback')
    expect(stopped).toBe(2)
  } finally {
    await nodes.dispose()
  }
})

test('falha ao parar conserva o recurso para nova limpeza', async () => {
  const factory = httpFactory(() => new Response('owned'))
  let attempts = 0
  const nodes = new RigServiceNodes(
    new Map([
      [
        'one',
        async () => {
          const resource = await factory()
          return {
            url: resource.url,
            async stop() {
              if (++attempts === 1) throw new Error('injected retirement failure')
              await resource.stop()
            },
          }
        },
      ],
    ]),
  )
  const node = await nodes.startNode('one')
  try {
    await expect(nodes.dispose()).rejects.toBeInstanceOf(AggregateError)
    await expect(nodes.startNode('one')).rejects.toThrow('encerrando')
    await nodes.dispose()
    expect(attempts).toBe(2)
    await expect(fetch(node.url)).rejects.toThrow()
  } finally {
    await nodes.dispose()
  }
})

test('descarte aborta leitura HTTP pendente antes de confirmar encerramento', async () => {
  const arrived = deferred<void>()
  let cancelled = false
  const nodes = new RigServiceNodes(
    new Map([
      [
        'one',
        httpFactory(
          () =>
            new Response(
              new ReadableStream<Uint8Array>({
                start(controller) {
                  controller.enqueue(new Uint8Array([1]))
                  arrived.resolve()
                },
                cancel() {
                  cancelled = true
                },
              }),
            ),
        ),
      ],
    ]),
  )
  const node = await nodes.startNode('one')
  const pending = nodes.request('GET', '/').then(
    () => null,
    (error: unknown) => error,
  )
  try {
    await arrived.promise
    await nodes.dispose()
    expect(await pending).toBeInstanceOf(Error)
    expect(cancelled).toBe(true)
    await expect(fetch(node.url)).rejects.toThrow()
  } finally {
    await nodes.dispose()
  }
})

test('HTTP preserva HEAD, status e cabeçalhos; redirecionamento e excesso falham', async () => {
  const nodes = new RigServiceNodes(
    new Map([
      [
        'one',
        httpFactory((request) => {
          const path = new URL(request.url).pathname
          if (path === '/redirect') return Response.redirect('https://example.invalid')
          if (path === '/large') return new Response(new Uint8Array(2 * 1024 * 1024 + 1))
          return new Response(request.method === 'HEAD' ? null : 'ok', {
            status: 202,
            headers: { 'x-test': 'real-http' },
          })
        }),
      ],
    ]),
  )
  try {
    await nodes.startNode('one')
    const head = await nodes.request('HEAD', '/')
    expect(head.status).toBe(202)
    expect(head.body).toBeNull()
    expect(head.headers.get('x-test')).toBe('real-http')
    await expect(nodes.request('GET', '/redirect')).rejects.toThrow()
    await expect(nodes.request('GET', '/large')).rejects.toThrow('orçamento')
  } finally {
    await nodes.dispose()
  }
})
