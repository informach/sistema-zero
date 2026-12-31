import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
let acting = false,
  paid = false,
  pending = false,
  linked = false,
  completed = 0,
  started = false
let audience = 'just_me',
  slug = 'transformando-o-vilao-em-aliado'
let requests = 0
const calls: string[] = []
const ok = (body: unknown) => ({ body, status: 200 })
mock.module('@/server/session', () => ({
  getSession: async () => ({ id: 'adult', act: acting, regularSessionId: 'session' }),
}))
mock.module('@/server/parent-gate', () => ({ requireParentGateAccountOnly: (fn: unknown) => fn }))
mock.module('@/server/public-identity', () => ({
  readPublicIdentityReadonly: async () => ({ welcomeAudience: audience }),
}))
mock.module('@/server/members', () => ({
  listMyCourses: async () => ok({ viewMode: 'study', courses: [] }),
  listParentCourses: async () =>
    ok({
      viewMode: 'study',
      courses: slug
        ? [{ courseSlug: slug, accessReason: 'direct-purchase', progress: { completedLessons: 1 } }]
        : [],
    }),
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      getMyCourseReadonly: async () =>
        ok({
          viewMode: 'study',
          progress: { lastCompletedAt: '2026-12-01' },
          modules: [
            { lessons: Array.from({ length: 7 }, (_, i) => ({ completed: i + 1 === completed })) },
          ],
        }),
    },
    gateway: {
      gatewayFetch: async (path: string, options: { body?: { action: string } }) => {
        if (path === '/auth/families') return ok({ families: [], nextCursor: null })
        requests++
        if (options.body) {
          calls.push(options.body.action)
          if (options.body.action === 'activate') started = true
        }
        return ok(
          started
            ? { state: 'active', endsAt: new Date(Date.now() + 3600000).toISOString() }
            : { state: 'available', prepare: !linked, invite: true },
        )
      },
    },
    payments: {
      listFamilySubscriptions: async () =>
        ok({ callerCanManageBilling: true, items: paid ? [{}] : [] }),
      listMyPayments: async () => ok({ items: pending ? [{ status: 'PENDING' }] : [] }),
    },
    familyPlans: { readFamilyPlan: async () => ({ state: 'none' }) },
  },
}))
const { GET, POST } = await import('../../src/app/api/familia/experimentar/route')
async function check(action?: string, query = 'inicio=1') {
  const req = new Request(`https://test.invalid/api/familia/experimentar?${query}`, {
    method: action ? 'POST' : 'GET',
    headers: {
      origin: 'https://test.invalid',
      'content-type': 'application/json',
      'x-sz-viewer': 'adult',
      'sec-fetch-site': 'same-origin',
    },
    body: action ? JSON.stringify({ action }) : undefined,
  })
  const result = await (action ? POST : GET)(req, undefined)
  expect(result.status).toBe(200)
  return result.json()
}
test('marcos exatos, consulta voluntária e pausa comercial', async () => {
  expect(await check()).toMatchObject({ marco: false, prepare: true, publico: 'just_me' })
  expect(await check('show')).toMatchObject({ state: 'hidden' })
  completed = 7
  expect(await check('show')).toMatchObject({ marco: true, ideia: 'chave' })
  audience = 'child_later'
  slug = 'como-ajudar-seu-filho-autista-nas-frustracoes'
  expect(await check()).toMatchObject({ marco: false })
  completed = 3
  expect(await check('show')).toMatchObject({
    marco: true,
    ideia: 'rotina',
    publico: 'child_later',
  })
  expect(await check('activate')).toMatchObject({ state: 'hidden' })
  slug = 'arquivado'
  expect(await check()).toMatchObject({ state: 'hidden' })
  slug = ''
  expect(await check(undefined, 'kids=1')).toMatchObject({
    prepare: true,
    publico: 'me_and_child_now',
  })
  audience = 'me_and_child_now'
  linked = true
  acting = true
  expect(await check('activate')).toMatchObject({ state: 'hidden' })
  acting = false
  paid = true
  expect(await check('activate')).toMatchObject({ state: 'hidden' })
  paid = false
  pending = true
  expect(await check('activate')).toMatchObject({ state: 'hidden' })
  expect(calls).toEqual(['show', 'show'])
  pending = false
  expect(await check('activate')).toMatchObject({ state: 'active' })
  pending = true
  expect(await check('remind')).toMatchObject({ state: 'active' })
  expect(calls).toEqual(['show', 'show', 'activate'])
  pending = false
  expect(await check('remind')).toMatchObject({ state: 'active' })
  expect(calls.at(-1)).toBe('remind')
})

test('preferências conferem a sessão e fazem só uma ida ao Members por ação', async () => {
  const before = requests
  acting = true
  expect(await check('mute')).toMatchObject({ state: 'hidden' })
  expect(requests).toBe(before)
  acting = false
  for (const action of ['mute', 'resume', 'dismiss']) {
    const count = requests
    await check(action)
    expect(calls.at(-1)).toBe(action)
    expect(requests - count).toBe(1)
  }
})

test('uma aba da sessão anterior não consulta mais os sete dias', async () => {
  const before = requests
  const req = new Request('https://test.invalid/api/familia/experimentar?status=1', {
    headers: { 'x-sz-session': 'anterior' },
  })
  const res = await GET(req, undefined)
  expect(res.status).toBe(409)
  expect(await res.json()).toEqual({ error: { code: 'SESSION_CHANGED' } })
  expect(requests).toBe(before)
})
