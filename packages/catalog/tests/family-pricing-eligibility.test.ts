import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CommercialTermsSchema,
  FAMILY_EXTRA_PROFILES_MAX,
  FAMILY_PACKAGE_BOARD,
  FAMILY_SUBSCRIPTION_RULES,
  FamilyPricingQuoteSchema,
  type FamilyQuoteCoverage,
} from '@sistemazero/core/family-commerce'
import { FAMILY_REFERRAL_BONUS } from '@sistemazero/core/referrals'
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
    // Plano vigente sem base de compra direta (parceria, legado): não recebe extra por aqui.
    for (const code of ['perfil-extra-mensal-v2', 'perfil-extra-12-meses-v2'])
      expect(refusal(() => quote([[code, 1]], subscriber)).message).toContain('fale com a equipe')
  })

  function withBase(
    pricingMode: 'one_time' | 'subscription',
    periodStart: string,
    periodEnd: string,
    extraProfiles = 0,
  ): FamilyQuoteCoverage {
    return {
      ...subscriber,
      activeFamilyPlan: {
        ...subscriber.activeFamilyPlan,
        base: {
          licenseId: '0b6f6d1e-6a43-4c58-9b8e-1f2a3c4d5e6f',
          licenseVersion: 1,
          pricingMode,
          periodStart,
          periodEnd,
          extraProfiles,
        },
      },
    }
  }
  // 01/12/2026 em São Paulo; faltam 180 dos 365 dias da base anual (exemplo da proposta).
  const annualBase = withBase('one_time', '2026-05-30T03:00:00.000Z', '2027-05-30T03:00:00.000Z')

  test('criança extra numa base vigente: mesmo término e só os dias que faltam', () => {
    const result = quote([['perfil-extra-12-meses-v2', 1]], annualBase)
    const [component] = result.components
    const [line] = result.snapshot.lines
    expect(component?.coTerm).toEqual({
      licenseId: '0b6f6d1e-6a43-4c58-9b8e-1f2a3c4d5e6f',
      licenseVersion: 1,
      proration: {
        kind: 'remaining_days',
        timeZone: 'America/Sao_Paulo',
        referenceCents: 53900,
        referenceStart: '2026-05-30T03:00:00.000Z',
        referenceEnd: '2027-05-30T03:00:00.000Z',
        componentStart: now.toISOString(),
        referenceDays: 365,
        remainingDays: 180,
        chargedCents: 26581,
      },
    })
    expect(line).toMatchObject({ grossCents: 53900, discountCents: 27319, netCents: 26581 })
    expect(result.snapshot.saleTotalCents).toBe(26581)
    expect(Date.parse(result.snapshot.expiresAt)).toBeLessThanOrEqual(
      Date.parse('2027-05-30T03:00:00.000Z'),
    )
    // Mensal: faltam 10 dos 30 dias do ciclo; R$ 49,90 × 10/30 = R$ 16,63.
    const monthly = withBase('subscription', '2026-11-11T03:00:00.000Z', '2026-12-11T03:00:00.000Z')
    expect(quote([['perfil-extra-mensal-v2', 1]], monthly).snapshot.saleTotalCents).toBe(1663)
    const two = quote([['perfil-extra-mensal-v2', 2]], monthly)
    expect(two.snapshot.lines).toHaveLength(2)
    for (const line of two.snapshot.lines)
      expect(line).toMatchObject({ grossCents: 4990, netCents: 1663, billableQuantity: 1 })
    // Cada criança tem sua própria contratação/arredondamento (não o antigo agregado 3327).
    expect(two.snapshot.saleTotalCents).toBe(3326)
  })

  test('criança extra numa base vigente: forma de pagamento, teto e base encerrada', () => {
    expect(refusal(() => quote([['perfil-extra-mensal-v2', 1]], annualBase)).message).toBe(
      'A criança extra acompanha a forma de pagamento do plano atual.',
    )
    const full = withBase('one_time', '2026-05-30T03:00:00.000Z', '2027-05-30T03:00:00.000Z', 3)
    expect(refusal(() => quote([['perfil-extra-12-meses-v2', 1]], full)).message).toBe(
      'A assinatura aceita até 3 crianças extras.',
    )
    const two = withBase('one_time', '2026-05-30T03:00:00.000Z', '2027-05-30T03:00:00.000Z', 2)
    expect(quote([['perfil-extra-12-meses-v2', 1]], two).snapshot.saleTotalCents).toBe(26581)
    expect(refusal(() => quote([['perfil-extra-12-meses-v2', 2]], two)).message).toBe(
      'A assinatura aceita até 3 crianças extras.',
    )
    // O ciclo termina hoje em São Paulo: não sobra dia para cobrar.
    const ending = withBase('one_time', '2025-12-01T15:00:00.000Z', '2026-12-01T23:00:00.000Z')
    expect(refusal(() => quote([['perfil-extra-12-meses-v2', 1]], ending)).message).toContain(
      'já terminou',
    )
  })

  test('a cotação coterminal não aceita valor nem período fora da memória de cálculo', () => {
    const result = quote([['perfil-extra-12-meses-v2', 1]], annualBase)
    const [line] = result.snapshot.lines
    const [component] = result.components
    if (!line || !component?.coTerm) throw new Error('Cotação coterminal ausente.')
    const charged = { ...line, discountCents: 0, netCents: 53900, newMoneyCents: 53900 }
    const fullPrice = {
      ...result,
      snapshot: {
        ...result.snapshot,
        lines: [charged],
        saleTotalCents: 53900,
        newMoneyChargedCents: 53900,
      },
    }
    expect(FamilyPricingQuoteSchema.safeParse(fullPrice).success).toBe(false)
    const { coTerm: _dropped, ...withoutCoTerm } = component
    expect(
      FamilyPricingQuoteSchema.safeParse({ ...result, components: [withoutCoTerm] }).success,
    ).toBe(false)
    const tampered = {
      ...component,
      coTerm: {
        ...component.coTerm,
        proration: { ...component.coTerm.proration, remainingDays: 200 },
      },
    }
    expect(FamilyPricingQuoteSchema.safeParse({ ...result, components: [tampered] }).success).toBe(
      false,
    )
    expect(FamilyPricingQuoteSchema.safeParse(result).success).toBe(true)
  })

  // Proposta Família, "Plano de 12 meses": aviso 30 e 7 dias antes do fim, com novo aceite.
  test('renovação do plano de 12 meses: abre 30 dias antes, começa no fim e dura 12 meses', () => {
    const ending = (renewed?: boolean) => {
      const coverage = withBase(
        'one_time',
        '2025-12-20T15:00:00.000Z',
        '2026-12-20T15:00:00.000Z',
        2,
      )
      const plan = coverage.activeFamilyPlan
      if (!plan?.base) throw new Error('Base ausente.')
      return { ...coverage, activeFamilyPlan: { ...plan, base: { ...plan.base, renewed } } }
    }
    const result = quote(
      [
        ['familia-completa-12-meses-v2', 1],
        ['perfil-extra-12-meses-v2', 3],
      ],
      ending(false),
    )
    const [base, extra] = result.components
    expect(base?.renewsLicense).toEqual({
      licenseId: '0b6f6d1e-6a43-4c58-9b8e-1f2a3c4d5e6f',
      licenseVersion: 1,
      startsAt: '2026-12-20T15:00:00.000Z',
      endsAt: '2027-12-20T15:00:00.000Z',
    })
    // As extras do período atual terminam com ele: as três do carrinho entram no período novo
    // pelo preço cheio, sem proporcionalidade.
    expect(extra?.coTerm).toBeUndefined()
    expect(result.snapshot.saleTotalCents).toBe(319000 + 3 * 53900)
    expect(Date.parse(result.snapshot.expiresAt)).toBeLessThanOrEqual(
      Date.parse('2026-12-20T15:00:00.000Z'),
    )
    expect(refusal(() => quote([['familia-completa-12-meses-v2', 1]], ending(true))).message).toBe(
      'O próximo período do plano já está contratado.',
    )
    expect(refusal(() => quote([['familia-completa-12-meses-v2', 1]], ending())).message).toBe(
      'O próximo período do plano já está contratado.',
    )
    expect(
      refusal(() => quote([['familia-completa-mensal-v2', 1]], ending(false))).message,
    ).toContain('troca de plano')
    // Ainda longe do fim: a tela diz quando abre.
    const early = withBase('one_time', '2026-05-30T03:00:00.000Z', '2027-05-30T03:00:00.000Z')
    const earlyPlan = early.activeFamilyPlan
    if (!earlyPlan?.base) throw new Error('Base ausente.')
    const earlyBase = earlyPlan.base
    expect(
      refusal(() =>
        quote([['familia-completa-12-meses-v2', 1]], {
          ...early,
          activeFamilyPlan: { ...earlyPlan, base: { ...earlyBase, renewed: false } },
        }),
      ).message,
    ).toBe('A renovação do plano de 12 meses abre em 30/04/2027, 30 dias antes do fim.')
    // A assinatura mensal não renova assim: continua sendo troca de plano.
    const monthly = withBase('subscription', '2026-11-20T15:00:00.000Z', '2026-12-20T15:00:00.000Z')
    expect(refusal(() => quote([['familia-completa-12-meses-v2', 1]], monthly)).message).toContain(
      'troca de plano',
    )
  })

  // Proposta Família, "base R$ 0": o primeiro mês do mensal pago inteiro pelo crédito do curso é
  // uma base avulsa de um mês, sem cobrança recorrente. Não é o plano de 12 meses.
  test('mês sem cobrança do crédito do curso: não renova como 12 meses e recebe a extra mensal', () => {
    // 20/11 a 20/12 em São Paulo; em 01/12 faltam 19 dos 30 dias.
    const zeroMonth = withBase('one_time', '2026-11-20T15:00:00.000Z', '2026-12-20T15:00:00.000Z')
    for (const code of ['familia-completa-12-meses-v2', 'familia-completa-mensal-v2'])
      expect(refusal(() => quote([[code, 1]], zeroMonth)).message).toBe(
        'O primeiro mês, pago com o crédito do curso, vai até 20/12/2026. A mensalidade pode ser contratada a partir desse dia.',
      )
    const [component] = quote([['perfil-extra-mensal-v2', 1]], zeroMonth).components
    expect(component?.coTerm?.proration).toMatchObject({
      referenceCents: 4990,
      referenceEnd: '2026-12-20T15:00:00.000Z',
      referenceDays: 30,
      remainingDays: 19,
      chargedCents: 3160,
    })
    expect(refusal(() => quote([['perfil-extra-12-meses-v2', 1]], zeroMonth)).message).toBe(
      'A criança extra acompanha a forma de pagamento do plano atual.',
    )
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

test('proposta Família: o teto de crianças extras da tabela oficial é o mesmo que o Members confere', () => {
  expect(familyPricingSource().prices.extra_profile.max_per_family).toBe(FAMILY_EXTRA_PROFILES_MAX)
})

test('proposta Família: o quadro do pacote das duas portas mostra os números da tabela oficial', () => {
  const prices = familyPricingSource().prices
  const pkg = prices.family_package
  const extra = prices.extra_profile
  expect({
    monthlyCents: pkg.monthly_cents,
    annualCents: pkg.annual_cents,
    adults: pkg.adults,
    children: pkg.profiles,
    extraChildren: {
      max: extra.max_per_family,
      monthlyCents: extra.monthly_cents,
      annualCents: extra.annual_cents,
    },
    includes: {
      digitalCatalog: pkg.digital_catalog === 'all_published_during_term',
      libraries: pkg.libraries_included,
      freeTools: pkg.free_tools_included,
      arquipelago: pkg.arquipelago_included,
    },
    workshopsIncluded: pkg.workshops_included,
  }).toEqual(FAMILY_PACKAGE_BOARD)
})

test('proposta Família: o bônus de embaixador da tabela oficial é o mesmo do serviço de indicações', () => {
  const bonus = familyPricingSource().prices.referral_bonus
  expect({ monthly: bonus.monthly_cents, annual: bonus.annual_cents }).toEqual(
    FAMILY_REFERRAL_BONUS,
  )
})

test('proposta Família: carência, pausa, avisos do anual e arrependimento da tabela são as regras do Core', () => {
  const prices = familyPricingSource().prices
  expect({
    graceDays: prices.grace.days,
    attemptDays: prices.grace.retry_days,
    pauseReminderDays: prices.pause_reminder_days,
    annualNoticeDays: prices.family_package.annual_notice_days,
    withdrawalDays: prices.withdrawal_days,
  }).toEqual({
    graceDays: FAMILY_SUBSCRIPTION_RULES.graceDays,
    attemptDays: [...FAMILY_SUBSCRIPTION_RULES.attemptDays],
    pauseReminderDays: [...FAMILY_SUBSCRIPTION_RULES.pauseReminderDays],
    annualNoticeDays: [...FAMILY_SUBSCRIPTION_RULES.annualNoticeDays],
    withdrawalDays: FAMILY_SUBSCRIPTION_RULES.withdrawalDays,
  })
})
