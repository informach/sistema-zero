import { afterAll, beforeEach, expect, mock, test } from 'bun:test'

/** Histórico de aulas no Admin (P1-02): o BFF confere o comando pelo Core antes do Gateway. */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const calls: { path: string; method: string; body: unknown; timeoutMs?: number }[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; timeoutMs?: number } = {},
  ) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body, timeoutMs: opts.timeoutMs })
    return { status: 200, body: { ok: true } }
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const coverage = await import('../src/app/api/learning-history/cobertura/route')
const plans = await import('../src/app/api/learning-history/plans/route')
const plan = await import('../src/app/api/learning-history/plans/[planId]/route')
const preview = await import('../src/app/api/learning-history/plans/[planId]/preview/route')
const decisions = await import('../src/app/api/learning-history/decisions/route')

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const sha = 'a'.repeat(64)
const post = (body: unknown) =>
  new Request('http://admin.test/x', { method: 'POST', body: JSON.stringify(body) })
const params = (planId: string) => ({ params: Promise.resolve({ planId }) })
const item = {
  id: ID,
  planId: ID,
  subjectId: '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a',
  expectedPlanHash: sha,
  expectedSourceHash: sha,
  expectedIdentityHash: sha,
  replaces: null,
  reason: 'Conferido com o histórico da família.',
  confirmLearnerHistory: false,
  decision: { state: 'needs_review' },
}

beforeEach(() => {
  calls.length = 0
})

test('leituras e comandos válidos seguem ao Gateway sem cache', async () => {
  for (const response of [
    await coverage.GET(),
    await plans.POST(post({ id: ID, after: null, limit: 50, reason: 'Primeira coorte' })),
    await plan.GET(new Request('http://admin.test/x'), params(ID)),
    await preview.GET(new Request('http://admin.test/x'), params(ID)),
    await decisions.POST(post({ items: [item] })),
  ]) {
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(calls.map((row) => `${row.method} ${row.path}`)).toEqual([
    'GET /members/admin/learning-history/coverage',
    'POST /members/admin/learning-history/plans',
    `GET /members/admin/learning-history/plans/${ID}`,
    `GET /members/admin/learning-history/plans/${ID}/preview`,
    'POST /members/admin/learning-history/decisions',
  ])
  expect(calls[4]?.timeoutMs).toBe(120_000)
})

test('campo a mais, motivo curto, autoridade no corpo e id inválido param no BFF', async () => {
  const refused = [
    await plans.POST(post({ id: ID, after: null, limit: 50, reason: 'Primeira', extra: 1 })),
    await plans.POST(post({ id: ID, after: null, limit: 500, reason: 'Primeira coorte' })),
    await decisions.POST(post({ items: [{ ...item, reason: 'curto' }] })),
    await decisions.POST(post({ items: [{ ...item, operator: { state: 'resolved' } }] })),
    await decisions.POST(post({ items: [], actor: { userId: ID } })),
  ]
  for (const response of refused) {
    expect(response.status).toBe(400)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  const missing = await plan.GET(new Request('http://admin.test/x'), params('nao-uuid'))
  expect(missing.status).toBe(404)
  expect(calls.length).toBe(0)
})
