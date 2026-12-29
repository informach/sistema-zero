import { afterAll, afterEach, expect, spyOn, test } from 'bun:test'
import { DriveClientError } from '../../src/domain/ports/drive-client.port'
import { GoogleDriveClient } from '../../src/infrastructure/gateways/google/google-drive-client'

/**
 * O PUT do upload ao Drive manda o vídeo em stream. No Bun 1.3.11, o `fetch` com corpo em stream
 * que recebe a resposta antes de terminar de mandar o corpo (o Drive recusando cedo: 403 de quota,
 * sessão expirada) devolve a conexão keep-alive ao pool sem o resto do corpo: o pedido seguinte
 * nela é lido como resto do vídeo. O PUT vai numa conexão só dele (`keepalive: false`).
 * A sessão de upload aponta para um servidor Bun local que recusa sem ler o corpo.
 */
const session = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (path === '/sessao') return Response.json({ error: 'quota' }, { status: 403 })
    return Response.json({ path, length: (await request.arrayBuffer()).byteLength })
  },
})
afterAll(() => session.stop(true))

const realFetch = globalThis.fetch
const spy = spyOn(globalThis, 'fetch').mockImplementation(((
  input: string | URL | Request,
  init?: RequestInit,
) => {
  const url = String(input instanceof Request ? input.url : input)
  // O início do upload resumable responde com a sessão no `location`.
  if (url.startsWith('https://www.googleapis.com/upload/drive/v3/files'))
    return Promise.resolve(
      new Response(null, { status: 200, headers: { location: `${sessionUrl}/sessao` } }),
    )
  return realFetch(input, init)
}) as typeof fetch)
afterEach(() => spy.mockClear())
afterAll(() => spy.mockRestore())

const sessionUrl = `http://127.0.0.1:${session.port}`

function videoStream(size: number): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const half = Math.floor(size / 2)
      controller.enqueue(new Uint8Array(half))
      await Bun.sleep(20)
      controller.enqueue(new Uint8Array(size - half))
      controller.close()
    },
  })
}

test('a recusa cedo do Drive no meio do vídeo não estraga o pedido seguinte na conexão', async () => {
  const client = new GoogleDriveClient()
  const outcomes: (number | string)[] = []
  for (let round = 0; round < 4; round++) {
    const size = 256 * 1024
    const failure = await client
      .uploadStream('token', {
        name: 'video.mp4',
        mimeType: 'video/mp4',
        sizeBytes: size,
        parentFolderId: 'pasta',
        body: videoStream(size),
      })
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(DriveClientError)
    // Sem a correção o pedido seguinte vira resto do vídeo e o servidor fica esperando o resto.
    const next = await realFetch(`${sessionUrl}/seguinte`, {
      method: 'POST',
      body: '{}',
      signal: AbortSignal.timeout(1500),
    }).catch(() => null)
    outcomes.push(next ? next.status : 'pendurou')
    await next?.text()
  }
  expect(outcomes).toEqual([200, 200, 200, 200])
}, 20_000)
