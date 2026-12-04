import { describe, expect, test } from 'bun:test'
import { ParentLearnerDirectoryEntrySchema } from '@sistemazero/core/family-identity/parent-directory'
import { SessionUnavailableError } from '../src/lib/session-errors'
import type { SessionUser } from '../src/lib/types'
import { createParentLearnerDirectoryRoutes } from '../src/routes/parent-learner-directory'

const parentId = '22222222-aaaa-4222-8222-222222222222'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const profileId = '44444444-aaaa-4444-8444-444444444444'
const otherProfileId = '55555555-aaaa-4555-8555-555555555555'
const parent: SessionUser = {
  id: parentId,
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId, authenticatedAt: 1_800_000_000 },
}
const entry = ParentLearnerDirectoryEntrySchema.parse({
  kind: 'guarded_profile',
  profile: {
    profileId,
    label: 'Lua',
    avatarUrl: null,
    admission: 'pending',
    custodyKind: 'family_account',
    guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 1 },
  },
})
const page = { profiles: [entry], nextCursor: null }
type Gateway = Parameters<typeof createParentLearnerDirectoryRoutes>[1]

function fixture(user: SessionUser | null = parent, body: unknown = page, status = 200) {
  const calls: { path: string; options: Parameters<Gateway>[1] }[] = []
  const routes = createParentLearnerDirectoryRoutes(
    { getSession: async () => user },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  )
  return { routes, calls }
}
function request(query = '', sid = sessionId) {
  return new Request(`https://kids.test/api/parents/learners${query}`, {
    headers: { 'x-sz-session': sid },
  })
}
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })

