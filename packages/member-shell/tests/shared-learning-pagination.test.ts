import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createGuardianPairRoutes, createActivityPlayerRoutes } = await import(
  '../src/routes/activity-player'
)
const profileId = randomUUID(),
  account = randomUUID(),
  sid = randomUUID()
const parent: SessionUser = {
  id: account,
  email: 'fixture@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sid,
}
const student: SessionUser = {
  ...parent,
  id: profileId,
  regularSessionId: undefined,
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: account },
}
const cursor = {
  kind: 'guardian_sessions',
  profileId,
  createdAt: '2026-12-05T12:00:00.123456Z',
  id: randomUUID(),
}
test('89: responsável encaminha apenas página limitada sem transformar empty+more em fim', async () => {
  const calls: { path: string; query: unknown }[] = []
  const routes = createGuardianPairRoutes({
    session: { getSession: async () => parent },
    gateway: async (path, options) => {
      calls.push({ path, query: options.query })
      return { status: 200, body: { sessions: [], hasMore: true, nextCursor: cursor } }
    },
  })
  const query = new URLSearchParams({ limit: '3', after: JSON.stringify(cursor) })
  const response = await routes.list.GET(
    new Request(`http://fixture/duplas?${query}`, {
      headers: { 'x-sz-viewer': account, 'x-sz-session': sid },
    }),
    { params: Promise.resolve({ profileId }) },
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ sessions: [], hasMore: true, nextCursor: cursor })
  expect(calls).toEqual([
    {
      path: `/members/parents/children/${profileId}/shared-learning-sessions`,
      query: { limit: '3', after: JSON.stringify(cursor) },
    },
  ])
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  for (const suffix of ['?limit=21', '?limit=1&limit=2', `?profileId=${randomUUID()}`])
    expect(
      (
        await routes.list.GET(
          new Request(`http://fixture/duplas${suffix}`, {
            headers: { 'x-sz-viewer': account, 'x-sz-session': sid },
          }),
          { params: Promise.resolve({ profileId }) },
        )
      ).status,
    ).toBe(400)
  expect(calls).toHaveLength(1)
})
test('89: folha infantil usa lista própria paginada e o agregado home não a consulta', async () => {
  const calls: string[] = []
  const routes = createActivityPlayerRoutes({
    session: { getSession: async () => student },
    storage: {
      read: async () => {
        throw new Error('No storage')
      },
      create: async () => {
        throw new Error('No storage')
      },
    },
    gateway: async (path) => {
      calls.push(path)
      return {
        status: 200,
        body: path.endsWith('/mine')
          ? { sessions: [], hasMore: true, nextCursor: { ...cursor, kind: 'learner_sessions' } }
          : path.endsWith('/activity-libraries')
            ? { items: [], hasMore: false, nextCursor: null }
            : [],
      }
    },
  })
  const response = await routes.pairs.GET(
    new Request('http://fixture/api/bibliotecas/duplas?limit=1'),
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ hasMore: true, sessions: [] })
  expect(calls).toEqual(['/members/shared-learning-sessions/mine'])
  calls.length = 0
  expect(
    (await routes.home.GET(new Request('http://fixture/api/bibliotecas?limit=1'))).status,
  ).toBe(200)
  expect(calls).toEqual(['/members/activity-libraries', '/members/activity-attempts'])
})
