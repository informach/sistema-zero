import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CommercialTermsSchema, type FamilyQuoteCoverage } from '@sistemazero/core/family-commerce'
import {
  buildFamilyQuote,
  type FamilyPriceRevision,
  FamilyPriceRevisionSchema,
  FamilyPricingError,
} from '../src/domain/pricing/family-price-revision'
import { FAMILY_INCLUDED_IN_SUBSCRIPTION } from '../src/domain/pricing/family-quote-eligibility'
import { familyPricingSource } from '../src/domain/pricing/pricing-table'
import {
  autonomyLibrary,
  draftsWithExampleLibraries,
  legacyStandaloneDrafts,
  libraryCode,
  schoolLibrary,
} from './support/family-library-fixture'

const now = new Date('2026-12-01T12:00:00.000Z')
const terms = CommercialTermsSchema.parse({
  version: 'terms-test-v1',
  sha256: 'b'.repeat(64),
  documentUrl: 'https://terms.example.invalid/familias-v1',
})
const draftOptions = {
  scheduleIdForCode: () => randomUUID(),
  version: 1,
  validFrom: '2026-11-01T00:00:00.000Z',
}
const drafts = [
  ...draftsWithExampleLibraries(draftOptions),
  ...legacyStandaloneDrafts(draftOptions),
]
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
  libraries: [
    { library: 'school', coveredProfiles: 0 },
    { library: 'autonomy_coexistence', coveredProfiles: 0 },
  ],
}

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

describe('assinatura familiar', () => {
  test('12 meses é compra única, sem renovação automática, com o catálogo digital inteiro', () => {
    const result = quote([['familia-completa-12-meses-v2', 1]])
    const [component] = result.components
    expect(result.snapshot.saleTotalCents).toBe(319000)
    expect(component).toMatchObject({
      unit: 'family_contract',
      pricingMode: 'one_time',
      accessPolicy: { mode: 'fixed', months: 12 },
      autoRenew: false,
      renewal: { kind: 'none' },
      terms,
      guaranteeDays: 7,
      priceSourceSha256: familyPricingSource().sourceSha256,
      benefits: { familyProfileCapacity: 2, game: true, freeTools: true, digitalCatalog: true },
    })
    expect(result.eligibility).toEqual({
      policyVersion: 'family-quote-eligibility-v1',
      coverage: newFamily,
    })
  })

  test('mensal renova no ciclo com os termos aceitos e aviso de trinta dias para aumento', () => {
    const result = quote([['familia-completa-mensal-v2', 1]])
    expect(result.snapshot.saleTotalCents).toBe(29700)
    expect(result.components[0]).toMatchObject({
      unit: 'family_contract',
      autoRenew: true,
      renewal: { kind: 'automatic_cycle', intervalMonths: 1, terms, priceIncreaseNoticeDays: 30 },
      paymentMethods: ['card'],
    })
  })
})

