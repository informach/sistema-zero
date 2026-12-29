import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Leituras de negócio no BFF (melhoria do admin, Lote 12): as ofertas pagas à vista do plano da
 * família vão para o Payments, a resposta passa pelo contrato, e a conversão por origem leva os
 * e-mails das contas de teste.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const originalHmac = { ...(await import('../src/server/admin-hmac')) }
type Reply = { status: number; body: unknown }
let routes: Record<string, (query: Record<string, unknown>) => Reply> = {}
const calls: { path: string; query: Record<string, unknown> }[] = []
const signed: { path: string; body: unknown }[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: { query?: Record<string, unknown> } = {}) => {
    calls.push({ path, query: opts.query ?? {} })
    const route = routes[path]
    return route ? route(opts.query ?? {}) : { status: 404, body: { error: { code: 'X' } } }
  },
}))
mock.module('../src/server/admin-hmac', () => ({
  ...originalHmac,
  adminSignedFetch: async (path: string, opts: { body: unknown }) => {
    signed.push({ path, body: opts.body })
    return {
      status: 200,
      body: {
        window: { from: '2026-11-01T00:00:00.000Z', to: '2026-12-01T00:00:00.000Z' },
        available: true,
        summary: { sessions: 40, paid: 2 },
        campaigns: [{ source: 'instagram', campaign: 'natal', sessions: 40, paid: 2 }],
      },
    }
  },
}))
afterAll(() => {
  mock.module('../src/server/gateway', () => originalGateway)
  mock.module('../src/server/admin-hmac', () => originalHmac)
})

const { getBusinessReport, getCampaignConversion } = await import('../src/server/business-metrics')
const { businessWindow } = await import('../src/lib/business-window')

const stats = {
  window: { from: '2026-11-01T00:00:00.000Z', to: '2026-12-01T00:00:00.000Z' },
  excludedAccounts: 1,
  activeByPlan: [],
  prepaid: [],
  cohorts: [],
  exits: { total: 0, byOrigin: [], byReason: [] },
  charges: { failed: 0, expired: 0, refunded: 0, openRecoveryCases: 0 },
  oneTimeToSubscription: [],
}

beforeEach(() => {
  calls.length = 0
  signed.length = 0
  routes = {
    '/catalog/admin/products': () => ({
      status: 200,
      body: {
        items: [
          { id: 'p-plano', sku: 'plano-familia-codigo' },
          { id: 'p-curso', sku: 'curso-vilao' },
        ],
        total: 2,
      },
    }),
    '/catalog/admin/offers': () => ({
      status: 200,
      body: {
        items: [
          {
            id: 'o-mensal',
            name: 'Mensal',
            productId: 'p-plano',
            productName: 'Plano',
            billingIntervalMonths: 1,
          },
          {
            id: 'o-avista',
            name: '12 meses',
            productId: 'p-plano',
            productName: 'Plano',
            billingIntervalMonths: null,
          },
          {
            id: 'o-curso',
            name: 'Curso',
            productId: 'p-curso',
            productName: 'Curso',
            billingIntervalMonths: null,
          },
        ],
        total: 3,
      },
    }),
    '/payments/admin/stats/business': () => ({ status: 200, body: stats }),
    '/payments/admin/metrics-exclusions': () => ({
      status: 200,
      body: {
        exclusions: [
          {
            id: '11111111-1111-4111-8111-111111111111',
            accountUserId: null,
            email: 'teste@exemplo.com',
            reason: 'Equipe',
            markedBy: { userId: '22222222-2222-4222-8222-222222222222', name: 'Helena' },
            markedAt: '2026-12-01T12:00:00.000Z',
          },
        ],
      },
    }),
  }
})

