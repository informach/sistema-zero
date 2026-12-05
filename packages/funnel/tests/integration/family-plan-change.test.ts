import { beforeEach, describe, expect, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type { FamilyPlanOptionsView, PlanChangeView } from '@sistemazero/core/family-plan'
import type { GatewayResult } from '../../src/lib/gateway-client'
import { clearOfferCache } from '../../src/server/catalog'
import {
  type CodePlanEligibilitySource,
  makeCompletePlanChanges,
} from '../../src/server/family-plan'
import { handleMemberCommerce, type MemberCommerceDeps } from '../../src/server/member-commerce'
import { FAMILY_PLAN_CLAIM_KEY } from '../../src/server/member-commerce-plan-group'
import { composeAfterGrant, makeGrantMembers } from '../../src/server/members-grant'
import { clearPrimaryOfferCache } from '../../src/server/page-offer'
import { runPlanChangeCycle } from '../../src/server/plan-change-cycle'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { fakeAcceptedDeliveryPort } from '../fakes/accepted-delivery-port'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakeMemberCommerceStore } from '../fakes/fake-member-commerce-store'

// Lote 15 (Famílias e Escolas): a troca de plano, o pedido guardado, a renovação e o perfil extra
// no funil. Contrato em `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 3, 4, 6 e 12.
// Fakes de borda, catálogo, members e payments; a loja do mini checkout de sempre. E1 do Sistema Zero
// Escola (04/12/2026): a elegibilidade ao preço do código não vem mais do `institutions` (a produção
// não tem fonte e ninguém é elegível); aqui a fonte é a dos testes, para exercitar a régua do core.

const ACCOUNT = '10000000-0000-4000-8000-000000000001'
const TOKEN = 'internal-secret'
const SUB_OLD = '50000000-0000-4000-8000-0000000000a1'
const PAY_OLD = '51000000-0000-4000-8000-0000000000a1'
const account = { userId: ACCOUNT, email: 'ana@example.com', name: 'Ana Souza', audience: 'kids' }

const product = (id: string, sku: string) => ({
  id,
  audience: 'kids' as const,
  sku,
  name: sku,
  status: 'active',
  kind: 'bundle',
})
const CODE = product('30000000-0000-4000-8000-000000000013', 'plano-familia-codigo')
const COMMUNITY = product('30000000-0000-4000-8000-000000000014', 'comunidade-dos-criadores')
const EXTRA = product('30000000-0000-4000-8000-000000000015', 'perfil-extra')
const common = {
  status: 'active',
  isAvailable: true,
  installmentsMax: 1,
  guaranteeDays: 7,
  includes: [],
}
const CM: CommerceCatalogOffer = {
  ...common,
  id: '20000000-0000-4000-8000-0000000000c1',
  slug: 'plano-familia-codigo-mensal',
  name: 'Plano pelo código mensal',
  priceCents: 6990,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: CODE,
  content: { paymentMethods: ['card'], altOffer: { slug: 'plano-familia-codigo-6-meses' } },
}
const C6: CommerceCatalogOffer = {
  ...common,
  id: '20000000-0000-4000-8000-0000000000c6',
  slug: 'plano-familia-codigo-6-meses',
  name: 'Plano pelo código 6 meses',
  priceCents: 39900,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  product: CODE,
  content: { paymentMethods: ['pix'], altOffer: { slug: 'plano-familia-codigo-mensal' } },
}
const KM: CommerceCatalogOffer = {
  ...common,
  id: '20000000-0000-4000-8000-0000000000a1',
  slug: 'comunidade-dos-criadores-mensal',
  name: 'Comunidade mensal',
  priceCents: 9700,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: COMMUNITY,
  content: { altOffer: { slug: 'comunidade-dos-criadores-anual' } },
}
const KA: CommerceCatalogOffer = {
  ...KM,
  id: '20000000-0000-4000-8000-0000000000a2',
  slug: 'comunidade-dos-criadores-anual',
  name: 'Comunidade anual',
  priceCents: 97000,
  billingIntervalMonths: 12,
  content: null,
}
const PE: CommerceCatalogOffer = {
  ...KM,
  id: '20000000-0000-4000-8000-0000000000e1',
  slug: 'perfil-extra-mensal',
  name: 'Perfil extra',
  priceCents: 3990,
  product: EXTRA,
  content: { paymentMethods: ['card'], extraProfiles: 1 },
}
const OFFERS = [CM, C6, KM, KA, PE]

const ADDRESS = {
  street: 'Rua das Flores',
  number: '100',
  neighborhood: 'Centro',
  zipcode: '01001000',
  city: 'São Paulo',
  state: 'SP',
}
const contactData = { cpf: '52998224725', telefone: '11988887777' }
const card = (expectedPriceCents: number) => ({
  method: 'card',
  acceptedTerms: true,
  termsVersion: 'qa',
  token: 'token',
  brand: 'visa',
  last4: '1111',
  contact: contactData,
  birth: '1990-05-10',
  address: ADDRESS,
  expectedPriceCents,
})
const pix = (expectedPriceCents: number) => ({
  method: 'pix',
  acceptedTerms: true,
  termsVersion: 'qa',
  contact: contactData,
  expectedPriceCents,
})
const plan = (offer: CommerceCatalogOffer, changeId?: string) => ({
  kind: 'family-plan',
  offerRef: offer.slug,
  ...(changeId ? { changeId } : {}),
})

interface SubOptions {
  id: string
  status?: string
  amountCents: number
  interval?: number
  startsAt: string
  endsAt: string
  paymentId?: string
  paidCents?: number
  cancelRequestedAt?: string | null
  pendingOperation?: { kind: string; state: string } | null
}
function subView(o: SubOptions) {
  return {
    id: o.id,
    consumerId: 'funnel',
    status: o.status ?? 'ACTIVE',
    intervalMonths: o.interval ?? 1,
    repeats: null,
    amountInCents: String(o.amountCents),
    currency: 'BRL',
    card: { brand: 'visa', last4: '4321' },
    cyclesCompleted: 1,
    lastChargeAt: o.startsAt,
    description: null,
    metadata: {},
    providerSubscriptionId: '1',
    cancelRequestedAt: o.cancelRequestedAt ?? null,
    canceledAt: null,
    createdAt: o.startsAt,
    billing: {
      nextExecution: o.endsAt.slice(0, 10),
      scheduleObservedAt: o.startsAt,
      paidPeriod: { startsAt: o.startsAt, endsAt: o.endsAt },
      paidCycle: {
        paymentId: o.paymentId ?? PAY_OLD,
        amountInCents: o.paidCents ?? o.amountCents,
        paidAt: o.startsAt as string | null,
      },
    },
    pendingOperation: o.pendingOperation ?? null,
  }
}

function request(body: unknown) {
  return new Request('http://funnel/api/internal/commerce/x', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-internal-token': TOKEN },
    body: JSON.stringify(body),
  })
}

