import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts } from '../src/server/gateway'

// Os jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026): o BFF do Família lista os jogos
// com os tirados, traz de volta e guarda o nome novo; o BFF do Kids grava e confirma as marcas.

mock.module('server-only', () => ({}))
const { createParentStudioGamesRoutes, createStudioGameMarksRoutes } = await import(
  '../src/routes/guardian-studio-games'
)
const { createStudioGameMarks } = await import('../src/lib/studio-game-marks')

const profileId = '10000000-0000-4000-8000-000000000001'
const sid = '10000000-0000-4000-8000-000000000002'
const markId = '10000000-0000-4000-8000-000000000003'
const parent: SessionUser = {
  id: sid,
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}
const child: SessionUser = {
  id: profileId,
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: sid },
}

const req = (path: string, init: RequestInit = {}) =>
  new Request(`http://familia.test/api/familia/children/${profileId}/studio-games${path}`, {
    ...init,
    headers: { 'x-sz-session': sid, 'sec-fetch-site': 'same-origin', ...(init.headers ?? {}) },
  })
const profileParams = () => ({ params: Promise.resolve({ id: profileId }) })
const params = (gameId: string) => ({
  params: Promise.resolve({ id: profileId, gameId }),
})

const lista = {
  profileId,
  items: [
    {
      id: 'nave',
      name: 'Nave',
      updatedAt: '2026-12-18T10:00:00.000Z',
      thumb: null,
      pendingName: 'Foguete',
    },
  ],
  removed: [
    {
      id: 'praia',
      name: 'Zappy na praia',
      thumb: null,
      removedAt: '2026-12-18T15:00:00.000Z',
      expiresAt: '2027-01-17T15:00:00.000Z',
    },
  ],
}

