import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  calculateSchedulePrice,
  FAMILY_PACKAGE_OFFER_CODES,
  familyLibraryOfferCodes,
  familyOfferSlug,
} from '@sistemazero/core/family-commerce'
import {
  buildFamilyLibraryPriceDrafts,
  buildFamilyPriceDrafts,
  FamilyPricingSourceSchema,
  familyPricingSource,
  simulateFamilyPriceDrafts,
} from '../src/domain/pricing/pricing-table'
import { libraryIdentityFixture } from './support/family-library-fixture'

const now = '2026-11-29T12:00:00.000Z'
function drafts() {
  return buildFamilyPriceDrafts({
    scheduleIdForCode: () => randomUUID(),
    version: 1,
    validFrom: now,
  })
}

describe('fonte comercial familiar do catálogo', () => {
  test('artefato de runtime identifica o hash real e não leva custos para o read-model', () => {
    const source = familyPricingSource()
    const raw = readFileSync(resolve(import.meta.dir, '../../..', source.sourcePath))
    expect(createHash('sha256').update(raw).digest('hex')).toBe(source.sourceSha256)
    expect(source.publicationState).toBe('hypothesis')
    expect('cost_assumptions' in source.prices).toBe(false)
    expect(source.prices.library.catalog).toBe('admin_managed_open_catalog')
    expect(source.prices.library.example_topics).toEqual([
      'Matemática',
      'Português',
      'Socioemocional',
      'Questões bíblicas',
    ])
  })

  test('temas são exemplos livres de catálogo aberto e não alteram preço ou capacidade', () => {
    const source = familyPricingSource()
    source.prices.library.example_topics = ['Ciências', 'Bíblia e leitura', 'Outro tema autoral']
    const verified = FamilyPricingSourceSchema.parse(source)
    expect(verified.prices.library.example_topics).toEqual(source.prices.library.example_topics)
    expect(verified.prices.library.family_monthly_cents).toBe(1990)
    expect(verified.prices.library.family_annual_cents).toBe(19900)
    expect(verified.prices.library.family_profiles).toBe(2)
    expect(
      FamilyPricingSourceSchema.safeParse({
        ...source,
        prices: { ...source.prices, library: { ...source.prices.library, libraryKind: 'school' } },
      }).success,
    ).toBe(false)
  })

  test('12 meses é avulso, cobre dois perfis e todo o catálogo digital; mensal é assinatura', () => {
    const all = drafts()
    const annual = all.find((offer) => offer.code === 'familia-completa-12-meses-v2')
    const monthly = all.find((offer) => offer.code === 'familia-completa-mensal-v2')
    if (!annual || !monthly) throw new Error('Ofertas familiares ausentes.')
    expect(annual.pricingMode).toBe('one_time')
    expect(annual.billingIntervalMonths).toBeNull()
    expect(annual.accessPolicy).toEqual({ mode: 'fixed', months: 12 })
    expect(annual.benefits).toMatchObject({
      familyProfileCapacity: 2,
      libraryProfileCapacity: 0,
      game: true,
      globalCommunity: true,
      freeTools: true,
      journey: true,
      digitalCatalog: true,
      library: null,
    })
    expect(
      calculateSchedulePrice(annual.schedule, {
        qualifyingQuantity: 1,
        billableQuantity: 1,
        asOf: now,
      }).grossCents,
    ).toBe(319000)
    expect(monthly.pricingMode).toBe('subscription')
    expect(monthly.billingIntervalMonths).toBe(1)
    expect(monthly.schedule.bands[0]?.unitPriceCents).toBe(29700)
    expect(monthly.benefits.digitalCatalog).toBe(true)
  })

  test('os códigos do pacote no Core são as ofertas da tabela, por condição', () => {
    const all = drafts()
    for (const [plan, months] of [
      ['mensal', 1],
      ['anual', 12],
    ] as const) {
      const codes = FAMILY_PACKAGE_OFFER_CODES[plan]
      const base = all.find((offer) => offer.code === codes.base)
      const extra = all.find((offer) => offer.code === codes.extra)
      if (!base || !extra) throw new Error(`Ofertas do pacote ${plan} ausentes.`)
      expect(base.benefits.familyProfileCapacity).toBe(2)
      expect(base.benefits.digitalCatalog).toBe(true)
      expect(extra.schedule.unit).toBe('additional_profile')
      for (const offer of [base, extra])
        expect(offer.accessPolicy).toEqual(
          months === 1 ? { mode: 'billing_cycle' } : { mode: 'fixed', months: 12 },
        )
    }
    expect(familyOfferSlug(FAMILY_PACKAGE_OFFER_CODES.anual.base)).toBe(
      'family-v2-familia-completa-12-meses-v2',
    )
  })

  test('biblioteca cobre seu acervo dinâmico sem ampliar a capacidade do plano familiar', () => {
    const identity = libraryIdentityFixture(randomUUID(), 'matematica', 'Matemática')
    const libraries = buildFamilyLibraryPriceDrafts(identity, {
      scheduleIdForCode: () => randomUUID(),
      version: 1,
      validFrom: now,
    })
    expect(drafts().some((offer) => offer.benefits.library !== null)).toBe(false)
    expect(libraries).toHaveLength(2)
    expect(libraries.map((offer) => offer.schedule.bands[0]?.unitPriceCents)).toEqual([1990, 19900])
    for (const library of libraries) {
      expect(library.library).toEqual(identity)
      expect(library.benefits.libraryProfileCapacity).toBe(2)
      expect(library.benefits.familyProfileCapacity).toBe(0)
      expect(library.benefits.additionalProfileCapacity).toBe(0)
      expect(library.benefits.includesNewLibraryPublications).toBe(true)
      expect(library.benefits.game).toBe(false)
      expect(library.benefits.globalCommunity).toBe(false)
      expect(library.benefits.freeTools).toBe(false)
      expect(library.benefits.digitalCatalog).toBe(false)
    }
  })

  test('os códigos da biblioteca avulsa no Core são as ofertas da tabela, por condição', () => {
    const identity = libraryIdentityFixture(randomUUID(), 'matematica', 'Matemática')
    const libraries = buildFamilyLibraryPriceDrafts(identity, {
      scheduleIdForCode: () => randomUUID(),
      version: 1,
      validFrom: now,
    })
    const codes = familyLibraryOfferCodes(identity.libraryId)
    const monthly = libraries.find((offer) => offer.code === codes.mensal)
    const annual = libraries.find((offer) => offer.code === codes.anual)
    if (!monthly || !annual) throw new Error('Ofertas da biblioteca ausentes.')
    expect(monthly.accessPolicy).toEqual({ mode: 'billing_cycle' })
    expect(annual.accessPolicy).toEqual({ mode: 'fixed', months: 12 })
    expect(familyOfferSlug(codes.anual)).toBe(
      `family-v2-biblioteca-${identity.libraryId}-12-meses-v2`,
    )
  })

  test('alterar parâmetro move rascunho e cálculo da mesma tabela sem converter preço antigo', () => {
    const original = drafts()
    const changed = familyPricingSource()
    changed.prices.family_package.annual_cents = 123456
    const updated = simulateFamilyPriceDrafts(changed, {
      scheduleIdForCode: () => randomUUID(),
      version: 2,
      validFrom: now,
    })
    const annual = updated.find((offer) => offer.code === 'familia-completa-12-meses-v2')
    if (!annual) throw new Error('Anual ausente.')
    expect(annual.schedule.version).toBe(2)
    expect(annual.approvalState).toBe('simulation')
    expect(annual.provenance.kind).toBe('simulation')
    expect('sourceSha256' in annual.provenance).toBe(false)
    expect(
      calculateSchedulePrice(annual.schedule, {
        qualifyingQuantity: 1,
        billableQuantity: 1,
        asOf: now,
      }).grossCents,
    ).toBe(123456)
    expect(
      original.find((offer) => offer.code === annual.code)?.schedule.bands[0]?.unitPriceCents,
    ).toBe(319000)
  })

  test('fonte guarda as regras financeiras da proposta Família', () => {
    const { prices } = familyPricingSource()
    expect(prices.family_package).toMatchObject({
      adults: 2,
      profiles: 2,
      annual_renewal: 'new_acceptance',
      annual_notice_days: [30, 7],
      workshops_included: false,
    })
    expect(prices.extra_profile).toMatchObject({
      max_per_family: 3,
      term: 'co_termed_prorata_by_days',
    })
    expect(prices.pause_reminder_days).toEqual([30, 60])
    expect(prices.grace).toEqual({ days: 7, retry_days: [0, 3, 7] })
    expect(prices.withdrawal_days).toBe(7)
  })

  test('rascunhos não publicam hipóteses, preservam extra e recusam identidades repetidas', () => {
    const all = drafts()
    expect(all.map((offer) => offer.code)).toEqual([
      'familia-completa-mensal-v2',
      'familia-completa-12-meses-v2',
      'perfil-extra-mensal-v2',
      'perfil-extra-12-meses-v2',
    ])
    expect(
      all.every(
        (offer) => offer.approvalState === 'hypothesis' && offer.publicationState === 'draft',
      ),
    ).toBe(true)
    expect(
      all
        .filter((offer) => offer.benefits.additionalProfileCapacity === 1)
        .map((offer) => offer.schedule.bands[0]?.unitPriceCents),
    ).toEqual([4990, 53900])
    const annual = all.find((offer) => offer.code === 'familia-completa-12-meses-v2')
    if (!annual) throw new Error('Anual ausente.')
    expect(Reflect.set(annual.schedule, 'version', 99)).toBe(false)
    expect(Reflect.set(annual.benefits, 'game', false)).toBe(false)
    const repeated = randomUUID()
    expect(() =>
      buildFamilyPriceDrafts({
        scheduleIdForCode: () => repeated,
        version: 1,
        validFrom: now,
      }),
    ).toThrow('identidade distinta')
  })
})