function setup(nowIso: string) {
  const state = createFakeRepo()
  const gw = createFakeGateway()
  let now = new Date(nowIso)
  const clock = () => now
  const byRef = new Map<string, CommerceCatalogOffer>(
    OFFERS.flatMap((o) => [
      [o.slug, o],
      [o.id, o],
    ]),
  )
  gw.gateway.getOffer = async (ref) =>
    byRef.has(ref) ? { status: 200, body: byRef.get(ref) } : { status: 404, body: null }
  for (const o of OFFERS)
    gw.setOfferConfig(o.slug, {
      priceCents: o.priceCents,
      pricingMode: o.pricingMode,
      billingIntervalMonths: o.billingIntervalMonths,
      accessMode: o.accessMode as 'fixed' | 'billing_cycle',
      accessDurationValue: o.accessDurationValue,
      accessDurationUnit: o.accessDurationUnit as 'months' | null,
      productSku: o.product.sku,
    })
  gw.setProductPrimary(COMMUNITY.sku, KM.slug)
  const access: Array<Record<string, unknown>> = []
  gw.gateway.getCommerceAccess = async () => ({ status: 200, body: { items: access } })
  const subs = new Map<string, ReturnType<typeof subView>>()
  gw.gateway.getSubscription = async (id) =>
    subs.has(id) ? { status: 200, body: subs.get(id) } : { status: 404, body: null }
  const events: string[] = []
  let created = 0
  const subscriptionResults: GatewayResult[] = []
  // Como o payments: a MESMA chave de idempotência devolve a MESMA assinatura (uma cobrança só).
  const byKey = new Map<string, GatewayResult>()
  gw.gateway.createSubscription = async (input, idempotencyKey) => {
    gw.calls.createSubscription.push({ input, idempotencyKey })
    events.push('create')
    const known = byKey.get(idempotencyKey)
    if (known) return known
    const queued = subscriptionResults.shift()
    if (queued) {
      byKey.set(idempotencyKey, queued)
      return queued
    }
    created++
    const result = {
      status: 201,
      body: {
        id: `sub-new-${created}`,
        status: 'ACTIVE',
        firstPayment: { id: `pay-sub-${created}`, status: 'PAID', paidAt: now.toISOString() },
      },
    }
    byKey.set(idempotencyKey, result)
    return result
  }
  const grant = gw.gateway.grantMembersAccess
  gw.gateway.grantMembersAccess = async (input) => {
    events.push('grant')
    return grant(input)
  }
  const cancel = gw.gateway.cancelSubscriptionForPlanChange
  gw.gateway.cancelSubscriptionForPlanChange = async (id, input, opts) => {
    events.push(`cancel:${id}`)
    const result = await cancel(id, input, opts)
    const view = subs.get(id)
    if (result.status === 200 && view)
      subs.set(id, { ...view, status: 'CANCELED', cancelRequestedAt: now.toISOString() })
    return result
  }
  const { store, checkouts, claims, planChangeRows } = createFakeMemberCommerceStore(state)
  const logs: Array<{ event: string; meta?: Record<string, unknown> }> = []
  const alerts: Array<{ event: string; meta?: Record<string, unknown> }> = []
  const log = (event: string, meta?: Record<string, unknown>) => logs.push({ event, meta })
  const alert = (event: string, meta?: Record<string, unknown>) => alerts.push({ event, meta })
  const grantMembers = makeGrantMembers({
    gateway: gw.gateway,
    resolveOffer: () => null,
    repo: state.repo,
    log,
    afterGrant: composeAfterGrant(
      makeCompletePlanChanges({ gateway: gw.gateway, store, log, alert, now: clock }),
    ),
  })
  // A fonte da elegibilidade dos testes: começa "desconhecida" (como a leitura que não respondia).
  type Eligibility = Awaited<ReturnType<CodePlanEligibilitySource>>
  let eligibility: Eligibility = { codePlan: 'unknown', institutions: [] }
  let eligibilityCalls = 0
  const codePlanEligibility: CodePlanEligibilitySource = async () => {
    eligibilityCalls += 1
    return eligibility
  }
  const deps: MemberCommerceDeps = {
    internalToken: TOKEN,
    repo: state.repo,
    gateway: gw.gateway,
    store,
    checkout: { log, grantMembers },
    funnelUrl: 'https://funnel.example.com',
    termsForOffer: () => ({ url: 'https://funnel.example.com/termos', version: 'qa' }),
    alert,
    now: clock,
    codePlanEligibility,
  }
  deps.checkout.deliverAcceptedPurchase = fakeAcceptedDeliveryPort(() => ({
    repo: state.repo,
    ...deps.checkout,
  }))
  const call = (action: string, body: Record<string, unknown>) =>
    handleMemberCommerce(request({ account, ...body }), action, deps)
  const cycle = (at: string) =>
    runPlanChangeCycle(
      {
        planChanges: store.planChanges,
        repo: state.repo,
        gateway: gw.gateway,
        kidsCommunityUrl: 'https://kids.example',
        log,
        alert,
      },
      new Date(at),
    )

  /** Um lead pago e concedido de uma compra antiga, dono da reivindicação do grupo. */
  async function paidLead(offer: CommerceCatalogOffer, subscriptionId: string | null) {
    const lead = await state.repo.createLead('kids/member-commerce')
    await state.repo.updateLead(lead.id, {
      buyerUserId: ACCOUNT,
      offerRef: offer.slug,
      paymentId: crypto.randomUUID(),
      paidAt: new Date('2026-08-01T12:00:00.000Z'),
      membersGrantedAt: new Date('2026-08-01T12:00:01.000Z'),
      ...(subscriptionId ? { subscriptionId, subscriptionIntervalMonths: 1 } : {}),
    })
    claims.set(`${ACCOUNT}:${FAMILY_PLAN_CLAIM_KEY}`, {
      accountId: ACCOUNT,
      productId: FAMILY_PLAN_CLAIM_KEY,
      checkoutId: crypto.randomUUID(),
      leadId: lead.id,
      createdAt: new Date('2026-08-01T12:00:00.000Z'),
    })
    return lead
  }

  /** O plano atual numa assinatura (o acesso com a carência, o ciclo pago, o lead da compra). */
  async function haveSubscription(
    offer: CommerceCatalogOffer,
    o: Omit<SubOptions, 'id' | 'amountCents'> & { id?: string; amountCents?: number },
  ) {
    const id = o.id ?? SUB_OLD
    subs.set(id, subView({ ...o, id, amountCents: o.amountCents ?? offer.priceCents }))
    access.push({
      productId: '30000000-0000-4000-8000-0000000000f1',
      offerId: offer.id,
      subscriptionId: id,
      expiresAt: new Date(Date.parse(o.endsAt) + 3 * 86_400_000).toISOString(),
      grantedAt: o.startsAt,
      accessType: 'all_kids_courses',
      courseRef: null,
      kind: 'paid',
    })
    return paidLead(offer, id)
  }

  /** O plano atual avulso (os 6 meses, a anual no Pix). */
  async function haveOneTime(offer: CommerceCatalogOffer, expiresAt: string) {
    access.push({
      productId: '30000000-0000-4000-8000-0000000000f1',
      offerId: offer.id,
      subscriptionId: null,
      expiresAt,
      grantedAt: '2026-08-01T12:00:00.000Z',
      accessType: 'all_kids_courses',
      courseRef: null,
      kind: 'paid',
    })
    return paidLead(offer, null)
  }

  function eligible(value: boolean) {
    eligibility = {
      codePlan: value ? 'yes' : 'no',
      institutions: value
        ? [{ id: '70000000-0000-4000-8000-000000000001', name: 'Escola Girassol', kind: 'escola' }]
        : [],
    }
  }

  return {
    state,
    gw,
    store,
    checkouts,
    claims,
    rows: planChangeRows,
    access,
    subs,
    events,
    logs,
    alerts,
    subscriptionResults,
    deps,
    call,
    cycle,
    haveSubscription,
    haveOneTime,
    eligible,
    /** A fonte da elegibilidade sem resposta (a leitura desconhecida). */
    eligibilityDown: () => {
      eligibility = { codePlan: 'unknown', institutions: [] }
    },
    eligibilityCalls: () => eligibilityCalls,
    setNow: (iso: string) => {
      now = new Date(iso)
    },
  }
}
type Ctx = ReturnType<typeof setup>

async function bodyOf<T = Record<string, unknown>>(response: Response): Promise<T> {
  return (await response.json()) as T
}
async function errorOf(response: Response): Promise<string> {
  return ((await response.json()) as { error: { code: string } }).error.code
}
async function options(ctx: Ctx): Promise<FamilyPlanOptionsView> {
  const response = await ctx.call('plan-options', {})
  expect(response.status).toBe(200)
  return bodyOf<FamilyPlanOptionsView>(response)
}
async function schedule(ctx: Ctx, toOfferSlug: string) {
  return ctx.call('plan-change', { data: { op: 'schedule', toOfferSlug } })
}
async function inspect(ctx: Ctx, offer: CommerceCatalogOffer, origin: Record<string, unknown>) {
  return ctx.call('inspect', { origin, offerRef: offer.slug })
}
async function openAndPay(
  ctx: Ctx,
  offer: CommerceCatalogOffer,
  origin: Record<string, unknown>,
  data: Record<string, unknown>,
) {
  const opened = await inspect(ctx, offer, origin)
  expect(opened.status).toBe(200)
  const state = await bodyOf<{ checkoutId: string }>(opened)
  const paid = await ctx.call('pay', {
    origin,
    offerRef: offer.slug,
    checkoutId: state.checkoutId,
    data,
  })
  return { checkoutId: state.checkoutId, paid }
}
const rowsOf = (ctx: Ctx) => [...ctx.rows.values()]
/** Cobranças distintas (a chave de idempotência + o corpo): a mesma chave é a mesma assinatura. */
const chargesOf = (ctx: Ctx) =>
  new Set(
    ctx.gw.calls.createSubscription.map((c) => `${c.idempotencyKey}|${JSON.stringify(c.input)}`),
  ).size
const PERIOD = { startsAt: '2026-09-03T03:00:00.000Z', endsAt: '2026-10-03T03:00:00.000Z' }

beforeEach(() => {
  clearOfferCache()
  clearPrimaryOfferCache()
})