describe('o responsável: os jogos, trazer de volta e o nome novo', () => {
  test('a lista passa pelo contrato; outra criança na resposta não passa', async () => {
    const routes = createParentStudioGamesRoutes({ getSession: async () => parent }, async () => ({
      status: 200,
      body: lista,
    }))
    const ok = await routes.list.GET(req(''), profileParams())
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual(lista)
    const outra = createParentStudioGamesRoutes({ getSession: async () => parent }, async () => ({
      status: 200,
      body: { ...lista, profileId: sid },
    }))
    expect((await outra.list.GET(req(''), profileParams())).status).toBe(503)
  })

  test('trazer de volta e o nome novo chegam ao Members com o jogo do endereço', async () => {
    const calls: Array<{ path: string; method?: string; body?: unknown }> = []
    const routes = createParentStudioGamesRoutes(
      { getSession: async () => parent },
      async (path: string, options: CallOpts) => {
        calls.push({ path, method: options.method, body: options.body })
        if (path.endsWith('/restore')) return { status: 200, body: { id: 'praia', restored: true } }
        return {
          status: 200,
          body: { id: 'nave', pendingName: options.method === 'DELETE' ? null : 'Foguete' },
        }
      },
    )
    const restore = await routes.restore.POST(
      req('/praia/restore', { method: 'POST' }),
      params('praia'),
    )
    expect(await restore.json()).toEqual({ id: 'praia', restored: true })
    const rename = await routes.name.PUT(
      req('/nave/name', { method: 'PUT', body: JSON.stringify({ name: 'Foguete' }) }),
      params('nave'),
    )
    expect(await rename.json()).toEqual({ id: 'nave', pendingName: 'Foguete' })
    const cancel = await routes.name.DELETE(req('/nave/name', { method: 'DELETE' }), params('nave'))
    expect(await cancel.json()).toEqual({ id: 'nave', pendingName: null })
    const base = `/members/parents/children/${profileId}/studio-games`
    expect(calls).toEqual([
      { path: `${base}/praia/restore`, method: 'POST', body: undefined },
      { path: `${base}/nave/name`, method: 'PUT', body: { name: 'Foguete' } },
      { path: `${base}/nave/name`, method: 'DELETE', body: undefined },
    ])
  })

  test('corpo torto, id torto e outra origem não saem do BFF; a recusa vira frase', async () => {
    let called = 0
    const routes = createParentStudioGamesRoutes({ getSession: async () => parent }, async () => {
      called++
      return { status: 404, body: { error: { code: 'STUDIO_GAME_MARK_NOT_FOUND' } } }
    })
    expect(
      (
        await routes.name.PUT(
          req('/nave/name', { method: 'PUT', body: JSON.stringify({ name: 'x', extra: 1 }) }),
          params('nave'),
        )
      ).status,
    ).toBe(400)
    expect(
      (await routes.restore.POST(req('/a b/restore', { method: 'POST' }), params('a b'))).status,
    ).toBe(400)
    const cross = await routes.restore.POST(
      req('/praia/restore', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' } }),
      params('praia'),
    )
    expect(cross.status).toBe(403)
    expect(called).toBe(0)
    const gone = await routes.restore.POST(
      req('/praia/restore', { method: 'POST' }),
      params('praia'),
    )
    expect(gone.status).toBe(404)
    expect(((await gone.json()) as { error: { message: string } }).error.message).toBe(
      'Este jogo não está mais esperando aqui.',
    )
  })
})

describe('a criança: as marcas do aparelho', () => {
  const kids = (path: string, init: RequestInit = {}) =>
    new Request(`http://kids.test${path}`, {
      ...init,
      headers: { 'x-sz-viewer': profileId, ...(init.headers ?? {}) },
    })
  const marks = {
    removed: [
      {
        id: markId,
        itemId: 'praia',
        removedAt: '2026-12-18T15:00:00.000Z',
        expiresAt: '2027-01-17T15:00:00.000Z',
      },
    ],
    renames: [{ id: markId, itemId: 'nave', name: 'Foguete' }],
  }

  test('lista, tira e confirma pelo Members; outro perfil na página é recusado', async () => {
    const calls: string[] = []
    const routes = createStudioGameMarksRoutes({
      session: { getSession: async () => child },
      gateway: {
        gatewayFetch: async (path, options) => {
          calls.push(`${options.method} ${path}`)
          if (path.endsWith('/removed')) return { status: 200, body: marks.removed[0] }
          if (path.endsWith('/resolve'))
            return { status: 200, body: { id: markId, resolved: true } }
          return { status: 200, body: marks }
        },
      },
    })
    const list = await routes.list.GET(kids('/api/criacoes/jogos-do-estudio'))
    expect(await list.json()).toEqual(marks)
    expect(Number.isFinite(Date.parse(list.headers.get('x-sz-marks-checked-at') ?? ''))).toBe(true)
    const removed = await routes.remove.POST(
      kids('/api/criacoes/jogos-do-estudio/tirados', {
        method: 'POST',
        body: JSON.stringify({ itemId: 'praia', name: 'Zappy na praia' }),
      }),
    )
    expect(removed.status).toBe(200)
    const resolved = await routes.resolve.POST(
      kids(`/api/criacoes/jogos-do-estudio/${markId}/resolver`, {
        method: 'POST',
        body: JSON.stringify({ resolution: 'applied' }),
      }),
      { params: Promise.resolve({ markId }) },
    )
    expect(await resolved.json()).toEqual({ id: markId, resolved: true })
    expect(calls).toEqual([
      'GET /members/studio-game-marks',
      'POST /members/studio-game-marks/removed',
      `POST /members/studio-game-marks/${markId}/resolve`,
    ])
    const other = await routes.list.GET(
      new Request('http://kids.test/api/criacoes/jogos-do-estudio', {
        headers: { 'x-sz-viewer': sid },
      }),
    )
    expect(other.status).toBe(409)
  })

  test('o host usa a hora fornecida pelo servidor e ignora datas inválidas', async () => {
    for (const value of ['2026-12-19T12:00:00.000Z', 'inválida']) {
      const fetcher = (async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify(marks), {
          headers: { 'x-sz-marks-checked-at': value },
        })) as typeof fetch
      const result = await createStudioGameMarks({ viewerId: profileId, fetcher }).list()
      expect(result).toEqual(value === 'inválida' ? marks : { ...marks, checkedAt: value })
    }
  })

  test('o cliente do host: sem perfil não chama nada; com perfil lê e grava', async () => {
    const seen: string[] = []
    const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push(`${init?.method ?? 'GET'} ${String(input)}`)
      return new Response(JSON.stringify(marks), { status: 200 })
    }) as typeof fetch
    expect(await createStudioGameMarks({ viewerId: null, fetcher }).list()).toEqual({
      removed: [],
      renames: [],
    })
    expect(seen).toEqual([])
    const client = createStudioGameMarks({ viewerId: profileId, fetcher })
    expect(await client.list()).toEqual(marks)
    await client.remove('praia', 'Zappy na praia')
    await client.resolve(markId, 'deleted')
    await client.resolve(markId, 'restored')
    expect(seen).toEqual([
      'GET /api/criacoes/jogos-do-estudio',
      'POST /api/criacoes/jogos-do-estudio/tirados',
      `POST /api/criacoes/jogos-do-estudio/${markId}/resolver`,
      `POST /api/criacoes/jogos-do-estudio/${markId}/resolver`,
    ])
  })
})

