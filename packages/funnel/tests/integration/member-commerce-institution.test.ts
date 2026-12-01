import { beforeEach, describe, expect, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { clearOfferCache } from '../../src/server/catalog'
import {
  makeConfirmInstitutionEnrollments,
  readFamilyPlan,
} from '../../src/server/institution-enrollment'
import { handleMemberCommerce, type MemberCommerceDeps } from '../../src/server/member-commerce'
import { makeGrantMembers } from '../../src/server/members-grant'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { fakeAcceptedDeliveryPort } from '../fakes/accepted-delivery-port'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakeMemberCommerceStore } from '../fakes/fake-member-commerce-store'

// Lote 14 (Famílias e Escolas): a inscrição pelo código no mini checkout. Contrato em
// `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seções 3.2, 5 e 10.

const accountId = '10000000-0000-4000-8000-000000000001'
const E1 = '40000000-0000-4000-8000-0000000000e1'
const E2 = '40000000-0000-4000-8000-0000000000e2'
const TOKEN = 'internal-secret'

const base: CommerceCatalogOffer = {
  id: '20000000-0000-4000-8000-000000000001',
  slug: 'curso-qa',
  name: 'Curso de teste',
  status: 'active',
  isAvailable: true,
  priceCents: 3700,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  installmentsMax: 1,
  accessMode: 'fixed',
  accessDurationValue: 7,
  accessDurationUnit: 'days',
  product: {
    id: '30000000-0000-4000-8000-000000000001',
    audience: 'kids',
    sku: 'CURSO',
    name: 'Curso',
    status: 'active',
  },
  content: null,
  includes: [],
}
const codeProduct = {
  ...base.product,
  id: '30000000-0000-4000-8000-000000000013',
  sku: 'plano-familia-codigo',
  kind: 'bundle' as const,
}
const monthly: CommerceCatalogOffer = {
  ...base,
  id: '20000000-0000-4000-8000-000000000015',
  slug: 'plano-familia-codigo-mensal',
  name: 'Plano da família pelo código · Assinatura mensal',
  priceCents: 6990,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: codeProduct,
  content: {
    paymentMethods: ['card'],
    maxProfiles: 2,
    altOffer: { slug: 'plano-familia-codigo-6-meses', label: '6 meses no Pix' },
  },
}
const sixMonths: CommerceCatalogOffer = {
  ...base,
  id: '20000000-0000-4000-8000-000000000013',
  slug: 'plano-familia-codigo-6-meses',
  name: 'Plano da família pelo código · 6 meses',
  priceCents: 39900,
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  product: codeProduct,
  content: {
    paymentMethods: ['pix'],
    maxProfiles: 2,
    altOffer: { slug: 'plano-familia-codigo-mensal', label: 'Prefiro o mensal no cartão' },
  },
}
const community: CommerceCatalogOffer = {
  ...base,
  id: '20000000-0000-4000-8000-000000000014',
  slug: 'comunidade-dos-criadores-mensal',
  name: 'Comunidade dos Criadores',
  priceCents: 9700,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: {
    ...base.product,
    id: '30000000-0000-4000-8000-000000000014',
    sku: 'comunidade-dos-criadores',
    kind: 'bundle',
  },
  content: { maxProfiles: 2 },
}

const ADDRESS = {
  street: 'Rua das Flores',
  number: '100',
  neighborhood: 'Centro',
  zipcode: '01001000',
  city: 'São Paulo',
  state: 'SP',
}
const contactData = { cpf: '52998224725', telefone: '11988887777' }
const pixData = { method: 'pix', acceptedTerms: true, termsVersion: 'qa', contact: contactData }
const cardData = {
  method: 'card',
  acceptedTerms: true,
  termsVersion: 'qa',
  token: 'token',
  brand: 'visa',
  last4: '1111',
  contact: contactData,
  birth: '1990-05-10',
  address: ADDRESS,
}

type Origin = Record<string, unknown>
const enrollment = (enrollmentId = E1): Origin => ({
  kind: 'institution-enrollment',
  enrollmentId,
})
const account = { userId: accountId, email: 'ana@example.com', name: 'Ana Souza', audience: 'kids' }

function request(body: unknown) {
  return new Request('http://funnel/api/internal/commerce/x', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-internal-token': TOKEN },
    body: JSON.stringify(body),
  })
}

