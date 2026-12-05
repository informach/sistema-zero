import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes, createGuardianLibraryRoutes } = await import(
  '../src/routes/activity-player'
)

const profile = randomUUID(),
  library = randomUUID(),
  activity = randomUUID(),
  revision = randomUUID(),
  suggestion = randomUUID()
const parent: SessionUser = {
  id: randomUUID(),
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  regularSessionId: randomUUID(),
}
const student: SessionUser = {
  ...parent,
  id: profile,
  regularSessionId: undefined,
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}
const view = {
  suggestionId: suggestion,
  profileId: profile,
  libraryId: library,
  activityId: activity,
  revisionId: revision,
  variantId: null,
  activityTitle: 'Atividade',
  state: 'open',
  progress: 'not_started',
  mine: true,
  suggestedAt: '2026-12-05T12:00:00.000Z',
}
const params = <T>(value: T) => ({ params: Promise.resolve(value) })
type Call = { path: string; method: string; body: unknown; query: unknown }

function routesFor(user: SessionUser | null, respond: (call: Call) => unknown, status = 200) {
  const calls: Call[] = []
  const routes = createGuardianLibraryRoutes({
    session: { getSession: async () => user },
    gateway: async (path, options) => {
      const call = { path, method: options.method, body: options.body, query: options.query }
      calls.push(call)
      return { status, body: respond(call) }
    },
  })
  return { routes, calls }
}

const parentRequest = (url: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers)
  if (!headers.has('x-sz-viewer')) headers.set('x-sz-viewer', parent.id)
  if (!headers.has('x-sz-session')) headers.set('x-sz-session', parent.regularSessionId!)
  return new Request(url, { ...init, headers })
}

describe('bibliotecas no Família: BFF do responsável (gateway dublê)', () => {
  test('catálogo do filho leva só a navegação e o perfil vai na rota', async () => {
    const { routes, calls } = routesFor(parent, () => ({
      kind: 'activities',
      libraryId: library,
      page: { items: [], nextCursor: null, hasMore: false },
    }))
    const response = await routes.catalogue.GET(
      parentRequest(`http://fixture/api/familia/bibliotecas?libraryId=${library}&limit=10&x=1`),
      params({ profileId: profile }),
    )
    // Campo desconhecido na página é recusado antes de sair do BFF.
    expect(response.status).toBe(400)
    const ok = await routes.catalogue.GET(
      parentRequest(`http://fixture/api/familia/bibliotecas?libraryId=${library}&limit=10`),
      params({ profileId: profile }),
    )
    expect(ok.status).toBe(200)
    expect(calls).toEqual([
      {
        path: `/members/parents/children/${profile}/activity-libraries`,
        method: 'GET',
        body: undefined,
        query: { limit: '10', libraryId: library },
      },
    ])
  })

  test('sugerir repassa o corpo e remonta a resposta pelo contrato', async () => {
    const { routes, calls } = routesFor(parent, () => ({ ...view, extra: 'não sai' }))
    const body = { operationId: randomUUID(), revisionId: revision }
    const response = await routes.suggestions.POST(
      parentRequest('http://fixture', { method: 'POST', body: JSON.stringify(body) }),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(503)
    expect(calls[0]).toMatchObject({
      path: `/members/parents/children/${profile}/activity-suggestions`,
      method: 'POST',
      body,
    })
    const clean = routesFor(parent, () => view)
    const accepted = await clean.routes.suggestions.POST(
      parentRequest('http://fixture', { method: 'POST', body: JSON.stringify(body) }),
      params({ profileId: profile }),
    )
    expect(accepted.status).toBe(200)
    expect(await accepted.json()).toEqual(view)
    expect(accepted.headers.get('cache-control')).toBe('private, no-store')
  })

  test('recusas do Members passam com a frase; perfil inválido nem sai do BFF', async () => {
    const { routes } = routesFor(
      parent,
      () => ({ error: { code: 'ACCESS_DENIED', message: 'Esta biblioteca não está liberada.' } }),
      403,
    )
    const refused = await routes.guide.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, libraryId: library, activityId: activity }),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toEqual({
      error: { code: 'ACCESS_DENIED', message: 'Esta biblioteca não está liberada.' },
    })
    const offline = routesFor(parent, () => {
      throw new Error('não deveria chamar')
    })
    const bad = await offline.routes.withdraw.POST(
      parentRequest('http://fixture', { method: 'POST', body: '{}' }),
      params({ profileId: 'nao-e-uuid', suggestionId: suggestion }),
    )
    expect(bad.status).toBe(404)
    expect(offline.calls).toEqual([])
  })

  test('a sessão da criança e o suporte que escreve são recusados', async () => {
    const asChild = routesFor(student, () => view)
    const response = await asChild.routes.suggestions.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(403)
    expect(asChild.calls).toEqual([])
    const support = routesFor(
      { ...parent, act: { sub: randomUUID(), mode: 'readonly' } },
      (call) =>
        call.method === 'GET' ? { suggestions: [view], nextCursor: null, hasMore: false } : view,
    )
    const write = await support.routes.suggestions.POST(
      parentRequest('http://fixture', { method: 'POST', body: '{}' }),
      params({ profileId: profile }),
    )
    expect(write.status).toBe(403)
    const read = await support.routes.suggestions.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(read.status).toBe(200)
    const anonymous = routesFor(null, () => view)
    expect(
      (
        await anonymous.routes.catalogue.GET(
          parentRequest('http://fixture'),
          params({ profileId: profile }),
        )
      ).status,
    ).toBe(401)
  })
})