describe('BFF do diretório parental explícito', () => {
  test('indisponibilidade real de sessão vira503 privado nos dois GETs sem chamar o gateway', async () => {
    let calls = 0
    const routes = createParentLearnerDirectoryRoutes(
      {
        getSession: async () => {
          throw new SessionUnavailableError()
        },
      },
      async () => {
        calls += 1
        return { status: 200, body: page }
      },
    )
    for (const result of [
      await routes.list.GET(request()),
      await routes.profile.GET(request(), context()),
    ]) {
      expect(result.status).toBe(503)
      expect(result.headers.get('cache-control')).toBe('private, no-store')
      expect((await result.json()).error.code).toBe('FAMILY_AUTHORITY_UNAVAILABLE')
    }
    expect(calls).toBe(0)
  })

  test('falha inesperada não é reclassificada como sessão ausente', async () => {
    const problem = new Error('Falha inesperada da prova')
    const routes = createParentLearnerDirectoryRoutes(
      {
        getSession: async () => {
          throw problem
        },
      },
      async () => {
        throw new Error('Não deve consultar o gateway.')
      },
    )
    await expect(routes.list.GET(request())).rejects.toBe(problem)
  })

  test('exige a sessão própria do documento antes de consultar a fonte', async () => {
    for (const user of [
      null,
      { ...parent, kids: undefined },
      { ...parent, activeProfile: { accountId: parentId } },
      { ...parent, act: { sub: parentId, mode: 'readonly' as const } },
    ]) {
      const { routes, calls } = fixture(user)
      expect((await routes.list.GET(request())).status).toBe(user ? 403 : 401)
      expect((await routes.profile.GET(request(), context())).status).toBe(user ? 403 : 401)
      expect(calls).toHaveLength(0)
    }
    const { routes, calls } = fixture()
    expect((await routes.list.GET(request('', otherProfileId))).status).toBe(409)
    expect(calls).toHaveLength(0)
  })

  test('a sessão regular do Família porta o responsável com o próprio sid no documento', async () => {
    const regularSid = '66666666-aaaa-4666-8666-666666666666'
    const adult: SessionUser = { ...parent, kids: undefined, regularSessionId: regularSid }
    const { routes, calls } = fixture(adult)
    expect((await routes.list.GET(request('', regularSid))).status).toBe(200)
    expect(calls).toHaveLength(1)
    const stale = fixture(adult)
    expect((await stale.routes.list.GET(request('', sessionId))).status).toBe(409)
    expect(stale.calls).toHaveLength(0)
    const mixed = fixture({ ...parent, regularSessionId: regularSid })
    expect((await mixed.routes.list.GET(request())).status).toBe(403)
    expect(mixed.calls).toHaveLength(0)
  })

  test('conserva página discriminada, paginação e privacidade sem converter para ProfileView', async () => {
    const { routes, calls } = fixture()
    const input = request('?limit=10')
    const result = await routes.list.GET(input)
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(await result.json()).toEqual(page)
    expect(calls).toEqual([
      {
        path: '/auth/parents/learners?limit=10',
        options: { signal: input.signal, timeoutMs: 10_000 },
      },
    ])
    const selected = fixture(parent, entry)
    expect(await (await selected.routes.profile.GET(request(), context())).json()).toEqual(entry)
    expect(selected.calls[0]?.path).toBe(`/auth/parents/learners/${profileId}`)
  })

  test('recusa consultas ambíguas, duplicadas ou fora dos limites antes da rede', async () => {
    const { routes, calls } = fixture()
    for (const query of [
      '?limit=0',
      '?limit=101',
      '?limit=',
      '?limit=0x10',
      '?after=x',
      '?limit=1&limit=2',
      '?actorId=x',
    ])
      expect((await routes.list.GET(request(query))).status).toBe(400)
    expect((await routes.profile.GET(request(), context('../me'))).status).toBe(400)
    expect(calls).toHaveLength(0)
  })

  test('não aceita resposta de outro alvo, cursor regressivo, excesso de linhas ou dados privados canônicos', async () => {
    const native = entry.profile
    for (const body of [
      { profiles: [entry, entry], nextCursor: null },
      {
        profiles: [{ ...entry, profile: { ...native, birthDate: '2016-01-01' } }],
        nextCursor: null,
      },
      { profiles: [entry], nextCursor: otherProfileId },
    ]) {
      const { routes } = fixture(parent, body)
      const result = await routes.list.GET(request())
      expect(result.status).toBe(503)
      expect(await result.text()).not.toContain('2016-01-01')
    }
    const regressed = fixture()
    expect((await regressed.routes.list.GET(request(`?after=${profileId}`))).status).toBe(503)
    const overLimit = fixture(parent, {
      profiles: [entry, { ...entry, profile: { ...native, profileId: otherProfileId } }],
      nextCursor: null,
    })
    expect((await overLimit.routes.list.GET(request('?limit=1'))).status).toBe(503)
    const wrongTarget = fixture(parent, {
      ...entry,
      profile: { ...native, profileId: otherProfileId },
    })
    expect((await wrongTarget.routes.profile.GET(request(), context())).status).toBe(503)
  })

  test('404 desconhecido e falha da fonte nunca viram diretório vazio ou legado', async () => {
    for (const status of [404, 500, 503]) {
      const { routes } = fixture(
        parent,
        { error: { code: 'NOT_FOUND', message: 'trace privado' } },
        status,
      )
      const result = await routes.list.GET(request())
      expect(result.status).toBe(503)
      expect(await result.text()).not.toContain('trace privado')
    }
    const denied = fixture(parent, { error: { code: 'PROFILE_NOT_FOUND' } }, 404)
    expect((await denied.routes.profile.GET(request(), context())).status).toBe(404)
  })

  test('abortar o documento impede publicar resposta tardia', async () => {
    const controller = new AbortController()
    const routes = createParentLearnerDirectoryRoutes(
      { getSession: async () => parent },
      async () => {
        controller.abort()
        return { status: 200, body: page }
      },
    )
    const input = new Request(request(), { signal: controller.signal })
    await expect(routes.list.GET(input)).rejects.toMatchObject({ name: 'AbortError' })
  })
})
