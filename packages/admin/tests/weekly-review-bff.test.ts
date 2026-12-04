import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Revisão da semana no BFF (melhoria do admin, Lote 14): os sinais saem das leituras que já
 * existem (negócio, aprendizagem, Caixa, custo), a que falha ou vem pela metade fica `null` e
 * entra em `missing`, e fechar a semana manda os sinais lidos pelo próprio BFF.
 */
mock.module('server-only', () => ({}))
const originals = {
  gateway: { ...(await import('../src/server/gateway')) },
  business: { ...(await import('../src/server/business-metrics')) },
  learning: { ...(await import('../src/server/learning-indicators')) },
  caixa: { ...(await import('../src/server/caixa')) },
  members: { ...(await import('../src/server/members')) },
  team: { ...(await import('../src/server/team')) },
}

const WEEK = '2026-11-30'
const GROUP = '66666666-6666-4666-8666-666666666666'
type Reply = { status: number; body: unknown }
const calls: { path: string; method: string; body: unknown }[] = []
let gatewayReplies: Record<string, Reply> = {}
let businessReply: Reply
let learningReply: Reply
let caixaFails = false
let caixaPartial = false
let hoursFail = false
let hoursRecorded = true
let accountChecks = 0
const caixaRequests: { canReadProtected: boolean }[] = []

mock.module('../src/server/gateway', () => ({
  ...originals.gateway,
  gatewayFetch: async (path: string, opts: { method?: string; body?: unknown } = {}) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body })
    return gatewayReplies[`${opts.method ?? 'GET'} ${path}`] ?? { status: 404, body: {} }
  },
}))
mock.module('../src/server/business-metrics', () => ({
  ...originals.business,
  getBusinessReport: async () => businessReply,
}))
mock.module('../src/server/learning-indicators', () => ({
  ...originals.learning,
  testAccountIds: async () => {
    accountChecks += 1
    return { ids: [] }
  },
  getLearningIndicators: async () => learningReply,
}))
mock.module('../src/server/caixa', () => ({
  ...originals.caixa,
  loadCaixa: async (request: { canReadProtected: boolean }) => {
    caixaRequests.push(request)
    if (caixaFails) throw new Error('fora')
    return {
      items: [{ queue: 'recados', deadlineState: 'vencido' }],
      queues: [{ key: 'recados', label: 'Recados', count: 3, partial: caixaPartial }],
      total: 3,
      totalPartial: caixaPartial,
    }
  },
}))
mock.module('../src/server/members', () => ({
  ...originals.members,
  getAiUsageStats: async () => ({
    status: 200,
    body: {
      studioCosts: [
        {
          source: 'platform',
          privileged: false,
          confirmedMicroUsd: 20_000_000,
          uncertainMicroUsd: 0,
        },
      ],
    },
  }),
}))
mock.module('../src/server/team', () => ({
  ...originals.team,
  getTeamSettings: async () => ({
    status: 200,
    body: { usdBrlRateCents: 500, updatedBy: null, updatedAt: null },
  }),
  getTeamHours: async () =>
    hoursFail
      ? { status: 503, body: { error: {} } }
      : {
          status: 200,
          body: {
            weekStart: WEEK,
            weeks: [
              {
                weekStart: WEEK,
                hours: hoursRecorded ? 41.5 : 0,
                recorded: hoursRecorded,
                complete: hoursRecorded,
                planned: 56,
              },
            ],
            entries: [],
            mine: [],
            canLog: true,
            reinforcement: 'ok',
          },
        },
}))
afterAll(() => {
  mock.module('../src/server/gateway', () => originals.gateway)
  mock.module('../src/server/business-metrics', () => originals.business)
  mock.module('../src/server/learning-indicators', () => originals.learning)
  mock.module('../src/server/caixa', () => originals.caixa)
  mock.module('../src/server/members', () => originals.members)
  mock.module('../src/server/team', () => originals.team)
})

const { readWeekSignals, closeWeeklyReview, getWeeklySignalsPage, getWeeklyReview } = await import(
  '../src/server/weekly-review'
)

const stats = {
  window: { from: '2026-11-30T03:00:00.000Z', to: '2026-12-04T12:00:00.000Z' },
  excludedAccounts: 0,
  activeByPlan: [
    { offerId: 'o', intervalMonths: 1, families: 20, monthlyEquivalentCents: 594_000 },
  ],
  prepaid: [],
  cohorts: [],
  exits: { total: 1, byOrigin: [], byReason: [] },
  charges: { failed: 0, expired: 0, refunded: 0, openRecoveryCases: 2 },
  oneTimeToSubscription: [],
}
const learning = {
  window: { from: '2026-11-30T03:00:00.000Z', to: '2026-12-04T12:00:00.000Z' },
  scope: 'tudo',
  parentActivation: { newParents: 20, activated: 12, rate: 0.6 },
  weeklyUsage: [{ weekStart: WEEK, activeChildren: 12, minutes: 340 }],
  journeyLevels: [],
  activitySteps: [],
  courseRatings: [],
  biggestDrops: [],
  questionsAsked: 9,
  questionTopics: [
    {
      groupId: GROUP,
      subject: 'Por que repete',
      lessonTitle: 'O laço',
      courseTitle: 'Vilão',
      questions: 4,
    },
  ],
}
const review = (state: 'aberta' | 'fechada', signals: unknown = null, weekStart = WEEK) => ({
  weekStart,
  state,
  signals,
  closedBy: state === 'fechada' ? { userId: crypto.randomUUID(), name: 'Helena' } : null,
  closedAt: state === 'fechada' ? '2026-12-04T12:00:00.000Z' : null,
  agreements: [],
  carried: [],
  carriedTruncated: false,
  learnings: [],
})

