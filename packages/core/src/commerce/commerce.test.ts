import { describe, expect, test } from 'bun:test'
import { MAX_EXTRA_PROFILES_PER_ACCOUNT as FAMILY_PLAN_MAX_EXTRA_PROFILES } from '../family-plan'
import {
  CommerceBlockSchema,
  CommerceCatalogOfferSchema,
  CommerceOriginSchema,
  MAX_EXTRA_PROFILES_PER_ACCOUNT,
  memberPromotionSchema,
} from './index'

describe('configuração comercial na plataforma', () => {
  test('o presente usa campanha e a compra usa oferta, sem preço editável', () => {
    expect(
      CommerceBlockSchema.parse({ kind: 'gift', campaignCode: 'vilao-em-aliado-cade' }),
    ).toEqual({
      kind: 'gift',
      campaignCode: 'vilao-em-aliado-cade',
    })
    expect(
      CommerceBlockSchema.parse({ kind: 'purchase', offerRef: 'comunidade-mensal' }).kind,
    ).toBe('purchase')
    expect(CommerceBlockSchema.safeParse({ kind: 'gift', campaignCode: '' }).success).toBe(false)
    expect(CommerceBlockSchema.safeParse({ kind: 'purchase', offerRef: '../outra' }).success).toBe(
      false,
    )
    expect(
      CommerceBlockSchema.safeParse({ kind: 'purchase', offerRef: 'curso', price: 1 }).success,
    ).toBe(false)
  })
  test('a apresentação de presente exige campanha e preserva as condições de exibição', () => {
    expect(
      memberPromotionSchema.safeParse({ enabled: true, mode: 'gift', title: 'Presente' }).success,
    ).toBe(false)
    expect(
      memberPromotionSchema.parse({
        enabled: true,
        mode: 'purchase',
        title: 'Comunidade',
        description: 'Crie em família',
        location: 'parent_home',
      }).location,
    ).toBe('parent_home')
  })
  test('a origem da página de um curso leva só a oferta; o lugar fica fora dela', () => {
    expect(CommerceOriginSchema.parse({ kind: 'offer', offerRef: 'guia-pais-1-ano' })).toEqual({
      kind: 'offer',
      offerRef: 'guia-pais-1-ano',
    })
    expect(
      CommerceOriginSchema.safeParse({ kind: 'offer', offerRef: 'guia', place: 'pais-inicio' })
        .success,
    ).toBe(false)
    expect(CommerceOriginSchema.safeParse({ kind: 'offer', offerRef: '../x' }).success).toBe(false)
  })
  test('lote 14: a origem da inscrição pelo código leva só o id da inscrição', () => {
    const enrollmentId = '6f1c0f0e-0000-4000-8000-000000000014'
    expect(CommerceOriginSchema.parse({ kind: 'institution-enrollment', enrollmentId })).toEqual({
      kind: 'institution-enrollment',
      enrollmentId,
    })
    // Sem o id, com id que não é uuid, ou com campo a mais (a oferta, o lugar): recusa.
    for (const origin of [
      { kind: 'institution-enrollment' },
      { kind: 'institution-enrollment', enrollmentId: 'inscricao-1' },
      { kind: 'institution-enrollment', enrollmentId, offerRef: 'plano-familia-codigo-mensal' },
      { kind: 'institution-enrollment', enrollmentId, place: 'pais-codigo' },
    ])
      expect(CommerceOriginSchema.safeParse(origin).success).toBe(false)
  })
  test('lote 15: a origem da tela Planos leva a oferta e, no pedido guardado, o id da troca', () => {
    const changeId = '6f1c0f0e-0000-4000-8000-000000000015'
    expect(
      CommerceOriginSchema.parse({
        kind: 'family-plan',
        offerRef: 'comunidade-dos-criadores-mensal',
      }),
    ).toEqual({ kind: 'family-plan', offerRef: 'comunidade-dos-criadores-mensal' })
    expect(
      CommerceOriginSchema.parse({
        kind: 'family-plan',
        offerRef: 'plano-familia-codigo-mensal',
        changeId,
      }),
    ).toEqual({ kind: 'family-plan', offerRef: 'plano-familia-codigo-mensal', changeId })
    // Sem a oferta, com oferta fora do padrão, troca que não é uuid ou campo a mais: recusa.
    for (const origin of [
      { kind: 'family-plan' },
      { kind: 'family-plan', offerRef: '../outra' },
      { kind: 'family-plan', offerRef: 'plano-familia-codigo-mensal', changeId: 'troca-1' },
      { kind: 'family-plan', offerRef: 'plano-familia-codigo-mensal', changeId: null },
      { kind: 'family-plan', offerRef: 'plano-familia-codigo-mensal', place: 'pais-planos' },
      { kind: 'family-plan', offerRef: 'plano-familia-codigo-mensal', creditCents: 6990 },
    ])
      expect(CommerceOriginSchema.safeParse(origin).success).toBe(false)
  })
  test('lote 15: a origem do perfil extra leva só a vaga, de 1 ao teto da conta', () => {
    expect(MAX_EXTRA_PROFILES_PER_ACCOUNT).toBe(3)
    // O mesmo número nos dois subpaths (nasce no family-plan, sem zod).
    expect(MAX_EXTRA_PROFILES_PER_ACCOUNT).toBe(FAMILY_PLAN_MAX_EXTRA_PROFILES)
    for (let slot = 1; slot <= MAX_EXTRA_PROFILES_PER_ACCOUNT; slot++)
      expect(CommerceOriginSchema.parse({ kind: 'extra-profile', slot })).toEqual({
        kind: 'extra-profile',
        slot,
      })
    for (const origin of [
      { kind: 'extra-profile' },
      { kind: 'extra-profile', slot: 0 },
      { kind: 'extra-profile', slot: MAX_EXTRA_PROFILES_PER_ACCOUNT + 1 },
      { kind: 'extra-profile', slot: 1.5 },
      { kind: 'extra-profile', slot: '1' },
      { kind: 'extra-profile', slot: 1, offerRef: 'perfil-extra-mensal' },
      { kind: 'extra-profile', slot: 1, place: 'pais-planos' },
    ])
      expect(CommerceOriginSchema.safeParse(origin).success).toBe(false)
  })
  test('a oferta lida do catálogo traz cupom, venda na página e garantia', () => {
    const parsed = CommerceCatalogOfferSchema.parse({
      id: '20000000-0000-4000-8000-000000000001',
      slug: 'guia-pais-1-ano',
      name: 'Guia',
      status: 'active',
      isAvailable: true,
      priceCents: 2700,
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      installmentsMax: 3,
      accessMode: 'fixed',
      accessDurationValue: 12,
      accessDurationUnit: 'months',
      guaranteeDays: 7,
      product: {
        id: '30000000-0000-4000-8000-000000000001',
        audience: 'kids',
        sku: 'GUIA',
        name: 'Guia',
        status: 'active',
      },
      content: { allowsCoupon: true, pageSellable: true },
      includes: [],
    })
    expect(parsed.guaranteeDays).toBe(7)
    expect(parsed.content).toMatchObject({ allowsCoupon: true, pageSellable: true })
  })
})
