import { beforeEach, describe, expect, test } from 'bun:test'
import { LEAD_COOKIE } from '../../src/lib/lead-session'
import { clearOfferCache } from '../../src/server/catalog'
import { quoteCheckout, startCard, startPix, startSubscription } from '../../src/server/checkout'
import { makeFulfill } from '../../src/server/fulfillment'
import { makeExtendMembersForCycle, makeGrantMembers } from '../../src/server/members-grant'
import { makeResolveOffer } from '../../src/server/offer'
import { clearPrimaryOfferCache } from '../../src/server/page-offer'
import type { PurchasedOfferSnapshotV2 } from '../../src/server/purchased-offer-snapshot'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { fakeAcceptedDeliveryPort } from '../fakes/accepted-delivery-port'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

const WEBHOOK_TOKEN = 'token-interno-do-gateway'
const CONTACT = {
  nome: 'Ana Souza',
  email: 'ana@example.com',
  cpf: '529.982.247-25',
  telefone: '(11) 98888-7777',
}
const ADDRESS = {
  street: 'Rua das Flores',
  number: '100',
  neighborhood: 'Centro',
  zipcode: '01001000',
  city: 'São Paulo',
  state: 'SP',
}
const SUB_CARD = {
  token: 'paytok-abc',
  brand: 'visa' as const,
  last4: '0087',
  attemptId: 'a1',
  contact: CONTACT,
  birth: '1990-05-10',
  address: ADDRESS,
}

// A oferta PRINCIPAL do funil nos testes é a MENSAL (assinatura); a ANUAL é a irmã.
const MONTHLY = 'clube-mensal'
const ANNUAL = 'clube-anual'

function deps(
  repo: ReturnType<typeof createFakeRepo>['repo'],
  gw: ReturnType<typeof createFakeGateway>,
  offerSlug = MONTHLY,
) {
  const checkout = {
    repo,
    gateway: gw.gateway,
    resolveOffer: () => ({
      offerSlug,
      productName: 'Clube dos Criadores',
      productSku: 'clube-dos-criadores',
    }),
    fulfill: makeFulfill({ repo, gateway: gw.gateway }),
    grantMembers: makeGrantMembers({
      gateway: gw.gateway,
      resolveOffer: () => ({ offerSlug }),
      repo,
    }),
  }
  return {
    ...checkout,
    deliverAcceptedPurchase: fakeAcceptedDeliveryPort(() => checkout),
  }
}

