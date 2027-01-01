import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createHubRoutes } = await import('../src/routes/hub')

const CHANNEL = '9b2f1d1e-7a55-4c2e-9d0a-1f2e3d4c5b6a'

/** Handler real com um hub falso que só anota os parâmetros que recebeu. */
function montar() {
  const recebidos: Array<{ sort?: string; cursor?: string }> = []
  const routes = createHubRoutes({
    audience: 'adult',
    session: { getSession: async () => ({ id: 'aluno-1', role: 'customer', status: 'active' }) },
    hub: {
      listThreads: async (_id: string, params: { sort?: string; cursor?: string }) => {
        recebidos.push(params)
        return { status: 200, body: { items: [], nextCursor: null, hasMore: false } }
      },
    },
  } as never)
  const listar = (qs: string) =>
    routes.hubChannelThreads.GET(
      new Request(`https://kids.test/api/hub/channels/${CHANNEL}/threads${qs}`),
      { params: Promise.resolve({ id: CHANNEL }) },
    )
  return { recebidos, listar }
}

describe('filtros do Mural no BFF (`?sort=`)', () => {
  test('repassa ao hub as duas ordens alternativas, com o cursor junto', async () => {
    const { recebidos, listar } = montar()
    expect((await listar('?sort=plays')).status).toBe(200)
    expect((await listar('?sort=recent&cursor=abc')).status).toBe(200)
    expect(recebidos.map((p) => p.sort)).toEqual(['plays', 'recent'])
    expect(recebidos[1]?.cursor).toBe('abc')
  })

  test('sem `sort`, ou com lixo, segue a ordem padrão em vez de derrubar a página', async () => {
    const { recebidos, listar } = montar()
    await listar('')
    await listar('?sort=aleatorio')
    await listar('?sort=activity')
    expect(recebidos.map((p) => p.sort)).toEqual([undefined, undefined, undefined])
  })
})

describe('"Minha turma" no Mural do Kids (`?turma=1`)', () => {
  function montarKids(classroom: { classmates: Array<{ profileId: string }> } | null) {
    const recebidos: Array<{ authors?: readonly string[] }> = []
    const getSession = mock(async () => ({ id: 'bia', role: 'customer', status: 'active' }))
    const routes = createHubRoutes({
      audience: 'kids',
      session: { getSession },
      members: {
        getMyClass: async () => ({ status: 200, body: { classroom } }),
        getAvatarsByProfiles: async () => ({ status: 200, body: {} }),
      },
      hub: {
        listThreads: async (_id: string, params: { authors?: readonly string[] }) => {
          recebidos.push(params)
          return { status: 200, body: { items: [], nextCursor: null, hasMore: false } }
        },
      },
    } as never)
    const listar = (qs: string) =>
      routes.hubChannelThreads.GET(
        new Request(`https://kids.test/api/hub/channels/${CHANNEL}/threads${qs}`),
        { params: Promise.resolve({ id: CHANNEL }) },
      )
    return { recebidos, listar, getSession }
  }
  test('vão ao hub os autores da turma (com a própria criança); sem turma, nenhum autor real', async () => {
    const comTurma = montarKids({ classmates: [{ profileId: 'caio' }, { profileId: 'luna' }] })
    expect((await comTurma.listar('?turma=1')).status).toBe(200)
    expect(comTurma.getSession).toHaveBeenCalledTimes(1)
    expect(comTurma.recebidos[0]?.authors).toEqual(['bia', 'caio', 'luna'])
    await comTurma.listar('')
    expect(comTurma.getSession).toHaveBeenCalledTimes(2)
    expect(comTurma.recebidos[1]?.authors).toBeUndefined()
    const semTurma = montarKids(null)
    await semTurma.listar('?turma=1')
    expect(semTurma.recebidos[0]?.authors).toEqual(['00000000-0000-0000-0000-000000000000'])
    expect((await semTurma.listar('?turma=2')).status).toBe(400)
  })
})

describe('"Sem resposta" e o total do tema (Mesa da família, lote 5)', () => {
  test('`semResposta=1` vai ao hub junto com `sort`; outro valor não liga o filtro', async () => {
    const { recebidos, listar } = montar()
    await listar('?semResposta=1&sort=recent')
    await listar('?semResposta=sim')
    await listar('')
    const filtros = recebidos as Array<{ sort?: string; semResposta?: boolean }>
    expect(filtros.map((p) => p.semResposta)).toEqual([true, undefined, undefined])
    expect(filtros[0]?.sort).toBe('recent')
  })

  test('o `challengeTotal` do hub chega à tela', async () => {
    const routes = createHubRoutes({
      audience: 'adult',
      session: { getSession: async () => ({ id: 'aluno-1', role: 'customer', status: 'active' }) },
      hub: {
        listThreads: async () => ({
          status: 200,
          body: { items: [], nextCursor: null, hasMore: false, challengeTotal: 4 },
        }),
      },
    } as never)
    const res = await routes.hubChannelThreads.GET(
      new Request(`https://kids.test/api/hub/channels/${CHANNEL}/threads?challenge=m:2026-12`),
      { params: Promise.resolve({ id: CHANNEL }) },
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { challengeTotal?: number }).challengeTotal).toBe(4)
  })
})
