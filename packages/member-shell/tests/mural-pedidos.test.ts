import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { muralExigePedido } from '@sistemazero/core/mural/pedidos'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { createEmptyProject } from '@sistemazero/studio/project'

// No Mural dos Criadores o pedido por projeto é obrigatório antes de completar 13 anos.
// Projeto clássico sem o serviço de versões: nada de rede externa.

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'mural-pedidos-test-secret-with-32-characters!'
const env = await import('../src/lib/env')
const storage = await import('../src/server/r2')
const { createStudioRoutes, MURAL_PEDIDO_NECESSARIO } = await import('../src/routes/studio')
const { createMuralPedidosRoutes } = await import('../src/routes/mural-pedidos')
const { createParentMuralPedidosRoutes } = await import('../src/routes/parent-mural-pedidos')
const { createMuralPedidoGate } = await import('../src/server/mural-pedido-gate')

afterEach(() => {
  mock.restore()
})

const PEDIDO = '7a1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const PERFIL = '3c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const CAPA = 'data:image/png;base64,iVBORw0KGgo='
type Call = {
  path: string
  method?: string
  body?: unknown
  query?: unknown
  headers?: Readonly<Record<string, string>>
}

function publicacao(opts: {
  faixa: string | null
  moderacao?: boolean
  idade?: number
  perfil?: string
  aprovado: string | null
  liberacao?: number
}) {
  const objects = new Map<string, Uint8Array>()
  spyOn(env, 'getEnv').mockReturnValue({
    ...env.getEnv(),
    STUDIO_PRO_RUNTIME_URL: undefined,
    STUDIO_PRO_RUNTIME_TOKEN: undefined,
  })
  spyOn(storage, 'r2PutObjectPrivate').mockImplementation(async (input) => {
    objects.set(input.key, new Uint8Array(input.body))
  })
  spyOn(storage, 'r2CreateObjectPrivate').mockImplementation(async (input) => {
    if (objects.has(input.key)) return false
    objects.set(input.key, new Uint8Array(input.body))
    return true
  })
  spyOn(storage, 'r2HeadObjectPrivate').mockImplementation(async (key) =>
    objects.has(key)
      ? { contentType: 'application/json', contentLength: objects.get(key)!.length, etag: 'x' }
      : null,
  )
  const project = createEmptyProject('gato-na-praia', 'Gato na praia')
  const hubCalls: string[] = []
  const gatewayCalls: Call[] = []
  const gateway = async (path: string, options: Omit<Call, 'path'>) => {
    gatewayCalls.push({ path, ...options })
    if (path === '/auth/me')
      return {
        status: 200,
        body: {
          profile: {
            id: opts.perfil ?? PERFIL,
            birthDate: opts.idade
              ? `${Number(saoPauloDayKey().slice(0, 4)) - opts.idade}-01-01`
              : null,
          },
        },
      }
    if (path === '/members/mural/pedidos/liberacao')
      return opts.liberacao && opts.liberacao !== 200
        ? { status: opts.liberacao, body: null }
        : {
            status: 200,
            body: { liberado: opts.aprovado !== null, pedidoId: opts.aprovado },
          }
    return { status: 200, body: {} }
  }
  const routes = createStudioRoutes({
    audience: 'kids',
    hub: {
      prepareShowcaseThreadStudioStandalone: async (input: { snapshotHash: string }) => {
        hubCalls.push('prepare')
        return {
          status: 200,
          body: {
            state: 'reserved',
            reservationId: crypto.randomUUID(),
            playId: crypto.randomUUID(),
            snapshotHash: input.snapshotHash,
          },
        }
      },
      createShowcaseThreadStudioStandalone: async (input: { playId: string }) => {
        hubCalls.push('create')
        return {
          status: 200,
          body: {
            thread: {
              id: 'thread-1',
              playId: input.playId,
              status: opts.moderacao ? 'pending' : 'visible',
              coverImageUrl: null,
            },
            deduped: false,
          },
        }
      },
    } as never,
    members: {} as never,
    media: {
      requireUploadSession: async () => ({
        id: PERFIL,
        role: 'student',
        activeProfile: { accountId: crypto.randomUUID() },
      }),
    } as never,
    muralPedidos: createMuralPedidoGate(gateway as never),
  })
  const publicar = async (fields: Record<string, string> = {}, jogo: unknown = project) => {
    const data = new FormData()
    data.set('clientIdempotencyKey', crypto.randomUUID())
    data.set('title', 'Gato na praia')
    data.set('description', 'Um gato que pula na praia.')
    data.set(
      'project',
      new File([JSON.stringify(jogo)], 'project.json', { type: 'application/json' }),
    )
    for (const [key, value] of Object.entries(fields)) data.set(key, value)
    const request = new Request('https://kids.test/api/studio/publish-standalone', {
      method: 'POST',
      body: data,
    })
    request.headers.set('Content-Length', String((await request.clone().arrayBuffer()).byteLength))
    return routes.studioPublishStandalone.POST(request)
  }
  return { publicar, hubCalls, gatewayCalls }
}

