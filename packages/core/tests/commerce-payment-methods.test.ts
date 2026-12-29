import { describe, expect, test } from 'bun:test'
import {
  CommerceCatalogOfferSchema,
  isOfferPaymentMethodList,
  OFFER_MAX_EXTRA_PROFILES,
  OFFER_PAYMENT_METHODS,
  offerAllowsPaymentMethod,
} from '../src/commerce'

// Lote 13 (Famílias e Escolas): a oferta pode limitar o meio de pagamento (`content.paymentMethods`).
describe('meios de pagamento da oferta', () => {
  test('o vocabulário é fechado: Pix, cartão (avulso ou assinatura) e boleto', () => {
    expect(OFFER_PAYMENT_METHODS).toEqual(['pix', 'card', 'boleto'])
  })

  test('sem a lista, a oferta aceita todos os meios de hoje', () => {
    for (const method of OFFER_PAYMENT_METHODS) {
      expect(offerAllowsPaymentMethod(undefined, method)).toBe(true)
      expect(offerAllowsPaymentMethod(null, method)).toBe(true)
    }
  })

  test('com a lista, só os meios listados', () => {
    expect(offerAllowsPaymentMethod(['pix'], 'pix')).toBe(true)
    expect(offerAllowsPaymentMethod(['pix'], 'card')).toBe(false)
    expect(offerAllowsPaymentMethod(['pix'], 'boleto')).toBe(false)
    expect(offerAllowsPaymentMethod(['card', 'boleto'], 'pix')).toBe(false)
  })

  test('lista válida: de 1 a 3 meios conhecidos, sem repetir', () => {
    expect(isOfferPaymentMethodList(['pix'])).toBe(true)
    expect(isOfferPaymentMethodList(['pix', 'card', 'boleto'])).toBe(true)
    for (const bad of [
      [],
      ['pix', 'pix'],
      ['dinheiro'],
      'pix',
      null,
      ['pix', 'card', 'boleto', 'x'],
    ])
      expect(isOfferPaymentMethodList(bad)).toBe(false)
  })

  test('a leitura da oferta do catálogo aceita o campo e o perfil extra, e recusa meio desconhecido', () => {
    const base = {
      id: '20000000-0000-4000-8000-000000000001',
      slug: 'plano-familia-codigo-6-meses',
      name: 'Plano',
      status: 'active',
      isAvailable: true,
      priceCents: 39900,
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      installmentsMax: null,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      product: {
        id: '30000000-0000-4000-8000-000000000001',
        audience: 'kids',
        sku: 'plano-familia-codigo',
        name: 'Plano',
        status: 'active',
      },
      includes: [],
    }
    const parsed = CommerceCatalogOfferSchema.parse({
      ...base,
      content: { paymentMethods: ['pix'], maxProfiles: 2 },
    })
    expect(parsed.content?.paymentMethods).toEqual(['pix'])
    expect(
      CommerceCatalogOfferSchema.parse({ ...base, content: { extraProfiles: 1 } }).content
        ?.extraProfiles,
    ).toBe(1)
    // A oferta de hoje, sem o campo, continua lida igual.
    expect(CommerceCatalogOfferSchema.parse({ ...base, content: null }).content).toBeNull()
    expect(
      CommerceCatalogOfferSchema.safeParse({ ...base, content: { paymentMethods: ['dinheiro'] } })
        .success,
    ).toBe(false)
  })

  test('revisão do lote 13: o esquema recusa meio repetido e perfil extra fora de 1 a 10, como o catálogo', () => {
    const base = {
      id: '20000000-0000-4000-8000-000000000002',
      slug: 'perfil-extra-mensal',
      name: 'Perfil extra',
      status: 'active',
      isAvailable: true,
      priceCents: 3990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      installmentsMax: null,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      product: {
        id: '30000000-0000-4000-8000-000000000002',
        audience: 'kids',
        sku: 'perfil-extra',
        name: 'Perfil extra',
        status: 'active',
      },
      includes: [],
    }
    const read = (content: Record<string, unknown>) =>
      CommerceCatalogOfferSchema.safeParse({ ...base, content }).success
    expect(OFFER_MAX_EXTRA_PROFILES).toBe(10)
    expect(read({ paymentMethods: ['card', 'card'] })).toBe(false)
    expect(read({ paymentMethods: ['pix', 'card', 'pix'] })).toBe(false)
    expect(read({ paymentMethods: ['card', 'pix'] })).toBe(true)
    for (const extraProfiles of [0, -1, 11, 1.5]) expect(read({ extraProfiles })).toBe(false)
    for (const extraProfiles of [1, 10]) expect(read({ extraProfiles })).toBe(true)
  })
})
