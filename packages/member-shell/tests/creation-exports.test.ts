import { describe, expect, mock, test } from 'bun:test'

// O selo "Imagem" do Meu acervo do Construtor (proposta visual de 11/12/2026): o Pinta avisa pelo
// BFF que a criança baixou a imagem de um desenho; a conta guarda só o formato e a data.

mock.module('server-only', () => ({}))
const { createCreationExportsRoutes } = await import('../src/routes/creation-exports')
const { recordPintaImageExport } = await import('../src/lib/pinta-image-export')

const PERFIL = '3c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
type Call = { path: string; method?: string; body?: unknown }

function montar(opts: { act?: unknown; upstream?: number } = {}) {
  const calls: Call[] = []
  const routes = createCreationExportsRoutes({
    session: {
      getSession: async () =>
        ({
          id: PERFIL,
          status: 'active',
          ...(opts.act ? { act: opts.act } : {}),
        }) as never,
    },
    gateway: {
      gatewayFetch: async (path, options) => {
        calls.push({ path, method: options.method, body: options.body })
        const body = options.body as { itemId: string; formato: string }
        return opts.upstream
          ? { status: opts.upstream, body: null }
          : {
              status: 200,
              body: {
                ferramenta: 'pinta',
                itemId: body.itemId,
                formato: body.formato,
                exportadoEm: '2026-12-11T15:00:00.000Z',
              },
            }
      },
    },
  })
  const post = (body: unknown) =>
    routes.POST(
      new Request('http://kids.test/api/pinta/exportacoes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    )
  return { calls, post }
}

describe('a imagem baixada do Pinta no BFF', () => {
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
    recordPintaImageExport({ id: 'gato-1', name: 'gato' }, 'folha', (async (
      url: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      pedidos.push({ url: String(url), body: JSON.parse(String(init?.body)) })
      throw new Error('sem rede')
    }) as never)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(pedidos).toEqual([
      {
        url: '/api/pinta/exportacoes',
        body: { ferramenta: 'pinta', itemId: 'gato-1', formato: 'folha' },
      },
    ])
  })
})