function req(cookie?: string, body?: unknown): Request {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (cookie) headers.cookie = cookie
  return new Request('http://localhost/api/checkout/subscription', {
    method: 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

const cookieFor = (id: string) => `${LEAD_COOKIE}=${id}`

function subscriptionGateway() {
  const gw = createFakeGateway()
  gw.setOfferConfig(MONTHLY, {
    priceCents: 4700,
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    altOffer: { slug: ANNUAL, label: 'Economize no anual' },
  })
  gw.setOfferConfig(ANNUAL, {
    priceCents: 47000,
    pricingMode: 'subscription',
    billingIntervalMonths: 12,
    altOffer: { slug: MONTHLY },
  })
  return gw
}

async function readyLead(repo: ReturnType<typeof createFakeRepo>['repo']) {
  const { id } = await repo.createLead()
  await repo.updateLead(id, {
    nome: 'Ana Souza',
    email: 'ana@example.com',
    telefone: '11999998888',
  })
  return id
}

beforeEach(() => {
  // O cache da oferta ativa é por SLUG e vive no módulo — configs diferentes por
  // caso de teste precisam de cache limpo.
  clearOfferCache()
})

describe('POST /api/checkout/subscription', () => {
  test('prévia do cupom usa o plano escolhido e recusa oferta fora do alternador', async () => {
    const { repo } = createFakeRepo()
    const gw = subscriptionGateway()
    gw.addCoupon('FIRST10', 1000)
    const id = await readyLead(repo)
    const response = await quoteCheckout(
      req(cookieFor(id), { offerSlug: ANNUAL, couponCode: 'FIRST10' }),
      deps(repo, gw),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ ok: true, finalPriceCents: 46000 })
    const forged = await quoteCheckout(
      req(cookieFor(id), { offerSlug: 'outro-curso', couponCode: 'FIRST10' }),
      deps(repo, gw),
    )
    expect(forged.status).toBe(400)
    expect(gw.calls.createSubscription).toHaveLength(0)
  })
  test.each([
    MONTHLY,
    ANNUAL,
  ])('cupom em %s reduz a primeira cobrança e preserva o preço das renovações', async (offerSlug) => {
    const { repo, payments } = createFakeRepo()
    const gw = subscriptionGateway()
    gw.addCoupon('FIRST10', 1000)
    const id = await readyLead(repo)
    const response = await startSubscription(
      req(cookieFor(id), { ...SUB_CARD, offerSlug, couponCode: 'FIRST10' }),
      deps(repo, gw),
    )
    expect(response.status).toBe(200)
    const full = offerSlug === MONTHLY ? 4700 : 47000
    expect(gw.calls.createSubscription[0]?.input).toMatchObject({
      amountInCents: full,
      firstChargeAmountInCents: full - 1000,
      metadata: { couponCode: 'FIRST10' },
    })
    const body = (await response.json()) as { paymentId: string }
    expect(payments.get(body.paymentId)?.couponCode).toBe('FIRST10')
    expect(payments.get(body.paymentId)?.offerSnapshot).toMatchObject({
      pricingMode: 'subscription',
    })
  })
  test.each([
    ['kids/comunidade-dos-criadores', 'kids'],
    ['pro/comunidade-dos-criadores', 'adult'],
    ['kids/not-a-registered-funnel', undefined],
    [null, undefined],
  ] as const)('compra fixa público pela origem registrada, sem inferir pelo nome/SKU: %s', async (funnel, expectedAudience) => {
    const { repo } = createFakeRepo()
    const { id } = await repo.createLead(funnel)
    const gw = subscriptionGateway()
    const response = await startSubscription(
      req(cookieFor(id), { ...SUB_CARD, billingAudience: 'forged-browser-value' }),
      deps(repo, gw),
    )
    expect(response.status).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(1)
    expect(gw.calls.createSubscription[0]?.input).toMatchObject({
      metadata: expectedAudience
        ? {
            billingAudience: expectedAudience,
            billingAudienceSource: 'funnel-registry-v1',
            billingFunnelKey: funnel,
          }
        : { sku: 'clube-dos-criadores' },
    })
    const input = gw.calls.createSubscription[0]?.input
    if (
      !input ||
      typeof input !== 'object' ||
      !('metadata' in input) ||
      !input.metadata ||
      typeof input.metadata !== 'object'
    )
      throw new Error('Missing canonical metadata')
    if (!expectedAudience) {
      expect('billingAudience' in input.metadata).toBe(false)
      expect('billingAudienceSource' in input.metadata).toBe(false)
    }
  })
  test('cria a assinatura (mensal), grava subscription no lead e marca pago no ACTIVE', async () => {
    const { repo, leads, events, payments } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const res = await startSubscription(req(cookieFor(id), SUB_CARD), deps(repo, gw))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      subscriptionId: string
      status: string
      paymentId: string | null
      paymentStatus: string | null
    }
    expect(body.subscriptionId).toBe('sub-1')
    expect(body.status).toBe('ACTIVE')
    expect(body.paymentId).toBe('pay-sub-1')
    expect(body.paymentStatus).toBe('PAID')

    // Corpo da criação: preço autoritativo + pagador completo + cartão sem parcelas.
    const input = gw.calls.createSubscription[0]?.input as {
      amountInCents: number
      intervalMonths: number
      customer: { birth: string; address: Record<string, string>; phone: string }
      card: Record<string, string>
    }
    expect(input.amountInCents).toBe(4700)
    expect(input.intervalMonths).toBe(1)
    expect(input.customer.birth).toBe('1990-05-10')
    expect(input.customer.address.street).toBe('Rua das Flores')
    expect(input.card).toEqual({ token: 'paytok-abc', brand: 'visa', last4: '0087' })
    expect(gw.calls.createSubscription[0]?.idempotencyKey).toBe(`funil-${id}-sub-a1`)

    // Lead: assinatura + 1º ciclo registrados; pago; evento de confirmação.
    const lead = leads.get(id)
    expect(lead?.subscriptionId).toBe('sub-1')
    expect(lead?.subscriptionIntervalMonths).toBe(1)
    expect(lead?.paymentId).toBe('pay-sub-1')
    expect(lead?.paidAt).not.toBeNull()
    expect(payments.get('pay-sub-1')?.leadId).toBe(id)
    expect(payments.get('pay-sub-1')?.offerSnapshot).toMatchObject({
      version: 2,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
    } satisfies Partial<PurchasedOfferSnapshotV2>)
    expect(events.some((e) => e.step === 'checkout_subscription')).toBe(true)

    // Grant ramificado: o members recebe a ASSINATURA (cria/estende com validade).
    const grant = gw.calls.grant[0]?.input as {
      subscription?: { subscriptionId: string; intervalMonths: number | null }
      accessPolicy?: { mode: string; durationValue: number | null; durationUnit: string | null }
    }
    expect(grant.subscription).toEqual({ subscriptionId: 'sub-1', intervalMonths: 1 })
    expect(grant.accessPolicy).toEqual({
      mode: 'billing_cycle',
      durationValue: null,
      durationUnit: null,
    })
  })

  test('lead SEM telefone finaliza a assinatura pelo form (telefone vem do checkout, não 409)', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = subscriptionGateway()
    // Lead sem telefone (ex.: pré-checkout que não capturou o número). ANTES o handler
    // devolvia 409 "Telefone é obrigatório" e o form nem tinha o campo p/ corrigir.
    const { id } = await repo.createLead()
    await repo.updateLead(id, { nome: 'Ana Souza', email: 'ana@example.com' })

    const res = await startSubscription(req(cookieFor(id), SUB_CARD), deps(repo, gw))
    expect(res.status).toBe(200)

    // Telefone do FORM (fonte da verdade) grava no lead (mascarado, como o pré-checkout)...
    expect(leads.get(id)?.telefone).toBe('(11) 98888-7777')
    // ...e vai à Efí como dígitos, no customer da assinatura.
    const input = gw.calls.createSubscription[0]?.input as { customer: { phone: string } }
    expect(input.customer.phone).toBe('11988887777')
  })

  test('alternador: offerSlug da irmã ANUAL cobra a anual (12 meses)', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const res = await startSubscription(
      req(cookieFor(id), { ...SUB_CARD, offerSlug: ANNUAL }),
      deps(repo, gw),
    )
    expect(res.status).toBe(200)
    const input = gw.calls.createSubscription[0]?.input as {
      amountInCents: number
      intervalMonths: number
    }
    expect(input.amountInCents).toBe(47000)
    expect(input.intervalMonths).toBe(12)
    expect(leads.get(id)?.offerRef).toBe(ANNUAL)
    expect(leads.get(id)?.subscriptionIntervalMonths).toBe(12)
  })

  test('offerSlug FORJADO (não é a irmã linkada) → 400 e nada é cobrado', async () => {
    const { repo } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const res = await startSubscription(
      req(cookieFor(id), { ...SUB_CARD, offerSlug: 'oferta-de-outra-pessoa' }),
      deps(repo, gw),
    )
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('INVALID_OFFER')
    expect(gw.calls.createSubscription).toHaveLength(0)
  })

  test('oferta one_time → 409 NOT_SUBSCRIPTION', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway() // default: one_time
    const id = await readyLead(repo)

    const res = await startSubscription(req(cookieFor(id), SUB_CARD), deps(repo, gw))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('NOT_SUBSCRIPTION')
  })

  test('sem nascimento/endereço → 400 (a Efí exige o pagador completo)', async () => {
    const { repo } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const { birth: _b, ...noBirth } = SUB_CARD
    expect((await startSubscription(req(cookieFor(id), noBirth), deps(repo, gw))).status).toBe(400)
    const { address: _a, ...noAddress } = SUB_CARD
    expect((await startSubscription(req(cookieFor(id), noAddress), deps(repo, gw))).status).toBe(
      400,
    )
    expect(gw.calls.createSubscription).toHaveLength(0)
  })

  test('1ª cobrança PENDING (em análise) → não marca pago; polling/webhook fecham', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = subscriptionGateway()
    gw.setSubscriptionResult(201, {
      id: 'sub-1',
      status: 'PENDING',
      intervalMonths: 1,
      firstPayment: { id: 'pay-sub-1', status: 'PENDING' },
    })
    const id = await readyLead(repo)

    const res = await startSubscription(req(cookieFor(id), SUB_CARD), deps(repo, gw))
    expect(res.status).toBe(200)
    expect(leads.get(id)?.paidAt).toBeNull()
    expect(leads.get(id)?.subscriptionId).toBe('sub-1')
  })
})

