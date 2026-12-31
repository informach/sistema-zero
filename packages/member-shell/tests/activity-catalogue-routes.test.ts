import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes, createGuardianPairRoutes } = await import(
  '../src/routes/activity-player'
)

const profile = randomUUID(),
  library = randomUUID(),
  activity = randomUUID(),
  revision = randomUUID(),
  variant = randomUUID()
const student: SessionUser = {
  id: profile,
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}
const session = { getSession: async () => student }
const storage = {
  read: async (): Promise<never> => {
    throw new Error('No storage reads in catalogue transport')
  },
  create: async (): Promise<never> => {
    throw new Error('No storage writes in catalogue transport')
  },
}
const cursor = {
  kind: 'libraries' as const,
  libraryId: null,
  id: randomUUID(),
  createdAt: '2026-12-04T12:00:00.123456Z',
}
const empty = { items: [], nextCursor: null, hasMore: false }
const license = {
  libraryId: library,
  title: 'Biblioteca',
  description: '',
  libraryLicenseId: randomUUID(),
}

describe('FAM-18: catalogue BFF transport (gateway doubles)', () => {
  test('empty authorized page retains cursor and forwards only bounded navigation parameters', async () => {
    const calls: { path: string; query: unknown; body: unknown }[] = []
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async (path, options) => {
        calls.push({ path, query: options.query, body: options.body })
        return {
          status: 200,
          body:
            path === '/members/activity-libraries'
              ? { items: [], nextCursor: cursor, hasMore: true }
              : [],
        }
      },
    })
    const response = await routes.home.GET(
      new Request(
        `http://fixture/api/bibliotecas?limit=5&after=${encodeURIComponent(JSON.stringify(cursor))}`,
      ),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      libraries: { items: [], nextCursor: cursor, hasMore: true },
    })
    expect(calls.find((item) => item.path === '/members/activity-libraries')?.query).toEqual({
      limit: '5',
      after: JSON.stringify(cursor),
    })
    expect(calls.every((item) => item.body === undefined)).toBe(true)
  })

  test('actor fields and unbounded page input are rejected before any gateway call', async () => {
    let calls = 0
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async () => {
        calls++
        return { status: 200, body: empty }
      },
    })
    for (const query of ['limit=21', `accountId=${randomUUID()}`, 'role=admin'])
      expect(
        (await routes.home.GET(new Request(`http://fixture/api/bibliotecas?${query}`))).status,
      ).toBe(400)
    expect(calls).toBe(0)
  })

  test('legacy array and source unavailable never become an empty successful page', async () => {
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async () => ({ status: 200, body: [] }),
    })
    expect((await routes.home.GET(new Request('http://fixture/api/bibliotecas'))).status).toBe(503)
    const down = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async () => ({ status: 503, body: {} }),
    })
    expect((await down.home.GET(new Request('http://fixture/api/bibliotecas'))).status).toBe(503)
  })

  test('sheet uses factual library from Members for point admission, never a browser alternate ID', async () => {
    const paths: string[] = []
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async (path) => {
        paths.push(path)
        if (path.endsWith('/access')) return { status: 200, body: license }
        // Content is validated by the actual schema; this scenario only needs a valid source view.
        const { playerView } = await import(
          '../../community-kids/tests/fixtures/activity-player-view'
        )
        return {
          status: 200,
          body: {
            activityId: activity,
            libraryId: library,
            revisionId: revision,
            number: 1,
            current: true,
            withdrawn: false,
            variants: [{ id: variant, title: 'Casa' }],
            levels: null,
            content: playerView().content,
          },
        }
      },
    })
    const response = await routes.sheet.GET(
      new Request(`http://fixture/sheet?libraryId=${randomUUID()}`),
      { params: Promise.resolve({ activityId: activity, revisionId: revision }) },
    )
    expect(response.status).toBe(200)
    expect(paths).toEqual([
      `/members/activities/${activity}/revisions/${revision}`,
      `/members/activity-libraries/${library}/access`,
    ])
    expect(await response.json()).toMatchObject({ libraryAccess: license })
  })

  test('ficha combinada pede as duas decisões da revisão, sem confiar na biblioteca da URL', async () => {
    const { playerView } = await import('../../community-kids/tests/fixtures/activity-player-view')
    for (const libraryAccess of [license, null, { ...license, libraryId: randomUUID() }]) {
      const queries: unknown[] = []
      const routes = createActivityPlayerRoutes({
        session,
        storage,
        gateway: async (_path, options) => {
          queries.push(options.query)
          return {
            status: 200,
            body: {
              activityId: activity,
              libraryId: library,
              revisionId: revision,
              number: 1,
              current: true,
              withdrawn: false,
              variants: [{ id: variant, title: 'Casa' }],
              content: playerView().content,
              libraryAccess,
            },
          }
        },
      })
      const response = await routes.sheet.GET(
        new Request(`http://fixture/sheet?libraryId=${randomUUID()}&variantId=${variant}`),
        { params: Promise.resolve({ activityId: activity, revisionId: revision }) },
      )
      expect(queries).toEqual([{ withAccess: 'true', variantId: variant }])
      if (libraryAccess && libraryAccess.libraryId !== library) {
        expect(response.status).toBe(503)
      } else {
        expect(response.status).toBe(200)
        expect(await response.json()).toMatchObject({ libraryAccess })
      }
    }
  })

  test('um 503 na conferência de início refaz a ficha do zero, só por GET e sem herdar a permissão', async () => {
    const { playerView } = await import('../../community-kids/tests/fixtures/activity-player-view')
    const view = {
      activityId: activity,
      libraryId: library,
      revisionId: revision,
      number: 1,
      current: true,
      withdrawn: false,
      variants: [{ id: variant, title: 'Casa' }],
      content: playerView().content,
    }
    for (const revoked of [false, true]) {
      const paths: string[] = []
      let reads = 0
      const routes = createActivityPlayerRoutes({
        session,
        storage,
        gateway: async (path, options) => {
          expect(options.method).toBe('GET')
          expect(options.timeoutMs).toBeLessThanOrEqual(5500)
          paths.push(path)
          if (path.endsWith('/access'))
            return reads === 1 ? { status: 503, body: null } : { status: 200, body: license }
          reads++
          if (revoked && reads === 2)
            return { status: 403, body: { error: { code: 'DENIED', message: 'Acesso retirado.' } } }
          return { status: 200, body: view }
        },
      })
      const response = await routes.sheet.GET(new Request('http://fixture/sheet'), {
        params: Promise.resolve({ activityId: activity, revisionId: revision }),
      })
      expect(reads).toBe(2)
      expect(paths).toHaveLength(revoked ? 3 : 4)
      expect(response.status).toBe(revoked ? 403 : 200)
      if (!revoked) expect(await response.json()).toMatchObject({ libraryAccess: license })
    }
  })

  test('não insiste em recusa, limite ou Retry-After e para no segundo 503', async () => {
    for (const [status, retryAfter, expected] of [
      [503, undefined, 2],
      [503, '10', 1],
      [403, undefined, 1],
      [429, undefined, 1],
    ] as const) {
      let calls = 0
      const routes = createActivityPlayerRoutes({
        session,
        storage,
        gateway: async () => {
          calls++
          return {
            status,
            ...(retryAfter ? { retryAfter } : {}),
            body: { error: { code: 'UNAVAILABLE', message: 'Indisponível.' } },
          }
        },
      })
      const response = await routes.sheet.GET(new Request('http://fixture/sheet'), {
        params: Promise.resolve({ activityId: activity, revisionId: revision }),
      })
      expect(calls).toBe(expected)
      expect(response.status).toBe(status)
    }
  })

  test('sair do mapa cancela a recuperação antes de outra consulta', async () => {
    const controller = new AbortController()
    let calls = 0
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async () => {
        calls++
        controller.abort()
        return { status: 503, body: null }
      },
    })
    const request = new Request('http://fixture/sheet', { signal: controller.signal })
    await expect(
      routes.sheet.GET(request, {
        params: Promise.resolve({ activityId: activity, revisionId: revision }),
      }),
    ).rejects.toThrow()
    expect(calls).toBe(1)
  })

  test('point access refuses a valid-shaped response for another library', async () => {
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async () => ({ status: 200, body: { ...license, libraryId: randomUUID() } }),
    })
    const response = await routes.access.GET(new Request('http://fixture/access'), {
      params: Promise.resolve({ libraryId: library }),
    })
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  test('parent options transport preserves separate library/activity pages and current session gate', async () => {
    const a = randomUUID(),
      b = randomUUID()
    const parentSid = randomUUID()
    const parent: SessionUser = {
      ...student,
      kids: undefined,
      activeProfile: undefined,
      regularSessionId: parentSid,
    }
    const calls: unknown[] = []
    const routes = createGuardianPairRoutes({
      session: { getSession: async () => parent },
      gateway: async (_path, options) => {
        calls.push(options.query)
        return { status: 200, body: { kind: 'activities', libraryId: library, page: empty } }
      },
    })
    const response = await routes.options.GET(
      new Request(`http://fixture/options?profileIds=${a},${b}&libraryId=${library}&limit=3`, {
        headers: { 'x-sz-session': parentSid, 'x-sz-viewer': parent.id },
      }),
    )
    expect(response.status).toBe(200)
    expect(calls).toEqual([{ profileIds: `${a},${b}`, libraryId: library, limit: '3' }])
    const child = createGuardianPairRoutes({
      session,
      gateway: async () => {
        throw new Error('Child must not reach parent catalogue')
      },
    })
    expect(
      (await child.options.GET(new Request(`http://fixture/options?profileIds=${a},${b}`))).status,
    ).toBe(403)
  })
})