describe('review002: a assinatura de origem precisa estar comprovadamente encerrada', () => {
  for (const providerState of ['ACTIVE', 'UNKNOWN', 'CANCELED']) {
    test(`review002: acessos vencidos e cancelamento failed consultam a origem ${providerState}`, async () => {
      const ctx = setup('2026-09-10T15:00:00.000Z')
      await ctx.haveSubscription(KM, PERIOD)
      ctx.eligible(true)
      ctx.gw.setPlanChangeCancelResult({ status: 503, body: null })
      const requested = await schedule(ctx, CM.slug)
      expect(requested.status).toBe(200)
      const row = rowsOf(ctx)[0]
      if (!row) throw new Error('O pedido de troca deve existir na reprodução.')
      // O relógio real do fake é ajustado à data em que o pedido foi feito.
      ctx.rows.set(row.id, {
        ...row,
        createdAt: new Date('2026-09-10T15:00:00.000Z'),
        updatedAt: new Date('2026-09-10T15:00:00.000Z'),
      })
      await ctx.cycle('2026-10-07T15:00:00.000Z')
      expect(ctx.rows.get(row.id)).toMatchObject({ status: 'scheduled', oldCancel: 'failed' })
      ctx.setNow('2026-10-07T15:00:00.000Z')
      ctx.access.splice(0)
      const original = ctx.subs.get(SUB_OLD)
      if (!original) throw new Error('A assinatura antiga deve existir na reprodução.')
      ctx.subs.set(SUB_OLD, {
        ...original,
        status: providerState === 'CANCELED' ? 'CANCELED' : 'ACTIVE',
      })
      let originReads = 0
      const getSubscription = ctx.gw.gateway.getSubscription
      ctx.gw.gateway.getSubscription = async (id) => {
        if (id === SUB_OLD) {
          originReads++
          if (providerState === 'UNKNOWN') return { status: 503, body: null }
        }
        return getSubscription(id)
      }
      const origin = plan(CM, row.id)
      const opened = await inspect(ctx, CM, origin)
      let result = opened
      if (opened.ok) {
        const checkout = await bodyOf<{ checkoutId: string }>(opened)
        result = await ctx.call('pay', {
          origin,
          offerRef: CM.slug,
          checkoutId: checkout.checkoutId,
          data: card(6990),
        })
      }
      if (providerState === 'CANCELED') {
        expect(result.status).toBe(200)
        expect(chargesOf(ctx)).toBe(1)
      } else {
        expect(result.status).toBeGreaterThanOrEqual(400)
        expect(chargesOf(ctx)).toBe(0)
      }
      expect(originReads).toBeGreaterThan(0)
    })
  }
})

describe('lote 15: código → R$ 97 na hora (a nova primeiro, a antiga depois)', () => {
  test('C-M paga de 3/9 a 3/10, troca em 3/9: K-M com 1ª cobrança de 2710; cobra uma vez; grant → cancela a antiga → completed', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.eligible(true)
    const view = await options(ctx)
    expect(view.current).toMatchObject({ state: 'active', sku: 'plano-familia-codigo' })
    expect(view.targets.find((t) => t.offerSlug === KM.slug)).toMatchObject({
      mode: 'now',
      reason: 'upgrade',
      creditCents: 6990,
      firstChargeCents: 2710,
      recurringFrom: '2026-10-03',
    })
    const opened = await inspect(ctx, KM, plan(KM))
    expect(opened.status).toBe(200)
    const state = await bodyOf<{ checkoutId: string; planChange: unknown }>(opened)
    expect(state.planChange).toEqual({
      changeId: null,
      creditCents: 6990,
      firstChargeCents: 2710,
      listPriceCents: 9700,
      recurringFrom: '2026-10-03',
      fromOfferSlug: CM.slug,
    })
    // Abrir não cobra nem cancela nada.
    expect(ctx.events).toEqual([])
    const paid = await ctx.call('pay', {
      origin: plan(KM),
      offerRef: KM.slug,
      checkoutId: state.checkoutId,
      data: card(2710),
    })
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.createSubscription).toHaveLength(1)
    const sent = ctx.gw.calls.createSubscription[0]?.input as Record<string, unknown>
    expect(sent).toMatchObject({
      amountInCents: 9700,
      firstChargeAmountInCents: 2710,
      intervalMonths: 1,
    })
    const [row] = rowsOf(ctx)
    expect((sent.metadata as Record<string, unknown>).planChangeId).toBe(row?.id)
    expect(sent.planChangeCredit).toEqual({
      sourcePaymentId: PAY_OLD,
      changeId: row?.id,
      accountId: ACCOUNT,
      accountEmail: account.email,
      targetLeadId: row?.newLeadId,
      creditCents: 6990,
    })
    // A ordem do contrato: pagamento confirmado → grant → cancela a antiga.
    expect(ctx.events).toEqual(['create', 'grant', `cancel:${SUB_OLD}`])
    // Dentro do `pay` (o afterGrant), o cancelamento usa o prazo curto: tudo cabe nos 45 s da borda.
    expect(ctx.gw.calls.planChangeCancels).toEqual([
      {
        id: SUB_OLD,
        input: { accountId: ACCOUNT, planChangeId: row?.id ?? '' },
        timeoutMs: 12_000,
      },
    ])
    expect(row).toMatchObject({
      status: 'completed',
      mode: 'now',
      reason: 'upgrade',
      oldCancel: 'confirmed',
      creditCents: 6990,
      firstChargeCents: 2710,
      toPriceCents: 9700,
      fromSubscriptionId: SUB_OLD,
      fromPaidPaymentId: PAY_OLD,
      fromSku: 'plano-familia-codigo',
      toSku: 'comunidade-dos-criadores',
    })
    const body = await bodyOf<{ accessGranted: boolean; planChange: { changeId: string } }>(paid)
    expect(body.accessGranted).toBe(true)
    expect(body.planChange.changeId).toBe(row?.id ?? '')
    // O retrato da compra leva o crédito: o valor cobrado é a 1ª cobrança.
    const lead = [...ctx.state.leads.values()].find((l) => l.subscriptionId === 'sub-new-1')
    const context = await ctx.state.repo.paymentContext(lead?.paymentId ?? '')
    expect(context?.offerSnapshot).toMatchObject({
      listPriceCents: 9700,
      discountCents: 0,
      planChangeCreditCents: 6990,
      chargedPriceCents: 2710,
    })
    // Nenhum alerta de dinheiro no caminho feliz.
    expect(ctx.alerts).toEqual([])
  })

  test('crédito proporcional no meio do mês, arredondado para cima (31, 30 e 28 dias) e pelo valor pago com cupom', async () => {
    const cases = [
      // 31 dias (1/10 a 1/11), troca em 17/10: faltam 15 → ⌈6990 × 15 ÷ 31⌉ = 3383.
      {
        now: '2026-10-17T15:00:00.000Z',
        startsAt: '2026-10-01T03:00:00.000Z',
        endsAt: '2026-11-01T03:00:00.000Z',
        paid: 6990,
        credit: 3383,
      },
      // 30 dias, troca em 18/9: faltam 15 → 3495.
      {
        now: '2026-09-18T15:00:00.000Z',
        startsAt: '2026-09-03T03:00:00.000Z',
        endsAt: '2026-10-03T03:00:00.000Z',
        paid: 6990,
        credit: 3495,
      },
      // 28 dias (1/2 a 1/3 de 2027), troca em 15/2: faltam 14 → 3495.
      {
        now: '2027-02-15T15:00:00.000Z',
        startsAt: '2027-02-01T03:00:00.000Z',
        endsAt: '2027-03-01T03:00:00.000Z',
        paid: 6990,
        credit: 3495,
      },
      // Ciclo pago com cupom (R$ 49,90): o crédito sai do valor PAGO. ⌈4990 × 15 ÷ 30⌉ = 2495.
      {
        now: '2026-09-18T15:00:00.000Z',
        startsAt: '2026-09-03T03:00:00.000Z',
        endsAt: '2026-10-03T03:00:00.000Z',
        paid: 4990,
        credit: 2495,
      },
    ]
    for (const c of cases) {
      clearOfferCache()
      const ctx = setup(c.now)
      await ctx.haveSubscription(CM, { startsAt: c.startsAt, endsAt: c.endsAt, paidCents: c.paid })
      ctx.eligible(true)
      const target = (await options(ctx)).targets.find((t) => t.offerSlug === KM.slug)
      expect(target).toMatchObject({
        mode: 'now',
        creditCents: c.credit,
        firstChargeCents: 9700 - c.credit,
      })
    }
  })

  test('review011: captura reservada retorna rejeição comprovada e libera intenção sem cancelar assinatura antiga', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.subscriptionResults.push({
      status: 409,
      body: {
        error: { code: 'CREDIT_SOURCE_BUSY', message: 'Captura reservada' },
        paymentCreation: 'not_started',
      },
    })
    const { paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(409)
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)
    expect(rowsOf(ctx).map((r) => r.status)).toEqual(['canceled'])
  })

  test('cartão recusado: a antiga não é tocada, a linha fica canceled e a nova tentativa funciona', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.subscriptionResults.push({
      status: 400,
      body: {
        error: { code: 'VALIDATION_ERROR', message: 'Cartão inválido' },
        paymentCreation: 'not_started',
      },
    })
    const { checkoutId, paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(400)
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)
    expect(rowsOf(ctx).map((r) => [r.status, r.oldCancel])).toEqual([['canceled', 'not-needed']])
    const again = await ctx.call('pay', {
      origin: plan(KM),
      offerRef: KM.slug,
      checkoutId,
      data: card(2710),
    })
    expect(again.status).toBe(200)
    expect(ctx.gw.calls.createSubscription).toHaveLength(2)
    expect(
      rowsOf(ctx)
        .map((r) => r.status)
        .sort(),
    ).toEqual(['canceled', 'completed'])
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
  })

  test('menos de 2 dias para a próxima cobrança: pedido guardado (renewal-close); sem changeId dá PLAN_CHANGE_SCHEDULE_REQUIRED', async () => {
    const ctx = setup('2026-10-02T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    const target = (await options(ctx)).targets.find((t) => t.offerSlug === KM.slug)
    expect(target).toMatchObject({
      mode: 'scheduled',
      reason: 'renewal-close',
      availableOn: '2026-10-03',
    })
    for (const action of ['inspect', 'pay']) {
      const response = await ctx.call(action, {
        origin: plan(KM),
        offerRef: KM.slug,
        data: card(9700),
      })
      expect(response.status).toBe(409)
      expect(await errorOf(response)).toBe('PLAN_CHANGE_SCHEDULE_REQUIRED')
    }
    expect(ctx.gw.calls.createSubscription).toHaveLength(0)
  })

  test('virou o dia entre o inspect e o pay: 409 PLAN_CHANGE_STALE, sem cobrar', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    const opened = await bodyOf<{ checkoutId: string }>(await inspect(ctx, KM, plan(KM)))
    ctx.setNow('2026-09-04T15:00:00.000Z')
    const paid = await ctx.call('pay', {
      origin: plan(KM),
      offerRef: KM.slug,
      checkoutId: opened.checkoutId,
      data: card(2710),
    })
    expect(paid.status).toBe(409)
    expect(await errorOf(paid)).toBe('PLAN_CHANGE_STALE')
    expect(ctx.gw.calls.createSubscription).toHaveLength(0)
    expect(rowsOf(ctx)).toHaveLength(0)
  })
})

