import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Indicadores de aprendizagem no BFF (melhoria do admin, Lote 13): as contas de teste do Payments
 * vão junto para o Members, sem a lista a leitura não sai, e a resposta passa pelo contrato.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
type Reply = { status: number; body: unknown }
let routes: Record<string, (query: Record<string, unknown>) => Reply> = {}
const calls: { path: string; query: Record<string, unknown> }[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: { query?: Record<string, unknown> } = {}) => {
    calls.push({ path, query: opts.query ?? {} })
    const route = routes[path]
    return route ? route(opts.query ?? {}) : { status: 404, body: { error: { code: 'X' } } }
  },
}))
afterAll(() => {
  mock.module('../src/server/gateway', () => originalGateway)
})

const { getLearningIndicators } = await import('../src/server/learning-indicators')

const TEST_ACCOUNT = '11111111-1111-4111-8111-111111111111'
const EMAIL_ACCOUNT = '33333333-3333-4333-8333-333333333333'
const window = {
  from: new Date('2026-11-04T03:00:00.000Z'),
  to: new Date('2026-12-04T03:00:00.000Z'),
}
const indicators = {
  window: { from: '2026-11-04T03:00:00.000Z', to: '2026-12-04T03:00:00.000Z' },
  scope: 'tudo',
  parentActivation: { newParents: 20, activated: 10, rate: 0.5 },
  weeklyUsage: [{ weekStart: '2026-11-30', activeChildren: 10, minutes: 100 }],
  journeyLevels: [],
  activitySteps: [],
  courseRatings: [],
  biggestDrops: [],
  questionsAsked: 0,
  questionTopics: [],
}
const exclusion = (accountUserId: string | null, email: string | null) => ({
  id: crypto.randomUUID(),
  accountUserId,
  email,
  reason: 'Conta da equipe',
  markedBy: { userId: crypto.randomUUID(), name: 'Helena' },
  markedAt: '2026-12-01T12:00:00.000Z',
})

beforeEach(() => {
  calls.length = 0
  routes = {
    '/payments/admin/metrics-exclusions': () => ({
      status: 200,
      body: {
        exclusions: [
          exclusion(TEST_ACCOUNT, null),
          exclusion(TEST_ACCOUNT, 'teste@exemplo.com'),
          exclusion(null, 'so-email@exemplo.com'),
        ],
      },
    }),
    '/members/admin/indicators/learning': () => ({ status: 200, body: indicators }),
    '/auth/admin/users': (query) => ({
      status: 200,
      body: {
        items:
          query.email === 'so-email@exemplo.com'
            ? [
                { id: 'outra', email: 'so-email@exemplo.com.br' },
                { id: EMAIL_ACCOUNT, email: 'So-Email@exemplo.com' },
              ]
            : [],
        total: 0,
      },
    }),
  }
})

describe('indicadores de aprendizagem no BFF', () => {
  test('a conta marcada por e-mail é resolvida por igualdade antes da paginação', async () => {
    routes['/payments/admin/metrics-exclusions'] = () => ({
      status: 200,
      body: { exclusions: [exclusion(null, 'ana@exemplo.com')] },
    })
    routes['/auth/admin/users'] = (query) => ({
      status: 200,
      body:
        query.email === 'ana@exemplo.com'
          ? { items: [{ id: EMAIL_ACCOUNT, email: 'ana@exemplo.com' }], total: 1 }
          : {
              items: Array.from({ length: 10 }, (_, index) => ({
                id: crypto.randomUUID(),
                email: `outra${index}-ana@exemplo.com`,
              })),
              total: 11,
            },
    })
    expect((await getLearningIndicators(window)).status).toBe(200)
    expect(
      calls.find((call) => call.path === '/members/admin/indicators/learning')?.query
        .excludeAccountIds,
    ).toBe(EMAIL_ACCOUNT)
    expect(calls.find((call) => call.path === '/auth/admin/users')?.query).toMatchObject({
      email: 'ana@exemplo.com',
    })
  })

  test('manda o período e as contas de teste, sem repetir; a marcada só pelo e-mail é procurada no Auth', async () => {
    const result = await getLearningIndicators(window)
    expect(result.status).toBe(200)
    expect(result.body).toEqual(indicators)
    const call = calls.find((item) => item.path === '/members/admin/indicators/learning')
    expect(call?.query).toEqual({
      from: '2026-11-04T03:00:00.000Z',
      to: '2026-12-04T03:00:00.000Z',
      excludeAccountIds: `${TEST_ACCOUNT},${EMAIL_ACCOUNT}`,
    })
  })

  test('e-mail de teste sem conta no Auth não trava; busca que falha não deixa a leitura sair', async () => {
    routes['/payments/admin/metrics-exclusions'] = () => ({
      status: 200,
      body: { exclusions: [exclusion(null, 'ninguem@exemplo.com')] },
    })
    expect((await getLearningIndicators(window)).status).toBe(200)
    routes['/auth/admin/users'] = () => ({ status: 500, body: { error: {} } })
    expect((await getLearningIndicators(window)).status).toBe(503)
  })

  test('mais contas de teste que o teto: recusa em vez de cortar a lista', async () => {
    routes['/payments/admin/metrics-exclusions'] = () => ({
      status: 200,
      body: {
        exclusions: Array.from({ length: 201 }, () => exclusion(crypto.randomUUID(), null)),
      },
    })
    expect((await getLearningIndicators(window)).status).toBe(503)
    expect(calls.some((item) => item.path === '/members/admin/indicators/learning')).toBe(false)
  })

  test('sem conta de teste, não manda a lista', async () => {
    routes['/payments/admin/metrics-exclusions'] = () => ({ status: 200, body: { exclusions: [] } })
    await getLearningIndicators(window)
    const call = calls.find((item) => item.path === '/members/admin/indicators/learning')
    expect(call?.query.excludeAccountIds).toBeUndefined()
  })

  test('sem a lista das contas de teste, a leitura não sai', async () => {
    routes['/payments/admin/metrics-exclusions'] = () => ({ status: 500, body: { error: {} } })
    const result = await getLearningIndicators(window)
    expect(result.status).toBe(503)
    expect(calls.some((item) => item.path === '/members/admin/indicators/learning')).toBe(false)
  })

  test('erro do Members passa adiante; resposta fora do contrato vira 502', async () => {
    routes['/members/admin/indicators/learning'] = () => ({
      status: 400,
      body: { error: { code: 'VALIDATION', message: 'O período não está certo.' } },
    })
    expect((await getLearningIndicators(window)).status).toBe(400)
    routes['/members/admin/indicators/learning'] = () => ({
      status: 200,
      body: { ...indicators, porPessoa: [] },
    })
    expect((await getLearningIndicators(window)).status).toBe(502)
  })
})