describe('métodos por modo de oferta', () => {
  test('startCard recusa oferta de assinatura → 409 USE_SUBSCRIPTION', async () => {
    const { repo } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const res = await startCard(
      req(cookieFor(id), {
        token: 't',
        brand: 'visa',
        last4: '0087',
        installments: 1,
        attemptId: 'a1',
        contact: CONTACT,
      }),
      deps(repo, gw),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('USE_SUBSCRIPTION')
    expect(gw.calls.create).toHaveLength(0)
  })

  test('startPix em assinatura MENSAL → 409 SUBSCRIPTION_CARD_ONLY', async () => {
    const { repo } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const res = await startPix(req(cookieFor(id), { contact: CONTACT }), deps(repo, gw))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'SUBSCRIPTION_CARD_ONLY',
    )
  })

  test('startPix em assinatura ANUAL → cobra à vista e grava accessPeriodMonths 12', async () => {
    const { repo, payments } = createFakeRepo()
    const gw = subscriptionGateway()
    const id = await readyLead(repo)

    const res = await startPix(
      req(cookieFor(id), { contact: CONTACT, offerSlug: ANNUAL }),
      deps(repo, gw),
    )
    expect(res.status).toBe(200)
    const input = gw.calls.create[0]?.input as { amountInCents: number; method: string }
    expect(input.method).toBe('PIX')
    expect(input.amountInCents).toBe(47000)
    expect(payments.get('pay-1')?.accessPeriodMonths).toBe(12)
    expect(payments.get('pay-1')?.offerSnapshot).toMatchObject({
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      accessMode: 'fixed',
      accessDurationValue: 12,
      accessDurationUnit: 'months',
    } satisfies Partial<PurchasedOfferSnapshotV2>)
  })

  test('cupom no anual Pix reduz somente esta compra de 12 meses', async () => {
    const { repo } = createFakeRepo()
    const gw = subscriptionGateway()
    gw.addCoupon('PROMO10', 1000)
    const id = await readyLead(repo)

    const res = await startPix(
      req(cookieFor(id), { contact: CONTACT, offerSlug: ANNUAL, couponCode: 'PROMO10' }),
      deps(repo, gw),
    )
    expect(res.status).toBe(200)
    expect(gw.calls.create[0]?.input).toMatchObject({
      amountInCents: 46000,
      method: 'PIX',
      metadata: { couponCode: 'PROMO10' },
    })
  })
})