describe('lote 15: o cancelamento da antiga depois da nova paga', () => {
  test('409 pendente vira requested, sem alerta', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.gw.setPlanChangeCancelResult({
      status: 409,
      body: { error: { code: 'SUBSCRIPTION_CANCELLATION_PENDING', message: 'Aguardando.' } },
    })
    const { paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(200)
    expect(rowsOf(ctx)[0]).toMatchObject({ status: 'completed', oldCancel: 'requested' })
    expect(ctx.alerts).toEqual([])
  })

  test('5xx vira pending e alerta; a família não fica presa; o ciclo repete até confirmed', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.gw.setPlanChangeCancelResult({ status: 503, body: null })
    const { paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(200)
    expect(((await paid.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    const [row] = rowsOf(ctx)
    expect(row).toMatchObject({ status: 'completed', oldCancel: 'pending', cancelAttempts: 1 })
    expect(ctx.alerts.map((a) => a.event)).toEqual(['funnel.plan_change.old_cancel_attempt_failed'])
    expect(ctx.alerts[0]?.meta).toMatchObject({
      changeId: row?.id,
      accountId: ACCOUNT,
      subscriptionId: SUB_OLD,
    })
    expect(JSON.stringify(ctx.alerts)).not.toContain('ana@example.com')
    // Dentro da espera (10 min), o ciclo não repete.
    await ctx.cycle('2026-09-03T15:05:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
    ctx.gw.setPlanChangeCancelResult(null)
    await ctx.cycle('2026-09-03T15:11:00.000Z')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(2)
    expect(rowsOf(ctx)[0]).toMatchObject({ oldCancel: 'confirmed', cancelAttempts: 2 })
  })

  test('404 vira failed, com o erro alertável', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.gw.setPlanChangeCancelResult({
      status: 404,
      body: { error: { code: 'SUBSCRIPTION_NOT_FOUND', message: 'Não encontrada.' } },
    })
    const { paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(200)
    expect(rowsOf(ctx)[0]).toMatchObject({ status: 'completed', oldCancel: 'failed' })
    expect(ctx.alerts.map((a) => a.event)).toEqual(['funnel.plan_change.old_cancel_failed'])
  })

  test('a antiga renovou no meio (outro ciclo pago depois da troca): erro alertável old_renewed_after_switch', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    const cancel = ctx.gw.gateway.cancelSubscriptionForPlanChange
    ctx.gw.gateway.cancelSubscriptionForPlanChange = async (id, input, opts) => {
      const result = await cancel(id, input, opts)
      const view = ctx.subs.get(id)
      if (view)
        ctx.subs.set(id, {
          ...view,
          billing: {
            ...view.billing,
            paidCycle: { paymentId: crypto.randomUUID(), amountInCents: 6990, paidAt: null },
          },
        })
      return result
    }
    const { paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(200)
    expect(ctx.alerts.map((a) => a.event)).toEqual(['funnel.plan_change.old_renewed_after_switch'])
  })
})

describe('lote 15: R$ 97 → código, pedido guardado', () => {
  test('schedule cancela a K-M na hora; e-mail no dia às 8 h e 2 dias depois; "Assinar agora" cobra a C-M cheia; sem segundo cancelamento', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(true)
    const target = (await options(ctx)).targets.find((t) => t.offerSlug === CM.slug)
    expect(target).toMatchObject({
      mode: 'scheduled',
      reason: 'downgrade',
      availableOn: '2026-10-03',
    })
    const scheduled = await schedule(ctx, CM.slug)
    expect(scheduled.status).toBe(200)
    const { change } = await bodyOf<{ change: PlanChangeView }>(scheduled)
    expect(change).toMatchObject({
      status: 'scheduled',
      mode: 'scheduled',
      reason: 'downgrade',
      availableOn: '2026-10-03',
      oldCancel: 'confirmed',
      toOfferSlug: CM.slug,
      fromOfferSlug: KM.slug,
    })
    expect(ctx.events).toEqual([`cancel:${SUB_OLD}`])
    expect((await options(ctx)).openChange).toMatchObject({ id: change.id, status: 'scheduled' })
    // No dia, antes das 8 h de São Paulo: nada. Às 9 h: o e-mail.
    await ctx.cycle('2026-10-03T10:00:00.000Z')
    expect(ctx.gw.calls.messages).toHaveLength(0)
    await ctx.cycle('2026-10-03T12:00:00.000Z')
    expect(ctx.gw.calls.messages).toEqual([
      {
        input: {
          channel: 'email',
          templateKey: 'plan-change-ready',
          recipient: { name: 'Ana', email: 'ana@example.com' },
          variables: {
            nome: 'Ana',
            plano: 'plano pelo código',
            data: '3 de outubro',
            link: 'https://kids.example/login/responsavel?next=%2Fpais%2Fconta%2Fplanos',
          },
        },
        idempotencyKey: `plan-change-ready:${change.id}:1`,
      },
    ])
    await ctx.cycle('2026-10-04T12:00:00.000Z')
    expect(ctx.gw.calls.messages).toHaveLength(1)
    await ctx.cycle('2026-10-05T12:00:00.000Z')
    expect(ctx.gw.calls.messages.map((m) => m.idempotencyKey)).toEqual([
      `plan-change-ready:${change.id}:1`,
      `plan-change-ready:${change.id}:2`,
    ])
    // "Assinar agora": o acesso antigo ainda vale (carência), a reivindicação é do lead da K-M.
    ctx.setNow('2026-10-05T13:00:00.000Z')
    const { paid } = await openAndPay(ctx, CM, plan(CM, change.id), card(6990))
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.createSubscription).toHaveLength(1)
    const sent = ctx.gw.calls.createSubscription[0]?.input as Record<string, unknown>
    expect(sent.amountInCents).toBe(6990)
    expect(sent.firstChargeAmountInCents).toBeUndefined()
    expect(rowsOf(ctx)[0]).toMatchObject({
      id: change.id,
      status: 'completed',
      oldCancel: 'confirmed',
    })
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
  })

  test('a compra do pedido antes do dia é recusada; com a antiga ainda renovando, PLAN_CHANGE_BUSY', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(true)
    ctx.gw.setPlanChangeCancelResult({ status: 503, body: null })
    const { change } = await bodyOf<{ change: PlanChangeView }>(await schedule(ctx, CM.slug))
    expect(change).toMatchObject({ status: 'scheduled', oldCancel: 'pending' })
    const early = await inspect(ctx, CM, plan(CM, change.id))
    expect(early.status).toBe(409)
    expect(await errorOf(early)).toBe('PLAN_CHANGE_NOT_ALLOWED')
    ctx.setNow('2026-10-03T13:00:00.000Z')
    const busy = await inspect(ctx, CM, plan(CM, change.id))
    expect(busy.status).toBe(409)
    expect(await errorOf(busy)).toBe('PLAN_CHANGE_BUSY')
    expect(ctx.gw.calls.createSubscription).toHaveLength(0)
  })

  test('sem elegibilidade: CODE_PLAN_NOT_ELIGIBLE; a fonte sem resposta: 503 e nada é cobrado nem cancelado', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(false)
    const refused = await schedule(ctx, CM.slug)
    expect(refused.status).toBe(409)
    expect(await errorOf(refused)).toBe('CODE_PLAN_NOT_ELIGIBLE')
    ctx.eligibilityDown()
    const down = await schedule(ctx, CM.slug)
    expect(down.status).toBe(503)
    expect(await errorOf(down)).toBe('INSTITUTIONS_UNAVAILABLE')
    const inspectDown = await inspect(ctx, C6, plan(C6))
    expect(inspectDown.status).toBe(503)
    expect(ctx.events).toEqual([])
    expect(rowsOf(ctx)).toHaveLength(0)
  })

  test('plano adiantado (C-6 → K-M e K-A no Pix → C-M): pedido guardado sem cancelar nada; C-M com C-6 valendo sem changeId é recusado', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveOneTime(C6, '2027-01-15T03:00:00.000Z')
    ctx.eligible(true)
    const view = await options(ctx)
    expect(view.targets.find((t) => t.offerSlug === KM.slug)).toMatchObject({
      mode: 'scheduled',
      reason: 'prepaid',
      availableOn: '2027-01-15',
    })
    const refused = await inspect(ctx, CM, plan(CM))
    expect(refused.status).toBe(409)
    expect(await errorOf(refused)).toBe('PLAN_CHANGE_SCHEDULE_REQUIRED')
    const scheduled = await bodyOf<{ change: PlanChangeView }>(await schedule(ctx, KM.slug))
    expect(scheduled.change).toMatchObject({
      status: 'scheduled',
      reason: 'prepaid',
      oldCancel: 'not-needed',
    })
    expect(ctx.events).toEqual([])

    const annual = setup('2026-09-10T15:00:00.000Z')
    await annual.haveOneTime(KA, '2027-03-01T03:00:00.000Z')
    annual.eligible(true)
    const change = await bodyOf<{ change: PlanChangeView }>(await schedule(annual, CM.slug))
    expect(change.change).toMatchObject({
      reason: 'prepaid',
      availableOn: '2027-03-01',
      oldCancel: 'not-needed',
    })
    expect(annual.events).toEqual([])
  })

  test('cobrança em aberto: o schedule cancela primeiro e o dia é hoje; operação pendente: PLAN_CHANGE_BUSY', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(KM, {
      startsAt: '2026-08-01T03:00:00.000Z',
      endsAt: '2026-09-01T03:00:00.000Z',
    })
    ctx.eligible(true)
    const { change } = await bodyOf<{ change: PlanChangeView }>(await schedule(ctx, CM.slug))
    expect(change).toMatchObject({
      reason: 'overdue',
      availableOn: '2026-09-03',
      oldCancel: 'confirmed',
    })
    expect(ctx.events).toEqual([`cancel:${SUB_OLD}`])

    const busy = setup('2026-09-10T15:00:00.000Z')
    await busy.haveSubscription(KM, {
      ...PERIOD,
      pendingOperation: { kind: 'RETRY', state: 'EXECUTING' },
    })
    busy.eligible(true)
    const refused = await schedule(busy, CM.slug)
    expect(refused.status).toBe(409)
    expect(await errorOf(refused)).toBe('PLAN_CHANGE_BUSY')
    expect(busy.events).toEqual([])
  })

  test('desistir: canceled e nenhuma chamada ao payments; mudar a escolha troca o alvo e mantém o dia', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(true)
    const { change } = await bodyOf<{ change: PlanChangeView }>(await schedule(ctx, CM.slug))
    const cancels = ctx.gw.calls.planChangeCancels.length
    const retargeted = await ctx.call('plan-change', {
      data: { op: 'retarget', changeId: change.id, toOfferSlug: C6.slug },
    })
    expect(retargeted.status).toBe(200)
    expect((await bodyOf<{ change: PlanChangeView }>(retargeted)).change).toMatchObject({
      id: change.id,
      toOfferSlug: C6.slug,
      availableOn: '2026-10-03',
      status: 'scheduled',
    })
    const canceled = await ctx.call('plan-change', { data: { op: 'cancel', changeId: change.id } })
    expect(canceled.status).toBe(200)
    expect((await bodyOf<{ change: PlanChangeView }>(canceled)).change.status).toBe('canceled')
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(cancels)
    // Desistir de novo: a troca já não está guardada.
    const again = await ctx.call('plan-change', { data: { op: 'cancel', changeId: change.id } })
    expect(again.status).toBe(404)
    expect(await errorOf(again)).toBe('PLAN_CHANGE_NOT_FOUND')
  })
})

