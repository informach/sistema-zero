import { describe, expect, test } from 'bun:test'
import { clearOfferCache } from '../../src/server/catalog'
import { type CheckoutDeps, prepareSubscription } from '../../src/server/checkout'
import { formatPlanDay, oldCancelBackoffMs, requestOldCancel } from '../../src/server/family-plan'
import { canReleaseProductClaim } from '../../src/server/member-commerce-claim'
import { FAMILY_PLAN_CLAIM_KEY } from '../../src/server/member-commerce-plan-group'
import type { MemberCommerceUnit } from '../../src/server/member-commerce-store'
import { composeAfterGrant } from '../../src/server/members-grant'
import { parsePurchasedOfferSnapshot } from '../../src/server/purchased-offer-snapshot'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

// Lote 15: as peças do funil da troca de plano, uma a uma (contrato, seção 12, "Unidades").

const ACCOUNT = '10000000-0000-4000-8000-000000000001'

describe('canReleaseProductClaim com replacing (a reivindicação do plano trocado)', () => {
  async function claimedBy(offerRef: string, subscriptionId: string | null, granted = true) {
    const state = createFakeRepo()
    const gw = createFakeGateway()
    const called: string[] = []
    gw.gateway.getSubscription = async () => {
      called.push('subscription')
      return { status: 200, body: { status: 'ACTIVE' } }
    }
    gw.gateway.getPayment = async () => {
      called.push('payment')
      return { status: 200, body: { status: 'PAID' } }
    }
    gw.gateway.getCommerceAccess = async () => {
      called.push('access')
      return { status: 200, body: { items: [] } }
    }
    const lead = await state.repo.createLead('kids/member-commerce')
    await state.repo.updateLead(lead.id, {
      buyerUserId: ACCOUNT,
      offerRef,
      paymentId: crypto.randomUUID(),
      paidAt: new Date('2026-08-01T12:00:00.000Z'),
      ...(granted ? { membersGrantedAt: new Date('2026-08-01T12:00:01.000Z') } : {}),
      ...(subscriptionId ? { subscriptionId } : {}),
    })
    const unit = {
      repo: state.repo,
      claim: {
        accountId: ACCOUNT,
        productId: FAMILY_PLAN_CLAIM_KEY,
        checkoutId: crypto.randomUUID(),
        leadId: lead.id,
        createdAt: new Date(),
      },
    } as unknown as MemberCommerceUnit
    return { unit, gw, lead, called }
  }
  const community = { id: '30000000-0000-4000-8000-000000000014', sku: 'comunidade-dos-criadores' }

  test('o lead da assinatura trocada (pago e concedido) libera só pelo banco, sem chamar a borda', async () => {
    const { unit, gw, lead, called } = await claimedBy('plano-familia-codigo-mensal', 'sub-old')
    const release = await canReleaseProductClaim(unit, gw.gateway, ACCOUNT, community, new Map(), {
      replacingLeadIds: [lead.id],
      replacingSku: 'plano-familia-codigo',
    })
    expect(release).toBe(true)
    expect(called).toEqual([])
  })

  test('o plano avulso trocado é reconhecido pela oferta que o lead comprou', async () => {
    const { unit, gw, called } = await claimedBy('plano-familia-codigo-6-meses', null)
    const release = await canReleaseProductClaim(unit, gw.gateway, ACCOUNT, community, new Map(), {
      replacingOfferSlug: 'plano-familia-codigo-6-meses',
      replacingSku: 'plano-familia-codigo',
    })
    expect(release).toBe(true)
    expect(called).toEqual([])
  })

  test('sem replacing, ou lead de outra compra, ou ainda sem a concessão: a regra de sempre segura', async () => {
    const renewing = await claimedBy('plano-familia-codigo-mensal', 'sub-old')
    expect(
      await canReleaseProductClaim(
        renewing.unit,
        renewing.gw.gateway,
        ACCOUNT,
        community,
        new Map(),
      ),
    ).toBe(false)
    const other = await claimedBy('comunidade-dos-criadores-mensal', 'sub-x')
    expect(
      await canReleaseProductClaim(other.unit, other.gw.gateway, ACCOUNT, community, new Map(), {
        replacingLeadIds: ['outro-lead'],
        replacingOfferSlug: 'plano-familia-codigo-mensal',
      }),
    ).toBe(false)
    const pending = await claimedBy('plano-familia-codigo-mensal', 'sub-old', false)
    expect(
      await canReleaseProductClaim(
        pending.unit,
        pending.gw.gateway,
        ACCOUNT,
        community,
        new Map(),
        {
          replacingLeadIds: [pending.lead.id],
        },
      ),
    ).toBe(false)
  })
})