describe('atalhos da biblioteca', () => {
  const get = (routes: ReturnType<typeof createActivityPlayerRoutes>, libraryId = library) =>
    routes.neighbors.GET(new Request('http://fixture/api/bibliotecas/vizinhas/' + libraryId), {
      params: Promise.resolve({ libraryId }),
    })
  test('os atalhos repetem só a leitura transitória, com os mesmos filtros e sem usar decisões antigas', async () => {
    for (const [status, retryAfter, final, expected] of [
      [503, undefined, 200, 2],
      [503, undefined, 403, 2],
      [503, undefined, 503, 2],
      [503, '3', 503, 1],
      [403, undefined, 403, 1],
      [429, undefined, 429, 1],
    ] as const) {
      let calls = 0
      const routes = createActivityPlayerRoutes({
        session,
        storage,
        gateway: async (path, options) => {
          calls++
          expect(path).toBe('/members/activity-libraries')
          expect(options.method).toBe('GET')
          expect(options.query).toEqual({ relatedTo: library, limit: '20' })
          const code = calls === 1 ? status : final
          return {
            status: code,
            ...(retryAfter ? { retryAfter } : {}),
            body:
              code === 200
                ? { items: [], hasMore: false, nextCursor: null }
                : { error: { code: 'UNAVAILABLE', message: 'Indisponível.' } },
          }
        },
      })
      const response = await get(routes)
      expect(calls).toBe(expected)
      expect(response.status).toBe(final)
      if (final === 200) expect(await response.json()).toEqual({ niveis: [], final: null })
    }
  })
  test('a sessão só recebe níveis e prova da mesma matéria e faixa, sem histórico ou licenças', async () => {
    const avancado = randomUUID(),
      prova = randomUUID()
    const calls: string[] = []
    const routes = createActivityPlayerRoutes({
      session,
      storage,
      gateway: async (path, options) => {
        calls.push(path)
        if (calls.length <= 2) expect(options.query?.relatedTo).toBe(library)
        const more = options.query?.after
        if (more) expect(JSON.parse(String(more))).toEqual(cursor)
        return {
          status: 200,
          body: more
            ? {
                items: [
                  { ...license, libraryId: avancado, slug: 'matematica-faisca-avancado' },
                  { ...license, libraryId: prova, slug: 'avaliacao-obmep-faisca' },
                ],
                hasMore: false,
                nextCursor: null,
              }
            : {
                items: [
                  { ...license, slug: 'matematica-faisca-basico' },
                  {
                    ...license,
                    libraryId: randomUUID(),
                    slug: 'matematica-explorador-intermediario',
                  },
                  { ...license, libraryId: randomUUID(), slug: 'computacao-faisca-intermediario' },
                ],
                hasMore: true,
                nextCursor: cursor,
              },
        }
      },
    })
    const resposta = await get(routes)
    expect(resposta.status).toBe(200)
    expect(resposta.headers.get('cache-control')).toContain('no-store')
    expect(await resposta.json()).toEqual({
      niveis: [
        { id: 'basico', libraryId: library },
        { id: 'avancado', libraryId: avancado },
      ],
      final: { libraryId: prova, revisao: false },
    })
    expect(calls).toEqual(['/members/activity-libraries', '/members/activity-libraries'])
    expect(await (await get(routes, randomUUID())).json()).toEqual({ niveis: [], final: null })
  })
  test('não lê sem sessão e interrompe um cursor repetido', async () => {
    let calls = 0
    const deps = {
      storage,
      gateway: async () => {
        calls++
        return { status: 200, body: { items: [], hasMore: true, nextCursor: cursor } }
      },
    }
    expect(
      (
        await get(
          createActivityPlayerRoutes({ ...deps, session: { getSession: async () => null } }),
        )
      ).status,
    ).toBe(401)
    expect(calls).toBe(0)
    expect((await get(createActivityPlayerRoutes({ ...deps, session }))).status).toBe(503)
    expect(calls).toBe(2)
  })
})