describe('grant ramificado (anual à vista)', () => {
  test('cobrança com accessPeriodMonths → grant leva accessPeriodMonths (sem subscription)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const { id } = await repo.createLead()
    await repo.updateLead(id, { buyerUserId: 'user-1', offerRef: ANNUAL })
    await repo.setPayment(id, 'pay-9', null, { offerRef: ANNUAL, accessPeriodMonths: 12 })
    await repo.markPaid(id, new Date())

    const grant = makeGrantMembers({
      gateway: gw.gateway,
      resolveOffer: () => ({ offerSlug: ANNUAL }),
      repo,
    })
    const lead = (await repo.getLead(id))!
    await grant(lead)

    const input = gw.calls.grant[0]?.input as {
      accessPeriodMonths?: number
      subscription?: unknown
    }
    expect(input.accessPeriodMonths).toBe(12)
    expect(input.subscription).toBeUndefined()
  })
})

describe('fiação do funil kids/comunidade-dos-criadores (catálogo → mensal + irmã anual)', () => {
  // Exercita a cadeia REAL: lead com o funil novo → makeResolveOffer (registry +
  // oferta principal do produto no catálogo) → oferta mensal → alternador pra irmã anual. A
  // mecânica genérica de assinatura já está coberta acima; aqui é a fiação do funil.
  const CDC_MENSAL = 'comunidade-dos-criadores-mensal'
  const CDC_ANUAL = 'comunidade-dos-criadores-anual'

  function cdcGateway() {
    clearPrimaryOfferCache()
    const gw = createFakeGateway()
    gw.setProductPrimary('comunidade-dos-criadores', CDC_MENSAL)
    gw.setOfferConfig(CDC_MENSAL, {
      priceCents: 9700,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      altOffer: { slug: CDC_ANUAL, label: 'Economize no anual' },
    })
    gw.setOfferConfig(CDC_ANUAL, {
      priceCents: 97000,
      pricingMode: 'subscription',
      billingIntervalMonths: 12,
      altOffer: { slug: CDC_MENSAL },
    })
    return gw
  }

  function cdcDeps(
    repo: ReturnType<typeof createFakeRepo>['repo'],
    gw: ReturnType<typeof createFakeGateway>,
  ) {
    const resolveOffer = makeResolveOffer(gw.gateway)
    return {
      repo,
      gateway: gw.gateway,
      resolveOffer,
      fulfill: makeFulfill({ repo, gateway: gw.gateway }),
      grantMembers: makeGrantMembers({ gateway: gw.gateway, resolveOffer, repo }),
    }
  }

  async function cdcLead(repo: ReturnType<typeof createFakeRepo>['repo']) {
    const { id } = await repo.createLead('kids/comunidade-dos-criadores')
    await repo.updateLead(id, {
      nome: 'Ana Souza',
      email: 'ana@example.com',
      telefone: '11999998888',
    })
    return id
  }

  test('assinatura mensal: a principal do produto resolve a oferta e cobra 9700 no intervalo 1', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = cdcGateway()
    const id = await cdcLead(repo)

    const res = await startSubscription(req(cookieFor(id), SUB_CARD), cdcDeps(repo, gw))
    expect(res.status).toBe(200)
    const input = gw.calls.createSubscription[0]?.input as {
      amountInCents: number
      intervalMonths: number
    }
    expect(input.amountInCents).toBe(9700)
    expect(input.intervalMonths).toBe(1)
    expect(leads.get(id)?.subscriptionIntervalMonths).toBe(1)
  })

  test('CTA do plano ANUAL (offerSlug da irmã) cobra 97000 no intervalo 12', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = cdcGateway()
    const id = await cdcLead(repo)

    const res = await startSubscription(
      req(cookieFor(id), { ...SUB_CARD, offerSlug: CDC_ANUAL }),
      cdcDeps(repo, gw),
    )
    expect(res.status).toBe(200)
    const input = gw.calls.createSubscription[0]?.input as {
      amountInCents: number
      intervalMonths: number
    }
    expect(input.amountInCents).toBe(97000)
    expect(input.intervalMonths).toBe(12)
    expect(leads.get(id)?.offerRef).toBe(CDC_ANUAL)
  })

  test('Pix no plano mensal → 409 SUBSCRIPTION_CARD_ONLY (só o anual tem à vista)', async () => {
    const { repo } = createFakeRepo()
    const gw = cdcGateway()
    const id = await cdcLead(repo)

    const res = await startPix(req(cookieFor(id), { contact: CONTACT }), cdcDeps(repo, gw))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'SUBSCRIPTION_CARD_ONLY',
    )
  })
})

