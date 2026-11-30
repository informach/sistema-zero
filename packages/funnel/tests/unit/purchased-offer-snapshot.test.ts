import { describe, expect, test } from 'bun:test'
import type { ResolvedCharge } from '../../src/server/catalog'
import {
  createPurchasedOfferSnapshot,
  parsePurchasedOfferSnapshot,
  purchasedOfferFingerprint,
  termsVersionForFunnel,
} from '../../src/server/purchased-offer-snapshot'
import { fakeCatalogId, fakePurchaseFulfillment } from '../fakes/purchase-fulfillment'

function charge(patch: Partial<ResolvedCharge> = {}): ResolvedCharge {
  return {
    offerId: fakeCatalogId('desafio-primeiro-jogo-30-dias'),
    purchaseFulfillment: fakePurchaseFulfillment('desafio-primeiro-jogo-30-dias'),
    offerSlug: 'desafio-primeiro-jogo-30-dias',
    pricingMode: 'one_time',
    billingIntervalMonths: null,
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    listPriceCents: 6700,
    discountCents: 0,
    amountInCents: 6700,
    couponCode: null,
    currency: 'BRL',
    guaranteeDays: 7,
    ...patch,
  }
}

describe('snapshot imutável da oferta comprada', () => {
  test('congela prazo fixo de 6 meses e a versão do Termo do Desafio', () => {
    expect(
      createPurchasedOfferSnapshot(charge(), {
        termsVersion: termsVersionForFunnel('kids/desafio-primeiro-jogo'),
      }),
    ).toEqual({
      version: 2,
      offerId: fakeCatalogId('desafio-primeiro-jogo-30-dias'),
      purchaseFulfillment: fakePurchaseFulfillment('desafio-primeiro-jogo-30-dias'),
      offerSlug: 'desafio-primeiro-jogo-30-dias',
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      listPriceCents: 6700,
      couponCode: null,
      discountCents: 0,
      chargedPriceCents: 6700,
      currency: 'BRL',
      guaranteeDays: 7,
      termsVersion: 'desafio-2026-11-27',
    })
  })

  test('congela vitalício, assinatura e desconto', () => {
    expect(
      createPurchasedOfferSnapshot(
        charge({
          accessMode: 'lifetime',
          accessDurationValue: null,
          accessDurationUnit: null,
          listPriceCents: 6700,
          discountCents: 3000,
          amountInCents: 3700,
          couponCode: 'EVENTO-ABC',
        }),
        { termsVersion: 'kids-2026-09-16' },
      ),
    ).toMatchObject({
      accessMode: 'lifetime',
      listPriceCents: 6700,
      discountCents: 3000,
      chargedPriceCents: 3700,
      couponCode: 'EVENTO-ABC',
    })

    expect(
      createPurchasedOfferSnapshot(
        charge({
          pricingMode: 'subscription',
          billingIntervalMonths: 1,
          accessMode: 'billing_cycle',
          accessDurationValue: null,
          accessDurationUnit: null,
        }),
        { termsVersion: 'kids-2026-09-16' },
      ),
    ).toMatchObject({
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
    })
  })

  test('anual quitado à vista vira contrato fixo de 12 meses', () => {
    const snapshot = createPurchasedOfferSnapshot(
      charge({
        pricingMode: 'subscription',
        billingIntervalMonths: 12,
        accessMode: 'billing_cycle',
        accessDurationValue: null,
        accessDurationUnit: null,
      }),
      { termsVersion: 'kids-2026-09-16', annualUpfront: true },
    )
    expect(snapshot).toMatchObject({
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      accessMode: 'fixed',
      accessDurationValue: 12,
      accessDurationUnit: 'months',
    })
  })

  test('recusa snapshot malformado em vez de reinterpretá-lo', () => {
    expect(
      parsePurchasedOfferSnapshot({
        ...createPurchasedOfferSnapshot(charge(), { termsVersion: 'kids-2026-09-16' }),
        accessDurationValue: null,
      }),
    ).toBeNull()
  })

  test('lê V1 histórico e fecha versões futuras, downgrade e campos desconhecidos do V2', () => {
    const current = createPurchasedOfferSnapshot(charge(), { termsVersion: 'terms-v1' })
    const { purchaseFulfillment: _delivery, ...commercial } = current
    expect(parsePurchasedOfferSnapshot({ ...commercial, version: 1 })?.version).toBe(1)
    expect(parsePurchasedOfferSnapshot({ ...current, version: 3 })).toBeNull()
    expect(parsePurchasedOfferSnapshot({ ...current, version: 1 })).toBeNull()
    expect(parsePurchasedOfferSnapshot({ ...current, extra: 'unrecognized' })).toBeNull()
    expect(
      parsePurchasedOfferSnapshot({
        ...current,
        purchaseFulfillment: { ...current.purchaseFulfillment, offerSlug: 'other' },
      }),
    ).toBeNull()
    expect(parsePurchasedOfferSnapshot({ ...current, stackOnActiveSameOffer: true })).toBeNull()
  })

  test('hash comercial inclui benefícios e Termo, com ordem canônica e cópia isolada', async () => {
    const input = charge(),
      snapshot = createPurchasedOfferSnapshot(input, { termsVersion: 'terms-v1' })
    const before = await purchasedOfferFingerprint(snapshot)
    input.purchaseFulfillment.items[0]!.fulfillment.studioHosting!.multiplayer = true
    expect(snapshot.purchaseFulfillment.items[0]!.fulfillment.studioHosting?.multiplayer).toBe(
      false,
    )
    expect(
      await purchasedOfferFingerprint(
        createPurchasedOfferSnapshot(input, { termsVersion: 'terms-v1' }),
      ),
    ).not.toBe(before)
    expect(await purchasedOfferFingerprint({ ...snapshot, termsVersion: 'terms-v2' })).not.toBe(
      before,
    )
    const reordered = Object.fromEntries(Object.entries(snapshot).reverse())
    const parsed = parsePurchasedOfferSnapshot(reordered)
    if (parsed?.version !== 2) throw new Error('Valid reordered V2 required')
    expect(await purchasedOfferFingerprint(parsed)).toBe(before)
  })
})