function setup() {
  const state = createFakeRepo()
  const gw = createFakeGateway()
  const byRef = new Map<string, CommerceCatalogOffer>(
    [base, monthly, sixMonths, community].flatMap((o) => [
      [o.slug, o],
      [o.id, o],
    ]),
  )
  gw.gateway.getOffer = async (ref) =>
    byRef.has(ref) ? { status: 200, body: byRef.get(ref) } : { status: 404, body: null }
  gw.setOfferConfig(sixMonths.slug, {
    priceCents: 39900,
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    productSku: 'plano-familia-codigo',
  })
  gw.setOfferConfig(monthly.slug, {
    priceCents: 6990,
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    productSku: 'plano-familia-codigo',
  })
  const { store, checkouts } = createFakeMemberCommerceStore(state)
  const logs: Array<{ event: string; meta?: Record<string, unknown> }> = []
  const log = (event: string, meta?: Record<string, unknown>) => logs.push({ event, meta })
  // A ordem que o contrato exige: grant → confirm → membersGrantedAt.
  const order: string[] = []
  const grant = gw.gateway.grantMembersAccess
  gw.gateway.grantMembersAccess = async (input) => {
    order.push('grant')
    return grant(input)
  }
  const confirm = gw.gateway.confirmInstitutionEnrollment
  gw.gateway.confirmInstitutionEnrollment = async (input) => {
    order.push('confirm')
    return confirm(input)
  }
  const setGranted = state.repo.setMembersGranted
  state.repo.setMembersGranted = async (id, at) => {
    order.push('granted')
    return setGranted(id, at)
  }
  const grantMembers = makeGrantMembers({
    gateway: gw.gateway,
    resolveOffer: () => null,
    repo: state.repo,
    log,
    afterGrant: makeConfirmInstitutionEnrollments({
      gateway: gw.gateway,
      store,
      repo: state.repo,
      log,
    }),
  })
  const deps: MemberCommerceDeps = {
    internalToken: TOKEN,
    repo: state.repo,
    gateway: gw.gateway,
    store,
    checkout: { log, grantMembers },
    funnelUrl: 'https://funnel.example.com',
    termsForOffer: () => ({ url: 'https://funnel.example.com/termos', version: 'qa' }),
  }
  deps.checkout.deliverAcceptedPurchase = fakeAcceptedDeliveryPort(() => ({
    repo: state.repo,
    ...deps.checkout,
  }))
  const call = async (action: string, body: Record<string, unknown>) =>
    handleMemberCommerce(request({ account, ...body }), action, deps)
  return { state, gw, store, checkouts, deps, logs, order, grantMembers, call }
}

type Ctx = ReturnType<typeof setup>
async function inspect(ctx: Ctx, offer: CommerceCatalogOffer, origin: Origin = enrollment()) {
  return ctx.call('inspect', { origin, offerRef: offer.slug })
}
async function payPix(ctx: Ctx, origin: Origin = enrollment(), offer = sixMonths) {
  const opened = (await (await inspect(ctx, offer, origin)).json()) as { checkoutId: string }
  const paid = await ctx.call('pay', {
    origin,
    offerRef: offer.slug,
    checkoutId: opened.checkoutId,
    data: pixData,
  })
  return { checkoutId: opened.checkoutId, paid }
}
async function errorOf(response: Response): Promise<string> {
  return ((await response.json()) as { error: { code: string } }).error.code
}