describe('lote 15: duas abas e a notificação atrasada', () => {
  test('dois pay da mesma troca: um createSubscription só; dois schedule: um pedido só, o segundo PLAN_CHANGE_OPEN', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    const opened = await bodyOf<{ checkoutId: string }>(await inspect(ctx, KM, plan(KM)))
    const pay = () =>
      ctx.call('pay', {
        origin: plan(KM),
        offerRef: KM.slug,
        checkoutId: opened.checkoutId,
        data: card(2710),
      })
    const results = await Promise.all([pay(), pay()])
    expect(results.some((r) => r.status === 200)).toBe(true)
    // Uma cobrança só: a 2ª aba retoma o MESMO plano salvo (mesma chave e mesmo corpo), e o payments
    // devolve a mesma assinatura.
    expect(chargesOf(ctx)).toBe(1)
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
    expect(rowsOf(ctx)).toHaveLength(1)

    const other = setup('2026-09-10T15:00:00.000Z')
    await other.haveSubscription(KM, PERIOD)
    other.eligible(true)
    const both = await Promise.all([schedule(other, CM.slug), schedule(other, C6.slug)])
    expect(both.map((r) => r.status).sort()).toEqual([200, 409])
    const conflict = both.find((r) => r.status === 409)
    expect(conflict ? await errorOf(conflict) : null).toBe('PLAN_CHANGE_OPEN')
    expect(rowsOf(other)).toHaveLength(1)
  })

  test('1ª cobrança PENDING: a linha fica paying e a antiga intacta; o webhook payment.paid completa e cancela', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.subscriptionResults.push({
      status: 201,
      body: {
        id: 'sub-late',
        status: 'ACTIVE',
        firstPayment: { id: 'pay-late', status: 'PENDING' },
      },
    })
    const { paid } = await openAndPay(ctx, KM, plan(KM), card(2710))
    expect(paid.status).toBe(200)
    expect(rowsOf(ctx)[0]).toMatchObject({ status: 'paying', oldCancel: 'pending' })
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)
    const grantMembers = ctx.deps.checkout.grantMembers
    if (!grantMembers) throw new Error('grantMembers ausente')
    const webhook = await handlePaymentWebhook(
      new Request('http://localhost/api/webhooks/payments', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': TOKEN,
          'x-delivery-id': 'd-late',
          'x-event-type': 'payment.paid',
        },
        body: JSON.stringify({
          id: 'd-late',
          event: 'payment.paid',
          data: { paymentId: 'pay-late', paidAt: '2026-09-03T16:00:00.000Z' },
        }),
      }),
      { repo: ctx.state.repo, internalToken: TOKEN, fulfill: async () => {}, grantMembers },
    )
    expect(webhook.status).toBe(200)
    expect(rowsOf(ctx)[0]).toMatchObject({ status: 'completed', oldCancel: 'confirmed' })
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(1)
  })
})

