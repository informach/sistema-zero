import { describe, expect, test } from 'bun:test'
import {
  FAMILY_QUOTE_ELIGIBILITY_POLICY,
  FAMILY_QUOTE_MAX_LIBRARIES,
  FamilyPricingQuoteSchema,
  FamilyQuoteCoverageSchema,
  unitMatchesBenefits,
} from '../src/family-commerce'

const componentId = '00000000-0000-4000-8000-000000000001'
const terms = {
  version: 'termos-v1',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://termos.example.invalid/v1',
}
const plan = {
  familyProfileCapacity: 2,
  libraryProfileCapacity: 0,
  additionalProfileCapacity: 0,
  journey: true,
  globalCommunity: true,
  freeTools: true,
  game: true,
  library: null,
  includesNewLibraryPublications: false,
  digitalCatalog: false,
}
const coverage = {
  asOf: '2026-12-01T11:59:00.000Z',
  activeFamilyPlan: null,
  admittedProfiles: 0,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [],
}

function annualQuote(overrides: Record<string, unknown> = {}, quoteOverrides = {}) {
  return {
    checkoutContextId: '00000000-0000-4000-8000-000000000002',
    eligibility: { policyVersion: FAMILY_QUOTE_ELIGIBILITY_POLICY, coverage },
    snapshot: {
      id: '00000000-0000-4000-8000-000000000003',
      quotedAt: '2026-12-01T12:00:00.000Z',
      expiresAt: '2026-12-01T12:15:00.000Z',
      currency: 'BRL',
      lines: [
        {
          componentId,
          priceScheduleId: '00000000-0000-4000-8000-000000000004',
          priceScheduleVersion: 1,
          qualifyingQuantity: 1,
          billableQuantity: 1,
          quantityBasis: {
            kind: 'purchase_selection',
            operationId: '00000000-0000-4000-8000-000000000003',
          },
          blocks: [
            { from: 1, through: 1, quantity: 1, unitPriceCents: 97000, subtotalCents: 97000 },
          ],
          grossCents: 97000,
          discountCents: 0,
          netCents: 97000,
          creditAppliedCents: 0,
          newMoneyCents: 97000,
        },
      ],
      saleTotalCents: 97000,
      appliedCreditCents: 0,
      newMoneyChargedCents: 97000,
      acceptedTermsVersion: 'checkout-v1',
    },
    components: [
      {
        componentId,
        priceRevisionId: '00000000-0000-4000-8000-000000000005',
        productId: '00000000-0000-4000-8000-000000000006',
        offerId: '00000000-0000-4000-8000-000000000007',
        offerRevision: 1,
        priceSourceSha256: 'b'.repeat(64),
        description: 'Comunidade completa por 12 meses',
        unit: 'family_contract',
        benefits: plan,
        quantity: 1,
        pricingMode: 'one_time',
        billingIntervalMonths: null,
        accessPolicy: { mode: 'fixed', months: 12 },
        autoRenew: false,
        terms,
        renewal: { kind: 'none' },
        guaranteeDays: 7,
        paymentMethods: ['pix', 'card'],
        installmentsMax: 1,
        ...overrides,
      },
    ],
    ...quoteOverrides,
  }
}