describe('o retrato da compra com o crédito da troca e a renovação antecipada', () => {
  const base = {
    version: 1,
    offerId: 'offer-km',
    offerSlug: 'comunidade-dos-criadores-mensal',
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    accessMode: 'billing_cycle',
    accessDurationValue: null,
    accessDurationUnit: null,
    listPriceCents: 9700,
    couponCode: null,
    discountCents: 0,
    chargedPriceCents: 9700,
    currency: 'BRL',
    guaranteeDays: 7,
    termsVersion: 'qa',
  }

  test('o crédito fecha a conta: preço − desconto − crédito = cobrado', () => {
    expect(
      parsePurchasedOfferSnapshot({
        ...base,
        planChangeCreditCents: 6990,
        chargedPriceCents: 2710,
      }),
    ).not.toBeNull()
    expect(
      parsePurchasedOfferSnapshot({
        ...base,
        planChangeCreditCents: 6990,
        chargedPriceCents: 9700,
      }),
    ).toBeNull()
    expect(parsePurchasedOfferSnapshot({ ...base, planChangeCreditCents: 0 })).toBeNull()
    // O crédito só existe na assinatura.
    expect(
      parsePurchasedOfferSnapshot({
        ...base,
        pricingMode: 'one_time',
        billingIntervalMonths: null,
        accessMode: 'fixed',
        accessDurationValue: 6,
        accessDurationUnit: 'months',
        planChangeCreditCents: 100,
        chargedPriceCents: 9600,
      }),
    ).toBeNull()
  })

  test('stackOnActiveSameOffer só como true; o retrato antigo continua lido', () => {
    expect(parsePurchasedOfferSnapshot({ ...base, stackOnActiveSameOffer: true })).not.toBeNull()
    expect(parsePurchasedOfferSnapshot({ ...base, stackOnActiveSameOffer: false })).toBeNull()
    expect(parsePurchasedOfferSnapshot(base)).not.toBeNull()
  })
})

describe('prepareSubscription com firstChargeCents (a troca na hora)', () => {
  const slug = 'comunidade-dos-criadores-mensal'
  async function prepare(extra: Partial<CheckoutDeps>, body: Record<string, unknown> = {}) {
    clearOfferCache()
    const state = createFakeRepo()
    const gw = createFakeGateway()
    gw.setOfferConfig(slug, {
      priceCents: 9700,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      productSku: 'comunidade-dos-criadores',
    })
    gw.addCoupon('DESCONTO', 1000)
    const lead = await state.repo.createLead('kids/member-commerce')
    const deps: CheckoutDeps = {
      repo: state.repo,
      gateway: gw.gateway,
      leadId: lead.id,
      termsVersion: 'qa',
      resolveOffer: () => ({
        offerSlug: slug,
        productName: 'Comunidade',
        productSku: 'comunidade-dos-criadores',
      }),
      ...extra,
    }
    const request = new Request('http://member-commerce/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        token: 'token',
        brand: 'visa',
        last4: '1111',
        attemptId: 'a1',
        contact: {
          nome: 'Ana Souza',
          email: 'ana@example.com',
          cpf: '52998224725',
          telefone: '11988887777',
        },
        birth: '1990-05-10',
        address: {
          street: 'Rua das Flores',
          number: '100',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
        offerSlug: slug,
        ...body,
      }),
    })
    return prepareSubscription(request, deps)
  }

  test('manda o preço cheio na recorrência e a 1ª cobrança com o crédito, com o id da troca', async () => {
    const plan = await prepare({
      firstChargeCents: 2710,
      expectedPriceCents: 2710,
      planChangeId: 'troca-1',
    })
    if (plan instanceof Response) throw new Error(await plan.text())
    const body = JSON.parse(plan.bodyJson) as Record<string, unknown>
    expect(body).toMatchObject({
      amountInCents: 9700,
      firstChargeAmountInCents: 2710,
      intervalMonths: 1,
    })
    expect((body.metadata as Record<string, unknown>).planChangeId).toBe('troca-1')
    expect(plan.paymentContext.offerSnapshot).toMatchObject({
      planChangeCreditCents: 6990,
      chargedPriceCents: 2710,
    })
  })

  test('crédito zero: preço cheio, sem firstChargeAmountInCents (o payments exige menor)', async () => {
    const plan = await prepare({ firstChargeCents: 9700, expectedPriceCents: 9700 })
    if (plan instanceof Response) throw new Error(await plan.text())
    const body = JSON.parse(plan.bodyJson) as Record<string, unknown>
    expect(body.firstChargeAmountInCents).toBeUndefined()
    expect(plan.paymentContext.offerSnapshot?.planChangeCreditCents).toBeUndefined()
  })

  test('recusa cupom e o valor esperado diferente da 1ª cobrança', async () => {
    const coupon = await prepare({ firstChargeCents: 2710 }, { couponCode: 'DESCONTO' })
    expect(coupon instanceof Response && coupon.status).toBe(422)
    const changed = await prepare({ firstChargeCents: 2710, expectedPriceCents: 9700 })
    expect(changed instanceof Response && changed.status).toBe(409)
  })

  test('sem troca: o cupom do checkout público segue como hoje', async () => {
    const plan = await prepare({}, { couponCode: 'DESCONTO' })
    if (plan instanceof Response) throw new Error(await plan.text())
    expect(JSON.parse(plan.bodyJson)).toMatchObject({
      amountInCents: 9700,
      firstChargeAmountInCents: 8700,
    })
  })
})