describe('lote 15: renovar o plano pelo código', () => {
  test('C-6 nos últimos 30 dias: renew-early, o checkout pago é trocado e o grant leva stackOnActiveSameOffer', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveOneTime(C6, '2026-10-01T03:00:00.000Z')
    ctx.eligible(true)
    expect((await options(ctx)).targets.find((t) => t.offerSlug === C6.slug)).toMatchObject({
      mode: 'renew-early',
      startsOn: '2026-10-01',
    })
    // O checkout pago da compra anterior (um por conta e oferta).
    const previous = await ctx.store.prepare({
      accountId: ACCOUNT,
      offerId: C6.id,
      offerRef: C6.slug,
      origin: {
        kind: 'institution-enrollment',
        enrollmentId: '40000000-0000-4000-8000-0000000000e1',
      },
      contact: { nome: 'Ana Souza', email: 'ana@example.com', cpf: '', telefone: '' },
      presentation: {
        offer: C6,
        terms: { url: 'https://funnel.example.com/termos', version: 'qa' },
      },
      context: {
        accountId: ACCOUNT,
        audience: 'kids',
        origin: { kind: 'community' },
        termsVersion: 'qa',
      },
    })
    await ctx.state.repo.updateLead(previous.leadId, {
      paidAt: new Date('2026-04-01T12:00:00.000Z'),
      membersGrantedAt: new Date('2026-04-01T12:00:01.000Z'),
      paymentId: crypto.randomUUID(),
      offerRef: C6.slug,
    })
    const opened = await inspect(ctx, C6, plan(C6))
    expect(opened.status).toBe(200)
    const state = await bodyOf<{ checkoutId: string }>(opened)
    expect(state.checkoutId).not.toBe(previous.id)
    const paid = await ctx.call('pay', {
      origin: plan(C6),
      offerRef: C6.slug,
      checkoutId: state.checkoutId,
      data: pix(39900),
    })
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.create).toHaveLength(1)
    ctx.gw.setStatus('PAID')
    const status = await ctx.call('status', { origin: plan(C6), checkoutId: state.checkoutId })
    expect(((await status.json()) as { accessGranted: boolean }).accessGranted).toBe(true)
    expect(ctx.gw.calls.grant.at(-1)?.input).toMatchObject({
      offerRef: C6.slug,
      stackOnActiveSameOffer: true,
      accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    })
    expect(rowsOf(ctx)).toHaveLength(0)
  })

  test('fora da janela: PLAN_CHANGE_NOT_ALLOWED not-yet com a data; vencido: compra comum com elegibilidade', async () => {
    const ctx = setup('2026-08-20T15:00:00.000Z')
    await ctx.haveOneTime(C6, '2026-10-01T03:00:00.000Z')
    ctx.eligible(true)
    const early = await inspect(ctx, C6, plan(C6))
    expect(early.status).toBe(409)
    const error = (await early.json()) as {
      error: { code: string; message: string; details: unknown }
    }
    expect(error.error).toMatchObject({
      code: 'PLAN_CHANGE_NOT_ALLOWED',
      message: 'A renovação abre em 1 de setembro.',
      details: { reason: 'not-yet', availableOn: '2026-09-01' },
    })
    const expired = setup('2026-10-10T15:00:00.000Z')
    expired.eligible(true)
    const purchase = await inspect(expired, C6, plan(C6))
    expect(purchase.status).toBe(200)
    expect(((await purchase.json()) as { planChange?: unknown }).planChange).toBeUndefined()
    expired.eligible(false)
    const refused = await inspect(expired, C6, plan(C6))
    expect(await errorOf(refused)).toBe('CODE_PLAN_NOT_ELIGIBLE')
  })

  test('C-M cancelada e valendo: reactivate com crédito no meio; credit-exceeds no primeiro dia', async () => {
    const mid = setup('2026-09-18T15:00:00.000Z')
    await mid.haveSubscription(CM, {
      ...PERIOD,
      status: 'CANCELED',
      cancelRequestedAt: '2026-09-05T12:00:00.000Z',
    })
    mid.eligible(true)
    expect((await options(mid)).targets.find((t) => t.offerSlug === CM.slug)).toMatchObject({
      mode: 'now',
      reason: 'reactivate',
      creditCents: 3495,
      firstChargeCents: 3495,
    })
    const { paid } = await openAndPay(mid, CM, plan(CM), card(3495))
    expect(paid.status).toBe(200)
    expect(mid.gw.calls.createSubscription[0]?.input).toMatchObject({
      amountInCents: 6990,
      firstChargeAmountInCents: 3495,
    })
    // A antiga já não renova: nada a cancelar.
    expect(rowsOf(mid)[0]).toMatchObject({
      status: 'completed',
      oldCancel: 'not-needed',
      reason: 'reactivate',
    })
    expect(mid.gw.calls.planChangeCancels).toHaveLength(0)

    const first = setup('2026-09-03T15:00:00.000Z')
    await first.haveSubscription(CM, {
      ...PERIOD,
      status: 'CANCELED',
      cancelRequestedAt: '2026-09-03T12:00:00.000Z',
    })
    first.eligible(true)
    expect((await options(first)).targets.find((t) => t.offerSlug === CM.slug)).toMatchObject({
      mode: 'scheduled',
      reason: 'credit-exceeds',
      availableOn: '2026-10-03',
    })
  })
})

describe('lote 15: o perfil extra', () => {
  async function grantExtra(ctx: Ctx, subscriptionId: string) {
    ctx.subs.set(
      subscriptionId,
      subView({
        id: subscriptionId,
        amountCents: 3990,
        startsAt: PERIOD.startsAt,
        endsAt: PERIOD.endsAt,
      }),
    )
    ctx.access.push({
      productId: EXTRA.id,
      offerId: PE.id,
      subscriptionId,
      expiresAt: '2026-10-06T03:00:00.000Z',
      grantedAt: PERIOD.startsAt,
      accessType: 'extra_profile',
      courseRef: null,
      kind: 'paid',
    })
  }

  test('review003: repõe o slot 1 vencido enquanto o slot 2 continua ativo e renovando', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    await openAndPay(ctx, PE, { kind: 'extra-profile', slot: 1 }, card(3990))
    await grantExtra(ctx, 'sub-new-1')
    await openAndPay(ctx, PE, { kind: 'extra-profile', slot: 2 }, card(3990))
    await grantExtra(ctx, 'sub-new-2')
    const first = ctx.subs.get('sub-new-1')
    if (!first) throw new Error('A primeira assinatura deve existir na reprodução.')
    ctx.subs.set('sub-new-1', {
      ...first,
      status: 'CANCELED',
      cancelRequestedAt: '2026-09-11T15:00:00.000Z',
    })
    ctx.setNow('2026-10-07T15:00:00.000Z')
    // A base e o segundo extra renovaram; somente a primeira fonte venceu.
    ctx.subs.set(
      SUB_OLD,
      subView({
        id: SUB_OLD,
        amountCents: 9700,
        startsAt: '2026-10-03T03:00:00.000Z',
        endsAt: '2026-11-03T03:00:00.000Z',
      }),
    )
    ctx.subs.set(
      'sub-new-2',
      subView({
        id: 'sub-new-2',
        amountCents: 3990,
        startsAt: '2026-10-03T03:00:00.000Z',
        endsAt: '2026-11-03T03:00:00.000Z',
      }),
    )
    for (const item of ctx.access)
      if (item.subscriptionId !== 'sub-new-1') item.expiresAt = '2026-11-06T03:00:00.000Z'
    const firstIndex = ctx.access.findIndex((item) => item.subscriptionId === 'sub-new-1')
    expect(firstIndex).toBeGreaterThanOrEqual(0)
    ctx.access.splice(firstIndex, 1)
    const next = await options(ctx)
    expect(next.extraProfiles).toMatchObject({ active: 1, nextSlot: 1, canBuy: true })
    const replacement = await openAndPay(ctx, PE, { kind: 'extra-profile', slot: 1 }, card(3990))
    expect(replacement.paid.status).toBe(200)
    expect(chargesOf(ctx)).toBe(3)
    expect(ctx.subs.get('sub-new-2')?.status).toBe('ACTIVE')
    expect((await ctx.state.repo.findLeadBySubscription('sub-new-2'))?.subscriptionId).toBe(
      'sub-new-2',
    )
    expect(ctx.gw.calls.planChangeCancels).toHaveLength(0)
  })

  test('vaga 1 compra; vaga 2 troca o checkout e gera a 2ª assinatura; aba velha na vaga 1: EXTRA_PROFILE_SLOT_TAKEN', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    const view = await options(ctx)
    expect(view.extraProfiles).toMatchObject({
      active: 0,
      max: 3,
      nextSlot: 1,
      canBuy: true,
      reason: null,
    })
    expect(view.offers.extraProfile?.slug).toBe(PE.slug)
    const first = await openAndPay(ctx, PE, { kind: 'extra-profile', slot: 1 }, card(3990))
    expect(first.paid.status).toBe(200)
    await grantExtra(ctx, 'sub-new-1')
    expect((await options(ctx)).extraProfiles).toMatchObject({ active: 1, nextSlot: 2 })
    const second = await openAndPay(ctx, PE, { kind: 'extra-profile', slot: 2 }, card(3990))
    expect(second.paid.status).toBe(200)
    expect(second.checkoutId).not.toBe(first.checkoutId)
    expect(ctx.gw.calls.createSubscription).toHaveLength(2)
    // O checkout da vaga 2 recomeçou só com a chave dela.
    expect(ctx.checkouts.get(second.checkoutId)?.originKeys).toEqual(['extra-profile:2'])
    const stale = await inspect(ctx, PE, { kind: 'extra-profile', slot: 1 })
    expect(stale.status).toBe(409)
    expect(await errorOf(stale)).toBe('EXTRA_PROFILE_SLOT_TAKEN')
    expect(rowsOf(ctx)).toHaveLength(0)
  })

  test('sem plano: FAMILY_PLAN_REQUIRED; com 3 ativos: EXTRA_PROFILE_LIMIT; por outra origem: 403', async () => {
    const none = setup('2026-09-10T15:00:00.000Z')
    const refused = await inspect(none, PE, { kind: 'extra-profile', slot: 1 })
    expect(refused.status).toBe(409)
    expect(await errorOf(refused)).toBe('FAMILY_PLAN_REQUIRED')
    expect((await options(none)).extraProfiles).toMatchObject({ canBuy: false, reason: 'no-plan' })

    const full = setup('2026-09-10T15:00:00.000Z')
    await full.haveSubscription(KM, PERIOD)
    for (const id of ['pe-1', 'pe-2', 'pe-3']) await grantExtra(full, id)
    const limit = await inspect(full, PE, { kind: 'extra-profile', slot: 4 })
    expect(limit.status).toBe(400)
    const limitByState = await inspect(full, PE, { kind: 'extra-profile', slot: 3 })
    expect(await errorOf(limitByState)).toBe('EXTRA_PROFILE_LIMIT')
    expect((await options(full)).extraProfiles).toMatchObject({
      active: 3,
      nextSlot: null,
      canBuy: false,
      reason: 'limit',
    })

    for (const origin of [{ kind: 'community' }, { kind: 'offer', offerRef: PE.slug }, plan(PE)]) {
      const response = await inspect(full, PE, origin)
      expect(response.status).toBe(403)
      expect(await errorOf(response)).toBe('EXTRA_PROFILE_REQUIRES_PLANOS')
    }
    // A origem do perfil extra com outra oferta.
    const mismatch = await inspect(full, KM, { kind: 'extra-profile', slot: 1 })
    expect(await errorOf(mismatch)).toBe('ORIGIN_OFFER_MISMATCH')
    expect(full.gw.calls.createSubscription).toHaveLength(0)
  })

  test('duas abas na mesma vaga: uma cobrança só', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    const origin = { kind: 'extra-profile', slot: 1 }
    const a = await bodyOf<{ checkoutId: string }>(await inspect(ctx, PE, origin))
    const b = await bodyOf<{ checkoutId: string }>(await inspect(ctx, PE, origin))
    expect(a.checkoutId).toBe(b.checkoutId)
    const pay = () =>
      ctx.call('pay', { origin, offerRef: PE.slug, checkoutId: a.checkoutId, data: card(3990) })
    await Promise.all([pay(), pay()])
    expect(chargesOf(ctx)).toBe(1)
  })
})

