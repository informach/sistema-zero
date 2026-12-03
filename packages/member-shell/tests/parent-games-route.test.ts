import { expect, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import { createParentGamesRoutes } from '../src/routes/parent-games'

const id = '10000000-0000-4000-8000-000000000001',
  sid = '10000000-0000-4000-8000-000000000002'
const parent: SessionUser = {
  id: sid,
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId: sid, authenticatedAt: 1800000000 },
}
const body = {
  profileId: id,
  state: 'classification_pending',
  games: [
    {
      id: sid,
      title: 'Jogo confirmado',
      playId: 'public',
      publishedAt: '2026-12-03T10:00:00.123456Z',
    },
  ],
  nextCursor: null,
}
const req = (query = '') =>
  new Request(`http://kids.test/api/parents/children/${id}/games${query}`, {
    headers: { 'x-sz-session': sid },
  })
const context = { params: Promise.resolve({ id }) }
test('jogos parentais mantêm sessão/alvo, privacidade e cursor completo sem IDs financeiros', async () => {
  const calls: string[] = []
  const routes = createParentGamesRoutes({ getSession: async () => parent }, async (path) => {
    calls.push(path)
    return { status: 200, body }
  })
  const cursor = new URLSearchParams({ afterAt: '2026-12-03T10:00:00.123456Z', afterId: sid })
  const response = await routes.GET(req(`?${cursor}`), context)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual(body)
  expect(calls).toEqual([`/members/parents/children/${id}/games?${cursor}`])
  for (const query of [
    '?accountId=other',
    `?afterId=${sid}`,
    `?afterAt=bad&afterId=${sid}`,
    `?afterId=${sid}&afterId=${id}&afterAt=2026-12-03T10%3A00%3A00.123456Z`,
  ])
    expect((await routes.GET(req(query), context)).status).toBe(400)
  expect(calls).toHaveLength(1)
})
test('alvo trocado/campos privados e indisponibilidade não chegam como lista vazia', async () => {
  for (const value of [
    { ...body, profileId: sid },
    { ...body, sourceFrames: { sessionId: sid } },
    { profileId: id, state: 'unavailable', games: [], nextCursor: null },
  ]) {
    const route = createParentGamesRoutes({ getSession: async () => parent }, async () => ({
      status: 200,
      body: value,
    }))
    expect((await route.GET(req(), context)).status).toBe(503)
  }
})
test('negação atual é mantida e a sessão infantil não vira responsável', async () => {
  const denied = createParentGamesRoutes({ getSession: async () => parent }, async () => ({
    status: 404,
    body: { error: { code: 'CONTENT_NOT_FOUND' } },
  }))
  expect((await denied.GET(req(), context)).status).toBe(404)
  let calls = 0
  const child = createParentGamesRoutes(
    { getSession: async () => ({ ...parent, activeProfile: { accountId: sid } }) },
    async () => {
      calls++
      return { status: 200, body }
    },
  )
  expect((await child.GET(req(), context)).status).toBe(403)
  expect(calls).toBe(0)
})
