import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers e os clientes.
mock.module('server-only', () => ({}))

const { createHubRoutes } = await import('../src/routes/hub')
const { createPensaReadonlyClient } = await import('../src/server/pensa-readonly')

// Mesa da família, lote 5: apagar a própria resposta, "Mais recentes" e o resumo do Pensa.

const THREAD = '9b2f1d1e-7a55-4c2e-9d0a-1f2e3d4c5b6a'
const COMMENT = '1f0c5d7e-2a3b-4c5d-8e9f-0a1b2c3d4e5f'

function montar(
  session: Record<string, unknown> = { id: 'aluno-1', role: 'customer', status: 'active' },
) {
  const chamadas: unknown[][] = []
  const routes = createHubRoutes({
    audience: 'adult',
    session: { getSession: async () => session },
    members: { getAvatarsByProfiles: async () => ({ status: 200, body: {} }) },
    hub: {
      listComments: async (id: string, params: Record<string, unknown>) => {
        chamadas.push(['listComments', id, params])
        return { status: 200, body: { items: [], nextCursor: null, hasMore: false } }
      },
      deleteComment: async (id: string) => {
        chamadas.push(['deleteComment', id])
        return {
          status: 200,
          body: {
            id,
            version: 2,
            threadId: THREAD,
            authorId: 'aluno-1',
            isOwn: true,
            body: '',
            status: 'deleted',
            pending: false,
            reactions: [],
            attachments: [],
            replyToId: null,
            createdAt: '2026-12-16T10:00:00.000Z',
            editedAt: null,
            deleted: true,
          },
        }
      },
    },
  } as never)
  return { routes, chamadas }
}

const listar = (routes: ReturnType<typeof montar>['routes'], qs: string) =>
  routes.hubThreadComments.GET(
    new Request(`https://familia.test/api/hub/threads/${THREAD}/comments${qs}`),
    { params: Promise.resolve({ id: THREAD }) },
  )

describe('respostas: "Mais recentes" e apagadas no BFF', () => {
  test('sem os parâmetros novos, o pedido ao hub é o de sempre', async () => {
    const { routes, chamadas } = montar()
    expect((await listar(routes, '?after=abc&limit=20')).status).toBe(200)
    expect(chamadas).toEqual([['listComments', THREAD, { after: 'abc', limit: 20 }]])
  })

  test('repassa `order=desc`, o cursor `before` e `apagadas=1`', async () => {
    const { routes, chamadas } = montar()
    await listar(routes, '?order=desc&before=cur&apagadas=1&limit=10')
    expect(chamadas[0]).toEqual([
      'listComments',
      THREAD,
      { after: undefined, limit: 10, order: 'desc', before: 'cur', apagadas: true },
    ])
  })

  test('valor fora do vocabulário é ignorado', async () => {
    const { routes, chamadas } = montar()
    await listar(routes, '?order=aleatorio&apagadas=sim&before=')
    expect(chamadas[0]).toEqual(['listComments', THREAD, { after: undefined, limit: undefined }])
  })
})

describe('apagar a própria resposta no BFF', () => {
  const apagar = (routes: ReturnType<typeof montar>['routes'], id: string) =>
    routes.hubComment.DELETE(
      new Request(`https://familia.test/api/hub/comments/${id}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id }) },
    )

  test('repassa ao hub e devolve a resposta apagada', async () => {
    const { routes, chamadas } = montar()
    const res = await apagar(routes, COMMENT)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { deleted?: boolean; body: string; authorId: string | null }
    expect(body.deleted).toBe(true)
    expect(body.body).toBe('')
    expect(body.authorId).toBe('aluno-1')
    expect(chamadas).toEqual([['deleteComment', COMMENT]])
  })

  test('id que não é uuid é recusado sem ir ao hub', async () => {
    const { routes, chamadas } = montar()
    expect((await apagar(routes, 'lixo')).status).toBe(400)
    expect(chamadas).toEqual([])
  })

  test('sessão de suporte só de leitura não apaga', async () => {
    const { routes, chamadas } = montar({
      id: 'aluno-1',
      role: 'customer',
      status: 'active',
      act: { sub: 'equipe-1', mode: 'readonly' },
    })
    expect((await apagar(routes, COMMENT)).status).toBeGreaterThanOrEqual(400)
    expect(chamadas).toEqual([])
  })
})

describe('Pensa somente leitura (o resumo do Criar)', () => {
  const PROJETO = {
    project: {
      id: '2a0c5d7e-2a3b-4c5d-8e9f-0a1b2c3d4e5f',
      title: 'Jogo da Ana',
    },
  }

  function gateway(responses: Record<string, { status: number; body: unknown }>) {
    const pedidos: Array<{ path: string; query?: unknown }> = []
    return {
      pedidos,
      gw: {
        gatewayFetchReadonly: async (path: string, opts: { query?: unknown } = {}) => {
          pedidos.push({ path, query: opts.query })
          return responses[path] ?? { status: 404, body: null }
        },
      } as never,
    }
  }

  test('lê os planos ativos e os quadros do adulto pelas rotas do Pensa', async () => {
    const { gw, pedidos } = gateway({
      '/members/adult/pensa/projects': { status: 200, body: [] },
      '/members/adult/pensa/boards': {
        status: 200,
        body: [
          {
            id: '3a0c5d7e-2a3b-4c5d-8e9f-0a1b2c3d4e5f',
            title: 'Quadro',
            revision: 1,
            updatedAt: '2026-12-16T10:00:00.000Z',
          },
        ],
      },
    })
    const client = createPensaReadonlyClient(gw, 'adult')
    expect(await client.listPensaProjectsReadonly()).toEqual([])
    expect((await client.listPensaBoardsReadonly())?.[0]?.title).toBe('Quadro')
    expect(pedidos).toEqual([
      { path: '/members/adult/pensa/projects', query: { status: 'active' } },
      { path: '/members/adult/pensa/boards', query: undefined },
    ])
  })

  test('o Kids usa as rotas sem `adult/`', async () => {
    const { gw, pedidos } = gateway({})
    const client = createPensaReadonlyClient(gw)
    await client.listPensaProjectsReadonly()
    await client.listPensaBoardsReadonly()
    expect(pedidos.map((p) => p.path)).toEqual(['/members/pensa/projects', '/members/pensa/boards'])
  })

  test('status diferente de 200 ou corpo fora do contrato = null', async () => {
    const { gw } = gateway({
      '/members/adult/pensa/projects': { status: 200, body: [PROJETO] },
      '/members/adult/pensa/boards': { status: 503, body: { error: { code: 'X' } } },
    })
    const client = createPensaReadonlyClient(gw, 'adult')
    expect(await client.listPensaProjectsReadonly()).toBeNull()
    expect(await client.listPensaBoardsReadonly()).toBeNull()
  })
})
