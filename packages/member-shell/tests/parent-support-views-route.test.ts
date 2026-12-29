import { describe, expect, test } from 'bun:test'
import type { ParentSupportViews } from '@sistemazero/core/consents'
import type { SessionUser } from '../src/lib/types'
import { createParentSupportViewsRoute } from '../src/routes/parent-consents'

// Mesa da família, lote 6 (16/12/2026): as últimas entradas da equipe na área da criança.
const parentId = '22222222-aaaa-4222-8222-222222222222'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const profileId = '44444444-aaaa-4444-8444-444444444444'
const otherId = '55555555-aaaa-4555-8555-555555555555'
const parent: SessionUser = {
  id: parentId,
  email: 'parent@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sessionId,
}
const views: ParentSupportViews = {
  profileId,
  views: [
    { at: '2026-12-16T12:00:00.000Z', until: '2026-12-16T12:30:00.000Z', staffName: 'Ana' },
    { at: '2026-12-10T09:00:00.000Z', until: '2026-12-10T09:20:00.000Z', staffName: null },
  ],
}
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })
function setup(user: SessionUser | null = parent, body: unknown = views, status = 200) {
  const calls: { path: string; options: unknown }[] = []
  const route = createParentSupportViewsRoute(
    { getSession: async () => user },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  )
  return { route, calls }
}
const get = (query = '', headers: Record<string, string> = {}) =>
  new Request(`https://familia.test/api/familia/children/${profileId}/suporte/visitas${query}`, {
    headers: { 'x-sz-session': sessionId, ...headers },
  })

describe('visitas da equipe na área da criança', () => {
  test('lê no Auth e devolve só a criança pedida, sem campo a mais', async () => {
    const { route, calls } = setup()
    const input = get()
    const result = await route.GET(input, context())
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(await result.json()).toEqual(views)
    expect(calls).toEqual([
      {
        path: `/auth/parents/profiles/${profileId}/support-views`,
        options: { signal: input.signal, timeoutMs: 10_000 },
      },
    ])
    expect(
      (await setup(parent, { ...views, profileId: otherId }).route.GET(get(), context())).status,
    ).toBe(503)
    const leaked = {
      ...views,
      views: [{ ...views.views[0], staffEmail: 'ana@example.test' }],
    }
    expect((await setup(parent, leaked).route.GET(get(), context())).status).toBe(503)
  })

  test('exige a sessão do documento e um id válido antes de chamar', async () => {
    for (const [user, headers, id, status] of [
      [null, {}, profileId, 401],
      [{ ...parent, act: { sub: otherId, mode: 'readonly' as const } }, {}, profileId, 403],
      [parent, { 'x-sz-session': otherId }, profileId, 409],
      [parent, {}, 'nao-uuid', 400],
    ] as const) {
      const { route, calls } = setup(user)
      expect((await route.GET(get('', headers), context(id))).status).toBe(status)
      expect(calls).toHaveLength(0)
    }
    const { route, calls } = setup()
    expect((await route.GET(get('?limit=10'), context())).status).toBe(400)
    expect(calls).toHaveLength(0)
  })

  test('as recusas do Auth ficam separadas da falha da fonte', async () => {
    for (const [status, expected] of [
      [401, 401],
      [403, 403],
      [404, 404],
      [500, 503],
    ] as const) {
      const { route } = setup(parent, { error: { code: 'PROFILE_NOT_FOUND' } }, status)
      expect((await route.GET(get(), context())).status).toBe(expected)
    }
    const thrown = createParentSupportViewsRoute({ getSession: async () => parent }, async () => {
      throw new Error('rede')
    })
    expect((await thrown.GET(get(), context())).status).toBe(503)
  })
})