describe('cotação familiar: renovação, unidade e cobertura congeladas', () => {
  test('binding opcional conserva a leitura histórica e precisa corresponder ao benefício real', () => {
    const libraryBinding = { libraryId: '00000000-0000-4000-8000-000000000011', slug: 'matematica' }
    const library = {
      unit: 'library_family_license',
      benefits: {
        ...plan,
        familyProfileCapacity: 0,
        libraryProfileCapacity: 2,
        journey: false,
        globalCommunity: false,
        freeTools: false,
        game: false,
        library: 'matematica',
        includesNewLibraryPublications: true,
      },
    }
    const historical = FamilyPricingQuoteSchema.parse(annualQuote(library))
    expect(historical.components[0]?.libraryBinding).toBeUndefined()
    const bound = FamilyPricingQuoteSchema.parse(annualQuote({ ...library, libraryBinding }))
    expect(bound.components[0]?.libraryBinding).toEqual(libraryBinding)
    expect(
      FamilyPricingQuoteSchema.safeParse(
        annualQuote({ ...library, libraryBinding: { ...libraryBinding, slug: 'outra' } }),
      ).success,
    ).toBe(false)
    expect(FamilyPricingQuoteSchema.safeParse(annualQuote({ libraryBinding })).success).toBe(false)
  })
  test('anual avulso válido não renova sozinho', () => {
    const parsed = FamilyPricingQuoteSchema.parse(annualQuote())
    expect(parsed.components[0]?.autoRenew).toBe(false)
  })

  test('compra antecipada não aceita renovação automática', () => {
    expect(FamilyPricingQuoteSchema.safeParse(annualQuote({ autoRenew: true })).success).toBe(false)
    expect(
      FamilyPricingQuoteSchema.safeParse(
        annualQuote({
          renewal: {
            kind: 'automatic_cycle',
            intervalMonths: 1,
            terms,
            priceIncreaseNoticeDays: 30,
          },
        }),
      ).success,
    ).toBe(false)
  })

  test('assinatura renova com os mesmos termos da aquisição', () => {
    const monthly = {
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessPolicy: { mode: 'billing_cycle' },
      paymentMethods: ['card'],
      autoRenew: true,
    }
    const renewal = (version: string) => ({
      kind: 'automatic_cycle',
      intervalMonths: 1,
      terms: { ...terms, version },
      priceIncreaseNoticeDays: 30,
    })
    expect(
      FamilyPricingQuoteSchema.safeParse(annualQuote({ ...monthly, renewal: renewal('termos-v1') }))
        .success,
    ).toBe(true)
    expect(
      FamilyPricingQuoteSchema.safeParse(annualQuote({ ...monthly, renewal: renewal('termos-v2') }))
        .success,
    ).toBe(false)
  })

  test('unidade cobrada precisa corresponder aos benefícios', () => {
    expect(FamilyPricingQuoteSchema.safeParse(annualQuote({ unit: 'game_profile' })).success).toBe(
      false,
    )
    expect(unitMatchesBenefits('family_contract', plan)).toBe(true)
    expect(unitMatchesBenefits('game_profile', { ...plan, familyProfileCapacity: 0 })).toBe(false)
  })

  test('cobertura não supera os perfis admitidos nem é posterior à cotação', () => {
    expect(
      FamilyQuoteCoverageSchema.safeParse({
        ...coverage,
        admittedProfiles: 1,
        gameCoveredProfiles: 2,
      }).success,
    ).toBe(false)
    expect(
      FamilyQuoteCoverageSchema.safeParse({
        ...coverage,
        admittedProfiles: 2,
        libraries: [
          { library: 'school', coveredProfiles: 1 },
          { library: 'school', coveredProfiles: 2 },
        ],
      }).success,
    ).toBe(false)
    expect(
      FamilyQuoteCoverageSchema.safeParse({
        ...coverage,
        admittedProfiles: 2,
        libraries: [
          { library: 'matematica', coveredProfiles: 1 },
          { library: 'biblia', coveredProfiles: 2 },
          { library: 'school', coveredProfiles: 2 },
        ],
      }).success,
    ).toBe(true)
    expect(
      FamilyQuoteCoverageSchema.safeParse({
        ...coverage,
        admittedProfiles: 2,
        libraries: Array.from({ length: FAMILY_QUOTE_MAX_LIBRARIES + 1 }, (_, index) => ({
          library: `biblioteca-${index}`,
          coveredProfiles: 1,
        })),
      }).success,
    ).toBe(false)
    expect(
      FamilyPricingQuoteSchema.safeParse(
        annualQuote(
          {},
          {
            eligibility: {
              policyVersion: FAMILY_QUOTE_ELIGIBILITY_POLICY,
              coverage: { ...coverage, asOf: '2026-12-01T12:00:31.000Z' },
            },
          },
        ),
      ).success,
    ).toBe(false)
  })
})