describe('a publicação livre do Explorador passa pelo pedido aprovado', () => {
  test('sem o pedido aprovado: a recusa com a frase para a criança, sem ir ao hub', async () => {
    const f = publicacao({ faixa: 'explorador', aprovado: null })
    const response = await f.publicar()
    expect(response.status).toBe(403)
    expect(await response.json()).toEqual({
      error: { code: 'MURAL_PEDIDO_NECESSARIO', message: MURAL_PEDIDO_NECESSARIO },
    })
    expect(f.hubCalls).toEqual([])
    const liberacao = f.gatewayCalls.find(
      (call) => call.path === '/members/mural/pedidos/liberacao',
    )
    expect(liberacao?.query).toEqual({ projetoId: 'gato-na-praia' })
  })

  test('com o pedido aprovado: publica pelo caminho de sempre e fecha o pedido com o post', async () => {
    const f = publicacao({ faixa: 'explorador', aprovado: PEDIDO })
    const response = await f.publicar()
    expect(response.status).toBe(200)
    expect(f.hubCalls).toEqual(['prepare', 'create'])
    const fechado = f.gatewayCalls.find((call) => call.path.endsWith('/publicado'))
    expect(fechado?.path).toBe(`/members/mural/pedidos/${PEDIDO}/publicado`)
    expect(fechado?.method).toBe('POST')
    expect((fechado?.body as { playId: string }).playId).toMatch(/^[0-9a-f-]{36}$/)
  })

  test('pendente de moderação é um envio confirmado, sem links públicos', async () => {
    const f = publicacao({ faixa: 'explorador', aprovado: PEDIDO, moderacao: true })
    const response = await f.publicar()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ awaitingModeration: true })
    expect(f.gatewayCalls.some((call) => call.path.endsWith('/publicado'))).toBe(true)
  })

  test('a leitura do pedido falhou: "tente de novo", nunca publica', async () => {
    const f = publicacao({ faixa: 'explorador', aprovado: PEDIDO, liberacao: 503 })
    const response = await f.publicar()
    expect(response.status).toBe(503)
    expect(f.hubCalls).toEqual([])
  })

  test('a dispensa começa no aniversário de 13 anos e nunca com data inválida', () => {
    expect(muralExigePedido('2013-12-25', '2026-12-24')).toBe(true)
    expect(muralExigePedido('2013-12-25', '2026-12-25')).toBe(false)
    expect(muralExigePedido('2013-02-30', '2026-12-25')).toBe(true)
  })

  test('sem data ou antes dos 13 anos, a faixa não dispensa o pedido', async () => {
    for (const idade of [undefined, 6, 10, 12]) {
      const f = publicacao({ faixa: 'arquiteto', idade, aprovado: null })
      expect((await f.publicar()).status).toBe(403)
      expect(f.hubCalls).toEqual([])
    }
  })
  test('dos 13 aos 17 o Hub verifica autorização e moderação sem novo pedido', async () => {
    for (const idade of [13, 15, 17]) {
      const f = publicacao({ faixa: 'explorador', idade, aprovado: null })
      expect((await f.publicar()).status).toBe(200)
      expect(f.gatewayCalls.some((call) => call.path.startsWith('/members/mural/'))).toBe(false)
    }
  })
  test('perfil trocado não libera o envio', async () => {
    const f = publicacao({ faixa: null, idade: 17, perfil: PEDIDO, aprovado: null })
    expect((await f.publicar()).status).toBe(503)
    expect(f.hubCalls).toEqual([])
  })

  test('o mural da escola segue a regra dele (sem pedido)', async () => {
    const f = publicacao({ faixa: 'explorador', aprovado: null })
    const escola = 'mural-0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'
    expect((await f.publicar({ wall: escola })).status).toBe(200)
    expect(f.gatewayCalls).toEqual([])
  })
})

