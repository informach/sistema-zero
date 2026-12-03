import { expect, test } from 'bun:test'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import { createParentChildrenStatsRoute } from '../src/routes/parent-children-stats'

const id = '11111111-1111-4111-8111-111111111111'
const other = '22222222-2222-4222-8222-222222222222'
const view = parentDashboardFixture(id)
function fixture(
  body: unknown = { children: [view] },
  status = 200,
  directory: unknown = { profiles: [{ id }] },
  listStatus = 200,
) {
  const calls: string[][] = []
  return {
    calls,
    route: createParentChildrenStatsRoute({
      listProfiles: async () => ({ status: listStatus, body: directory }),
      readStats: async (ids) => {
        calls.push(ids)
        return { status, body }
      },
    }),
  }
}
test('BFF conserva dados nativos e ausência de XP sem juntar campos financeiros', async () => {
  const f = fixture(),
    res = await f.route.GET()
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe('private, no-store')
  expect(await res.json()).toEqual({ children: [view] })
  expect(f.calls).toEqual([[id]])
})
test('dados ausentes, parciais, alheios ou legados não viram zeros', async () => {
  for (const body of [
    {},
    { children: [] },
    { children: [view, view] },
    { children: [{ ...view, profileId: other }] },
    { children: [{ ...view, xp: 0 }] },
  ]) {
    const res = await fixture(body).route.GET()
    expect(res.status).toBe(503)
    expect((await res.json()).children).toBeUndefined()
  }
  for (const directory of [{}, { profiles: [{ id }, { id }] }, { profiles: [{ id: 'wrong' }] }]) {
    const f = fixture(undefined, 200, directory)
    expect((await f.route.GET()).status).toBe(503)
    expect(f.calls).toHaveLength(0)
  }
})
test('revogação e indisponibilidade são preservadas; somente lista medida vazia retorna vazia', async () => {
  for (const status of [401, 403, 404, 409, 503]) {
    const res = await fixture({ error: { code: 'ORIGINAL_CODE' } }, status).route.GET()
    expect(res.status).toBe(status)
    expect(await res.json()).toEqual({ error: { code: 'ORIGINAL_CODE' } })
  }
  const empty = fixture(undefined, 200, { profiles: [] })
  expect(await (await empty.route.GET()).json()).toEqual({ children: [] })
  expect(empty.calls).toHaveLength(0)
  const down = fixture(undefined, 200, undefined, 503)
  expect((await down.route.GET()).status).toBe(503)
  expect(down.calls).toHaveLength(0)
})
