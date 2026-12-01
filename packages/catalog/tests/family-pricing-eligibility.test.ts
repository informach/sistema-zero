import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CommercialTermsSchema, type FamilyQuoteCoverage } from '@sistemazero/core/family-commerce'
import {
  buildFamilyQuote,
  type FamilyPriceRevision,
  FamilyPriceRevisionSchema,
  FamilyPricingError,
} from '../src/domain/pricing/family-price-revision'
import { buildFamilyPriceDrafts, familyPricingSource } from '../src/domain/pricing/pricing-table'

const now = new Date('2026-12-01T12:00:00.000Z')
const terms = CommercialTermsSchema.parse({
  version: 'terms-test-v1',
  sha256: 'b'.repeat(64),
  documentUrl: 'https://terms.example.invalid/familias-v1',
})
const drafts = buildFamilyPriceDrafts({
  scheduleIdForCode: () => randomUUID(),
  version: 1,
  validFrom: '2026-11-01T00:00:00.000Z',
})
const revisions = new Map<string, FamilyPriceRevision>(
  drafts.map((draft) => [
    draft.code,
    FamilyPriceRevisionSchema.parse({
      id: randomUUID(),
      offerId: randomUUID(),
      productId: randomUUID(),
      description: `Oferta ${draft.code}`,
      revision: 1,
      draft,
      terms,
      guaranteeDays: 7,
      createdAt: '2026-11-01T00:00:00.000Z',
      createdBy: randomUUID(),
    }),
  ]),
)
const newFamily: FamilyQuoteCoverage = {
  asOf: now.toISOString(),
  activeFamilyPlan: null,
  admittedProfiles: 0,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [],
}

const monthlyTerm = { mode: 'billing_cycle' as const }

function revision(code: string) {
  const found = revisions.get(code)
  if (!found) throw new Error(`Código ${code} ausente da fonte.`)
  return found
}
function quote(
  selection: ReadonlyArray<readonly [code: string, quantity: number]>,
  coverage: FamilyQuoteCoverage = newFamily,
) {
  const chosen = selection.map(([code]) => revision(code))
  return buildFamilyQuote(
    {
      quoteId: randomUUID(),
      checkoutContextId: randomUUID(),
      items: selection.map(([code, quantity]) => ({ offerId: revision(code).offerId, quantity })),
      coverage,
    },
    chosen,
    {
      now,
      ttlSeconds: 900,
      availabilityEndsAt: null,
      checkoutTermsVersion: 'checkout-test-v1',
      newId: () => randomUUID(),
    },
  )
}
function refusal(action: () => unknown) {
  try {
    action()
  } catch (error) {
    if (error instanceof FamilyPricingError) return { code: error.code, message: error.message }
    throw error
  }
  throw new Error('A cotação deveria ter sido recusada.')
}

describe('cotação familiar completa', () => {
  test('anual direto é compra única, sem renovação automática, com unidade e origem da tabela', () => {
    const result = quote([['familia-completa-12-meses-v1', 1]])
    const [component] = result.components
    expect(result.snapshot.saleTotalCents).toBe(97000)
    expect(component).toMatchObject({
      unit: 'family_contract',
      pricingMode: 'one_time',
      accessPolicy: { mode: 'fixed', months: 12 },
      autoRenew: false,
      renewal: { kind: 'none' },
      terms,
      guaranteeDays: 7,
      priceSourceSha256: familyPricingSource().sourceSha256,
      benefits: { familyProfileCapacity: 2, game: true, freeTools: true },
    })
    expect(result.eligibility).toEqual({
      policyVersion: 'family-quote-eligibility-v1',
      coverage: newFamily,
    })
  })

  test('mensal renova no ciclo com os termos aceitos e aviso de trinta dias para aumento', () => {
    const [component] = quote([['familia-completa-mensal-v1', 1]]).components
    expect(component).toMatchObject({
      unit: 'family_contract',
      autoRenew: true,
      renewal: { kind: 'automatic_cycle', intervalMonths: 1, terms, priceIncreaseNoticeDays: 30 },
      paymentMethods: ['card'],
    })
  })
})