describe('webhook: renovação de ciclo + falha de cobrança', () => {
  function webhookDeps(
    fake: ReturnType<typeof createFakeRepo>,
    gw: ReturnType<typeof createFakeGateway>,
  ) {
    const grantDeps = {
      gateway: gw.gateway,
      resolveOffer: () => ({ offerSlug: MONTHLY }),
      repo: fake.repo,
    }
    return {
      repo: fake.repo,
      internalToken: WEBHOOK_TOKEN,
      fulfill: makeFulfill({ repo: fake.repo, gateway: gw.gateway }),
      grantMembers: makeGrantMembers(grantDeps),
      extendMembersForCycle: makeExtendMembersForCycle(grantDeps),
    }
  }

  function whReq(body: unknown, deliveryId = 'd-1'): Request {
    return new Request('http://localhost/api/webhooks/payments', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': WEBHOOK_TOKEN,
        'x-delivery-id': deliveryId,
      },
      body: JSON.stringify(body),
    })
  }

  /** Lead JÁ pago com assinatura ativa (1º ciclo `pay-sub-1` no histórico). */
  async function paidSubscriber(fake: ReturnType<typeof createFakeRepo>) {
    const { id } = await fake.repo.createLead()
    await fake.repo.updateLead(id, {
      nome: 'Ana Souza',
      email: 'ana@example.com',
      telefone: '11999998888',
      offerRef: MONTHLY,
      buyerUserId: 'user-1',
      buyerIsNew: false,
      buyerRegisteredAt: new Date(),
      welcomeSentAt: new Date(),
      membersGrantedAt: new Date(),
    })
    await fake.repo.setSubscription(id, 'sub-1', 1)
    await fake.repo.setPayment(id, 'pay-sub-1', null, { offerRef: MONTHLY })
    await fake.repo.markPaid(id, new Date('2026-06-01T12:00:00Z'))
    return id
  }

  test('ciclo de RENOVAÇÃO: estende no members com o paidAt do ciclo, sem welcome', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    const id = await paidSubscriber(fake)

    const res = await handlePaymentWebhook(
      whReq({
        event: 'payment.paid',
        data: {
          paymentId: 'pay-cycle-2',
          subscriptionId: 'sub-1',
          paidAt: '2026-07-01T12:00:00Z',
        },
      }),
      webhookDeps(fake, gw),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { renewal?: boolean }).renewal).toBe(true)

    // Extensão: grant com a assinatura + o paidAt do CICLO (não o da 1ª compra).
    const grant = gw.calls.grant[0]?.input as {
      paymentId: string
      paidAt?: string
      subscription?: { subscriptionId: string }
    }
    expect(grant.paymentId).toBe('pay-cycle-2')
    expect(grant.paidAt).toBe('2026-07-01T12:00:00Z')
    expect(grant.subscription?.subscriptionId).toBe('sub-1')

    // Ciclo linkado ao histórico; NADA de welcome/fulfill re-disparado.
    expect(fake.payments.get('pay-cycle-2')?.leadId).toBe(id)
    expect(gw.calls.messages).toHaveLength(0)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
    expect(fake.processed.has('d-1')).toBe(true)
  })

  test('ciclo sem comprador confirmado fica pendente e não consome a entrega', async () => {
    const fake = createFakeRepo(),
      gw = createFakeGateway(),
      id = await paidSubscriber(fake)
    await fake.repo.updateLead(id, { buyerUserId: null })
    const delivery = 'cycle-owner-pending',
      event = {
        event: 'payment.paid',
        data: {
          paymentId: 'cycle-owner-2',
          subscriptionId: 'sub-1',
          paidAt: '2027-02-01T00:00:00.000Z',
        },
      }
    expect((await handlePaymentWebhook(whReq(event, delivery), webhookDeps(fake, gw))).status).toBe(
      502,
    )
    expect(fake.processed.has(delivery)).toBe(false)
    expect(gw.calls.grant).toHaveLength(0)
    await fake.repo.updateLead(id, { buyerUserId: 'user-1' })
    expect((await handlePaymentWebhook(whReq(event, delivery), webhookDeps(fake, gw))).status).toBe(
      200,
    )
    expect(fake.processed.has(delivery)).toBe(true)
    expect(gw.calls.grant).toHaveLength(1)
  })

  test('renovação recupera a cotação original quando o primeiro grant falhou', async () => {
    const fake = createFakeRepo(),
      gw = subscriptionGateway(),
      id = await readyLead(fake.repo)
    gw.setGrantStatus(503)
    expect(
      (await startSubscription(req(cookieFor(id), SUB_CARD), deps(fake.repo, gw))).status,
    ).toBe(200)
    expect((await fake.repo.getLead(id))?.membersGrantedAt).toBeNull()
    gw.setGrantStatus(200)
    await fake.repo.updateLead(id, { subscriptionIntervalMonths: 12 })
    const original = gw.gateway.purchaseQuote
    gw.gateway.purchaseQuote = async () => {
      throw new Error('Renewal must not requote edited catalog')
    }
    const extend = makeExtendMembersForCycle({
      repo: fake.repo,
      gateway: gw.gateway,
      resolveOffer: () => {
        throw new Error('Original contract must resolve its offer')
      },
    })
    const period = { startsAt: '2027-02-01T00:00:00.000Z', endsAt: '2027-03-01T00:00:00.000Z' }
    try {
      const response = await handlePaymentWebhook(
        whReq(
          {
            event: 'payment.paid',
            data: {
              paymentId: 'cycle-frozen-2',
              subscriptionId: 'sub-1',
              paidAt: period.startsAt,
              cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
            },
          },
          'cycle-frozen-delivery',
        ),
        { ...webhookDeps(fake, gw), extendMembersForCycle: extend },
      )
      expect(response.status).toBe(200)
      const grant = gw.calls.grant.at(-1)?.input
      expect(grant).toMatchObject({
        purchaseTermsVersion: expect.any(String),
        purchaseFulfillment: {
          version: 1,
          offerSlug: MONTHLY,
          items: [
            {
              fulfillment: {
                studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
              },
            },
          ],
        },
        subscription: { subscriptionId: 'sub-1', intervalMonths: 1, billingPeriod: period },
      })
    } finally {
      gw.gateway.purchaseQuote = original
    }
  })

  test('renovação quitada tarde leva período original ao Members e conserva paidAt financeiro', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    await paidSubscriber(fake)
    const period = { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' }
    const response = await handlePaymentWebhook(
      whReq({
        event: 'payment.paid',
        data: {
          paymentId: 'pay-cycle-2',
          subscriptionId: 'sub-1',
          paidAt: '2026-10-24T12:00:00.000Z',
          cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
        },
      }),
      webhookDeps(fake, gw),
    )
    expect(response.status).toBe(200)
    expect(gw.calls.grant[0]?.input).toMatchObject({
      paymentId: 'pay-cycle-2',
      paidAt: '2026-10-24T12:00:00.000Z',
      subscription: { subscriptionId: 'sub-1', intervalMonths: 1, billingPeriod: period },
    })
    expect(gw.calls.messages).toHaveLength(0)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
  })

  test('período em revisão não concede acesso; confirmação posterior não repete compra ou boas-vindas', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    await paidSubscriber(fake)
    const data = {
      paymentId: 'pay-cycle-2',
      subscriptionId: 'sub-1',
      paidAt: '2026-10-24T12:00:00.000Z',
    }
    const review = await handlePaymentWebhook(
      whReq(
        {
          event: 'payment.paid',
          data: {
            ...data,
            cycleAccess: { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' },
          },
        },
        'qa-review',
      ),
      webhookDeps(fake, gw),
    )
    expect(await review.json()).toMatchObject({ accessReviewRequired: true })
    expect(gw.calls.grant).toHaveLength(0)
    expect(fake.processed.has('qa-review')).toBe(true)
    const period = { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' }
    const confirmed = await handlePaymentWebhook(
      whReq(
        {
          event: 'payment.subscription_period_confirmed',
          data: { ...data, cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period } },
        },
        'qa-confirmed',
      ),
      webhookDeps(fake, gw),
    )
    expect(confirmed.status).toBe(200)
    expect(gw.calls.grant).toHaveLength(1)
    expect(gw.calls.grant[0]?.input).toMatchObject({ subscription: { billingPeriod: period } })
    expect(gw.calls.messages).toHaveLength(0)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
  })

  test('período malformado ou confirmação de outra assinatura não concede nem consome a entrega', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    await paidSubscriber(fake)
    const bad = await handlePaymentWebhook(
      whReq(
        {
          event: 'payment.paid',
          data: {
            paymentId: 'pay-cycle-2',
            subscriptionId: 'sub-1',
            cycleAccess: {
              version: 1,
              kind: 'VERIFIED_PERIOD',
              period: { startsAt: '2026-10-16T12:00:00.000Z', endsAt: '2026-09-16T12:00:00.000Z' },
            },
          },
        },
        'qa-bad',
      ),
      webhookDeps(fake, gw),
    )
    expect(bad.status).toBe(400)
    expect(fake.processed.has('qa-bad')).toBe(false)
    const wrong = await handlePaymentWebhook(
      whReq(
        {
          event: 'payment.subscription_period_confirmed',
          data: {
            paymentId: 'pay-sub-1',
            subscriptionId: 'wrong-sub',
            cycleAccess: {
              version: 1,
              kind: 'VERIFIED_PERIOD',
              period: { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' },
            },
          },
        },
        'qa-wrong',
      ),
      webhookDeps(fake, gw),
    )
    expect(wrong.status).toBe(409)
    expect(gw.calls.grant).toHaveLength(0)
    expect(fake.processed.has('qa-wrong')).toBe(false)
  })

  test('extend falhou → 502 GRANT_RETRY sem marcar a entrega (gateway re-entrega)', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    gw.setGrantStatus(502)
    await paidSubscriber(fake)

    const res = await handlePaymentWebhook(
      whReq({ event: 'payment.paid', data: { paymentId: 'pay-cycle-2', subscriptionId: 'sub-1' } }),
      webhookDeps(fake, gw),
    )
    expect(res.status).toBe(502)
    expect(fake.processed.has('d-1')).toBe(false)

    // Reentrega após o fix: o ciclo JÁ está no histórico → ainda é renovação.
    gw.setGrantStatus(200)
    const retry = await handlePaymentWebhook(
      whReq({ event: 'payment.paid', data: { paymentId: 'pay-cycle-2', subscriptionId: 'sub-1' } }),
      webhookDeps(fake, gw),
    )
    expect(retry.status).toBe(200)
    expect(((await retry.json()) as { renewal?: boolean }).renewal).toBe(true)
    expect(fake.processed.has('d-1')).toBe(true)
  })

  test('reentrega da 1ª cobrança (mesmo paymentId) segue o fluxo normal (backstop), não renovação', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    await paidSubscriber(fake)

    const res = await handlePaymentWebhook(
      whReq({ event: 'payment.paid', data: { paymentId: 'pay-sub-1', subscriptionId: 'sub-1' } }),
      webhookDeps(fake, gw),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { renewal?: boolean }).renewal).toBeUndefined()
  })

  test('resposta da criação PERDIDA: 1ª cobrança resolve pela assinatura e paga o lead', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    const { id } = await fake.repo.createLead()
    await fake.repo.updateLead(id, {
      nome: 'Ana Souza',
      email: 'ana@example.com',
      telefone: '11999998888',
      offerRef: MONTHLY,
    })
    // setSubscription persistiu mas o setPayment/markPaid não (crash no meio).
    await fake.repo.setSubscription(id, 'sub-1', 1)

    const res = await handlePaymentWebhook(
      whReq({ event: 'payment.paid', data: { paymentId: 'pay-sub-1', subscriptionId: 'sub-1' } }),
      webhookDeps(fake, gw),
    )
    expect(res.status).toBe(200)
    const lead = fake.leads.get(id)
    expect(lead?.paidAt).not.toBeNull()
    expect(lead?.paymentId).toBe('pay-sub-1')
    // Fluxo NORMAL de 1ª compra: comprador registrado + grant de assinatura.
    expect(gw.calls.ensureBuyer).toHaveLength(1)
    const grant = gw.calls.grant[0]?.input as { subscription?: { subscriptionId: string } }
    expect(grant.subscription?.subscriptionId).toBe('sub-1')
  })

  test('payment.failed é reconhecido sem avisos duplicados ou extensão de acesso pelo Funil', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    await paidSubscriber(fake)

    const res = await handlePaymentWebhook(
      whReq({
        event: 'payment.failed',
        data: { paymentId: 'pay-cycle-3', subscriptionId: 'sub-1' },
      }),
      webhookDeps(fake, gw),
    )
    expect(res.status).toBe(200)
    expect(fake.processed.has('d-1')).toBe(true)

    expect(gw.calls.messages).toHaveLength(0)
    expect(gw.calls.grant).toHaveLength(0)
  })

  test('payment.failed de assinatura desconhecida → 200 (nada a fazer), entrega marcada', async () => {
    const fake = createFakeRepo()
    const gw = createFakeGateway()
    const res = await handlePaymentWebhook(
      whReq({ event: 'payment.failed', data: { paymentId: 'pay-x', subscriptionId: 'sub-???' } }),
      webhookDeps(fake, gw),
    )
    expect(res.status).toBe(200)
    expect(gw.calls.messages).toHaveLength(0)
    expect(fake.processed.has('d-1')).toBe(true)
  })
})
