import { describe, expect, it } from 'bun:test'
import { OfferAggregate } from '../../src/domain/offer/offer.aggregate'
import { InvalidStateTransitionError, ValidationError } from '../../src/domain/shared/errors'
import { Sku } from '../../src/domain/value-objects/sku'
import { Slug } from '../../src/domain/value-objects/slug'

function makeOffer(
  overrides?: Partial<{
    priceCents: number
    compareAtPriceCents: number
    status: 'draft' | 'active' | 'paused' | 'archived'
    pricingMode: 'one_time' | 'subscription'
    billingIntervalMonths: number | null
    accessMode: 'lifetime' | 'fixed' | 'billing_cycle'
    accessDurationValue: number | null
    accessDurationUnit: 'days' | 'months' | null
  }>,
) {
  return OfferAggregate.create({
    id: 'offer-1',
    productId: 'prod-1',
    code: Sku.create('ncia-padrao'),
    slug: Slug.create('no-comando-da-ia'),
    name: 'Oferta padrão',
    priceCents: overrides?.priceCents ?? 3700,
    compareAtPriceCents: overrides?.compareAtPriceCents,
    status: overrides?.status,
    pricingMode: overrides?.pricingMode,
    billingIntervalMonths: overrides?.billingIntervalMonths,
    accessMode: overrides?.accessMode,
    accessDurationValue: overrides?.accessDurationValue,
    accessDurationUnit: overrides?.accessDurationUnit,
  })
}

// Lote 13 (Famílias e Escolas): meio de pagamento limitado e perfil extra, no estado consolidado.
describe('meios de pagamento e perfil extra (content.paymentMethods/extraProfiles)', () => {
  it('compra única só no Pix; a oferta sem o campo segue sem ele', () => {
    const offer = makeOffer()
    expect(offer.content?.paymentMethods).toBeUndefined()
    offer.updateDetails({ content: { paymentMethods: ['pix'], maxProfiles: 2 } })
    expect(offer.content?.paymentMethods).toEqual(['pix'])
  })

  it('a mensal só no Pix é recusada, também quando a compra única vira mensal depois', () => {
    expect(() =>
      makeOffer({
        pricingMode: 'subscription',
        billingIntervalMonths: 1,
        status: 'draft',
      }).updateDetails({ content: { paymentMethods: ['pix'] } }),
    ).toThrow(ValidationError)
    const pixOnly = makeOffer()
    pixOnly.updateDetails({ content: { paymentMethods: ['pix'] } })
    expect(() =>
      pixOnly.updateDetails({ pricingMode: 'subscription', billingIntervalMonths: 1 }),
    ).toThrow(ValidationError)
    // A anual pode ser só no Pix (paga à vista, como hoje).
    makeOffer({ pricingMode: 'subscription', billingIntervalMonths: 12 }).updateDetails({
      content: { paymentMethods: ['pix'] },
    })
  })

  it('só boleto é recusado (nenhuma tela paga no boleto); boleto junto do Pix ou do cartão passa', () => {
    expect(() => makeOffer().updateDetails({ content: { paymentMethods: ['boleto'] } })).toThrow(
      'inclua o Pix ou o cartão',
    )
    const withPix = makeOffer()
    withPix.updateDetails({ content: { paymentMethods: ['boleto', 'pix'] } })
    expect(withPix.content?.paymentMethods).toEqual(['boleto', 'pix'])
    const withCard = makeOffer()
    withCard.updateDetails({ content: { paymentMethods: ['card', 'boleto'] } })
    expect(withCard.content?.paymentMethods).toEqual(['card', 'boleto'])
  })

  it('perfil extra: inteiro de 1 a 10 e nunca junto do teto de perfis', () => {
    const ok = makeOffer()
    ok.updateDetails({ content: { extraProfiles: 1 } })
    expect(ok.content?.extraProfiles).toBe(1)
    for (const extraProfiles of [0, 11, 1.5])
      expect(() => makeOffer().updateDetails({ content: { extraProfiles } })).toThrow(
        ValidationError,
      )
    expect(() =>
      makeOffer().updateDetails({ content: { extraProfiles: 1, maxProfiles: 2 } }),
    ).toThrow(ValidationError)
  })
})