describe('lote 14: o plano pelo código no mini checkout', () => {
  beforeEach(() => clearOfferCache())

  test('Pix: inspect confere a inscrição; 6 meses no Pix; o status confirma na ordem grant → confirm → membersGrantedAt', async () => {
    const ctx = setup()
    const opened = await inspect(ctx, sixMonths)
    expect(opened.status).toBe(200)
    expect(ctx.gw.calls.institutionChecks).toEqual([{ enrollmentId: E1, accountId }])
    const { checkoutId, paid } = await payPix(ctx)
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.create).toHaveLength(1)
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(0)
    // Duas aberturas e o pagamento: uma conferência cada.
    expect(ctx.gw.calls.institutionChecks).toHaveLength(3)
    ctx.gw.setStatus('PAID')
    const status = await ctx.call('status', { origin: enrollment(), checkoutId })
    expect(((await status.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    expect(ctx.order).toEqual(['grant', 'confirm', 'granted'])
    const lead = [...ctx.state.leads.values()].find((l) => l.paymentId)
    expect(ctx.gw.calls.institutionConfirms[0]?.input).toEqual({
      enrollmentId: E1,
      accountId,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-6-meses',
      leadId: lead?.id ?? '',
    })
    // O `status` (o dinheiro já em curso) não passa pelas guardas: nenhuma conferência a mais.
    expect(ctx.gw.calls.institutionChecks).toHaveLength(3)
  })

  test('cartão: a assinatura mensal concede e confirma na hora, pelo executeCheckoutPlan', async () => {
    const ctx = setup()
    const opened = (await (await inspect(ctx, monthly)).json()) as { checkoutId: string }
    const paid = await ctx.call('pay', {
      origin: enrollment(),
      offerRef: monthly.slug,
      checkoutId: opened.checkoutId,
      data: cardData,
    })
    expect(paid.status).toBe(200)
    expect(((await paid.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    expect(ctx.gw.calls.createSubscription).toHaveLength(1)
    expect(ctx.order).toEqual(['grant', 'confirm', 'granted'])
    expect(ctx.gw.calls.institutionConfirms[0]?.input).toMatchObject({
      enrollmentId: E1,
      planSource: 'pagamento',
      offerSlug: 'plano-familia-codigo-mensal',
    })
  })

  test('confirm com 502: o acesso fica sem a marca; o status seguinte repete grant e confirmação, sem cobrar de novo', async () => {
    const ctx = setup()
    const { checkoutId } = await payPix(ctx)
    ctx.gw.setStatus('PAID')
    ctx.gw.setInstitutionConfirmResult({
      status: 502,
      body: { error: { code: 'UPSTREAM_ERROR', message: 'auth fora' } },
    })
    const first = await ctx.call('status', { origin: enrollment(), checkoutId })
    expect(((await first.json()) as { accessGranted: boolean }).accessGranted).toBe(false)
    expect([...ctx.state.leads.values()].some((l) => l.membersGrantedAt)).toBe(false)
    expect(ctx.logs.some((l) => l.event === 'funnel.institution_enrollment.confirm_retry')).toBe(
      true,
    )
    ctx.gw.setInstitutionConfirmResult(null)
    const second = await ctx.call('status', { origin: enrollment(), checkoutId })
    expect(((await second.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    expect(ctx.gw.calls.grant).toHaveLength(2)
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(2)
    expect(ctx.gw.calls.create).toHaveLength(1)
  })

  test('acerto 1: confirm com 400 é definitivo; registra, grava a marca e não tenta de novo', async () => {
    const ctx = setup()
    const { checkoutId } = await payPix(ctx)
    ctx.gw.setStatus('PAID')
    ctx.gw.setInstitutionConfirmResult({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR', message: 'Pedido inválido.' } },
    })
    const status = await ctx.call('status', { origin: enrollment(), checkoutId })
    expect(((await status.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    const rejected = ctx.logs.find(
      (l) => l.event === 'funnel.institution_enrollment.confirm_rejected',
    )
    expect(rejected?.meta).toMatchObject({
      enrollmentId: E1,
      status: 400,
      code: 'VALIDATION_ERROR',
    })
    expect(JSON.stringify(rejected?.meta)).not.toContain('ana@example.com')
    // Uma consulta a mais não repete nada: o grant é one-shot.
    await ctx.call('status', { origin: enrollment(), checkoutId })
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(1)
    expect(ctx.gw.calls.grant).toHaveLength(1)
  })

  test('webhook: 502 na confirmação provoca a reentrega; a reentrega confirma', async () => {
    const ctx = setup()
    await payPix(ctx)
    ctx.gw.setInstitutionConfirmResult({ status: 503, body: null })
    const webhook = (deliveryId: string) =>
      handlePaymentWebhook(
        new Request('http://localhost/api/webhooks/payments', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': TOKEN,
            'x-delivery-id': deliveryId,
            'x-event-type': 'payment.paid',
          },
          body: JSON.stringify({
            id: deliveryId,
            event: 'payment.paid',
            data: { paymentId: 'pay-1', paidAt: '2026-11-29T14:00:00.000Z' },
          }),
        }),
        {
          repo: ctx.state.repo,
          internalToken: TOKEN,
          fulfill: async () => {},
          grantMembers: ctx.grantMembers,
        },
      )
    const failed = await webhook('d1')
    expect(failed.status).toBe(502)
    expect([...ctx.state.leads.values()].some((l) => l.membersGrantedAt)).toBe(false)
    ctx.gw.setInstitutionConfirmResult(null)
    const ok = await webhook('d1')
    expect(ok.status).toBe(200)
    expect([...ctx.state.leads.values()].some((l) => l.membersGrantedAt)).toBe(true)
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(2)
  })

  test('duas inscrições no mesmo checkout: um pagamento confirma as duas', async () => {
    const ctx = setup()
    await inspect(ctx, sixMonths, enrollment(E1))
    const { checkoutId } = await payPix(ctx, enrollment(E2))
    expect(ctx.checkouts.size).toBe(1)
    ctx.gw.setStatus('PAID')
    await ctx.call('status', { origin: enrollment(E2), checkoutId })
    expect(ctx.gw.calls.institutionConfirms.map((c) => c.input.enrollmentId).sort()).toEqual([
      E1,
      E2,
    ])
  })

  test('não regressão: a compra sem chave de inscrição não chama o institutions', async () => {
    const ctx = setup()
    const origin = { kind: 'promotion', offerRef: base.slug }
    const opened = (await (await inspect(ctx, base, origin)).json()) as { checkoutId: string }
    await ctx.call('pay', {
      origin,
      offerRef: base.slug,
      checkoutId: opened.checkoutId,
      data: pixData,
    })
    ctx.gw.setStatus('PAID')
    const status = await ctx.call('status', { origin, checkoutId: opened.checkoutId })
    expect(((await status.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    expect(ctx.gw.calls.institutionChecks).toHaveLength(0)
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(0)
    expect(ctx.order).toEqual(['grant', 'granted'])
  })
})

describe('lote 14: as guardas antes da trava', () => {
  beforeEach(() => clearOfferCache())

  test('o plano pelo código por qualquer outra origem dá 403, sem conferir nem cobrar', async () => {
    const ctx = setup()
    const origins: Origin[] = [
      { kind: 'community' },
      { kind: 'promotion', offerRef: monthly.slug },
      { kind: 'offer', offerRef: monthly.slug },
      {
        kind: 'lesson',
        courseSlug: 'cade-todo-mundo',
        lessonId: '50000000-0000-4000-8000-000000000001',
        blockId: '50000000-0000-4000-8000-000000000002',
      },
    ]
    for (const origin of origins) {
      for (const action of ['inspect', 'quote', 'pay']) {
        const response = await ctx.call(action, { origin, offerRef: monthly.slug, data: pixData })
        expect(response.status).toBe(403)
        expect(await errorOf(response)).toBe('CODE_PLAN_REQUIRES_INSTITUTION')
      }
    }
    expect(ctx.gw.calls.institutionChecks).toHaveLength(0)
    expect(ctx.gw.calls.create).toHaveLength(0)
    expect(ctx.checkouts.size).toBe(0)
  })

  test('a origem da inscrição com outra oferta dá 403', async () => {
    const ctx = setup()
    for (const offer of [base, community]) {
      const response = await inspect(ctx, offer)
      expect(response.status).toBe(403)
      expect(await errorOf(response)).toBe('ORIGIN_OFFER_MISMATCH')
    }
  })

  test('inscrição de outra conta: 404; não pagável: 409; institutions fora: 503, sem cobrança', async () => {
    const ctx = setup()
    ctx.gw.setInstitutionCheckResult({
      status: 404,
      body: { error: { code: 'ENROLLMENT_NOT_FOUND', message: 'Inscrição não encontrada.' } },
    })
    expect(await errorOf(await inspect(ctx, sixMonths))).toBe('NOT_FOUND')
    ctx.gw.setInstitutionCheckResult({
      status: 200,
      body: {
        enrollment: { id: E1, status: 'aguardando_pagamento', institutionKind: 'escola' },
        payable: false,
        reason: 'instituicao-indisponivel',
      },
    })
    const unavailable = await inspect(ctx, sixMonths)
    expect(unavailable.status).toBe(409)
    expect(await errorOf(unavailable)).toBe('INSTITUTION_CODE_UNAVAILABLE')
    // A rota ausente na borda (produção sem o módulo) é 404 genérico: fora do ar, não "não existe".
    for (const result of [
      { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Rota não encontrada' } } },
      { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE', message: 'x' } } },
      { status: 200, body: { payable: true } },
    ]) {
      ctx.gw.setInstitutionCheckResult(result)
      const down = await inspect(ctx, sixMonths)
      expect(down.status).toBe(503)
      expect(await errorOf(down)).toBe('INSTITUTIONS_UNAVAILABLE')
    }
    expect(ctx.checkouts.size).toBe(0)
    expect(ctx.gw.calls.create).toHaveLength(0)
  })

  test('com o plano da família ativo (Comunidade ou o pelo código de 6 meses): 409 FAMILY_PLAN_ACTIVE', async () => {
    for (const plan of [community, sixMonths]) {
      clearOfferCache()
      const ctx = setup()
      ctx.gw.gateway.getCommerceAccess = async () => ({
        status: 200,
        body: { items: [{ productId: 'componente', offerId: plan.id, kind: 'paid' }] },
      })
      const response = await inspect(ctx, monthly)
      expect(response.status).toBe(409)
      expect(await errorOf(response)).toBe('FAMILY_PLAN_ACTIVE')
      expect(ctx.checkouts.size).toBe(0)
    }
  })

  test('um presente não conta como plano ativo', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [{ productId: 'componente', offerId: community.id, kind: 'gift' }] },
    })
    expect((await inspect(ctx, monthly)).status).toBe(200)
  })

  test('leitura dos planos sem resposta: 503 CATALOG_UNAVAILABLE, sem cobrança', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({ status: 503, body: null })
    const response = await inspect(ctx, monthly)
    expect(response.status).toBe(503)
    expect(await errorOf(response)).toBe('CATALOG_UNAVAILABLE')
    expect(ctx.checkouts.size).toBe(0)
  })

  test('a leitura atrasada é cortada pelo prazo total (unknown)', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = () =>
      new Promise((resolve) => setTimeout(() => resolve({ status: 200, body: { items: [] } }), 300))
    const started = Date.now()
    expect(await readFamilyPlan(ctx.gw.gateway, accountId, 20)).toEqual({ state: 'unknown' })
    expect(Date.now() - started).toBeLessThan(250)
  })

  test('o pay com resume não passa pelas guardas (a cobrança já foi despachada)', async () => {
    const ctx = setup()
    const { checkoutId } = await payPix(ctx)
    const checks = ctx.gw.calls.institutionChecks.length
    ctx.gw.setInstitutionCheckResult({ status: 503, body: null })
    const resumed = await ctx.call('pay', {
      origin: enrollment(),
      offerRef: sixMonths.slug,
      checkoutId,
      data: { resume: true },
    })
    expect(resumed.status).toBe(200)
    expect(ctx.gw.calls.institutionChecks).toHaveLength(checks)
  })
})

describe('lote 14: enroll-existing-plan', () => {
  beforeEach(() => clearOfferCache())

  test('com a Comunidade ativa confirma com plano-existente e o SKU achado', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [{ productId: 'componente', offerId: community.id, kind: 'paid' }] },
    })
    ctx.gw.setInstitutionConfirmResult({
      status: 200,
      body: { outcome: 'confirmada', enrollment: null },
    })
    const response = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ outcome: 'confirmada', enrollment: null })
    expect(ctx.gw.calls.institutionConfirms[0]?.input).toEqual({
      enrollmentId: E1,
      accountId,
      planSource: 'plano-existente',
      planSku: 'comunidade-dos-criadores',
      offerSlug: null,
      leadId: null,
    })
    expect(ctx.gw.calls.create).toHaveLength(0)
  })

  test('com o plano pelo código de outra instituição: SKU do plano pelo código', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [{ productId: 'componente', offerId: sixMonths.id, kind: 'paid' }] },
    })
    expect((await ctx.call('enroll-existing-plan', { origin: enrollment() })).status).toBe(200)
    expect(ctx.gw.calls.institutionConfirms[0]?.input.planSku).toBe('plano-familia-codigo')
  })

  test('sem plano: 409 FAMILY_PLAN_REQUIRED; leitura incompleta: 503; nada confirmado', async () => {
    const ctx = setup()
    const none = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(none.status).toBe(409)
    expect(await errorOf(none)).toBe('FAMILY_PLAN_REQUIRED')
    ctx.gw.gateway.getCommerceAccess = async () => ({ status: 503, body: null })
    const unknown = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(unknown.status).toBe(503)
    expect(await errorOf(unknown)).toBe('CATALOG_UNAVAILABLE')
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(0)
  })

  test('inscrição de outra conta 404; origem que não é a inscrição 400; instituição pausada 409', async () => {
    const ctx = setup()
    ctx.gw.setInstitutionCheckResult({
      status: 404,
      body: { error: { code: 'ENROLLMENT_NOT_FOUND', message: 'x' } },
    })
    expect(await errorOf(await ctx.call('enroll-existing-plan', { origin: enrollment() }))).toBe(
      'NOT_FOUND',
    )
    const wrong = await ctx.call('enroll-existing-plan', { origin: { kind: 'community' } })
    expect(wrong.status).toBe(400)
    ctx.gw.setInstitutionCheckResult({
      status: 200,
      body: {
        enrollment: { id: E1, status: 'aguardando_pagamento', institutionKind: 'clinica' },
        payable: false,
        reason: 'instituicao-indisponivel',
      },
    })
    const paused = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(paused.status).toBe(409)
    expect(await errorOf(paused)).toBe('INSTITUTION_CODE_UNAVAILABLE')
  })
})