test('o mapa pede página e histórico juntos, sem misturar respostas parciais ou cursores', async () => {
  const calls: unknown[] = []
  let body: unknown = { page: empty, progress: [] }
  const routes = createActivityPlayerRoutes({
    session,
    storage,
    gateway: async (path, options) => {
      calls.push([path, options.query])
      return { status: 200, body }
    },
  })
  const read = (query: string) =>
    routes.library.GET(new Request(`http://fixture/api/bibliotecas/acervo/${library}?${query}`), {
      params: Promise.resolve({ libraryId: library }),
    })
  const first = await read('limit=100&withProgress=true')
  expect(first.status).toBe(200)
  expect(first.headers.get('cache-control')).toContain('no-store')
  expect(await first.json()).toEqual(body)
  expect(calls).toEqual([
    [`/members/activity-libraries/${library}/activities`, { limit: '100', withProgress: 'true' }],
  ])
  for (const invalid of [
    'withProgress=true&after=x',
    'withProgress=true&withProgress=true',
    'withProgress=false',
    'withProgress=true&profileId=x',
    'withAssessmentHint=true',
    'withProgress=true&withAssessmentHint=false',
    'withProgress=true&withAssessmentHint=true&withAssessmentHint=true',
    'withProgress=true&withAssessmentHint=true&after=x',
  ])
    expect((await read(invalid)).status).toBe(400)
  expect(calls).toHaveLength(1)
  const combinado = 'limit=100&withProgress=true&withAssessmentHint=true'
  body = { page: empty, progress: [], hasAssessments: false }
  expect(await (await read(combinado)).json()).toEqual(body)
  expect(calls.at(-1)).toEqual([
    `/members/activity-libraries/${library}/activities`,
    { limit: '100', withProgress: 'true', withAssessmentHint: 'true' },
  ])
  expect((await read('withProgress=true')).status).toBe(503)
  body = { page: empty, progress: [], hasAssessments: 'false' }
  expect((await read(combinado)).status).toBe(503)
  body = empty
  expect((await read('withProgress=true')).status).toBe(503)
  expect((await read('limit=100')).status).toBe(200)
})

