import { afterAll, beforeEach, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) },
  originalSession = { ...(await import('../src/server/session')) },
  originalLearning = { ...(await import('../src/server/learning-indicators')) }
let role: string | null = 'staff',
  excludeError = false,
  badReply = false,
  reads = 0
const calls: { path: string; query: Record<string, unknown> }[] = []
mock.module('../src/server/session', () => ({
  ...originalSession,
  getSession: async () => (role ? { role } : null),
}))
mock.module('../src/server/learning-indicators', () => ({
  ...originalLearning,
  testAccountIds: async () => {
    reads++
    return excludeError
      ? { error: 'Lista indisponível' }
      : { ids: ['11111111-1111-4111-8111-111111111111'] }
  },
}))
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: { query?: Record<string, unknown> } = {}) => {
    calls.push({ path, query: opts.query ?? {} })
    return {
      status: 200,
      body: badReply
        ? { people: [{ name: 'privado' }] }
        : path.endsWith('/contents')
          ? { items: [], hasMore: false }
          : {
              version: 1,
              scope: role === 'professor' ? 'courses' : 'platform',
              generatedAt: '2026-12-11T15:00:00Z',
              window: { from: '2026-12-01', to: '2026-12-11', timeZone: 'America/Sao_Paulo' },
              groups: [],
              stock: null,
              coverage: {
                testExclusions: role === 'professor' ? 'unavailable' : 'applied',
                notes: [],
              },
            },
    }
  },
}))
const { pedagogicalIndicatorsRequest } = await import('../src/server/pedagogical-indicators')
afterAll(() => {
  mock.module('../src/server/gateway', () => originalGateway)
  mock.module('../src/server/session', () => originalSession)
  mock.module('../src/server/learning-indicators', () => originalLearning)
})
beforeEach(() => {
  role = 'staff'
  excludeError = false
  badReply = false
  reads = 0
  calls.length = 0
})
const request = (query = 'from=2026-12-01&to=2026-12-11') =>
  new Request(`https://admin.test/api/admin/indicators/pedagogical?${query}`)
test('a sessão e a forma dos filtros são verificadas antes da leitura', async () => {
  role = null
  expect((await pedagogicalIndicatorsRequest(request())).status).toBe(401)
  role = 'customer'
  expect((await pedagogicalIndicatorsRequest(request())).status).toBe(403)
  role = 'staff'
  expect(
    (await pedagogicalIndicatorsRequest(request('from=2026-02-30&to=2026-12-11'))).status,
  ).toBe(400)
  expect(
    (await pedagogicalIndicatorsRequest(request('from=2026-12-01&from=2026-12-02&to=2026-12-11')))
      .status,
  ).toBe(400)
  expect(
    (
      await pedagogicalIndicatorsRequest(
        request(
          'from=2026-12-01&to=2026-12-11&excludeAccountIds=11111111-1111-4111-8111-111111111111',
        ),
      )
    ).status,
  ).toBe(400)
  expect(calls).toHaveLength(0)
})
test('a equipe recebe exclusões verificadas; sem elas, o BFF não publica números', async () => {
  const result = await pedagogicalIndicatorsRequest(request())
  expect(result.status).toBe(200)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(calls[0]?.query.excludeAccountIds).toBe('11111111-1111-4111-8111-111111111111')
  calls.length = 0
  excludeError = true
  expect((await pedagogicalIndicatorsRequest(request())).status).toBe(503)
  expect(calls).toHaveLength(0)
})
test('professor não recebe nem escolhe lista de contas; catálogo não consulta pagamentos', async () => {
  role = 'professor'
  expect((await pedagogicalIndicatorsRequest(request())).status).toBe(200)
  expect(reads).toBe(0)
  expect(calls[0]?.query.excludeAccountIds).toBeUndefined()
  expect((await pedagogicalIndicatorsRequest(request('q=farol'), true)).status).toBe(200)
  expect(reads).toBe(0)
  expect(calls.at(-1)?.path.endsWith('/contents')).toBe(true)
})
test('resposta individual ou fora do contrato não é repassada', async () => {
  badReply = true
  const r = await pedagogicalIndicatorsRequest(request())
  expect(r.status).toBe(502)
  expect(JSON.stringify(await r.json())).not.toContain('privado')
})
