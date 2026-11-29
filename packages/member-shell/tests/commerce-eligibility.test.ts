import { describe, expect, test } from 'bun:test'
import { CommerceCatalogOfferSchema } from '@sistemazero/core/commerce'
import {
  commerceEligibility,
  giftAlreadyIncluded,
  hasOngoingSubscription,
} from '../src/lib/commerce-eligibility'
import type { MySubscriptionView } from '../src/lib/subscription-card'

const offer = CommerceCatalogOfferSchema.parse({
  id: '20000000-0000-4000-8000-000000000001',
  slug: 'comunidade',
  name: 'Comunidade',
  status: 'active',
  isAvailable: true,
  priceCents: 9900,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  installmentsMax: null,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: {
    id: '30000000-0000-4000-8000-000000000001',
    sku: 'COMUNIDADE',
    name: 'Comunidade',
    status: 'active',
    audience: 'kids',
  },
  content: null,
  includes: [],
})
describe('ofertas para a família', () => {
  test.each([
    'paid',
    'manual',
    'gift',
  ] as const)('a chave mestra Kids inclui o presente, origem %s', (kind) => {
    expect(
      giftAlreadyIncluded(
        [
          {
            productId: 'comunidade',
            offerId: null,
            expiresAt: null,
            kind,
            accessType: 'all_kids_courses',
          },
        ],
        'cade-todo-mundo',
        'kids',
      ),
    ).toBe(true)
  })
  test('assinatura cancelada sem período pago não bloqueia nova oferta; pendência e período pago permanecem protegidos', () => {
    const subscription: MySubscriptionView = {
      id: 'legacy',
      status: 'CANCELED',
      intervalMonths: 1,
      repeats: null,
      amountInCents: '9900',
      currency: 'BRL',
      card: { brand: 'visa', last4: '1111' },
      cyclesCompleted: 1,
      lastChargeAt: null,
      description: null,
      canceledAt: '2026-01-01',
      createdAt: '2025-01-01',
      pendingOperation: null,
      billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null },
    }
    const now = new Date('2026-11-19T12:00:00Z')
    expect(hasOngoingSubscription(subscription, now)).toBe(false)
    expect(hasOngoingSubscription({ ...subscription, status: 'PENDING' }, now)).toBe(true)
    expect(
      hasOngoingSubscription(
        { ...subscription, pendingOperation: { kind: 'CANCEL', state: 'UNKNOWN' } },
        now,
      ),
    ).toBe(true)
    expect(
      hasOngoingSubscription(
        {
          ...subscription,
          billing: {
            ...subscription.billing,
            paidPeriod: { startsAt: '2026-11-01T12:00:00Z', endsAt: '2026-12-01T12:00:00Z' },
          },
        },
        now,
      ),
    ).toBe(true)
  })
  test('quem já tem acesso pago ou manual gerencia o acesso em vez de comprar novamente', () => {
    expect(
      commerceEligibility(
        offer,
        [{ productId: offer.product.id, offerId: offer.id, kind: 'paid', expiresAt: null }],
        [],
      ).kind,
    ).toBe('manage')
    expect(
      commerceEligibility(
        offer,
        [{ productId: offer.product.id, offerId: offer.id, kind: 'manual', expiresAt: null }],
        [],
      ).kind,
    ).toBe('manage')
  })
  test('o presente permite a assinatura e preserva a data do benefício atual', () => {
    expect(
      commerceEligibility(
        offer,
        [
          {
            productId: offer.product.id,
            offerId: offer.id,
            kind: 'gift',
            expiresAt: '2026-11-26T12:00:00Z',
          },
        ],
        [],
      ),
    ).toEqual({ kind: 'purchase', giftEndsAt: '2026-11-26T12:00:00Z' })
  })
  test('um curso isolado não é confundido com assinatura da comunidade', () => {
    expect(
      commerceEligibility(
        offer,
        [{ productId: 'outro-curso', offerId: null, kind: 'paid', expiresAt: null }],
        [],
      ).kind,
    ).toBe('purchase')
  })
})