describe('as outras peças', () => {
  test('composeAfterGrant roda todos os passos e relança o primeiro erro', async () => {
    const ran: string[] = []
    const after = composeAfterGrant(
      async () => {
        ran.push('confirma')
        throw new Error('institutions fora')
      },
      undefined,
      async () => {
        ran.push('troca')
      },
    )
    await expect(after({ id: 'lead' } as Parameters<typeof after>[0])).rejects.toThrow(
      'institutions fora',
    )
    expect(ran).toEqual(['confirma', 'troca'])
  })

  test('requestOldCancel: o resultado de cada resposta do payments', async () => {
    const gw = createFakeGateway()
    const row = { id: 'troca', accountId: ACCOUNT, fromSubscriptionId: 'sub' }
    const outcome = async (status: number, body: unknown) => {
      gw.setPlanChangeCancelResult({ status, body })
      return (await requestOldCancel(gw.gateway, row)).state
    }
    expect(await outcome(200, { status: 'CANCELED' })).toBe('confirmed')
    expect(await outcome(200, { status: 'EXPIRED' })).toBe('confirmed')
    expect(await outcome(200, { status: 'ACTIVE' })).toBe('requested')
    expect(
      await outcome(409, { error: { code: 'SUBSCRIPTION_CANCELLATION_PENDING', message: '' } }),
    ).toBe('requested')
    for (const status of [500, 502, 503, 504, 408, 429])
      expect(await outcome(status, null)).toBe('pending')
    expect(await outcome(404, { error: { code: 'SUBSCRIPTION_NOT_FOUND', message: '' } })).toBe(
      'failed',
    )
    expect(await outcome(400, { error: { code: 'VALIDATION_ERROR', message: '' } })).toBe('failed')
    expect(await outcome(200, null)).toBe('pending')
    expect((await requestOldCancel(gw.gateway, { ...row, fromSubscriptionId: null })).state).toBe(
      'not-needed',
    )
  })

  test('a espera do cancelamento cresce até 2 h; as datas por extenso', () => {
    expect([1, 2, 3, 4, 5, 10].map((n) => oldCancelBackoffMs(n) / 60_000)).toEqual([
      10, 20, 40, 80, 120, 120,
    ])
    expect(formatPlanDay('2026-10-03', '2026-09-03')).toBe('3 de outubro')
    expect(formatPlanDay('2027-09-03', '2026-09-03')).toBe('3 de setembro de 2027')
  })
})