describe('lote 15: não regressão', () => {
  test('a Comunidade pela origem community: igual a hoje, sem a elegibilidade nem troca', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    const { paid } = await openAndPay(ctx, KM, { kind: 'community' }, { ...card(9700) })
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.createSubscription[0]?.input).toMatchObject({ amountInCents: 9700 })
    expect(
      (ctx.gw.calls.createSubscription[0]?.input as Record<string, unknown>)
        .firstChargeAmountInCents,
    ).toBeUndefined()
    expect(ctx.eligibilityCalls()).toBe(0)
    expect(rowsOf(ctx)).toHaveLength(0)
    expect(((await paid.json()) as { planChange?: unknown }).planChange).toBeUndefined()
  })

  test('o plano pelo código por origem que não é a inscrição nem a tela Planos continua 403', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    const response = await inspect(ctx, CM, { kind: 'community' })
    expect(response.status).toBe(403)
    expect(await errorOf(response)).toBe('CODE_PLAN_REQUIRES_INSTITUTION')
  })

  test('plan-options e plan-change: só a conta Kids; corpo torto 400', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    const adult = { ...account, audience: 'adult' }
    for (const [action, body] of [
      ['plan-options', { account: adult }],
      ['plan-change', { account: adult, data: { op: 'cancel', changeId: crypto.randomUUID() } }],
    ] as const) {
      const response = await handleMemberCommerce(request(body), action, ctx.deps)
      expect(response.status).toBe(404)
    }
    const bad = await ctx.call('plan-change', { data: { op: 'schedule' } })
    expect(bad.status).toBe(400)
    const unauthorized = await handleMemberCommerce(
      new Request('http://funnel/x', { method: 'POST', body: JSON.stringify({ account }) }),
      'plan-options',
      ctx.deps,
    )
    expect(unauthorized.status).toBe(401)
  })

  test('leitura incompleta (payments fora): plan-options com estado unknown; a troca recusa com 503', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    ctx.subs.clear()
    const view = await options(ctx)
    expect(view.current).toEqual({ state: 'unknown' })
    expect(view.targets.every((t) => t.mode === 'not-allowed' && t.reason === 'unknown')).toBe(true)
    const refused = await inspect(ctx, KM, plan(KM))
    expect(refused.status).toBe(503)
    expect(await errorOf(refused)).toBe('PAYMENTS_UNAVAILABLE')
    const scheduled = await schedule(ctx, C6.slug)
    expect(scheduled.status).toBe(503)
  })
})

describe('lote 16: a cortesia no estado do plano', () => {
  test('a cortesia sozinha: manual com o código e a validade; todo alvo é manual-plan', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    // A família da cortesia tem a inscrição elegível (a da cortesia): o código não é recusado antes.
    ctx.eligible(true)
    ctx.access.push({
      productId: '30000000-0000-4000-8000-0000000000f1',
      offerId: CM.id,
      subscriptionId: null,
      expiresAt: '2026-10-03T03:00:00.000Z',
      grantedAt: '2026-09-01T12:00:00.000Z',
      accessType: 'all_kids_courses',
      courseRef: null,
      kind: 'manual',
      origin: 'institution-courtesy',
    })
    const view = await options(ctx)
    expect(view.current).toEqual({
      state: 'manual',
      sku: 'plano-familia-codigo',
      courtesy: { accessUntil: '2026-10-03T03:00:00.000Z' },
    })
    expect(view.targets.length).toBeGreaterThan(0)
    expect(view.targets.every((t) => t.mode === 'not-allowed' && t.reason === 'manual-plan')).toBe(
      true,
    )
    // Pedido guardado sobre a cortesia: recusado (a troca é pelo Atendimento).
    const scheduled = await schedule(ctx, KM.slug)
    expect(scheduled.status).toBe(409)
  })

  test('no último dia do mês da cortesia, a conta compra a Comunidade e o plano pelo código (sem 409 do grupo)', async () => {
    for (const offer of [KM, CM]) {
      clearOfferCache()
      clearPrimaryOfferCache()
      const ctx = setup('2026-09-30T15:00:00.000Z')
      ctx.eligible(true)
      // Uma compra antiga, paga e concedida, segura a reivindicação do grupo.
      ctx.gw.setStatus('PAID')
      const lead = await ctx.state.repo.createLead('kids/member-commerce')
      await ctx.state.repo.updateLead(lead.id, {
        buyerUserId: ACCOUNT,
        offerRef: C6.slug,
        paymentId: crypto.randomUUID(),
        paidAt: new Date('2026-01-10T12:00:00.000Z'),
        membersGrantedAt: new Date('2026-01-10T12:00:01.000Z'),
      })
      ctx.claims.set(`${ACCOUNT}:${FAMILY_PLAN_CLAIM_KEY}`, {
        accountId: ACCOUNT,
        productId: FAMILY_PLAN_CLAIM_KEY,
        checkoutId: crypto.randomUUID(),
        leadId: lead.id,
        createdAt: new Date('2026-01-10T12:00:00.000Z'),
      })
      // A cortesia de setembro (vale até 3/10, com a folga).
      ctx.access.push({
        productId: '30000000-0000-4000-8000-0000000000f1',
        offerId: CM.id,
        subscriptionId: null,
        expiresAt: '2026-10-03T03:00:00.000Z',
        grantedAt: '2026-09-01T12:00:00.000Z',
        accessType: 'all_kids_courses',
        courseRef: null,
        kind: 'manual',
        origin: 'institution-courtesy',
      })
      const { paid } = await openAndPay(ctx, offer, plan(offer), card(offer.priceCents))
      expect({ offer: offer.slug, status: paid.status }).toEqual({ offer: offer.slug, status: 200 })
      expect(ctx.gw.calls.createSubscription).toHaveLength(1)
    }
  })

  test('a assinatura paga vence a cortesia; a compra sem origem fica igual à de hoje', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    const sozinha = await options(ctx)
    expect(sozinha.current).toMatchObject({ state: 'active', sku: 'plano-familia-codigo' })
    ctx.access.push({
      productId: '30000000-0000-4000-8000-0000000000f1',
      offerId: CM.id,
      subscriptionId: null,
      expiresAt: '2026-10-03T03:00:00.000Z',
      grantedAt: '2026-09-01T12:00:00.000Z',
      accessType: 'all_kids_courses',
      courseRef: null,
      kind: 'manual',
      origin: 'institution-courtesy',
    })
    const comCortesia = await options(ctx)
    expect(comCortesia.current).toEqual(sozinha.current)
  })
})

