import { describe, expect, test } from 'bun:test'
import type { FamilyPlanOptionsView, PlanChangeView } from '@sistemazero/core/family-plan'
import {
  FAMILY_PLAN_READ_FAILED,
  INVALID_CODE_MESSAGE,
  isFamilyPlanOptionsView,
  SUPPORT_SESSION_MESSAGE,
} from '../src/lib/family-plans'
import { kidsMayUseBff } from '../src/lib/kids-bff-policy'
import type { SessionUser } from '../src/lib/types'
import {
  createFamilyPlanRoutes,
  type FamilyPlanRouteDeps,
  PLAN_CHANGE_IN_PROGRESS_MESSAGE,
} from '../src/routes/family-plans'
import { createFamilyPlanReads } from '../src/server/family-plans'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

/**
 * O BFF da tela Planos e do "Tenho um código" (Famílias e Escolas, lote 15; contrato
 * `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 4.5, 8.9, 9.3 e 11.3). O funil e o
 * payments são falsos: aqui se confere o que o BFF manda, o que ele aceita do navegador e o que ele
 * devolve.
 */

const accountId = '10000000-0000-4000-8000-000000000015'
const planSubscription = '90000000-0000-4000-8000-000000000001'
const extraRenewing = '90000000-0000-4000-8000-000000000002'
const extraCanceled = '90000000-0000-4000-8000-000000000003'
const changeId = 'a0000000-0000-4000-8000-000000000015'

const parent: SessionUser = {
  id: accountId,
  email: 'marina@example.test',
  firstName: 'Marina',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId: 'parent-session', authenticatedAt: 123 },
}

const summary = (slug: string, sku: string, priceCents: number, interval: number | null) => ({
  id: `${slug}-id`,
  slug,
  name: slug,
  productSku: sku,
  priceCents,
  pricingMode: interval === null ? ('one_time' as const) : ('subscription' as const),
  billingIntervalMonths: interval,
  accessDurationValue: interval === null ? 6 : null,
  accessDurationUnit: interval === null ? 'months' : null,
  paymentMethods: interval === null ? (['pix'] as 'pix'[]) : (['card'] as 'card'[]),
  guaranteeDays: 7,
})

const change: PlanChangeView = {
  id: changeId,
  status: 'scheduled',
  mode: 'scheduled',
  reason: 'downgrade',
  fromSku: 'comunidade-dos-criadores',
  fromOfferSlug: 'comunidade-dos-criadores-mensal',
  toSku: 'plano-familia-codigo',
  toOfferSlug: 'plano-familia-codigo-mensal',
  creditCents: 0,
  firstChargeCents: null,
  availableOn: '2026-12-29',
  oldCancel: 'confirmed',
  createdAt: '2026-11-29T12:00:00.000Z',
}

function options(over: Partial<FamilyPlanOptionsView> = {}): FamilyPlanOptionsView {
  return {
    current: {
      state: 'active',
      sku: 'comunidade-dos-criadores',
      offerId: 'comunidade-dos-criadores-mensal-id',
      offerSlug: 'comunidade-dos-criadores-mensal',
      paidUntil: '2026-12-29T15:00:00.000Z',
      billing: {
        kind: 'subscription',
        subscriptionId: planSubscription,
        renewing: true,
        amountCents: 9700,
        intervalMonths: 1,
        card: { brand: 'visa', last4: '4321' },
        paidPeriod: { startsAt: '2026-11-29T15:00:00.000Z', endsAt: '2026-12-29T15:00:00.000Z' },
        paidCycle: { paymentId: 'p-1', amountCents: 9700 },
        nextChargeOn: '2026-12-29',
        overdue: false,
        busy: false,
      },
    },
    eligibility: { codePlan: 'yes', institutions: [] },
    offers: {
      codeMonthly: summary('plano-familia-codigo-mensal', 'plano-familia-codigo', 6990, 1),
      codeSixMonths: summary('plano-familia-codigo-6-meses', 'plano-familia-codigo', 39900, null),
      communityMonthly: summary(
        'comunidade-dos-criadores-mensal',
        'comunidade-dos-criadores',
        9700,
        1,
      ),
      communityAnnual: null,
      extraProfile: summary('perfil-extra-mensal', 'perfil-extra', 3990, 1),
    },
    targets: [],
    openChange: change,
    extraProfiles: {
      active: 2,
      max: 3,
      nextSlot: 3,
      canBuy: true,
      reason: null,
      subscriptions: [
        { subscriptionId: extraRenewing, renewing: true, paidUntil: '2026-12-20T15:00:00.000Z' },
        { subscriptionId: extraCanceled, renewing: false, paidUntil: '2026-12-10T15:00:00.000Z' },
      ],
    },
    checkedAt: '2026-11-29T12:00:00.000Z',
    ...over,
  }
}