describe('prazo divulgado (content.advertisedAccessDays)', () => {
  const fixed15 = () =>
    makeOffer({ accessMode: 'fixed', accessDurationValue: 15, accessDurationUnit: 'days' })

  it('aceita prazo divulgado menor que o real em dias', () => {
    const offer = fixed15()
    offer.updateDetails({ content: { advertisedAccessDays: 7 } })
    expect(offer.content?.advertisedAccessDays).toBe(7)
  })

  it('recusa prazo divulgado igual ou maior que o real, ou não inteiro', () => {
    for (const advertisedAccessDays of [15, 20, 0, 2.5])
      expect(() => fixed15().updateDetails({ content: { advertisedAccessDays } })).toThrow(
        ValidationError,
      )
  })

  it('recusa em oferta vitalícia ou com prazo em meses', () => {
    expect(() => makeOffer().updateDetails({ content: { advertisedAccessDays: 7 } })).toThrow(
      ValidationError,
    )
    const months = makeOffer({
      accessMode: 'fixed',
      accessDurationValue: 2,
      accessDurationUnit: 'months',
    })
    expect(() => months.updateDetails({ content: { advertisedAccessDays: 7 } })).toThrow(
      ValidationError,
    )
  })

  it('encurtar o prazo real abaixo do divulgado é recusado', () => {
    const offer = fixed15()
    offer.updateDetails({ content: { advertisedAccessDays: 7 } })
    expect(() => offer.updateDetails({ accessDurationValue: 7 })).toThrow(ValidationError)
  })
})

describe('OfferAggregate', () => {
  it('cria com preço válido e emite offer.created', () => {
    const offer = makeOffer()
    expect(offer.priceCents).toBe(3700)
    expect(offer.status).toBe('draft')
    expect(offer.pullEvents().map((e) => e.eventName)).toContain('offer.created')
  })

  it('rejeita preço negativo', () => {
    expect(() => makeOffer({ priceCents: -1 })).toThrow(ValidationError)
  })

  it('rejeita preço zero', () => {
    expect(() => makeOffer({ priceCents: 0 })).toThrow(ValidationError)
    const offer = makeOffer()
    expect(() => offer.updateDetails({ priceCents: 0 })).toThrow(ValidationError)
  })

  it('rejeita compareAt menor que o preço de venda', () => {
    expect(() => makeOffer({ priceCents: 3700, compareAtPriceCents: 1000 })).toThrow(
      ValidationError,
    )
  })

  it('rejeita subir o preço acima do compareAt existente (PATCH só do preço)', () => {
    const offer = makeOffer({ priceCents: 3700, compareAtPriceCents: 9700 })
    expect(() => offer.updateDetails({ priceCents: 10000 })).toThrow(ValidationError)
    // Subindo os dois coerentemente, passa.
    offer.updateDetails({ priceCents: 10000, compareAtPriceCents: 14700 })
    expect(offer.priceCents).toBe(10000)
    expect(offer.compareAtPriceCents).toBe(14700)
  })

  it('rejeita janela de disponibilidade invertida (create e update)', () => {
    const from = new Date('2026-06-10T00:00:00Z')
    const until = new Date('2026-06-01T00:00:00Z')
    expect(() =>
      OfferAggregate.create({
        id: 'o-win',
        productId: 'prod-1',
        code: Sku.create('win'),
        slug: Slug.create('win'),
        name: 'Janela',
        priceCents: 100,
        availableFrom: from,
        availableUntil: until,
      }),
    ).toThrow(ValidationError)

    const offer = makeOffer()
    offer.updateDetails({ availableFrom: until, availableUntil: from }) // ordem correta
    expect(() => offer.updateDetails({ availableUntil: new Date('2026-05-01T00:00:00Z') })).toThrow(
      ValidationError,
    )
  })

  it('isAvailable só quando ativa e dentro da janela', () => {
    const offer = makeOffer({ status: 'active' })
    expect(offer.isAvailable()).toBe(true)
    offer.updateDetails({ availableUntil: new Date(Date.now() - 1000) })
    expect(offer.isAvailable()).toBe(false)
  })

  it('transições válidas: draft → active → paused → active → archived', () => {
    const offer = makeOffer()
    offer.setStatus('active')
    expect(offer.status).toBe('active')
    offer.setStatus('paused')
    offer.setStatus('active')
    offer.setStatus('archived')
    expect(offer.status).toBe('archived')
  })

  it('rejeita transição inválida (archived → active)', () => {
    const offer = makeOffer({ status: 'archived' })
    expect(() => offer.setStatus('active')).toThrow(InvalidStateTransitionError)
  })

  it('rejeita item de oferta repetindo o produto principal', () => {
    expect(() =>
      OfferAggregate.create({
        id: 'o',
        productId: 'prod-1',
        code: Sku.create('c'),
        slug: Slug.create('s'),
        name: 'x',
        priceCents: 100,
        items: [{ productId: 'prod-1', sortOrder: 0 }],
      }),
    ).toThrow(ValidationError)
  })
})

