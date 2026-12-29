import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createHubRoutes } = await import('../src/routes/hub')

// Famílias e Escolas, lote 17 (contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`,
// seção 12.1): `GET /api/hub/my-walls` repassa ao hub (só no Kids) e a lista de jogos do mural
// repassa os filtros `grade` e `mine=1`, recusando outro valor com 400.

const CHANNEL = '9b2f1d1e-7a55-4c2e-9d0a-1f2e3d4c5b6a'
const MY_WALLS = {
  creators: 'not-in-plan',
  walls: [
    {
      slug: 'mural-0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00',
      kind: 'instituicao',
      institution: {
        id: '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00',
        kind: 'escola',
        name: 'Colégio Araucária',
      },
      segment: 'anos-finais',
      canPublish: true,
      paused: false,
    },
  ],
  defaultWall: 'mural-0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00',
}

function montar(audience: 'kids' | 'adult' = 'kids') {
  const chamadas: unknown[][] = []
  const routes = createHubRoutes({
    audience,
    session: { getSession: async () => ({ id: 'aluno-1', role: 'customer', status: 'active' }) },
    members: { listAvatarsByProfileIds: async () => ({ status: 200, body: { avatars: {} } }) },
    hub: {
      myWalls: async () => {
        chamadas.push(['myWalls'])
        return { status: 200, body: MY_WALLS }
      },
      listThreads: async (channelId: string, params: Record<string, unknown>) => {
        chamadas.push(['listThreads', channelId, params])
        return { status: 200, body: { items: [], nextCursor: null, hasMore: false } }
      },
    },
  } as never)
  return { routes, chamadas }
}

const lista = (query: string) =>
  new Request(`https://kids.test/api/hub/channels/${CHANNEL}/threads${query}`)
const ctx = { params: Promise.resolve({ id: CHANNEL }) }

describe('os murais da criança no BFF', () => {
  test('repassa a resposta do hub no Kids', async () => {
    const { routes, chamadas } = montar()
    const res = await routes.hubMyWalls.GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(MY_WALLS)
    expect(chamadas).toEqual([['myWalls']])
  })

  test('no adulto a rota não existe (404, sem ir ao hub)', async () => {
    const { routes, chamadas } = montar('adult')
    const res = await routes.hubMyWalls.GET()
    expect(res.status).toBe(404)
    expect(chamadas).toEqual([])
  })

  test('a lista repassa o ano e "Os meus"', async () => {
    const { routes, chamadas } = montar()
    expect((await routes.hubChannelThreads.GET(lista('?grade=ef6&mine=1'), ctx)).status).toBe(200)
    expect((await routes.hubChannelThreads.GET(lista('?grade=em2'), ctx)).status).toBe(200)
    expect((await routes.hubChannelThreads.GET(lista(''), ctx)).status).toBe(200)
    const params = chamadas.map((call) => (call[2] ?? {}) as Record<string, unknown>)
    const [first = {}, second = {}, third = {}] = params
    expect(first).toMatchObject({ grade: 'ef6', mine: true })
    expect(second).toMatchObject({ grade: 'em2' })
    expect(Object.hasOwn(second, 'mine')).toBe(false)
    expect(Object.hasOwn(third, 'grade')).toBe(false)
    expect(Object.hasOwn(third, 'mine')).toBe(false)
  })

  test('ano fora do vocabulário ou "mine" com outro valor: 400, sem ir ao hub', async () => {
    const { routes, chamadas } = montar()
    for (const query of ['?grade=6ano', '?grade=EF6', '?grade=', '?mine=true', '?mine=0']) {
      const res = await routes.hubChannelThreads.GET(lista(query), ctx)
      expect(res.status).toBe(400)
    }
    expect(chamadas).toEqual([])
  })
})