describe('elegibilidade: não recomprar o que a família já tem', () => {
  const subscriber = {
    ...newFamily,
    activeFamilyPlan: { includesGame: true, includesFreeTools: true, includesDigitalCatalog: true },
    admittedProfiles: 2,
    gameCoveredProfiles: 2,
    freeToolsCoveredProfiles: 2,
  }

  test('biblioteca avulsa com a assinatura no carrinho ou vigente: incluída na assinatura', () => {
    for (const code of [
      libraryCode(schoolLibrary, 'mensal'),
      libraryCode(autonomyLibrary, '12-meses'),
    ])
      expect(
        refusal(() =>
          quote([
            ['familia-completa-12-meses-v2', 1],
            [code, 1],
          ]),
        ),
      ).toEqual({ code: 'FAMILY_QUOTE_NOT_ELIGIBLE', message: FAMILY_INCLUDED_IN_SUBSCRIPTION })
    expect(
      refusal(() => quote([[libraryCode(schoolLibrary, 'mensal'), 1]], subscriber)).message,
    ).toBe(FAMILY_INCLUDED_IN_SUBSCRIPTION)
    // Sem assinatura, a biblioteca é avulsa e cobrada.
    expect(quote([[libraryCode(schoolLibrary, 'mensal'), 1]]).snapshot.saleTotalCents).toBe(1990)
  })

  test('avulsos de jogo e criação livre não são vendidos a quem já os tem no plano', () => {
    for (const addon of ['arquipelago-12-meses-legado', 'ferramentas-livres-12-meses-legado'])
      expect(
        refusal(() =>
          quote([
            ['familia-completa-12-meses-v2', 1],
            [addon, 2],
          ]),
        ).code,
      ).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
    expect(refusal(() => quote([['arquipelago-mensal-legado', 1]], subscriber)).message).toContain(
      'já está incluído',
    )
    expect(
      refusal(() => quote([['ferramentas-livres-mensal-legado', 1]], subscriber)).message,
    ).toContain('já está incluída')
    // Plano antigo de parceria: criação livre incluída, jogo avulso.
    const partner = {
      ...newFamily,
      activeFamilyPlan: {
        includesGame: false,
        includesFreeTools: true,
        includesDigitalCatalog: false,
      },
      admittedProfiles: 2,
      freeToolsCoveredProfiles: 2,
    }
    expect(quote([['arquipelago-mensal-legado', 2]], partner).snapshot.saleTotalCents).toBe(
      2 * 1990,
    )
    expect(refusal(() => quote([['ferramentas-livres-mensal-legado', 1]], partner)).code).toBe(
      'FAMILY_QUOTE_NOT_ELIGIBLE',
    )
  })

  test('jogo, criação livre e biblioteca já cobrindo todos os perfis não são vendidos de novo', () => {
    const covered = {
      ...newFamily,
      admittedProfiles: 2,
      gameCoveredProfiles: 2,
      freeToolsCoveredProfiles: 2,
      libraries: [
        { library: 'school' as const, coveredProfiles: 2 },
        { library: 'autonomy_coexistence', coveredProfiles: 0 },
      ],
    }
    for (const code of [
      'arquipelago-mensal-legado',
      'ferramentas-livres-mensal-legado',
      libraryCode(schoolLibrary, '12-meses'),
    ])
      expect(refusal(() => quote([[code, 1]], covered)).code).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
    // Outra biblioteca e cobertura parcial continuam compráveis.
    expect(quote([[libraryCode(autonomyLibrary, '12-meses'), 1]], covered).components).toHaveLength(
      1,
    )
    const partial = { ...covered, admittedProfiles: 3, gameCoveredProfiles: 2 }
    expect(quote([['arquipelago-mensal-legado', 1]], partial).snapshot.saleTotalCents).toBe(1990)
  })

  test('outra base com assinatura vigente é troca de plano, não compra nova', () => {
    expect(refusal(() => quote([['familia-completa-mensal-v2', 1]], subscriber)).message).toContain(
      'troca de plano',
    )
  })

  test('criança extra exige a base, acompanha o prazo dela e tem teto de três', () => {
    expect(refusal(() => quote([['perfil-extra-mensal-v2', 1]])).code).toBe(
      'FAMILY_QUOTE_NOT_ELIGIBLE',
    )
    expect(
      refusal(() =>
        quote([
          ['familia-completa-12-meses-v2', 1],
          ['perfil-extra-mensal-v2', 1],
        ]),
      ).message,
    ).toContain('prazo do plano')
    expect(
      quote([
        ['familia-completa-12-meses-v2', 1],
        ['perfil-extra-12-meses-v2', 3],
      ]).snapshot.saleTotalCents,
    ).toBe(319000 + 3 * 53900)
    expect(
      quote([
        ['familia-completa-mensal-v2', 1],
        ['perfil-extra-mensal-v2', 1],
      ]).snapshot.saleTotalCents,
    ).toBe(29700 + 4990)
    expect(
      refusal(() =>
        quote([
          ['familia-completa-mensal-v2', 1],
          ['perfil-extra-mensal-v2', 4],
        ]),
      ).message,
    ).toBe('A assinatura aceita até 3 crianças extras.')
    // Base vigente: a criança entra no mesmo contrato, com valor proporcional (P1-06).
    for (const code of ['perfil-extra-mensal-v2', 'perfil-extra-12-meses-v2'])
      expect(refusal(() => quote([[code, 1]], subscriber)).message).toContain('mudança de plano')
  })

  test('biblioteca avulsa: cada licença atende dois perfis da família sem assinatura', () => {
    const family = { ...newFamily, admittedProfiles: 3 }
    const result = quote([[libraryCode(schoolLibrary, '12-meses'), 2]], family)
    expect(result.components[0]).toMatchObject({
      unit: 'library_family_license',
      quantity: 2,
      autoRenew: false,
      benefits: {
        familyProfileCapacity: 0,
        additionalProfileCapacity: 0,
        libraryProfileCapacity: 2,
        digitalCatalog: false,
      },
    })
    // Duas licenças para dois perfis seria compra a mais: uma já cobre os dois.
    expect(
      refusal(() =>
        quote([[libraryCode(schoolLibrary, '12-meses'), 2]], { ...family, admittedProfiles: 2 }),
      ).message,
    ).toContain('passa dos perfis')
  })

  test('quantidade se limita aos perfis sem cobertura', () => {
    // Família sem plano, com três perfis e jogo avulso em dois.
    const family = { ...newFamily, admittedProfiles: 3, gameCoveredProfiles: 2 }
    expect(refusal(() => quote([['arquipelago-mensal-legado', 5]], family)).message).toContain(
      'passa dos perfis',
    )
    expect(quote([['arquipelago-mensal-legado', 1]], family).snapshot.saleTotalCents).toBe(1990)
    const library = {
      ...newFamily,
      admittedProfiles: 2,
      libraries: [{ library: 'school' as const, coveredProfiles: 2 }],
    }
    expect(
      refusal(() => quote([[libraryCode(schoolLibrary, 'mensal'), 1]], library)).message,
    ).toContain('já cobre todos')
  })

  test('mensal e anual do mesmo recurso somam juntos na conta de perfis', () => {
    const twoProfiles = { ...newFamily, admittedProfiles: 2 }
    expect(
      refusal(() =>
        quote(
          [
            ['arquipelago-mensal-legado', 2],
            ['arquipelago-12-meses-legado', 2],
          ],
          twoProfiles,
        ),
      ).message,
    ).toContain('passa dos perfis')
    expect(
      refusal(() =>
        quote(
          [
            [libraryCode(schoolLibrary, 'mensal'), 1],
            [libraryCode(schoolLibrary, '12-meses'), 1],
          ],
          twoProfiles,
        ),
      ).message,
    ).toContain('passa dos perfis')
    expect(
      refusal(() =>
        quote(
          [
            ['ferramentas-livres-mensal-legado', 1],
            ['ferramentas-livres-12-meses-legado', 2],
          ],
          twoProfiles,
        ),
      ).code,
    ).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
    // Um perfil no mensal e outro no anual cabe nos dois perfis.
    expect(
      quote(
        [
          ['arquipelago-mensal-legado', 1],
          ['arquipelago-12-meses-legado', 1],
        ],
        twoProfiles,
      ).snapshot.saleTotalCents,
    ).toBe(1990 + 19900)
    // Bibliotecas diferentes não somam entre si.
    expect(
      quote(
        [
          [libraryCode(schoolLibrary, '12-meses'), 1],
          [libraryCode(autonomyLibrary, '12-meses'), 1],
        ],
        twoProfiles,
      ).components,
    ).toHaveLength(2)
  })

  test('cobertura desatualizada ou com data futura não decide a compra', () => {
    const stale = { ...newFamily, asOf: new Date(now.getTime() - 901_000).toISOString() }
    const future = { ...newFamily, asOf: new Date(now.getTime() + 31_000).toISOString() }
    expect(refusal(() => quote([['familia-completa-mensal-v2', 1]], stale)).message).toContain(
      'desatualizada',
    )
    expect(refusal(() => quote([['familia-completa-mensal-v2', 1]], future)).message).toContain(
      'data futura',
    )
  })
})

test('biblioteca sem cobertura medida explicitamente não é tratada como zero para cobrar', () => {
  const result = refusal(() =>
    quote([[libraryCode(schoolLibrary, 'mensal'), 1]], { ...newFamily, libraries: [] }),
  )
  expect(result.code).toBe('FAMILY_QUOTE_NOT_ELIGIBLE')
  expect(result.message).toContain('cobertura')
})