function makeSubscription(overrides?: {
  billingIntervalMonths?: number | null
  status?: 'draft' | 'active'
  pricingMode?: 'one_time' | 'subscription'
}) {
  return OfferAggregate.create({
    id: 'offer-sub',
    productId: 'prod-1',
    code: Sku.create('sub'),
    slug: Slug.create('assinatura'),
    name: 'Assinatura',
    priceCents: 4700,
    pricingMode: overrides?.pricingMode ?? 'subscription',
    billingIntervalMonths: overrides?.billingIntervalMonths,
    status: overrides?.status,
  })
}

describe('OfferAggregate — periodicidade da assinatura (billingIntervalMonths)', () => {
  it('one_time normaliza o intervalo para null (mesmo se enviado)', () => {
    const offer = makeSubscription({ pricingMode: 'one_time', billingIntervalMonths: 12 })
    expect(offer.billingIntervalMonths).toBeNull()
  })

  it('assinatura em rascunho pode existir sem intervalo (cadastro progressivo)', () => {
    const offer = makeSubscription()
    expect(offer.billingIntervalMonths).toBeNull()
    expect(offer.status).toBe('draft')
  })

  it('assinatura ATIVA sem intervalo é rejeitada no create', () => {
    expect(() => makeSubscription({ status: 'active' })).toThrow(ValidationError)
  })

  it('ativar assinatura sem intervalo é rejeitado no setStatus', () => {
    const offer = makeSubscription()
    expect(() => offer.setStatus('active')).toThrow(ValidationError)
    // Com o intervalo preenchido, a ativação passa.
    offer.updateDetails({ billingIntervalMonths: 1 })
    offer.setStatus('active')
    expect(offer.status).toBe('active')
  })

  it('mensal=1 e anual=12 ativam normalmente', () => {
    expect(
      makeSubscription({ billingIntervalMonths: 1, status: 'active' }).billingIntervalMonths,
    ).toBe(1)
    expect(
      makeSubscription({ billingIntervalMonths: 12, status: 'active' }).billingIntervalMonths,
    ).toBe(12)
  })

  it('rejeita intervalo não-positivo', () => {
    expect(() => makeSubscription({ billingIntervalMonths: 0 })).toThrow(ValidationError)
    expect(() => makeSubscription({ billingIntervalMonths: -3 })).toThrow(ValidationError)
  })

  it('mudar assinatura ativa para one_time normaliza o intervalo após escolher o acesso', () => {
    const offer = makeSubscription({ billingIntervalMonths: 12, status: 'active' })
    offer.updateDetails({ pricingMode: 'one_time', accessMode: 'lifetime' })
    expect(offer.billingIntervalMonths).toBeNull()
  })

  it('limpar o intervalo de assinatura ATIVA é rejeitado (funil depende dele)', () => {
    const offer = makeSubscription({ billingIntervalMonths: 12, status: 'active' })
    expect(() => offer.updateDetails({ billingIntervalMonths: null })).toThrow(ValidationError)
  })

  it('virar assinatura via updateDetails sem intervalo em oferta ativa é rejeitado', () => {
    const offer = makeOffer({ status: 'active' })
    expect(() => offer.updateDetails({ pricingMode: 'subscription' })).toThrow(ValidationError)
    // Consolidado com intervalo junto, passa.
    offer.updateDetails({ pricingMode: 'subscription', billingIntervalMonths: 1 })
    expect(offer.billingIntervalMonths).toBe(1)
  })
})