describe('interrupção na leitura do mapa', () => {
  for (const kind of ['library', 'access'] as const) {
    test(`${kind}: só um novo GET após 503, com nova decisão e o mesmo destino`, async () => {
      for (const [initial, retryAfter, last, expected] of [
        [503, undefined, 200, 2],
        [503, undefined, 403, 2],
        [503, undefined, 503, 2],
        [503, '5', 503, 1],
        [429, undefined, 429, 1],
        [403, undefined, 403, 1],
      ] as const) {
        const calls: { path: string; method: string; query: unknown }[] = []
        const valid = kind === 'access' ? license : { page: empty, progress: [] }
        const routes = createActivityPlayerRoutes({
          session,
          storage,
          gateway: async (path, options) => {
            calls.push({ path, method: options.method, query: options.query })
            const status = calls.length === 1 ? initial : last
            return {
              status,
              ...(retryAfter ? { retryAfter } : {}),
              body:
                status === 200
                  ? valid
                  : { error: { code: 'UNAVAILABLE', message: 'Indisponível.' } },
            }
          },
        })
        const request = new Request('http://fixture/mapa?withProgress=true')
        const res = await routes[kind].GET(request, {
          params: Promise.resolve({ libraryId: library }),
        })
        expect(calls).toHaveLength(expected)
        expect(calls[0]?.method).toBe('GET')
        if (expected === 2) expect(calls[1]).toEqual(calls[0])
        expect(res.status).toBe(last)
        expect(res.headers.get('cache-control')).toContain('no-store')
        if (last === 200) expect(await res.json()).toEqual(valid)
      }
    })
  }

  test('trocar de página interrompe a recuperação sem nova consulta', async () => {
    const controller = new AbortController()
    let calls = 0
    const routes = createActivityPlayerRoutes({
      storage,
      session,
      gateway: async () => {
        calls++
        controller.abort()
        return { status: 503, body: null }
      },
    })
    await expect(
      routes.library.GET(new Request('http://fixture/mapa', { signal: controller.signal }), {
        params: Promise.resolve({ libraryId: library }),
      }),
    ).rejects.toThrow()
    expect(calls).toBe(1)
  })
})

