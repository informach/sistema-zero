import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'
import { buildApp } from '../helpers'

const userId = randomUUID(),
  sessionId = randomUUID(),
  profileId = randomUUID(),
  token = 'private-dashboard-token'
const headers: Record<string, string> = {
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'parent',
  'x-auth-kids-session-id': sessionId,
}
const view = parentDashboardFixture(profileId)
function fixture() {
  const calls: unknown[] = []
  const ctx = buildApp({
    internalToken: token,
    guardianProgress: {
      internalToken: token,
      service: undefined,
      dashboard: {
        async execute(actor, id) {
          calls.push({ actor, profileId: id })
          return view
        },
      },
    },
  })
  const read = (requestHeaders: Record<string, string> = headers, query = '') =>
    ctx.app.handle(
      new Request(`http://members.test/members/parents/children/${profileId}/dashboard${query}`, {
        headers: requestHeaders,
      }),
    )
  return { calls, read }
}
test('servidor composto monta dashboard próprio, sem sessão infantil ou identidade financeira', async () => {
  const ctx = fixture(),
    response = await ctx.read()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual(view)
  expect(ctx.calls).toEqual([{ actor: { userId, sessionId }, profileId }])
})
test('dashboard recusa origem, suporte, sessão híbrida/infantil e query extra antes do serviço', async () => {
  const patches: readonly Record<string, string>[] = [
    { 'x-internal-token': 'wrong' },
    { 'x-auth-kids-context': 'student' },
    { 'x-auth-account-id': randomUUID() },
    { 'x-auth-impersonator-id': randomUUID() },
    { 'x-auth-kids-session-id': '' },
  ]
  for (const patch of patches) {
    const ctx = fixture()
    expect((await ctx.read({ ...headers, ...patch })).status).toBeGreaterThanOrEqual(400)
    expect(ctx.calls).toHaveLength(0)
  }
  const ctx = fixture()
  expect((await ctx.read(headers, '?audience=adult')).status).toBe(400)
  expect(ctx.calls).toHaveLength(0)
})