describe('leitura de negócio no BFF', () => {
  test('só a oferta à vista do plano da família vai como pago à vista', async () => {
    const result = await getBusinessReport({
      from: new Date('2026-11-01T00:00:00.000Z'),
      to: new Date('2026-12-01T00:00:00.000Z'),
    })
    expect(result.status).toBe(200)
    expect((result.body as { catalogPartial: boolean }).catalogPartial).toBe(false)
    const call = calls.find((item) => item.path === '/payments/admin/stats/business')
    expect(call?.query.prepaidOfferIds).toBe('o-avista')
    expect((result.body as { offers: { id: string }[] }).offers.map((o) => o.id)).toEqual([
      'o-mensal',
      'o-avista',
      'o-curso',
    ])
  })

  test('resposta fora do contrato vira 502', async () => {
    routes['/payments/admin/stats/business'] = () => ({
      status: 200,
      body: { ...stats, segredo: true },
    })
    const result = await getBusinessReport({ from: new Date(), to: new Date() })
    expect(result.status).toBe(502)
  })

  test('a conversão por origem leva os e-mails das contas de teste', async () => {
    const result = await getCampaignConversion({
      from: new Date('2026-11-01T00:00:00.000Z'),
      to: new Date('2026-12-01T00:00:00.000Z'),
    })
    expect(result.status).toBe(200)
    expect(signed[0]?.path).toBe('/funnel/internal/campaign-conversion')
    expect((signed[0]?.body as { excludeEmails: string[] }).excludeEmails).toEqual([
      'teste@exemplo.com',
    ])
  })

  test('a marcada só pela conta vira o e-mail da conta; lista grande demais recusa', async () => {
    const ACCOUNT = '33333333-3333-4333-8333-333333333333'
    const mark = (accountUserId: string | null, email: string | null) => ({
      id: crypto.randomUUID(),
      accountUserId,
      email,
      reason: 'Equipe',
      markedBy: { userId: '22222222-2222-4222-8222-222222222222', name: 'Helena' },
      markedAt: '2026-12-01T12:00:00.000Z',
    })
    routes['/payments/admin/metrics-exclusions'] = () => ({
      status: 200,
      body: { exclusions: [mark(null, 'teste@exemplo.com'), mark(ACCOUNT, null)] },
    })
    routes['/auth/admin/users/batch'] = () => ({
      status: 200,
      body: { users: [{ id: ACCOUNT, email: 'Conta@Exemplo.com' }] },
    })
    expect((await getCampaignConversion({ from: new Date(), to: new Date() })).status).toBe(200)
    expect((signed.at(-1)?.body as { excludeEmails: string[] }).excludeEmails.sort()).toEqual([
      'conta@exemplo.com',
      'teste@exemplo.com',
    ])
    routes['/auth/admin/users/batch'] = () => ({ status: 500, body: { error: {} } })
    expect((await getCampaignConversion({ from: new Date(), to: new Date() })).status).toBe(503)
    routes['/payments/admin/metrics-exclusions'] = () => ({
      status: 200,
      body: {
        exclusions: Array.from({ length: 501 }, (_, index) => mark(null, `t${index}@exemplo.com`)),
      },
    })
    expect((await getCampaignConversion({ from: new Date(), to: new Date() })).status).toBe(503)
  })

  test('sem a lista das contas de teste, a conversão não sai', async () => {
    routes['/payments/admin/metrics-exclusions'] = () => ({
      status: 503,
      body: { error: { code: 'X' } },
    })
    const result = await getCampaignConversion({ from: new Date(), to: new Date() })
    expect(result.status).toBe(503)
    expect(signed).toEqual([])
  })

  test('sem o catálogo, a leitura sai marcada como parcial', async () => {
    routes['/catalog/admin/offers'] = () => ({ status: 503, body: { error: { code: 'X' } } })
    const result = await getBusinessReport({ from: new Date(), to: new Date() })
    expect(result.status).toBe(200)
    expect((result.body as { catalogPartial: boolean }).catalogPartial).toBe(true)
    const call = calls.find((item) => item.path === '/payments/admin/stats/business')
    expect(call?.query.prepaidOfferIds).toBeUndefined()
  })

  test('o período da URL respeita o teto e o padrão de 30 dias', () => {
    const now = new Date('2026-12-04T12:00:00.000Z')
    const padrao = businessWindow(new URLSearchParams(), now, 92)
    expect(padrao.to).toEqual(now)
    expect(now.getTime() - padrao.from.getTime()).toBe(30 * 86_400_000)
    const longo = businessWindow(
      new URLSearchParams({ de: '2025-01-01', ate: '2026-12-01' }),
      now,
      92,
    )
    expect(longo.to.getTime() - longo.from.getTime()).toBe(92 * 86_400_000)
  })
})