describe('lote 15: consertos da revisão', () => {
  test('1. cancelamento pedido e ainda não confirmado (requested, a antiga ACTIVE com cancelRequestedAt): a compra no dia espera; depois de confirmed, passa', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(true)
    ctx.gw.setPlanChangeCancelResult({
      status: 409,
      body: { error: { code: 'SUBSCRIPTION_CANCELLATION_PENDING', message: 'Aguardando.' } },
    })
    const { change } = await bodyOf<{ change: PlanChangeView }>(await schedule(ctx, CM.slug))
    expect(change).toMatchObject({ status: 'scheduled', oldCancel: 'requested' })
    // O payments marcou o pedido de cancelamento; a Efí ainda não confirmou.
    const view = ctx.subs.get(SUB_OLD)
    if (!view) throw new Error('assinatura ausente')
    ctx.subs.set(SUB_OLD, { ...view, cancelRequestedAt: '2026-09-10T15:00:00.000Z' })
    ctx.setNow('2026-10-03T13:00:00.000Z')
    const busy = await inspect(ctx, CM, plan(CM, change.id))
    expect(busy.status).toBe(409)
    expect(await errorOf(busy)).toBe('PLAN_CHANGE_BUSY')
    // O ciclo repete o pedido: confirmado (a Efí cancelou), a compra passa.
    ctx.gw.setPlanChangeCancelResult(null)
    await ctx.cycle('2026-10-03T13:05:00.000Z')
    expect(rowsOf(ctx)[0]).toMatchObject({ oldCancel: 'confirmed' })
    const { paid } = await openAndPay(ctx, CM, plan(CM, change.id), card(6990))
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.createSubscription).toHaveLength(1)
  })

  test('2. schedule com falha definitiva ao cancelar a antiga: o pedido é fechado e a família recebe 424 PLAN_CHANGE_CANCEL_FAILED', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(true)
    ctx.gw.setPlanChangeCancelResult({
      status: 404,
      body: { error: { code: 'SUBSCRIPTION_NOT_FOUND', message: 'Não encontrada.' } },
    })
    const refused = await schedule(ctx, CM.slug)
    expect(refused.status).toBe(424)
    const error = (await refused.json()) as { error: { code: string; message: string } }
    expect(error.error).toMatchObject({
      code: 'PLAN_CHANGE_CANCEL_FAILED',
      message:
        'Não conseguimos parar a renovação do plano atual agora. Nada mudou: tente de novo em instantes ou fale com o Atendimento.',
    })
    expect(rowsOf(ctx)).toHaveLength(1)
    expect(rowsOf(ctx)[0]).toMatchObject({ status: 'canceled', oldCancel: 'failed' })
    expect(ctx.alerts.at(-1)).toMatchObject({
      event: 'funnel.plan_change.old_cancel_failed',
      meta: {
        closed: 'canceled',
        status: 404,
        code: 'SUBSCRIPTION_NOT_FOUND',
        subscriptionId: SUB_OLD,
      },
    })
    expect((await options(ctx)).openChange).toBeNull()
    // Nada ficou guardado: a família pode pedir de novo.
    ctx.gw.setPlanChangeCancelResult(null)
    const again = await schedule(ctx, CM.slug)
    expect(again.status).toBe(200)
  })

  test('3. o cancelamento dentro do schedule usa o prazo curto; estourou: scheduled com pending e o ciclo termina com o prazo cheio', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    await ctx.haveSubscription(KM, PERIOD)
    ctx.eligible(true)
    ctx.gw.setPlanChangeCancelResult({
      status: 504,
      body: { error: { code: 'GATEWAY_TIMEOUT', message: 'gateway timeout' } },
    })
    const scheduled = await schedule(ctx, CM.slug)
    expect(scheduled.status).toBe(200)
    expect((await bodyOf<{ change: PlanChangeView }>(scheduled)).change).toMatchObject({
      status: 'scheduled',
      oldCancel: 'pending',
    })
    expect(ctx.gw.calls.planChangeCancels.map((c) => c.timeoutMs)).toEqual([12_000])
    ctx.gw.setPlanChangeCancelResult(null)
    await ctx.cycle('2026-09-10T15:11:00.000Z')
    // O ciclo, fora de requisição, chama com o prazo cheio do cliente (35 s).
    expect(ctx.gw.calls.planChangeCancels.map((c) => c.timeoutMs)).toEqual([12_000, undefined])
    expect(rowsOf(ctx)[0]).toMatchObject({ status: 'scheduled', oldCancel: 'confirmed' })
  })

  test('4. renovação antecipada dos 6 meses no CARTÃO: o grant também leva stackOnActiveSameOffer', async () => {
    const ctx = setup('2026-09-10T15:00:00.000Z')
    // A oferta ganhou o cartão pelo Admin.
    const c6Card: CommerceCatalogOffer = {
      ...C6,
      content: { paymentMethods: ['pix', 'card'], altOffer: { slug: CM.slug } },
    }
    const getOffer = ctx.gw.gateway.getOffer
    ctx.gw.gateway.getOffer = async (ref) =>
      ref === C6.slug || ref === C6.id ? { status: 200, body: c6Card } : getOffer(ref)
    await ctx.haveOneTime(C6, '2026-10-01T03:00:00.000Z')
    ctx.eligible(true)
    ctx.gw.setStatus('PAID')
    const { paid } = await openAndPay(ctx, C6, plan(C6), {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: contactData,
      expectedPriceCents: 39900,
    })
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.create).toHaveLength(1)
    expect((ctx.gw.calls.create[0]?.input as { method: string }).method).toBe('CREDIT_CARD')
    expect(ctx.gw.calls.grant.at(-1)?.input).toMatchObject({
      offerRef: C6.slug,
      stackOnActiveSameOffer: true,
    })
  })

  test('5. a própria linha paying reaproveitada leva a cotação de agora (crédito, 1ª cobrança e preço)', async () => {
    const ctx = setup('2026-09-03T15:00:00.000Z')
    await ctx.haveSubscription(CM, PERIOD)
    const opened = await bodyOf<{ checkoutId: string }>(await inspect(ctx, KM, plan(KM)))
    const checkout = ctx.checkouts.get(opened.checkoutId)
    if (!checkout) throw new Error('checkout ausente')
    // Uma linha desta mesma compra, gravada com uma cotação velha (outro dia).
    const stale = await ctx.store.withProductLock(ACCOUNT, FAMILY_PLAN_CLAIM_KEY, (unit) =>
      unit.planChanges.insert({
        accountId: ACCOUNT,
        status: 'paying',
        mode: 'now',
        reason: 'upgrade',
        fromSku: 'plano-familia-codigo',
        toSku: 'comunidade-dos-criadores',
        fromOfferSlug: CM.slug,
        toOfferSlug: KM.slug,
        toOfferId: KM.id,
        fromKind: 'subscription',
        fromSubscriptionId: SUB_OLD,
        fromPaidPaymentId: crypto.randomUUID(),
        fromPaidUntil: new Date(PERIOD.endsAt),
        toPriceCents: 9500,
        creditCents: 5000,
        firstChargeCents: 4500,
        availableOn: null,
        oldCancel: 'pending',
        newLeadId: checkout.leadId,
        contactName: 'Ana Souza',
        contactEmail: 'ana@example.com',
      }),
    )
    const paid = await ctx.call('pay', {
      origin: plan(KM),
      offerRef: KM.slug,
      checkoutId: opened.checkoutId,
      data: card(2710),
    })
    expect(paid.status).toBe(200)
    expect(ctx.gw.calls.createSubscription[0]?.input).toMatchObject({
      amountInCents: 9700,
      firstChargeAmountInCents: 2710,
    })
    expect(rowsOf(ctx)).toHaveLength(1)
    expect(rowsOf(ctx)[0]).toMatchObject({
      id: stale?.id,
      status: 'completed',
      creditCents: 6990,
      firstChargeCents: 2710,
      toPriceCents: 9700,
      fromPaidPaymentId: PAY_OLD,
    })
  })
})