describe('os desenhos do Pinta (19/12/2026): as mesmas rotas, outro endereço', () => {
  test('cada galeria reserva a mudança de nome e distingue ocupado de resolvido', async () => {
    const reserve = async (
      tool: 'pinta' | 'studio' | 'molda' | 'pensa' | 'sonora',
      result: unknown,
    ) => {
      const routes = createStudioGameMarksRoutes({
        session: { getSession: async () => child },
        gateway: {
          gatewayFetch: async (path, options) => {
            const paths = {
              pinta: 'pinta-drawing',
              studio: 'studio-game',
              molda: 'molda-model',
              pensa: 'pensa-idea',
              sonora: 'sonora-song',
            }
            expect(path).toBe(`/members/${paths[tool]}-marks/${markId}/resolve`)
            expect(options.body).toEqual({ resolution: 'claim-rename' })
            return { status: 200, body: result }
          },
        },
        tool,
      })
      return routes.resolve.POST(
        new Request(`http://kids.test/api/criacoes/desenhos-do-pinta/${markId}/resolver`, {
          method: 'POST',
          headers: { 'x-sz-viewer': profileId },
          body: JSON.stringify({ resolution: 'claim-rename' }),
        }),
        { params: Promise.resolve({ markId }) },
      )
    }
    for (const claimed of [true, false]) {
      const result = { id: markId, claimed }
      for (const tool of ['pinta', 'studio', 'molda', 'pensa', 'sonora'] as const)
        expect(await (await reserve(tool, result)).json()).toEqual(result)
    }
    expect((await reserve('pinta', { id: markId, resolved: true })).status).toBe(502)
    expect((await reserve('pinta', { id: profileId, claimed: true })).status).toBe(502)
  })

  test('o responsável e a criança chegam aos endereços do Pinta, com as palavras dele', async () => {
    const calls: string[] = []
    const parentRoutes = createParentStudioGamesRoutes(
      { getSession: async () => parent },
      async (path: string, options: CallOpts) => {
        calls.push(`${options.method ?? 'GET'} ${path}`)
        if (path.endsWith('/restore')) return { status: 200, body: { id: 'd1', restored: true } }
        return {
          status: 404,
          body: { error: { code: 'STUDIO_GAME_MARK_NOT_FOUND', message: 'x' } },
        }
      },
      'pinta',
    )
    const restore = await parentRoutes.restore.POST(
      req('/d1/restore', { method: 'POST' }),
      params('d1'),
    )
    expect(await restore.json()).toEqual({ id: 'd1', restored: true })
    const rename = await parentRoutes.name.PUT(
      req('/d1/name', { method: 'PUT', body: JSON.stringify({ name: 'Gato' }) }),
      params('d1'),
    )
    expect(rename.status).toBe(404)
    expect(((await rename.json()) as { error: { message: string } }).error.message).toBe(
      'Este desenho não está mais esperando aqui.',
    )
    const childRoutes = createStudioGameMarksRoutes({
      session: { getSession: async () => child },
      gateway: {
        gatewayFetch: async (path, options) => {
          calls.push(`${options.method} ${path}`)
          return { status: 200, body: { removed: [], renames: [] } }
        },
      },
      tool: 'pinta',
    })
    const list = await childRoutes.list.GET(
      new Request('http://kids.test/api/criacoes/desenhos-do-pinta', {
        headers: { 'x-sz-viewer': profileId },
      }),
    )
    expect(list.status).toBe(200)
    expect(calls).toEqual([
      `POST /members/parents/children/${profileId}/pinta-drawings/d1/restore`,
      `PUT /members/parents/children/${profileId}/pinta-drawings/d1/name`,
      'GET /members/pinta-drawing-marks',
    ])
  })
})