describe('OfferAggregate — política de acesso', () => {
  it('mantém compra única vitalícia como padrão retrocompatível', () => {
    const offer = makeOffer()
    expect(offer.accessMode).toBe('lifetime')
    expect(offer.accessDurationValue).toBeNull()
    expect(offer.accessDurationUnit).toBeNull()
  })

  it('aceita compra única com prazo fixo em dias ou meses', () => {
    const days = makeOffer({
      status: 'active',
      accessMode: 'fixed',
      accessDurationValue: 30,
      accessDurationUnit: 'days',
    })
    expect(days.toSnapshot()).toMatchObject({
      accessMode: 'fixed',
      accessDurationValue: 30,
      accessDurationUnit: 'days',
    })

    const months = makeOffer({
      accessMode: 'fixed',
      accessDurationValue: 12,
      accessDurationUnit: 'months',
    })
    expect(months.toSnapshot()).toMatchObject({
      accessMode: 'fixed',
      accessDurationValue: 12,
      accessDurationUnit: 'months',
    })
  })

  it('permite rascunho fixed incompleto, mas recusa ativá-lo', () => {
    const offer = makeOffer({ accessMode: 'fixed' })
    expect(offer.status).toBe('draft')
    expect(() => offer.setStatus('active')).toThrow(ValidationError)
    expect(offer.status).toBe('draft')

    expect(() => makeOffer({ status: 'active', accessMode: 'fixed' })).toThrow(ValidationError)
  })

  it.each([0, -1, 1.5])('recusa duração fixa inválida: %p', (accessDurationValue) => {
    expect(() =>
      makeOffer({ accessMode: 'fixed', accessDurationValue, accessDurationUnit: 'days' }),
    ).toThrow(ValidationError)
  })

  it('normaliza assinatura para billing_cycle sem duração', () => {
    const offer = makeOffer({
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      status: 'active',
    })
    expect(offer.accessMode).toBe('billing_cycle')
    expect(offer.accessDurationValue).toBeNull()
    expect(offer.accessDurationUnit).toBeNull()
  })

  it('recusa lifetime/fixed em assinatura e billing_cycle em compra única', () => {
    expect(() =>
      makeOffer({
        pricingMode: 'subscription',
        billingIntervalMonths: 1,
        accessMode: 'lifetime',
      }),
    ).toThrow(ValidationError)
    expect(() =>
      makeOffer({
        pricingMode: 'subscription',
        billingIntervalMonths: 1,
        accessMode: 'fixed',
        accessDurationValue: 1,
        accessDurationUnit: 'months',
      }),
    ).toThrow(ValidationError)
    expect(() => makeOffer({ accessMode: 'billing_cycle' })).toThrow(ValidationError)
  })

  it('assinatura → compra única exige escolher vitalício ou prazo fixo', () => {
    const offer = makeOffer({
      pricingMode: 'subscription',
      billingIntervalMonths: 12,
      status: 'active',
    })

    expect(() => offer.updateDetails({ pricingMode: 'one_time' })).toThrow(ValidationError)
    expect(offer.pricingMode).toBe('subscription')
    expect(offer.billingIntervalMonths).toBe(12)
    expect(offer.accessMode).toBe('billing_cycle')

    offer.updateDetails({ pricingMode: 'one_time', accessMode: 'lifetime' })
    expect(offer.pricingMode).toBe('one_time')
    expect(offer.billingIntervalMonths).toBeNull()
    expect(offer.accessMode).toBe('lifetime')
  })

  it('ida e volta pelo snapshot preserva a política', () => {
    const original = makeOffer({
      accessMode: 'fixed',
      accessDurationValue: 30,
      accessDurationUnit: 'days',
    })
    const restored = OfferAggregate.restore(structuredClone(original.toSnapshot()))
    expect(restored.toSnapshot()).toMatchObject({
      accessMode: 'fixed',
      accessDurationValue: 30,
      accessDurationUnit: 'days',
    })
  })
})