beforeEach(() => {
  calls.length = 0
  caixaRequests.length = 0
  accountChecks = 0
  gatewayReplies = {}
  businessReply = { status: 200, body: { stats, offers: [], catalogPartial: false } }
  learningReply = { status: 200, body: learning }
  caixaFails = false
  caixaPartial = false
  hoursFail = false
  hoursRecorded = true
})

describe('Revisão da semana no BFF', () => {
  test('os sinais saem das leituras que já existem; as contas de teste são conferidas uma vez', async () => {
    const signals = await readWeekSignals(WEEK, new Date('2026-12-04T12:00:00Z'))
    expect(signals).toEqual({
      activeFamilies: 20,
      monthlyRevenueCents: 594_000,
      exits: 1,
      openRecoveryCases: 2,
      parentActivationRate: 0.6,
      childMinutes: 340,
      // O total de perguntas da semana, não a soma dos 10 assuntos maiores.
      questions: 9,
      waitingItems: 3,
      overdueItems: 1,
      // US$ 20 × R$ 5 = R$ 100 para 20 famílias.
      familyCostCents: 500,
      teamHours: 41.5,
      topics: [{ groupId: GROUP, subject: 'Por que repete', lessonTitle: 'O laço', questions: 4 }],
      missing: [],
    })
    expect(accountChecks).toBe(1)
    // As filas são lidas sempre sem os casos protegidos, seja quem for que fecha.
    expect(caixaRequests.map((request) => request.canReadProtected)).toEqual([false])
  })

  test('leitura que falha ou vem pela metade deixa o sinal sem número e entra em "missing"', async () => {
    businessReply = { status: 503, body: { error: {} } }
    caixaFails = true
    hoursFail = true
    const failed = await readWeekSignals(WEEK)
    expect(failed.activeFamilies).toBeNull()
    expect(failed.waitingItems).toBeNull()
    expect(failed.familyCostCents).toBeNull()
    expect(failed.teamHours).toBeNull()
    expect(failed.missing).toEqual(['negócio', 'filas', 'custo', 'horas'])
    hoursFail = false

    businessReply = { status: 200, body: { stats, offers: [], catalogPartial: true } }
    caixaFails = false
    caixaPartial = true
    const partial = await readWeekSignals(WEEK)
    expect(partial.activeFamilies).toBeNull()
    expect(partial.monthlyRevenueCents).toBeNull()
    expect(partial.exits).toBe(1)
    expect(partial.waitingItems).toBeNull()
    expect(partial.overdueItems).toBeNull()
    expect(partial.missing).toEqual(['negócio', 'filas', 'custo'])
    caixaPartial = false
    // Semana sem nenhum registro de horas não é "0 h": fica sem número.
    hoursRecorded = false
    businessReply = { status: 200, body: { stats, offers: [], catalogPartial: false } }
    caixaFails = false
    const unrecorded = await readWeekSignals(WEEK)
    expect(unrecorded.teamHours).toBeNull()
    expect(unrecorded.missing).toContain('horas')
  })

  test('fechar manda os sinais lidos pelo BFF; semana inválida nem chega ao gateway', async () => {
    gatewayReplies[`POST /helpdesk/team/weekly-reviews/${WEEK}/close`] = {
      status: 200,
      body: review('fechada', await readWeekSignals(WEEK)),
    }
    calls.length = 0
    const result = await closeWeeklyReview(WEEK)
    expect(result.status).toBe(200)
    const close = calls.find((call) => call.method === 'POST')
    expect((close?.body as { signals: { activeFamilies: number } }).signals.activeFamilies).toBe(20)
    calls.length = 0
    expect((await closeWeeklyReview('2026-12-01')).status).toBe(404)
    expect((await getWeeklyReview('nao-e-semana')).status).toBe(404)
    expect(calls).toEqual([])
  })

  test('semana aberta lê os sinais agora; a anterior fechada vem para a comparação', async () => {
    const previous = { ...(await readWeekSignals(WEEK)), activeFamilies: 18 }
    gatewayReplies[`GET /helpdesk/team/weekly-reviews/${WEEK}`] = {
      status: 200,
      body: review('aberta'),
    }
    gatewayReplies['GET /helpdesk/team/weekly-reviews/2026-11-23'] = {
      status: 200,
      body: review('fechada', previous, '2026-11-23'),
    }
    const page = await getWeeklySignalsPage(WEEK)
    expect(page.status).toBe(200)
    const body = page.body as {
      live: { activeFamilies: number }
      previous: { activeFamilies: number }
      previousClosed: boolean
    }
    expect(body.live.activeFamilies).toBe(20)
    expect(body.previous.activeFamilies).toBe(18)
    expect(body.previousClosed).toBe(true)
  })

  test('semana fechada não lê sinais de novo; a anterior aberta não compara', async () => {
    gatewayReplies[`GET /helpdesk/team/weekly-reviews/${WEEK}`] = {
      status: 200,
      body: review('fechada', await readWeekSignals(WEEK)),
    }
    gatewayReplies['GET /helpdesk/team/weekly-reviews/2026-11-23'] = {
      status: 200,
      body: review('aberta', null, '2026-11-23'),
    }
    caixaRequests.length = 0
    const page = await getWeeklySignalsPage(WEEK)
    expect(page.body).toEqual({ live: null, previous: null, previousClosed: false })
    expect(caixaRequests).toEqual([])
  })

  test('resposta do Helpdesk fora do contrato vira 502', async () => {
    gatewayReplies[`GET /helpdesk/team/weekly-reviews/${WEEK}`] = {
      status: 200,
      body: { ...review('aberta'), extra: true },
    }
    expect((await getWeeklyReview(WEEK)).status).toBe(502)
  })
})