function reply<T>(body: unknown, status = 200): GatewayResponse<T> {
  return { body: body as T, status }
}
function post(path: string, body: unknown, crossSite = false) {
  return new Request(`https://kids.test${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'sec-fetch-site': crossSite ? 'cross-site' : 'same-origin',
    },
    body: JSON.stringify(body),
  })
}

function setup(audience: 'kids' | 'adult' = 'kids') {
  let user: SessionUser | null = parent
  const hmac: { path: string; body: unknown }[] = []
  const fetches: { path: string; method: string }[] = []
  const answers = {
    options: reply<unknown>(options()),
    change: reply<unknown>({ change }),
    deletes: new Map<string, GatewayResponse<unknown>>(),
  }
  const deps: FamilyPlanRouteDeps = {
    audience,
    session: { getSession: async () => user },
    auth: {
      getMe: async () =>
        reply({
          user: {
            id: accountId,
            email: parent.email,
            firstName: 'Marina',
            lastName: 'Lima',
            role: 'customer',
            status: 'active',
            phone: '11988887777',
          },
        }),
    },
    gateway: {
      async gatewayFetchHmac<T>(path: string, opts?: CallOpts) {
        hmac.push({ path, body: opts?.body })
        return (
          path.endsWith('/plan-options') ? answers.options : answers.change
        ) as GatewayResponse<T>
      },
      async gatewayFetch<T>(path: string, opts?: CallOpts) {
        fetches.push({ path, method: opts?.method ?? 'GET' })
        const id = path.split('/').pop() ?? ''
        return (answers.deletes.get(id) ?? reply({ id, status: 'CANCELED' })) as GatewayResponse<T>
      },
    },
  }
  return {
    routes: createFamilyPlanRoutes(deps),
    hmac,
    fetches,
    answers,
    setUser: (value: SessionUser | null) => {
      user = value
    },
  }
}

const account = {
  userId: accountId,
  email: 'marina@example.test',
  name: 'Marina Lima',
  phone: '11988887777',
  audience: 'kids',
}

describe('lote 15: a leitura dos planos', () => {
  test('o responsável lê o plan-options do funil com a própria conta', async () => {
    const q = setup()
    const response = await q.routes.familyPlanOptions.GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(options())
    expect(q.hmac).toEqual([{ path: '/funnel/internal/commerce/plan-options', body: { account } }])
  })
  test('a sessão de suporte lê, mas não muda nada', async () => {
    const q = setup()
    q.setUser({ ...parent, act: { sub: 'admin-1', mode: 'readonly' } })
    expect((await q.routes.familyPlanOptions.GET()).status).toBe(200)
    q.hmac.length = 0
    for (const response of [
      await q.routes.familyPlanChange.POST(
        post('/api/parents/planos/troca', { op: 'cancel', changeId }),
      ),
      await q.routes.familyPlanCancel.POST(
        post('/api/parents/planos/cancelar', { extraProfiles: true }),
      ),
    ]) {
      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({
        error: { code: 'SUPPORT_SESSION', message: SUPPORT_SESSION_MESSAGE },
      })
    }
    expect(q.hmac).toEqual([])
    expect(q.fetches).toEqual([])
  })
  test('a criança e o app adulto não chegam ao funil', async () => {
    const q = setup()
    q.setUser({
      ...parent,
      kids: { kind: 'student', sessionId: 'kid-session', deviceId: 'd-1', grantId: 'g-1' },
      activeProfile: { accountId, name: 'Theo' },
    })
    expect((await q.routes.familyPlanOptions.GET()).status).toBe(403)
    const adult = setup('adult')
    expect((await adult.routes.familyPlanOptions.GET()).status).toBe(404)
    expect(
      (await adult.routes.parentCodeSubmit.POST(post('/api/parents/codigo', { code: 'ABC-123' })))
        .status,
    ).toBe(404)
    expect([...q.hmac, ...adult.hmac]).toEqual([])
  })
  test('funil antigo (sem a ação) ou resposta fora da forma: "não conseguimos conferir"', async () => {
    const q = setup()
    q.answers.options = reply({ error: { code: 'NOT_FOUND' } }, 404)
    const old = await q.routes.familyPlanOptions.GET()
    expect(old.status).toBe(503)
    expect(await old.json()).toEqual({
      error: { code: 'SERVICE_UNAVAILABLE', message: FAMILY_PLAN_READ_FAILED },
    })
    q.answers.options = reply({ current: { state: 'active' } })
    expect((await q.routes.familyPlanOptions.GET()).status).toBe(502)
  })
  test('a guarda da forma aceita a view do core e recusa o que falta', () => {
    expect(isFamilyPlanOptionsView(options())).toBe(true)
    expect(isFamilyPlanOptionsView(options({ openChange: null }))).toBe(true)
    expect(isFamilyPlanOptionsView({ ...options(), targets: [{ offerSlug: 'x' }] })).toBe(false)
    expect(isFamilyPlanOptionsView({ ...options(), extraProfiles: null })).toBe(false)
  })
  test('lote 16: o plano liberado com a cortesia da instituição (manual com courtesy)', () => {
    const courtesy = options({
      current: {
        state: 'manual',
        sku: 'plano-familia-codigo',
        courtesy: { accessUntil: '2027-01-03T03:00:00.000Z' },
      },
    })
    expect(isFamilyPlanOptionsView(courtesy)).toBe(true)
    // O liberado pela equipe, sem cortesia, continua valendo.
    expect(
      isFamilyPlanOptionsView(
        options({ current: { state: 'manual', sku: 'comunidade-dos-criadores' } }),
      ),
    ).toBe(true)
    // Sem o SKU ou com a validade torta, a tela não confia.
    for (const current of [
      { state: 'manual' },
      { state: 'manual', sku: 'plano-familia-codigo', courtesy: {} },
      { state: 'manual', sku: 'plano-familia-codigo', courtesy: { accessUntil: 'amanhã' } },
      { state: 'manual', sku: 'plano-familia-codigo', courtesy: null },
    ])
      expect(isFamilyPlanOptionsView({ ...courtesy, current })).toBe(false)
  })
  test('a leitura do servidor (Server Component) usa o /auth/me somente leitura', async () => {
    const hmac: string[] = []
    let status = 200
    const reads = (audience: 'kids' | 'adult') =>
      createFamilyPlanReads({
        audience,
        session: { getSession: async () => parent },
        auth: {
          getMeReadonly: async () =>
            reply({
              user: {
                id: accountId,
                email: parent.email,
                firstName: 'Marina',
                lastName: 'Lima',
                role: 'customer',
                status: 'active',
              },
            }),
        },
        gateway: {
          async gatewayFetchHmac<T>(path: string) {
            hmac.push(path)
            return reply<T>(status === 200 ? options() : { error: { code: 'X' } }, status)
          },
        },
      })
    expect(await reads('kids').readFamilyPlanOptions()).toEqual({ kind: 'ok', value: options() })
    status = 404
    expect(await reads('kids').readFamilyPlanOptions()).toEqual({ kind: 'unavailable' })
    expect(await reads('adult').readFamilyPlanOptions()).toEqual({ kind: 'not-found' })
    expect(hmac).toEqual([
      '/funnel/internal/commerce/plan-options',
      '/funnel/internal/commerce/plan-options',
    ])
  })
})

describe('lote 15: o pedido guardado', () => {
  test('guardar repassa a escolha ao funil, com a conta, e devolve o pedido', async () => {
    const q = setup()
    const response = await q.routes.familyPlanChange.POST(
      post('/api/parents/planos/troca', {
        op: 'schedule',
        toOfferSlug: 'plano-familia-codigo-mensal',
      }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ change })
    expect(q.hmac).toEqual([
      {
        path: '/funnel/internal/commerce/plan-change',
        body: { account, data: { op: 'schedule', toOfferSlug: 'plano-familia-codigo-mensal' } },
      },
    ])
  })
  test('o erro conhecido do funil passa com o código, a frase e os detalhes', async () => {
    const q = setup()
    const open = {
      error: {
        code: 'PLAN_CHANGE_OPEN',
        message:
          'Você já tem uma troca guardada. Mude a escolha ou desista dela antes de pedir outra.',
        details: { changeId },
      },
    }
    q.answers.change = reply(open, 409)
    const response = await q.routes.familyPlanChange.POST(
      post('/api/parents/planos/troca', {
        op: 'schedule',
        toOfferSlug: 'plano-familia-codigo-mensal',
      }),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual(open)
    q.answers.change = reply({ error: { code: 'INTERNAL' } }, 500)
    expect(
      (
        await q.routes.familyPlanChange.POST(
          post('/api/parents/planos/troca', { op: 'cancel', changeId }),
        )
      ).status,
    ).toBe(503)
  })
  test('pedido fora da forma, ou de outro site, nem vai ao funil', async () => {
    const q = setup()
    for (const body of [
      { op: 'schedule' },
      { op: 'retarget', toOfferSlug: 'x' },
      { op: 'cancel', changeId: 'nao-e-uuid' },
      { op: 'cancel', changeId, subscriptionId: planSubscription },
    ])
      expect(
        (await q.routes.familyPlanChange.POST(post('/api/parents/planos/troca', body))).status,
      ).toBe(400)
    expect(
      (
        await q.routes.familyPlanChange.POST(
          post('/api/parents/planos/troca', { op: 'cancel', changeId }, true),
        )
      ).status,
    ).toBe(403)
    expect(q.hmac).toEqual([])
  })
})

describe('lote 15: cancelar o plano', () => {
  test('desiste do pedido guardado, cancela o plano e só o perfil extra que renova', async () => {
    const q = setup()
    const response = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', { extraProfiles: true }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      plan: 'canceled',
      extras: [{ subscriptionId: extraRenewing, result: 'canceled' }],
      change: 'canceled',
    })
    expect(q.hmac.map((c) => c.path)).toEqual([
      '/funnel/internal/commerce/plan-options',
      '/funnel/internal/commerce/plan-change',
    ])
    expect(q.hmac[1]?.body).toEqual({ account, data: { op: 'cancel', changeId } })
    expect(q.fetches).toEqual([
      { path: `/payments/my/subscriptions/${planSubscription}`, method: 'DELETE' },
      { path: `/payments/my/subscriptions/${extraRenewing}`, method: 'DELETE' },
    ])
  })
  test('sem marcar, os perfis extras continuam (regra adotada 34)', async () => {
    const q = setup()
    q.answers.options = reply(options({ openChange: null }))
    const response = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', { extraProfiles: false }),
    )
    expect(await response.json()).toEqual({ plan: 'canceled', extras: [], change: null })
    expect(q.fetches.map((f) => f.path)).toEqual([`/payments/my/subscriptions/${planSubscription}`])
  })
  test('falha parcial: cada assinatura diz o que aconteceu', async () => {
    const q = setup()
    q.answers.options = reply(options({ openChange: null }))
    q.answers.deletes.set(
      planSubscription,
      reply({ error: { code: 'SUBSCRIPTION_CANCELLATION_PENDING' } }, 409),
    )
    q.answers.deletes.set(extraRenewing, reply({ error: { code: 'X' } }, 500))
    const response = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', { extraProfiles: true }),
    )
    expect(await response.json()).toEqual({
      plan: 'pending',
      extras: [{ subscriptionId: extraRenewing, result: 'failed' }],
      change: null,
    })
  })
  test('desistir do pedido falhou: nada é cancelado', async () => {
    const q = setup()
    q.answers.change = reply({ error: { code: 'PAYMENTS_UNAVAILABLE' } }, 503)
    const response = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', { extraProfiles: true }),
    )
    expect(response.status).toBe(503)
    expect(q.fetches).toEqual([])
  })
  test('plano pago adiantado: nada a cancelar no plano; o id nunca vem do navegador', async () => {
    const q = setup()
    q.answers.options = reply(
      options({
        openChange: null,
        current: {
          state: 'active',
          sku: 'plano-familia-codigo',
          offerId: 'plano-familia-codigo-6-meses-id',
          offerSlug: 'plano-familia-codigo-6-meses',
          paidUntil: '2027-03-03T15:00:00.000Z',
          billing: { kind: 'one-time', purchasedAt: '2026-09-03T15:00:00.000Z' },
        },
      }),
    )
    const response = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', { extraProfiles: false }),
    )
    expect(await response.json()).toEqual({ plan: 'none', extras: [], change: null })
    expect(q.fetches).toEqual([])
    const forged = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', {
        extraProfiles: false,
        subscriptionId: planSubscription,
      }),
    )
    expect(forged.status).toBe(400)
  })
})

describe('lote 15: "Tenho um código"', () => {
  test('o código é normalizado e vira o endereço da inscrição', async () => {
    const q = setup()
    const response = await q.routes.parentCodeSubmit.POST(
      post('/api/parents/codigo', { code: '  girassol criar ' }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ next: '/pais/codigo/GIRASSOL-CRIAR' })
  })
  test('o que não é código volta com a frase da tela', async () => {
    const q = setup()
    for (const body of [{ code: 'a' }, { code: '' }, {}]) {
      const response = await q.routes.parentCodeSubmit.POST(post('/api/parents/codigo', body))
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: { code: 'INVALID_CODE', message: INVALID_CODE_MESSAGE },
      })
    }
  })
  test('as rotas novas são só do responsável na política do BFF', () => {
    const parentClaim = { kind: 'parent' as const, sessionId: 's', authenticatedAt: 1 }
    const studentClaim = { kind: 'student' as const, sessionId: 's', deviceId: 'd', grantId: 'g' }
    for (const path of [
      '/api/parents/planos',
      '/api/parents/planos/troca',
      '/api/parents/planos/cancelar',
      '/api/parents/codigo',
    ]) {
      expect(kidsMayUseBff(parentClaim, path, 'POST', accountId)).toBe(true)
      expect(kidsMayUseBff(studentClaim, path, 'GET', 'perfil-1')).toBe(false)
    }
  })
})

describe('lote 15: as recusas do funil passam com a frase e os detalhes', () => {
  test.each([
    [404, 'OFFER_UNAVAILABLE', 'Oferta não disponível.', undefined],
    [
      503,
      'CATALOG_UNAVAILABLE',
      'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.',
      undefined,
    ],
    [
      409,
      'PLAN_CHANGE_NOT_ALLOWED',
      'Esta troca é feita na hora, pelo pagamento na tela Planos.',
      { reason: 'upgrade', mode: 'now' },
    ],
    [
      409,
      'PLAN_CHANGE_NOT_ALLOWED',
      'A renovação abre em 1 de fevereiro.',
      { reason: 'not-yet', availableOn: '2027-02-01' },
    ],
    [
      409,
      'PLAN_CHANGE_BUSY',
      'Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos.',
      undefined,
    ],
  ] as const)('%i %s', async (status, code, message, details) => {
    const q = setup()
    const body = { error: { code, message, ...(details ? { details } : {}) } }
    q.answers.change = reply(body, status)
    const response = await q.routes.familyPlanChange.POST(
      post('/api/parents/planos/troca', { op: 'schedule', toOfferSlug: 'qualquer-oferta' }),
    )
    expect(response.status).toBe(status)
    expect(await response.json()).toEqual(body)
  })
})

describe('lote 15: guardar o pedido sem conseguir parar a renovação de hoje', () => {
  test('424 PLAN_CHANGE_CANCEL_FAILED passa com a frase e o changeId, não vira o erro genérico', async () => {
    const q = setup()
    const body = {
      error: {
        code: 'PLAN_CHANGE_CANCEL_FAILED',
        message:
          'Não conseguimos parar a renovação do plano atual agora. Nada mudou: tente de novo em instantes ou fale com o Atendimento.',
        details: { changeId },
      },
    }
    q.answers.change = reply(body, 424)
    const response = await q.routes.familyPlanChange.POST(
      post('/api/parents/planos/troca', {
        op: 'schedule',
        toOfferSlug: 'comunidade-dos-criadores-anual',
      }),
    )
    expect(response.status).toBe(424)
    expect(await response.json()).toEqual(body)
  })
  test('um 502 sem código conhecido continua sendo o "tente de novo" de sempre', async () => {
    const q = setup()
    q.answers.change = reply({ error: { code: 'UPSTREAM_ERROR', message: 'cru' } }, 502)
    const response = await q.routes.familyPlanChange.POST(
      post('/api/parents/planos/troca', { op: 'schedule', toOfferSlug: 'qualquer-oferta' }),
    )
    expect(response.status).toBe(502)
    const json = (await response.json()) as { error: { code: string } }
    expect(json.error.code).toBe('SERVICE_UNAVAILABLE')
  })
})

describe('lote 15: cancelar com uma troca em andamento', () => {
  test.each([
    'paying',
    'scheduling',
  ] as const)('troca %s: 409 PLAN_CHANGE_BUSY antes de cancelar qualquer coisa', async (status) => {
    const q = setup()
    q.answers.options = reply(options({ openChange: { ...change, status } }))
    const response = await q.routes.familyPlanCancel.POST(
      post('/api/parents/planos/cancelar', { extraProfiles: true }),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: { code: 'PLAN_CHANGE_BUSY', message: PLAN_CHANGE_IN_PROGRESS_MESSAGE },
    })
    // Só a leitura das opções: nada de desistir, nada de DELETE.
    expect(q.hmac.map((c) => c.path)).toEqual(['/funnel/internal/commerce/plan-options'])
    expect(q.fetches).toEqual([])
  })
})