// Revisão do lote 14 (code-review em high, 29/11/2026).
describe('lote 14 (revisão): a mesma régua do plano, a Comunidade sem oferta e a confirmação em paralelo', () => {
  beforeEach(() => clearOfferCache())

  test('oferta do produto do plano pelo código com slug sem o prefixo: cobra E confirma', async () => {
    const ctx = setup()
    const promo: CommerceCatalogOffer = {
      ...sixMonths,
      id: '20000000-0000-4000-8000-0000000000a1',
      slug: 'promo-escola-x',
      name: 'Plano da família pelo código · promoção da escola',
      content: { paymentMethods: ['pix'], maxProfiles: 2 },
    }
    const getOffer = ctx.gw.gateway.getOffer
    ctx.gw.gateway.getOffer = async (ref) =>
      ref === promo.slug || ref === promo.id ? { status: 200, body: promo } : getOffer(ref)
    ctx.gw.setOfferConfig(promo.slug, {
      priceCents: 39900,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      productSku: 'plano-familia-codigo',
    })
    const { checkoutId, paid } = await payPix(ctx, enrollment(), promo)
    expect(paid.status).toBe(200)
    ctx.gw.setStatus('PAID')
    const status = await ctx.call('status', { origin: enrollment(), checkoutId })
    expect(((await status.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    expect(ctx.gw.calls.institutionConfirms).toHaveLength(1)
    expect(ctx.gw.calls.institutionConfirms[0]?.input).toMatchObject({
      enrollmentId: E1,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'promo-escola-x',
    })
    expect(
      ctx.logs.some((l) => l.event === 'funnel.institution_enrollment.skipped_not_code_plan'),
    ).toBe(false)
  })

  // A Comunidade concedida à mão pela equipe: matrícula sem oferta, com a chave-mestra.
  const manualCommunity = {
    productId: 'componente',
    offerId: null,
    kind: 'manual',
    accessType: 'all_kids_courses',
  }

  test('a Comunidade manual sem oferta conta como plano ativo: 409 FAMILY_PLAN_ACTIVE, sem cobrança', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [manualCommunity] },
    })
    const response = await inspect(ctx, monthly)
    expect(response.status).toBe(409)
    expect(await errorOf(response)).toBe('FAMILY_PLAN_ACTIVE')
    expect(ctx.checkouts.size).toBe(0)
    expect(ctx.gw.calls.create).toHaveLength(0)
  })

  test('enroll-existing-plan com a Comunidade manual confirma com o SKU da Comunidade', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [manualCommunity] },
    })
    const response = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(response.status).toBe(200)
    expect(ctx.gw.calls.institutionConfirms[0]?.input).toMatchObject({
      enrollmentId: E1,
      planSource: 'plano-existente',
      planSku: 'comunidade-dos-criadores',
    })
  })

  // Lote 16: a cortesia (o grant-manual da oferta do plano pelo código, com a origem).
  const courtesy = {
    productId: 'componente',
    offerId: monthly.id,
    kind: 'manual',
    accessType: 'all_kids_courses',
    expiresAt: '2026-12-03T03:00:00.000Z',
    origin: 'institution-courtesy',
  }

  test('lote 16: com a cortesia ativa, a inscrição pelo código recebe FAMILY_PLAN_ACTIVE', async () => {
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({ status: 200, body: { items: [courtesy] } })
    const response = await inspect(ctx, monthly)
    expect(response.status).toBe(409)
    expect(await errorOf(response)).toBe('FAMILY_PLAN_ACTIVE')
    expect(ctx.gw.calls.create).toHaveLength(0)
    // O `enroll-existing-plan` inscreve o outro filho pela cortesia (o SKU do plano pelo código).
    const existing = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(existing.status).toBe(200)
    expect(ctx.gw.calls.institutionConfirms[0]?.input).toMatchObject({
      planSource: 'plano-existente',
      planSku: 'plano-familia-codigo',
    })
  })

  test('lote 16: a origem passa pelo zod (a vaga da escola sem oferta não é a Comunidade manual)', async () => {
    const seat = { ...manualCommunity, origin: 'institution' }
    const ctx = setup()
    ctx.gw.gateway.getCommerceAccess = async () => ({ status: 200, body: { items: [seat] } })
    const response = await inspect(ctx, monthly)
    expect(response.status).toBe(200)
    // Sem a origem (o members anterior), a mesma linha continua sendo a Comunidade manual.
    const before = setup()
    before.gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [manualCommunity] },
    })
    expect(await errorOf(await inspect(before, monthly))).toBe('FAMILY_PLAN_ACTIVE')
  })

  test('as inscrições do mesmo pagamento são confirmadas ao mesmo tempo', async () => {
    const lead = {
      id: '60000000-0000-4000-8000-0000000000b1',
      buyerUserId: accountId,
      paymentId: 'pay-paralelo',
      offerRef: 'plano-familia-codigo-6-meses',
    } as Parameters<ReturnType<typeof makeConfirmInstitutionEnrollments>>[0]
    let inFlight = 0
    let maxInFlight = 0
    const started: string[] = []
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const confirm = makeConfirmInstitutionEnrollments({
      store: {
        institutionEnrollmentsForLead: async () => ({
          enrollmentIds: [E1, E2],
          productSku: 'plano-familia-codigo',
        }),
      },
      repo: { paymentContext: async () => null },
      gateway: {
        confirmInstitutionEnrollment: async (input) => {
          inFlight++
          maxInFlight = Math.max(maxInFlight, inFlight)
          started.push(input.enrollmentId)
          // As duas precisam ter começado antes de qualquer uma responder.
          if (started.length === 2) release()
          await Promise.race([gate, new Promise((resolve) => setTimeout(resolve, 500))])
          inFlight--
          return { status: 200, body: { outcome: 'confirmada', enrollment: null } }
        },
      },
    })
    await confirm(lead)
    expect(started.sort()).toEqual([E1, E2].sort())
    expect(maxInFlight).toBe(2)
  })

  test('em paralelo, uma falha passageira e uma recusa: as duas são tentadas e a compra repete', async () => {
    const lead = {
      id: '60000000-0000-4000-8000-0000000000b2',
      buyerUserId: accountId,
      paymentId: null,
      offerRef: 'plano-familia-codigo-mensal',
    } as Parameters<ReturnType<typeof makeConfirmInstitutionEnrollments>>[0]
    const logs: string[] = []
    const confirm = makeConfirmInstitutionEnrollments({
      store: {
        institutionEnrollmentsForLead: async () => ({
          enrollmentIds: [E1, E2],
          productSku: null,
        }),
      },
      repo: { paymentContext: async () => null },
      log: (event) => logs.push(event),
      gateway: {
        confirmInstitutionEnrollment: async (input) =>
          input.enrollmentId === E1
            ? { status: 503, body: null }
            : { status: 400, body: { error: { code: 'VALIDATION_ERROR' } } },
      },
    })
    await expect(confirm(lead)).rejects.toThrow()
    expect(logs).toContain('funnel.institution_enrollment.confirm_retry')
    expect(logs).toContain('funnel.institution_enrollment.confirm_rejected')
  })
})