// Lote 13 (Famílias e Escolas, 29/11/2026): o plano pelo código e a Comunidade Kids são um GRUPO.
describe('lote 13: um plano da família por conta', () => {
  const productFor = (sku: string, id: string, slug: string) =>
    CommerceCatalogOfferSchema.parse({
      ...offer,
      id: `20000000-0000-4000-8000-00000000000${id}`,
      slug,
      product: { ...offer.product, id: `30000000-0000-4000-8000-00000000000${id}`, sku },
    })
  const community = productFor('comunidade-dos-criadores', '2', 'comunidade-dos-criadores-mensal')
  const codePlan = productFor('plano-familia-codigo', '3', 'plano-familia-codigo-mensal')
  const extraProfile = productFor('perfil-extra', '4', 'perfil-extra-mensal')
  const ongoing: MySubscriptionView = {
    id: 'sub-1',
    status: 'ACTIVE',
    intervalMonths: 1,
    repeats: null,
    amountInCents: '9700',
    currency: 'BRL',
    card: { brand: 'visa', last4: '1111' },
    cyclesCompleted: 1,
    lastChargeAt: null,
    description: null,
    canceledAt: null,
    createdAt: '2026-11-01',
    pendingOperation: null,
    billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null },
  }
  const now = new Date('2026-11-29T12:00:00Z')
  // A matrícula do combo leva o produto do COMPONENTE (a chave-mestra), nunca o do plano.
  const componentAccess = (offerId: string, kind: 'paid' | 'manual' | 'gift' = 'paid') => ({
    productId: '40000000-0000-4000-8000-000000000001',
    offerId,
    kind,
    expiresAt: null,
    accessType: 'all_kids_courses',
  })

  test('assinatura em andamento da Comunidade segura a compra do plano pelo código (e vice-versa)', () => {
    expect(
      commerceEligibility(
        codePlan,
        [],
        [
          {
            subscription: ongoing,
            productId: community.product.id,
            productSku: community.product.sku,
          },
        ],
        now,
      ),
    ).toEqual({ kind: 'manage', reason: 'plan-group' })
    expect(
      commerceEligibility(
        community,
        [],
        [
          {
            subscription: ongoing,
            productId: codePlan.product.id,
            productSku: codePlan.product.sku,
          },
        ],
        now,
      ),
    ).toEqual({ kind: 'manage', reason: 'plan-group' })
  })
  test('o acesso pago ou manual vindo de uma oferta de plano segura o outro plano, pelo SKU da oferta', () => {
    const skus = new Map([[community.id, community.product.sku]])
    for (const kind of ['paid', 'manual'] as const)
      expect(
        commerceEligibility(codePlan, [componentAccess(community.id, kind)], [], now, skus),
      ).toEqual({ kind: 'manage', reason: 'plan-group' })
    // O plano de 6 meses (compra avulsa) também conta: o acesso dele segura a Comunidade.
    const sixMonths = new Map([['oferta-6-meses', codePlan.product.sku]])
    expect(
      commerceEligibility(community, [componentAccess('oferta-6-meses')], [], now, sixMonths),
    ).toEqual({ kind: 'manage', reason: 'plan-group' })
  })
  test('presente, assinatura encerrada, oferta sem SKU conhecido e o perfil extra não seguram o plano', () => {
    const skus = new Map([[community.id, community.product.sku]])
    expect(
      commerceEligibility(codePlan, [componentAccess(community.id, 'gift')], [], now, skus).kind,
    ).toBe('purchase')
    expect(
      commerceEligibility(
        codePlan,
        [],
        [
          {
            subscription: { ...ongoing, status: 'EXPIRED' },
            productId: community.product.id,
            productSku: community.product.sku,
          },
        ],
        now,
      ).kind,
    ).toBe('purchase')
    expect(commerceEligibility(codePlan, [componentAccess(community.id)], [], now).kind).toBe(
      'purchase',
    )
    expect(
      commerceEligibility(
        codePlan,
        [],
        [
          {
            subscription: ongoing,
            productId: extraProfile.product.id,
            productSku: extraProfile.product.sku,
          },
        ],
        now,
      ).kind,
    ).toBe('purchase')
  })
  test('fora do grupo nada muda: o perfil extra e um produto qualquer não olham os planos', () => {
    const skus = new Map([[community.id, community.product.sku]])
    expect(
      commerceEligibility(
        extraProfile,
        [componentAccess(community.id)],
        [
          {
            subscription: ongoing,
            productId: community.product.id,
            productSku: community.product.sku,
          },
        ],
        now,
        skus,
      ),
    ).toEqual({ kind: 'purchase', giftEndsAt: null })
    expect(
      commerceEligibility(
        offer,
        [componentAccess(community.id)],
        [
          {
            subscription: ongoing,
            productId: community.product.id,
            productSku: community.product.sku,
          },
        ],
        now,
        skus,
      ),
    ).toEqual({ kind: 'purchase', giftEndsAt: null })
  })
  test('o mesmo produto continua com a resposta de sempre, sem o motivo do grupo', () => {
    expect(
      commerceEligibility(
        community,
        [{ productId: community.product.id, offerId: community.id, kind: 'paid', expiresAt: null }],
        [],
        now,
      ),
    ).toEqual({ kind: 'manage' })
  })
  // Revisão do lote 13: o PRÓPRIO plano nunca conta como "o outro". A família com o plano de 6
  // meses (Pix) ou com a Comunidade anual paga no Pix compra o período seguinte antes de vencer.
  test('o mesmo plano segue a decisão de antes: comprar o período seguinte continua possível', () => {
    const sixMonths = productFor('plano-familia-codigo', '5', 'plano-familia-codigo-6-meses')
    const sameCodePlan = CommerceCatalogOfferSchema.parse({
      ...sixMonths,
      product: { ...sixMonths.product, id: codePlan.product.id },
    })
    const skus = new Map([
      [sameCodePlan.id, 'plano-familia-codigo'],
      [community.id, community.product.sku],
    ])
    // O acesso do plano de 6 meses (produto do componente) não segura o mensal do mesmo plano.
    expect(
      commerceEligibility(codePlan, [componentAccess(sameCodePlan.id)], [], now, skus),
    ).toEqual({ kind: 'purchase', giftEndsAt: null })
    // A Comunidade anual paga no Pix não segura a Comunidade (o período seguinte).
    expect(commerceEligibility(community, [componentAccess(community.id)], [], now, skus)).toEqual({
      kind: 'purchase',
      giftEndsAt: null,
    })
    // A assinatura em andamento do MESMO produto segue no "já tem" de sempre, sem o motivo do grupo.
    expect(
      commerceEligibility(
        codePlan,
        [],
        [
          {
            subscription: ongoing,
            productId: codePlan.product.id,
            productSku: codePlan.product.sku,
          },
        ],
        now,
      ),
    ).toEqual({ kind: 'manage' })
    // O outro plano continua segurando, com o motivo.
    expect(commerceEligibility(codePlan, [componentAccess(community.id)], [], now, skus)).toEqual({
      kind: 'manage',
      reason: 'plan-group',
    })
  })
})