describe('"Para fazer" da criança no BFF', () => {
  test('lê as sugestões da própria sessão de estudo; responsável não usa esta rota', async () => {
    const storage = {
      read: async (): Promise<never> => {
        throw new Error('sem bucket')
      },
      create: async (): Promise<never> => {
        throw new Error('sem bucket')
      },
    }
    const item = {
      suggestionId: suggestion,
      libraryId: library,
      activityId: activity,
      revisionId: revision,
      variantId: null,
      activityTitle: 'Atividade',
      suggestedAt: '2026-12-05T12:00:00.000Z',
      attempt: null,
    }
    const paths: string[] = []
    const routes = createActivityPlayerRoutes({
      session: { getSession: async () => student },
      storage,
      gateway: async (path, options) => {
        expect(options.body).toBeUndefined()
        expect(options.query).toEqual({ limit: '20' })
        paths.push(path)
        return { status: 200, body: { suggestions: [item], nextCursor: null, hasMore: false } }
      },
    })
    const response = await routes.suggestions.GET(new Request('http://fixture'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ suggestions: [item], nextCursor: null, hasMore: false })
    expect(paths).toEqual(['/members/activity-suggestions/mine'])
    const adult = createActivityPlayerRoutes({
      session: { getSession: async () => parent },
      storage,
      gateway: async () => {
        throw new Error('não deveria chamar')
      },
    })
    expect((await adult.suggestions.GET(new Request('http://fixture'))).status).toBe(403)
  })
})

test('FAM75: intenção antiga de outro adulto ou sem viewer não chama o Gateway', async () => {
  for (const viewer of [null, randomUUID()]) {
    const f = routesFor(parent, () => view)
    const headers = new Headers()
    if (viewer) headers.set('x-sz-viewer', viewer)
    const request = () =>
      new Request('http://fixture', {
        method: 'POST',
        headers,
        body: JSON.stringify({ operationId: randomUUID(), revisionId: revision }),
      })
    const response = await f.routes.suggestions.POST(request(), params({ profileId: profile }))
    expect(response.status).toBe(403)
    expect(f.calls).toHaveLength(0)
  }
})

test('FAM85: mesma conta com outro SID não reaproveita o documento anterior', async () => {
  const f = routesFor(parent, () => view)
  const response = await f.routes.suggestions.POST(
    new Request('http://fixture', {
      method: 'POST',
      headers: { 'x-sz-viewer': parent.id, 'x-sz-session': randomUUID() },
      body: JSON.stringify({ operationId: randomUUID(), revisionId: revision }),
    }),
    params({ profileId: profile }),
  )
  expect(response.status).toBe(409)
  expect(f.calls).toHaveLength(0)
})
