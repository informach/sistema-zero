import { expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createFamilyShowcaseRoute } = await import('../src/routes/family-showcase')
const id = crypto.randomUUID(),
  sid = crypto.randomUUID()
const user: SessionUser = {
  id,
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}
const page = { items: [], hasMore: false, nextCursor: null }
const request = (query = '', headers: Record<string, string> = {}) =>
  new Request(`http://fixture/api/hub/showcase/family${query}`, {
    headers: { 'x-sz-viewer': id, 'x-sz-session': sid, ...headers },
  })
test('FAM90: viewer e SID próprios antes do Gateway; erros no-store e nenhum efeito', async () => {
  let current: SessionUser | null = user,
    calls = 0
  const route = createFamilyShowcaseRoute({
    session: { getSession: async () => current },
    hub: {
      familyShowcase: async () => {
        calls++
        return { status: 200, body: page }
      },
    },
  })
  const deniedHeaders: Record<string, string>[] = [
    { 'x-sz-viewer': crypto.randomUUID() },
    { 'x-sz-session': crypto.randomUUID() },
    { 'x-sz-session': '' },
  ]
  for (const headers of deniedHeaders) {
    const response = await route.GET(request('', headers))
    expect(response.status).toBe(409)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  for (const account of [
    { ...user, act: { sub: crypto.randomUUID(), mode: 'readonly' as const } },
    { ...user, activeProfile: { accountId: id } },
    { ...user, status: 'suspended' },
    {
      ...user,
      kids: {
        kind: 'student' as const,
        sessionId: sid,
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
    },
  ]) {
    current = account
    expect((await route.GET(request())).status).toBe(403)
  }
  current = null
  expect((await route.GET(request())).status).toBe(401)
  expect(calls).toBe(0)
})
test('FAM90: query exata, signal e recusa de mudança do roster são preservados', async () => {
  const calls: { query: unknown; signal: AbortSignal }[] = []
  let changed = false
  const route = createFamilyShowcaseRoute({
    session: { getSession: async () => user },
    hub: {
      familyShowcase: async (query, signal) => {
        calls.push({ query, signal })
        return changed
          ? { status: 409, body: { error: { code: 'FAMILY_SHOWCASE_CHANGED' } } }
          : { status: 200, body: page }
      },
    },
  })
  const input = request('?limit=2')
  expect((await route.GET(input)).status).toBe(200)
  expect(calls[0]?.query).toEqual({ limit: 2 })
  expect(calls[0]?.signal).toBe(input.signal)
  for (const suffix of ['?limit=49', '?limit=1&limit=2', '?subjectId=x'])
    expect((await route.GET(request(suffix))).status).toBe(400)
  expect(calls).toHaveLength(1)
  changed = true
  const response = await route.GET(request())
  expect(response.status).toBe(409)
  expect(await response.json()).toEqual({ error: { code: 'FAMILY_SHOWCASE_CHANGED' } })
})

test('autoria pendente expõe somente o código público e não vaza detalhes', async () => {
  for (const code of ['HUB_SUBJECT_CLASSIFICATION_REQUIRED', 'UNKNOWN']) {
    const route = createFamilyShowcaseRoute({
      session: { getSession: async () => user },
      hub: {
        familyShowcase: async () => ({
          status: 409,
          body: { error: { code, message: 'interno' }, details: {} },
        }),
      },
    })
    const response = await route.GET(request())
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: { code: code === 'UNKNOWN' ? 'FAMILY_SHOWCASE_UNAVAILABLE' : code },
    })
  }
})