describe('o BFF do Kids: o pedido leva o nome e a miniatura da conta', () => {
  function kids(opts: { criacao?: { titulo: string; capa: string | null } | null; act?: unknown }) {
    const calls: Call[] = []
    const routes = createMuralPedidosRoutes({
      session: {
        getSession: async () =>
          ({ id: PERFIL, status: 'active', ...(opts.act ? { act: opts.act } : {}) }) as never,
      },
      gateway: {
        gatewayFetch: async (path, options) => {
          calls.push({ path, ...options })
          if (options.method === 'POST')
            return {
              status: 200,
              body: {
                pedido: {
                  id: PEDIDO,
                  projetoId: (options.body as { projetoId: string }).projetoId,
                  titulo: (options.body as { titulo: string }).titulo,
                  capa: (options.body as { capa: string | null }).capa,
                  estado: 'pendente',
                  recado: null,
                  criadoEm: '2026-12-11T15:00:00.000Z',
                  decididoEm: null,
                },
              },
            }
          return { status: 200, body: { pedidos: [] } }
        },
      },
      criacaoDoEstudio: async (projetoId) =>
        opts.criacao === undefined
          ? projetoId === 'gato-na-praia'
            ? { titulo: 'Gato na praia', capa: CAPA }
            : null
          : opts.criacao,
    })
    const post = (body: unknown) =>
      routes.POST(
        new Request('https://kids.test/api/mural/pedidos', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    return { routes, calls, post }
  }

  test('o navegador manda o projeto e os combinados; o resto sai da conta', async () => {
    const f = kids({})
    const response = await f.post({ projetoId: 'gato-na-praia', combinados: true })
    expect(response.status).toBe(200)
    expect(f.calls).toHaveLength(1)
    expect(f.calls[0]).toMatchObject({
      path: '/members/mural/pedidos',
      method: 'POST',
      body: {
        projetoId: 'gato-na-praia',
        combinados: true,
        titulo: 'Gato na praia',
        descricao: null,
        capa: CAPA,
      },
    })
  })

  test('título e capa da tela não entram; criação fora da conta não vira pedido', async () => {
    const f = kids({})
    expect(
      (await f.post({ projetoId: 'gato-na-praia', combinados: true, titulo: 'Outro' })).status,
    ).toBe(400)
    expect((await f.post({ projetoId: 'gato-na-praia', combinados: false })).status).toBe(400)
    const fora = await f.post({ projetoId: 'de-outra-crianca', combinados: true })
    expect(fora.status).toBe(404)
    expect(f.calls).toEqual([])
  })

  test('a miniatura que não é imagem pequena some; o suporte não pede', async () => {
    const f = kids({ criacao: { titulo: 'Gato', capa: 'https://fora.test/a.png' } })
    await f.post({ projetoId: 'gato-na-praia', combinados: true })
    expect((f.calls[0]?.body as { capa: unknown }).capa).toBeNull()
    const suporte = kids({ act: { sub: 'x', mode: 'readonly' } })
    expect((await suporte.post({ projetoId: 'gato-na-praia', combinados: true })).status).toBe(403)
    expect(suporte.calls).toEqual([])
  })
})

describe('o BFF do Família: o responsável lê os pendentes e decide', () => {
  const sid = '10000000-0000-4000-8000-000000000002'
  const parent = {
    id: sid,
    email: 'parent@example.invalid',
    firstName: 'Pessoa',
    lastName: 'Teste',
    role: 'customer',
    status: 'active',
    regularSessionId: sid,
  }
  function familia(resposta: { status: number; body: unknown }) {
    const calls: Call[] = []
    const routes = createParentMuralPedidosRoutes(
      { getSession: async () => parent as never },
      async (path, options) => {
        calls.push({ path, ...options })
        return resposta
      },
    )
    const decidir = (body: unknown, headers: Record<string, string> = {}) =>
      routes.decisao.POST(
        new Request(
          `https://familia.test/api/familia/children/${PERFIL}/mural-pedidos/${PEDIDO}/decisao`,
          {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              'sec-fetch-site': 'same-origin',
              'x-sz-session': sid,
              ...headers,
            },
            body: JSON.stringify(body),
          },
        ),
        { params: Promise.resolve({ id: PERFIL, pedidoId: PEDIDO }) },
      )
    const ler = () =>
      routes.lista.GET(
        new Request(`https://familia.test/api/familia/children/${PERFIL}/mural-pedidos`, {
          headers: { 'x-sz-session': sid },
        }),
        { params: Promise.resolve({ id: PERFIL }) },
      )
    return { calls, decidir, ler }
  }

  test('a lista: só do perfil pedido e no contrato', async () => {
    const body = {
      profileId: PERFIL,
      pedidos: [
        {
          id: PEDIDO,
          titulo: 'Gato na praia',
          descricao: null,
          capa: CAPA,
          criadoEm: '2026-12-11T15:00:00.000Z',
        },
      ],
    }
    const f = familia({ status: 200, body })
    const response = await f.ler()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(body)
    expect(f.calls.map((call) => call.path)).toEqual([
      `/members/parents/children/${PERFIL}/mural-pedidos`,
    ])
    expect(f.calls[0]?.headers?.['x-family-view-version']).toBe('2')
    const outro = familia({ status: 200, body: { ...body, profileId: PEDIDO } })
    expect((await outro.ler()).status).toBe(503)
  })

  test('a lista com o apelido público e o projeto de cada pedido passa inteira', async () => {
    const body = {
      profileId: PERFIL,
      apelidoPublico: 'Estrela Rosa',
      pedidos: [
        {
          id: PEDIDO,
          projetoId: 'gato-na-praia',
          titulo: 'Gato na praia',
          descricao: null,
          capa: CAPA,
          criadoEm: '2026-12-11T15:00:00.000Z',
        },
      ],
    }
    const f = familia({ status: 200, body })
    const response = await f.ler()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(body)
  })

  test('aprovar e recusar com recado chegam ao Members; a resposta confere', async () => {
    const aprovar = familia({ status: 200, body: { id: PEDIDO, estado: 'aprovado' } })
    const ok = await aprovar.decidir({ decisao: 'aprovar' })
    expect(ok.status).toBe(200)
    expect(aprovar.calls[0]).toMatchObject({
      path: `/members/parents/children/${PERFIL}/mural-pedidos/${PEDIDO}/decisao`,
      method: 'POST',
      body: { decisao: 'aprovar' },
    })
    const comRecado = familia({ status: 200, body: { id: PEDIDO, estado: 'aprovado' } })
    expect((await comRecado.decidir({ decisao: 'aprovar', recado: ' Adorei! ' })).status).toBe(200)
    expect(comRecado.calls[0]?.body).toEqual({ decisao: 'aprovar', recado: 'Adorei!' })
    // Recado nulo no aprovar vai sem o campo (o Members de antes recusa `recado` no aprovar).
    const nulo = familia({ status: 200, body: { id: PEDIDO, estado: 'aprovado' } })
    expect((await nulo.decidir({ decisao: 'aprovar', recado: null })).status).toBe(200)
    expect(nulo.calls[0]?.body).toEqual({ decisao: 'aprovar' })
    const recusar = familia({ status: 200, body: { id: PEDIDO, estado: 'recusado' } })
    expect((await recusar.decidir({ decisao: 'recusar', recado: 'Agora não.' })).status).toBe(200)
    expect(recusar.calls[0]?.body).toEqual({ decisao: 'recusar', recado: 'Agora não.' })
    // O Members disse outra coisa: nunca "feito".
    const torto = familia({ status: 200, body: { id: PEDIDO, estado: 'recusado' } })
    expect((await torto.decidir({ decisao: 'aprovar' })).status).toBe(503)
    const sumiu = familia({ status: 404, body: null })
    expect((await sumiu.decidir({ decisao: 'aprovar' })).status).toBe(404)
  })

  test('a decisão de outra origem ou torta não sai do BFF', async () => {
    const f = familia({ status: 200, body: { id: PEDIDO, estado: 'aprovado' } })
    expect(
      (
        await f.decidir(
          { decisao: 'aprovar' },
          { 'sec-fetch-site': 'cross-site', origin: 'https://fora.test' },
        )
      ).status,
    ).toBe(403)
    expect((await f.decidir({ decisao: 'talvez' })).status).toBe(400)
    expect((await f.decidir({ decisao: 'aprovar', recado: 'x'.repeat(141) })).status).toBe(400)
    expect((await f.decidir({ decisao: 'aprovar', recado: 'oi', outro: 1 })).status).toBe(400)
    expect(f.calls).toEqual([])
  })
})

test('piloto não reutiliza um pedido aprovado nem pede decisão por jogo', async () => {
  const anterior = { ...process.env }
  try {
    process.env.RAILWAY_PROJECT_ID = '415d5a1c-5f75-432c-8445-b395d0977ce3'
    process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'

    for (const idade of [6, 12, 13, 17]) {
      const f = publicacao({ faixa: 'explorador', idade, aprovado: PEDIDO })
      const r = await f.publicar()
      expect(r.status).toBe(422)
      expect(await r.json()).toMatchObject({ error: { code: 'MURAL_AJUSTAR_JOGO' } })
      expect(f.hubCalls).toEqual([])
      expect(f.gatewayCalls.some((x) => x.path.includes('mural/pedidos'))).toBe(false)
    }
  } finally {
    for (const k of ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID']) {
      if (anterior[k] === undefined) delete process.env[k]
      else process.env[k] = anterior[k]
    }
  }
})
