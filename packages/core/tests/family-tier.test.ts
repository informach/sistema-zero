import { describe, expect, test } from 'bun:test'
import {
  CODE_PLAN_OFFER_SLUG_PREFIX,
  CODE_PLAN_PRODUCT_SKU,
  COMMUNITY_KIDS_PRODUCT_SKU,
  EXTRA_PROFILE_PRODUCT_SKU,
  FAMILY_PLAN_GROUP,
  FAMILY_PLAN_PRODUCT_SKUS,
  FAMILY_TIER_NEUTRAL_COMMUNITY_REFS,
  FAMILY_TIER_NEUTRAL_PRODUCT_SKUS,
  FAMILY_TIERS,
  type FamilyTierEntitlement,
  familyPlanGroupOf,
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
const extraProfile = entitlement({
  accessType: 'community',
  sourceId: 'assinatura-perfil-extra',
  courseRef: 'perfil-extra',
  productSku: 'perfil-extra',
  offerSlug: 'perfil-extra-mensal',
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
      ...FAMILY_TIER_NEUTRAL_PRODUCT_SKUS,
    ])
      expect(/[%_\\]/.test(value)).toBe(false)
  })

  test('lote 13: o SKU do perfil extra e o grupo de planos da família', () => {
    expect(EXTRA_PROFILE_PRODUCT_SKU).toBe('perfil-extra')
    expect(FAMILY_TIER_NEUTRAL_PRODUCT_SKUS).toEqual(['perfil-extra'])
    expect(FAMILY_PLAN_PRODUCT_SKUS).toEqual(['comunidade-dos-criadores', 'plano-familia-codigo'])
    expect(familyPlanGroupOf(COMMUNITY_KIDS_PRODUCT_SKU)).toBe(FAMILY_PLAN_GROUP)
    expect(familyPlanGroupOf(CODE_PLAN_PRODUCT_SKU)).toBe(FAMILY_PLAN_GROUP)
    // O perfil extra não é plano; a Comunidade adulta é outro público; o componente não é o plano.
    for (const sku of [
      EXTRA_PROFILE_PRODUCT_SKU,
      'comunidade-dos-criadores-adulto',
      'todos-os-cursos-kids',
      'estudio-completo',
      '',
      null,
      undefined,
    ])
      expect(familyPlanGroupOf(sku)).toBeNull()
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

  test('lote 13: o perfil extra é neutro pelo SKU do snapshot', () => {
    expect(familyTierOrigin(extraProfile)).toBe('neutra')
    // Pelo SKU, não pela oferta nem pela chave: outra oferta do mesmo produto também é neutra.
    expect(familyTierOrigin({ ...extraProfile, offerSlug: 'perfil-extra-anual' })).toBe('neutra')
    // Um curso com uma chave parecida não é o perfil extra.
    expect(
      familyTierOrigin(entitlement({ courseRef: 'perfil-extra', productSku: 'outro-curso' })),
    ).toBe('outra')
  })
})

describe('lote 13: o perfil extra sozinho ou junto do plano pelo código não abre nada', () => {
  test('sozinho: nenhum (a régua não fecha nem abre)', () => {
    expect(resolveFamilyTier([extraProfile])).toBe('nenhum')
    expect(resolveFamilyTier([extraProfile, visitor])).toBe('nenhum')
  })

  test('com o plano pelo código: continua o plano pelo código (Arquipélago, ranking e Mural fechados)', () => {
    expect(resolveFamilyTier([codePlanMaster, codePlanStudio, extraProfile])).toBe(
      'plano-pelo-codigo',
    )
    expect(familyTierView([codePlanMaster, extraProfile])).toEqual({
      familyTier: 'plano-pelo-codigo',
      fullPlan: false,
    })
  })

  test('com a instituição: continua a instituição', () => {
    expect(resolveFamilyTier([institution, extraProfile])).toBe('instituicao')
  })

  test('com a Comunidade de R$ 97 (ou qualquer outra matrícula): completo, como antes', () => {
    expect(resolveFamilyTier([extraProfile, entitlement()])).toBe('completo')
    expect(
      resolveFamilyTier([
        codePlanMaster,
        extraProfile,
        entitlement({
          accessType: 'all_kids_courses',
          courseRef: null,
          productSku: 'todos-os-cursos-kids',
          offerSlug: 'comunidade-dos-criadores-mensal',
        }),
      ]),
    ).toBe('completo')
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
