import { expect, test } from 'bun:test'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import type { SessionUser } from '../src/lib/types'
import { createParentDashboardRoutes } from '../src/routes/parent-dashboard'

const userId = '11111111-1111-4111-8111-111111111111',
  sessionId = '22222222-2222-4222-8222-222222222222',
  profileId = '33333333-3333-4333-8333-333333333333'
const parent: SessionUser = {
  id: userId,
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sessionId,
}
const view = { ...parentDashboardFixture(profileId), limits: { skills: true, topics: false } }
const req = (query = '') =>
  new Request(`https://kids.test/api/parents/children/${profileId}/dashboard${query}`, {
    headers: { 'x-sz-session': sessionId },
  })
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })
function fixture(body: unknown = view, status = 200, user: SessionUser | null = parent) {
  const calls: string[] = []
  const route = createParentDashboardRoutes({ getSession: async () => user }, async (path) => {
    calls.push(path)
    return { status, body }
  })
  return { route, calls }
}
test('dashboard conserva ausência e recorte explícitos, usando somente o relatório próprio', async () => {
  const ctx = fixture(),
    res = await ctx.route.GET(req(), context())
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe('private, no-store')
  expect(await res.json()).toEqual(view)
  expect(ctx.calls).toEqual([`/members/parents/children/${profileId}/dashboard`])
})
test('dashboard recusa alvo errado, propriedades privadas e contadores fictícios no estado ausente', async () => {
  for (const body of [
    { ...view, profileId: userId },
    { ...view, creatorAccountSnapshotId: userId },
    { ...view, gamification: { state: 'not_recorded', xp: 0 } },
    // Campo privado aninhado: na faixa e no item da trilha (os objetos são estritos).
    { ...view, band: { ...view.band, birthDate: '2018-04-02' } },
    {
      ...view,
      tracks:
        view.tracks.state === 'read'
          ? {
              ...view.tracks,
              items: view.tracks.items.map((item) => ({ ...item, actor: { userId } })),
            }
          : view.tracks,
    },
    { ...view, tracks: { state: 'unavailable', items: [] } },
    { ...view, limits: undefined },
  ]) {
    const res = await fixture(body).route.GET(req(), context())
    expect(res.status).toBe(503)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
  }
})
test('dashboard mantém sessão e alvo na factory compartilhada, sem reserva por autoridade financeira', async () => {
  const denied = fixture(view, 200, { ...parent, activeProfile: { accountId: userId } })
  expect((await denied.route.GET(req(), context())).status).toBe(403)
  expect(denied.calls).toHaveLength(0)
  const ctx = fixture()
  expect((await ctx.route.GET(req('?accountId=another'), context())).status).toBe(400)
  expect((await ctx.route.GET(req(), context('invalid'))).status).toBe(400)
  expect(ctx.calls).toHaveLength(0)
  for (const item of [
    { status: 404, code: 'CONTENT_NOT_FOUND', expected: 404 },
    { status: 404, code: 'NOT_FOUND', expected: 503 },
    { status: 409, code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED', expected: 409 },
    { status: 503, code: 'PARENT_AUTHORITY_UNAVAILABLE', expected: 503 },
  ]) {
    const source = fixture({ error: { code: item.code } }, item.status),
      res = await source.route.GET(req(), context())
    expect(res.status).toBe(item.expected)
    expect((await res.json()).counts).toBeUndefined()
    expect(source.calls).toHaveLength(1)
  }
})
