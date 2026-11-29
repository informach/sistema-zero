import { describe, expect, test } from 'bun:test'
import {
  CODE_PLAN_OFFER_SLUG_PREFIX,
  CODE_PLAN_PRODUCT_SKU,
  FAMILY_TIER_NEUTRAL_COMMUNITY_REFS,
  FAMILY_TIERS,
  type FamilyTierEntitlement,
  familyTierOrigin,
  familyTierView,
  INSTITUTION_SOURCE_PREFIX,
  isCodePlanOfferSlug,
  isFamilyTier,
  isFullPlanTier,
  isInstitutionEntitlementSource,
  resolveFamilyTier,
} from '../src/family-tier'

const entitlement = (over: Partial<FamilyTierEntitlement> = {}): FamilyTierEntitlement => ({
  accessType: 'course',
  sourceId: 'pagamento-1',
  courseRef: 'cade-todo-mundo',
  productSku: 'cade-todo-mundo',
  offerSlug: 'cade-todo-mundo-7-dias',
  ...over,
})
const institution = entitlement({
  accessType: 'all_kids_courses',
  sourceId: `${INSTITUTION_SOURCE_PREFIX}6f1c0f0e-0000-4000-8000-000000000001:vaga`,
  courseRef: null,
  productSku: '',
  offerSlug: '',
})
const codePlanMaster = entitlement({
  accessType: 'all_kids_courses',
  courseRef: null,
  productSku: 'todos-os-cursos-kids',
  offerSlug: `${CODE_PLAN_PRODUCT_SKU}-mensal`,
})
const codePlanStudio = entitlement({
  accessType: 'community',
  courseRef: 'estudio-completo',
  productSku: 'estudio-completo',
  offerSlug: `${CODE_PLAN_PRODUCT_SKU}-6-meses`,
})
const visitor = entitlement({
  accessType: 'community',
  sourceId: 'scholarship:r1',
  courseRef: 'mural-dos-criadores-visitante',
  productSku: 'mural-dos-criadores-visitante',
  offerSlug: '',
})

describe('constantes do degrau (lote 12)', () => {
  test('prefixo da instituição e SKU do plano pelo código', () => {
    expect(INSTITUTION_SOURCE_PREFIX).toBe('institution:')
    expect(CODE_PLAN_PRODUCT_SKU).toBe('plano-familia-codigo')
    expect(CODE_PLAN_OFFER_SLUG_PREFIX).toBe('plano-familia-codigo-')
    expect(FAMILY_TIERS).toEqual(['nenhum', 'instituicao', 'plano-pelo-codigo', 'completo'])
  })

  test('nenhuma constante tem curinga de LIKE (a coorte do ranking repete a régua em SQL)', () => {
    for (const value of [
      INSTITUTION_SOURCE_PREFIX,
      CODE_PLAN_PRODUCT_SKU,
      ...FAMILY_TIER_NEUTRAL_COMMUNITY_REFS,
    ])
      expect(/[%_\\]/.test(value)).toBe(false)
  })

  test('isFamilyTier', () => {
    for (const tier of FAMILY_TIERS) expect(isFamilyTier(tier)).toBe(true)
    expect(isFamilyTier('outro')).toBe(false)
    expect(isFamilyTier(undefined)).toBe(false)
  })
})

describe('origem de cada matrícula', () => {
  test('instituição pelo sourceId', () => {
    expect(isInstitutionEntitlementSource(institution.sourceId)).toBe(true)
    expect(isInstitutionEntitlementSource('scholarship:institution:1')).toBe(false)
    expect(familyTierOrigin(institution)).toBe('instituicao')
  })

  test('plano pelo código pela oferta (todo componente do combo) ou pelo SKU', () => {
    expect(familyTierOrigin(codePlanMaster)).toBe('plano-pelo-codigo')
    expect(familyTierOrigin(codePlanStudio)).toBe('plano-pelo-codigo')
    expect(
      familyTierOrigin(entitlement({ productSku: CODE_PLAN_PRODUCT_SKU, offerSlug: 'x' })),
    ).toBe('plano-pelo-codigo')
    expect(isCodePlanOfferSlug(CODE_PLAN_PRODUCT_SKU)).toBe(true)
    // Outra oferta que só começa parecido não é o plano.
    expect(isCodePlanOfferSlug('plano-familia-codigos')).toBe(false)
    expect(isCodePlanOfferSlug(null)).toBe(false)
  })

  test('a visita ao Mural é neutra; o Mural completo, não', () => {
    expect(familyTierOrigin(visitor)).toBe('neutra')
    expect(
      familyTierOrigin(
        entitlement({
          accessType: 'community',
          courseRef: 'adult-mural-dos-criadores-visitante',
        }),
      ),
    ).toBe('neutra')
    expect(
      familyTierOrigin(entitlement({ accessType: 'community', courseRef: 'mural-dos-criadores' })),
    ).toBe('outra')
    // Um curso com o slug da visita não é a visita (só `community` é).
    expect(familyTierOrigin(entitlement({ courseRef: 'mural-dos-criadores-visitante' }))).toBe(
      'outra',
    )
  })

  test('snapshot antigo sem SKU nem oferta conta como outra matrícula', () => {
    expect(familyTierOrigin(entitlement({ productSku: null, offerSlug: null }))).toBe('outra')
  })
})

describe('resolveFamilyTier: a trava é negativa', () => {
  test('sem matrícula, ou só a visita: nenhum (nada fecha)', () => {
    expect(resolveFamilyTier([])).toBe('nenhum')
    expect(resolveFamilyTier([visitor])).toBe('nenhum')
    expect(isFullPlanTier('nenhum')).toBe(true)
  })

  test('só instituição fecha; só plano pelo código fecha; os dois juntos valem o maior', () => {
    expect(resolveFamilyTier([institution])).toBe('instituicao')
    expect(resolveFamilyTier([institution, visitor])).toBe('instituicao')
    expect(resolveFamilyTier([codePlanMaster, codePlanStudio])).toBe('plano-pelo-codigo')
    expect(resolveFamilyTier([institution, codePlanMaster])).toBe('plano-pelo-codigo')
    expect(isFullPlanTier('instituicao')).toBe(false)
    expect(isFullPlanTier('plano-pelo-codigo')).toBe(false)
  })

  test('qualquer outra matrícula ativa abre tudo como antes', () => {
    expect(resolveFamilyTier([institution, entitlement()])).toBe('completo')
    expect(resolveFamilyTier([codePlanMaster, entitlement()])).toBe('completo')
    expect(familyTierView([institution, codePlanStudio, entitlement()])).toEqual({
      familyTier: 'completo',
      fullPlan: true,
    })
    expect(familyTierView([institution])).toEqual({ familyTier: 'instituicao', fullPlan: false })
  })
})