describe('os modelos do Molda e as ideias do Pensa (19/12/2026)', () => {
  for (const [tool, parentPath, marksPath, frase] of [
    ['molda', 'molda-models', 'molda-model-marks', 'Este modelo não está mais esperando aqui.'],
    ['pensa', 'pensa-ideas', 'pensa-idea-marks', 'Esta ideia não está mais esperando aqui.'],
  ] as const)
    test(`${tool}: os endereços e as palavras da ferramenta`, async () => {
      const calls: string[] = []
      const parentRoutes = createParentStudioGamesRoutes(
        { getSession: async () => parent },
        async (path: string, options: CallOpts) => {
          calls.push(`${options.method ?? 'GET'} ${path}`)
          return {
            status: 404,
            body: { error: { code: 'STUDIO_GAME_MARK_NOT_FOUND', message: 'x' } },
          }
        },
        tool,
      )
      const rename = await parentRoutes.name.PUT(
        req('/d1/name', { method: 'PUT', body: JSON.stringify({ name: 'Gato' }) }),
        params('d1'),
      )
      expect(((await rename.json()) as { error: { message: string } }).error.message).toBe(frase)
      const childRoutes = createStudioGameMarksRoutes({
        session: { getSession: async () => child },
        gateway: {
          gatewayFetch: async (path, options) => {
            calls.push(`${options.method} ${path}`)
            return { status: 200, body: { removed: [], renames: [] } }
          },
        },
        tool,
      })
      const list = await childRoutes.list.GET(
        new Request('http://kids.test/api/criacoes/x', { headers: { 'x-sz-viewer': profileId } }),
      )
      expect(list.status).toBe(200)
      expect(calls).toEqual([
        `PUT /members/parents/children/${profileId}/${parentPath}/d1/name`,
        `GET /members/${marksPath}`,
      ])
    })
})

test('as músicas do Sonora na sessão da criança, no endereço delas', async () => {
  const calls: string[] = []
  const rotas = createStudioGameMarksRoutes({
    session: { getSession: async () => child },
    gateway: {
      gatewayFetch: async (path, options) => {
        calls.push(`${options.method} ${path}`)
        return {
          status: 200,
          body:
            options.method === 'GET'
              ? { removed: [], renames: [] }
              : {
                  id: markId,
                  itemId: 'm1',
                  removedAt: '2026-12-29T10:00:00.000Z',
                  expiresAt: '2027-01-28T10:00:00.000Z',
                },
        }
      },
    },
    tool: 'sonora',
  })
  const ver = { 'x-sz-viewer': profileId }
  const url = 'http://kids.test/api/criacoes/musicas-do-sonora'
  expect((await rotas.list.GET(new Request(url, { headers: ver }))).status).toBe(200)
  const tirada = await rotas.remove.POST(
    new Request(`${url}/tirados`, {
      method: 'POST',
      headers: ver,
      body: JSON.stringify({ itemId: 'm1', name: 'Festa' }),
    }),
  )
  expect(tirada.status).toBe(200)
  expect(calls).toEqual([
    'GET /members/sonora-song-marks',
    'POST /members/sonora-song-marks/removed',
  ])
})