describe('elegibilidade: não recomprar o que a família já tem', () => {
  test('plano direto na mesma cotação não leva Arquipélago nem criação livre avulsos', () => {
    for (const addon of ['arquipelago-12-meses-v1', 'ferramentas-livres-12-meses-v1'])
      expect(
        refusal(() =>
          quote([
            ['familia-completa-12-meses-v1', 1],
            [addon, 2],
          ]),
        ).code,
      ).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
  })

  test('plano vigente que inclui o jogo recusa o avulso; plano sem jogo pode comprá-lo', () => {
    const withDirect = {
      ...newFamily,
      activeFamilyPlan: { includesGame: true, includesFreeTools: true, term: monthlyTerm },
      admittedProfiles: 2,
      gameCoveredProfiles: 2,
      freeToolsCoveredProfiles: 2,
    }
    expect(refusal(() => quote([['arquipelago-mensal-v1', 1]], withDirect)).message).toContain(
      'já está incluído',
    )
    expect(
      refusal(() => quote([['ferramentas-livres-mensal-v1', 1]], withDirect)).message,
    ).toContain('já está incluída')
    // Parceria (F2): criação livre incluída, Arquipélago avulso.
    const partner = {
      ...newFamily,
      activeFamilyPlan: {
        includesGame: false,
        includesFreeTools: true,
        term: { mode: 'fixed' as const, months: 6 as const },
      },
      admittedProfiles: 2,
      freeToolsCoveredProfiles: 2,
    }
    expect(quote([['arquipelago-mensal-v1', 2]], partner).snapshot.saleTotalCents).toBe(2 * 1990)
    expect(refusal(() => quote([['ferramentas-livres-mensal-v1', 1]], partner)).code).toBe(
      'FAMILY_QUOTE_NOT_ELIGIBLE',
    )
  })

  test('jogo, criação livre e biblioteca já cobrindo todos os perfis não são vendidos de novo', () => {
    const covered = {
      ...newFamily,
      admittedProfiles: 2,
      gameCoveredProfiles: 2,
      freeToolsCoveredProfiles: 2,
      libraries: [{ library: 'school' as const, coveredProfiles: 2 }],
    }
    for (const code of [
      'arquipelago-mensal-v1',
      'ferramentas-livres-mensal-v1',
      'biblioteca-school-12-meses-v1',
    ])
      expect(refusal(() => quote([[code, 1]], covered)).code).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
    // Outra biblioteca e cobertura parcial continuam compráveis.
    expect(
      quote([['biblioteca-autonomy_coexistence-12-meses-v1', 1]], covered).components,
    ).toHaveLength(1)
    const partial = { ...covered, admittedProfiles: 3, gameCoveredProfiles: 2 }
    expect(quote([['arquipelago-mensal-v1', 1]], partial).snapshot.saleTotalCents).toBe(1990)
  })

  test('outro plano base com plano vigente é troca de plano, não compra nova', () => {
    const active = {
      ...newFamily,
      activeFamilyPlan: { includesGame: true, includesFreeTools: true, term: monthlyTerm },
    }
    expect(refusal(() => quote([['familia-completa-mensal-v1', 1]], active)).message).toContain(
      'troca de plano',
    )
  })

  test('perfil extra exige plano e acompanha o prazo do plano escolhido', () => {
    expect(refusal(() => quote([['perfil-extra-1-meses-v1', 1]])).code).toBe(
      'FAMILY_QUOTE_NOT_ELIGIBLE',
    )
    expect(
      refusal(() =>
        quote([
          ['familia-completa-12-meses-v1', 1],
          ['perfil-extra-1-meses-v1', 1],
        ]),
      ).message,
    ).toContain('prazo do plano')
    expect(
      refusal(() =>
        quote([
          ['familia-completa-12-meses-v1', 1],
          ['perfil-extra-6-meses-v1', 1],
        ]),
      ).code,
    ).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
    expect(
      quote([
        ['familia-completa-12-meses-v1', 1],
        ['perfil-extra-12-meses-v1', 1],
      ]).snapshot.saleTotalCents,
    ).toBe(97000 + 47880)
    const withPlan = {
      ...newFamily,
      activeFamilyPlan: { includesGame: true, includesFreeTools: true, term: monthlyTerm },
    }
    expect(quote([['perfil-extra-1-meses-v1', 1]], withPlan).components[0]?.unit).toBe(
      'additional_profile',
    )
  })

  test('biblioteca extra não aumenta a capacidade do plano (cenário 2)', () => {
    const result = quote([
      ['familia-completa-mensal-v1', 1],
      ['perfil-extra-1-meses-v1', 2],
      ['biblioteca-school-12-meses-v1', 2],
    ])
    const plan = result.components.find((component) => component.unit === 'family_contract')
    const library = result.components.find(
      (component) => component.unit === 'library_family_license',
    )
    expect(plan?.benefits.familyProfileCapacity).toBe(2)
    // Duas licenças para dois perfis seria compra a mais: uma licença já cobre o plano.
    expect(
      refusal(() =>
        quote([
          ['familia-completa-mensal-v1', 1],
          ['biblioteca-school-12-meses-v1', 2],
        ]),
      ).message,
    ).toContain('passa dos perfis')
    expect(library).toMatchObject({
      quantity: 2,
      benefits: {
        familyProfileCapacity: 0,
        additionalProfileCapacity: 0,
        libraryProfileCapacity: 2,
      },
    })
    // Mensal e anual no mesmo pedido mantêm prazos e renovação próprios.
    expect(plan?.autoRenew).toBe(true)
    expect(library?.autoRenew).toBe(false)
  })

  test('quantidade se limita aos perfis sem cobertura, contando os extras do carrinho', () => {
    const family = {
      ...newFamily,
      activeFamilyPlan: { includesGame: false, includesFreeTools: true, term: monthlyTerm },
      admittedProfiles: 3,
      gameCoveredProfiles: 2,
      freeToolsCoveredProfiles: 3,
    }
    expect(refusal(() => quote([['arquipelago-mensal-v1', 5]], family)).message).toContain(
      'passa dos perfis',
    )
    expect(quote([['arquipelago-mensal-v1', 1]], family).snapshot.saleTotalCents).toBe(1990)
    // Todos cobertos, mas o carrinho traz um perfil novo: o jogo dele é comprável.
    const allCovered = { ...family, gameCoveredProfiles: 3 }
    expect(refusal(() => quote([['arquipelago-mensal-v1', 1]], allCovered)).message).toContain(
      'já cobre todos',
    )
    expect(
      quote(
        [
          ['perfil-extra-1-meses-v1', 1],
          ['arquipelago-mensal-v1', 1],
        ],
        allCovered,
      ).snapshot.saleTotalCents,
    ).toBe(3990 + 1990)
  })

  test('perfil extra avulso segue o prazo do plano vigente', () => {
    const monthlyPlan = {
      ...newFamily,
      activeFamilyPlan: { includesGame: true, includesFreeTools: true, term: monthlyTerm },
    }
    for (const code of ['perfil-extra-6-meses-v1', 'perfil-extra-12-meses-v1'])
      expect(refusal(() => quote([[code, 1]], monthlyPlan)).message).toContain('prazo do plano')
    const annualPlan = {
      ...monthlyPlan,
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        term: { mode: 'fixed' as const, months: 12 as const },
      },
    }
    expect(quote([['perfil-extra-12-meses-v1', 1]], annualPlan).snapshot.saleTotalCents).toBe(47880)
    expect(refusal(() => quote([['perfil-extra-1-meses-v1', 1]], annualPlan)).code).toBe(
      'FAMILY_QUOTE_NOT_ELIGIBLE',
    )
  })

  test('cobertura desatualizada ou com data futura não decide a compra', () => {
    const stale = { ...newFamily, asOf: new Date(now.getTime() - 901_000).toISOString() }
    const future = { ...newFamily, asOf: new Date(now.getTime() + 31_000).toISOString() }
    expect(refusal(() => quote([['familia-completa-mensal-v1', 1]], stale)).message).toContain(
      'desatualizada',
    )
    expect(refusal(() => quote([['familia-completa-mensal-v1', 1]], future)).message).toContain(
      'data futura',
    )
  })
})