test('a leitura do documento mantém os limites, isola o progresso e não reaproveita a decisão de início', async () => {
  const { initialLibraryMap } = await import('../src/routes/activity-player')
  const calls: unknown[] = []
  const catalog = { page: empty, progress: [] }
  let data: unknown = catalog
  const ler = () =>
    initialLibraryMap(async (path, opts) => {
      calls.push([path, opts.method, opts.query])
      return { status: 200, body: data }
    }, library)
  expect(await ler()).toEqual(catalog)
  expect(calls).toEqual([
    [
      `/members/activity-libraries/${library}/activities`,
      'GET',
      { limit: '100', withProgress: 'true' },
    ],
  ])
  data = {
    ...catalog,
    progress: [
      {
        attemptId: randomUUID(),
        activityId: activity,
        libraryId: randomUUID(),
        activityTitle: 'Teste',
        state: 'completed',
        sharedSessionId: null,
        updatedAt: '2026-12-28T10:00:00.000Z',
      },
    ],
  }
  expect(await ler()).toBeNull()
  data = { ...catalog, extra: true }
  expect(await ler()).toBeNull()
})

test('o HTML transfere apenas o 503 transitório do acervo para a aba, sem reaproveitar a chave', async () => {
  const { initialLibraryMap } = await import('../src/routes/activity-player')
  for (const [status, retryAfter] of [
    [503, undefined],
    [503, '5'],
    [429, undefined],
    [401, undefined],
  ] as const) {
    let reads = 0
    const result = await initialLibraryMap(async (path, options) => {
      expect(options.method).toBe('GET')
      expect(path.endsWith('/activities')).toBe(true)
      reads++
      return { status, retryAfter, body: { private: 'nunca' } }
    }, randomUUID())
    expect(reads).toBe(1)
    expect(result).toEqual(status === 503 && !retryAfter ? { retryCatalog: true } : null)
  }
})

test('a recusa no documento preserva só o 403 para a trilha e a biblioteca avulsa', async () => {
  const { initialLibraryMap } = await import('../src/routes/activity-player')
  for (const withHint of [true, false]) {
    const result = await initialLibraryMap(
      async () => ({ status: 403, body: { private: 'nunca' } }),
      library,
      withHint,
    )
    expect(result).toEqual({ status: 403 })
  }
})

test('a pista de simulados é opcional, booleana e só no documento avulso', async () => {
  const { initialLibraryMap } = await import('../src/routes/activity-player')
  const base = { page: empty, progress: [] }
  for (const hint of [true, false, undefined, 'false']) {
    const body = hint === undefined ? base : { ...base, hasAssessments: hint }
    const got = await initialLibraryMap(
      async (_, opts) => {
        expect(opts.query).toEqual({
          limit: '100',
          withProgress: 'true',
          withAssessmentHint: 'true',
        })
        return { status: 200, body }
      },
      library,
      true,
    )
    expect(got).toEqual(typeof hint === 'string' ? null : body)
  }
  for (const status of [400, 429]) {
    const got = await initialLibraryMap(async () => ({ status, body: null }), library, true)
    expect(got).toEqual(status === 400 ? { retryCatalog: true } : null)
  }
})
