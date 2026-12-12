import { describe, expect, mock, test } from 'bun:test'
import { ExportacaoPedidoSchema } from '@sistemazero/core/creations/exportacoes'
import type { SessionUser } from '../src/lib/types'

// O selo "Imagem" do Meu acervo do Construtor (proposta visual de 11/12/2026): o Pinta avisa pelo
// BFF que a criança baixou a imagem de um desenho; a conta guarda só o formato e a data.

mock.module('server-only', () => ({}))
const { createCreationExportsRoutes } = await import('../src/routes/creation-exports')
const { recordPintaImageExport } = await import('../src/lib/pinta-image-export')

const PERFIL = '3c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const SESSION = '6c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
type Call = { path: string; method?: string; body?: unknown }

function montar(
  opts: {
    act?: SessionUser['act']
    upstream?: number
    reply?: unknown
    beforeReply?: () => Promise<void>
  } = {},
) {
  const calls: Call[] = []
  const user: SessionUser = {
    id: PERFIL,
    email: '',
    firstName: 'Perfil',
    lastName: '',
    role: 'customer',
    status: 'active',
    app: 'kids',
    sessionExpiresAt: '2099-01-01T00:00:00.000Z',
    kids: { kind: 'student', sessionId: SESSION, deviceId: PERFIL, grantId: PERFIL },
    activeProfile: { accountId: '5c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e' },
    ...(opts.act ? { act: opts.act } : {}),
  }
  const routes = createCreationExportsRoutes({
    session: {
      getSession: async () => user,
      verifyAccessToken: async () => ({ ok: false, expired: true }),
    },
    gateway: {
      gatewayFetch: async (path, options) => {
        calls.push({ path, method: options.method, body: options.body })
        const body = ExportacaoPedidoSchema.parse(options.body)
        await opts.beforeReply?.()
        return opts.upstream
          ? { status: opts.upstream, body: null }
          : {
              status: 200,
              body: opts.reply ?? {
                ferramenta: 'pinta',
                itemId: body.itemId,
                formato: body.formato,
                exportadoEm: '2026-12-11T15:00:00.000Z',
              },
            }
      },
      refreshSession: async () => ({ state: 'invalid' }),
    },
  })
  const post = (body: unknown, proof: string | null = SESSION, signal?: AbortSignal) =>
    routes.POST(
      new Request('http://kids.test/api/pinta/exportacoes', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(proof === null ? {} : { 'x-sz-session': proof }),
        },
        body: JSON.stringify(body),
        signal,
      }),
    )
  return { calls, post }
}

describe('a imagem baixada do Pinta no BFF', () => {
  test('a aba anterior não registra a exportação no perfil que entrou depois', async () => {
    for (const proof of [null, '7c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e']) {
      const { calls, post } = montar()
      expect(
        (await post({ ferramenta: 'pinta', itemId: 'gato-1', formato: 'png' }, proof)).status,
      ).toBe(409)
      expect(calls).toHaveLength(0)
    }
  })
  test('recibo de outro formato não confirma a exportação solicitada', async () => {
    const { post } = montar({
      reply: {
        ferramenta: 'pinta',
        itemId: 'gato-1',
        formato: 'svg',
        exportadoEm: '2026-12-11T15:00:00.000Z',
      },
    })
    expect((await post({ ferramenta: 'pinta', itemId: 'gato-1', formato: 'png' })).status).toBe(502)
  })
  test('cancelamento antes da sessão ou durante a resposta não entrega um recibo antigo', async () => {
    const before = montar(),
      cancelled = new AbortController(),
      body = { ferramenta: 'pinta', itemId: 'gato-1', formato: 'png' }
    cancelled.abort()
    expect((await before.post(body, SESSION, cancelled.signal)).status).toBe(499)
    expect(before.calls).toHaveLength(0)
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      after = montar({
        beforeReply: async () => {
          entered.resolve()
          await release.promise
        },
      }),
      controller = new AbortController(),
      request = after.post(body, SESSION, controller.signal)
    await entered.promise
    controller.abort()
    release.resolve()
    expect((await request).status).toBe(499)
    expect(after.calls).toHaveLength(1)
  })
  test('repassa só a ferramenta, o desenho e o formato ao Members', async () => {
    const { calls, post } = montar()
    const res = await post({ ferramenta: 'pinta', itemId: 'gato-1', formato: 'png' })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(calls).toEqual([
      {
        path: '/members/creation-exports',
        method: 'POST',
        body: { ferramenta: 'pinta', itemId: 'gato-1', formato: 'png' },
      },
    ])
  })

  test('corpo torto, sessão de suporte de leitura e Members fora do ar não gravam', async () => {
    const torto = montar()
    for (const body of [
      { ferramenta: 'pinta', itemId: 'gato-1', formato: 'jpg' },
      { ferramenta: 'pinta', itemId: 'gato-1', formato: 'png', imagem: 'data:image/png;base64,AA' },
      { ferramenta: 'molda', itemId: 'gato-1', formato: 'png' },
    ])
      expect((await torto.post(body)).status).toBe(400)
    expect(torto.calls).toHaveLength(0)
    const suporte = montar({ act: { sub: 'x', mode: 'readonly' } })
    expect((await suporte.post({ ferramenta: 'pinta', itemId: 'g', formato: 'png' })).status).toBe(
      403,
    )
    expect(suporte.calls).toHaveLength(0)
    const fora = montar({ upstream: 503 })
    expect((await fora.post({ ferramenta: 'pinta', itemId: 'g', formato: 'gif' })).status).toBe(502)
  })

  test('o Pinta avisa sem esperar e sem derrubar nada quando a rede falha', async () => {
    const pedidos: Array<{ url: string; body: unknown }> = []
    recordPintaImageExport(
      { id: 'gato-1', name: 'gato' },
      'folha',
      async (url: RequestInfo | URL, init?: RequestInit) => {
        pedidos.push({ url: String(url), body: JSON.parse(String(init?.body)) })
        throw new Error('sem rede')
      },
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(pedidos).toEqual([
      {
        url: '/api/pinta/exportacoes',
        body: { ferramenta: 'pinta', itemId: 'gato-1', formato: 'folha' },
      },
    ])
  })
})
