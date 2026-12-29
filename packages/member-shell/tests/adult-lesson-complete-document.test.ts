import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createShellRoutes } = await import('../src/routes')

const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'synthetic@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Sintética',
  role: 'customer',
  status: 'active',
  regularSessionId: '22222222-2222-4222-8222-222222222222',
}

test.each([
  { viewer: user.id, sid: user.regularSessionId, expected: 200 },
  { viewer: user.id, sid: '33333333-3333-4333-8333-333333333333', expected: 409 },
  { viewer: '44444444-4444-4444-8444-444444444444', sid: user.regularSessionId, expected: 409 },
  { viewer: user.id, sid: null, expected: 409 },
  { viewer: null, sid: user.regularSessionId, expected: 409 },
])('completion uses the original document viewer=$viewer sid=$sid', async ({
  viewer,
  sid,
  expected,
}) => {
  let effects = 0
  // Only the BFF session/data ports are doubled; this test does not attest Auth/SQL.
  const routes = createShellRoutes({
    session: { audience: 'adult', getSession: async () => user },
    members: {
      markLessonComplete: async () => {
        effects++
        return { status: 200, body: { ok: true } }
      },
    },
  } as never)
  const headers = new Headers()
  if (viewer) headers.set('x-sz-viewer', viewer)
  if (sid) headers.set('x-sz-session', sid)
  const response = await routes.lessonComplete.POST(
    new Request('https://family.test/api', { method: 'POST', headers }),
    {
      params: Promise.resolve({ lessonId: '55555555-5555-4555-8555-555555555555' }),
    },
  )
  expect(response.status).toBe(expected)
  expect(effects).toBe(expected === 200 ? 1 : 0)
})
