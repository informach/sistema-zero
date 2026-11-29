import { describe, expect, test } from 'bun:test'
import {
  activeFamilyPlan,
  CODE_PLAN_DEFAULT_OFFER_SLUG,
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
  INSTITUTION_COURTESY_SOURCE_PATTERN,
  INSTITUTION_ENTITLEMENT_ORIGINS,
  INSTITUTION_SOURCE_PREFIX,
  institutionCourtesySourceId,
  institutionEntitlementOrigin,
  isCodePlanOffer,
  isCodePlanOfferSlug,
  isFamilyPlanProductSku,
  isFamilyTier,
  isFullPlanTier,
  isInstitutionEntitlementOrigin,
  isInstitutionEntitlementSource,
  isPaidCodePlanEntitlement,
  parseInstitutionCourtesySourceId,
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

describe('lote 14: o plano da família na inscrição pelo código', () => {
  const COMMUNITY_OFFER = '10000000-0000-4000-8000-000000000001'
  const CODE_OFFER = '10000000-0000-4000-8000-000000000002'
  const CODE_6M_OFFER = '10000000-0000-4000-8000-000000000003'
  const COURSE_OFFER = '10000000-0000-4000-8000-000000000004'
  const GONE_OFFER = '10000000-0000-4000-8000-000000000005'
  const UNREAD_OFFER = '10000000-0000-4000-8000-0000000000ff'
  const skus = new Map<string, string | null>([
    [COMMUNITY_OFFER, COMMUNITY_KIDS_PRODUCT_SKU],
    [CODE_OFFER, CODE_PLAN_PRODUCT_SKU],
    [CODE_6M_OFFER, CODE_PLAN_PRODUCT_SKU],
    [COURSE_OFFER, 'cade-todo-mundo'],
    [GONE_OFFER, null],
  ])

  test('a oferta padrão é a mensal do plano pelo código', () => {
    expect(CODE_PLAN_DEFAULT_OFFER_SLUG).toBe('plano-familia-codigo-mensal')
    expect(CODE_PLAN_DEFAULT_OFFER_SLUG.startsWith(CODE_PLAN_OFFER_SLUG_PREFIX)).toBe(true)
    expect(isCodePlanOfferSlug(CODE_PLAN_DEFAULT_OFFER_SLUG)).toBe(true)
  })

  test('isCodePlanOffer: pelo SKU do produto ou pelo slug da oferta', () => {
    expect(isCodePlanOffer({ slug: 'qualquer', product: { sku: CODE_PLAN_PRODUCT_SKU } })).toBe(
      true,
    )
    expect(
      isCodePlanOffer({ slug: 'plano-familia-codigo-6-meses', product: { sku: 'combo' } }),
    ).toBe(true)
    expect(
      isCodePlanOffer({
        slug: 'comunidade-dos-criadores-mensal',
        product: { sku: COMMUNITY_KIDS_PRODUCT_SKU },
      }),
    ).toBe(false)
    expect(isCodePlanOffer({ slug: 'plano-familia-codigos', product: { sku: 'outro' } })).toBe(
      false,
    )
  })

  test('isFamilyPlanProductSku: só os dois planos do grupo', () => {
    for (const sku of FAMILY_PLAN_PRODUCT_SKUS) expect(isFamilyPlanProductSku(sku)).toBe(true)
    for (const sku of [EXTRA_PROFILE_PRODUCT_SKU, 'todos-os-cursos-kids', '', null, 1])
      expect(isFamilyPlanProductSku(sku)).toBe(false)
  })

  test('sem matrícula que conte: nenhum plano', () => {
    expect(activeFamilyPlan([], skus)).toEqual({ state: 'none' })
    expect(activeFamilyPlan([], null)).toEqual({ state: 'none' })
    expect(activeFamilyPlan([{ offerId: COURSE_OFFER, kind: 'paid' }], skus)).toEqual({
      state: 'none',
    })
    // Matrícula sem oferta (cortesia, instituição) não é plano e não precisa de leitura.
    expect(
      activeFamilyPlan(
        [{ offerId: null, kind: 'manual' }, { offerId: '', kind: 'paid' }, { kind: 'manual' }],
        null,
      ),
    ).toEqual({ state: 'none' })
    // Oferta que o catálogo não tem (null no mapa) não é plano.
    expect(activeFamilyPlan([{ offerId: GONE_OFFER, kind: 'paid' }], skus)).toEqual({
      state: 'none',
    })
  })

  test('presente não conta', () => {
    expect(activeFamilyPlan([{ offerId: COMMUNITY_OFFER, kind: 'gift' }], skus)).toEqual({
      state: 'none',
    })
    expect(activeFamilyPlan([{ offerId: CODE_OFFER, kind: 'gift' }], null)).toEqual({
      state: 'none',
    })
  })

  test('o plano pelo código, mensal ou de 6 meses, inclusive o de outra instituição', () => {
    expect(activeFamilyPlan([{ offerId: CODE_OFFER, kind: 'paid' }], skus)).toEqual({
      state: 'active',
      sku: CODE_PLAN_PRODUCT_SKU,
    })
    expect(
      activeFamilyPlan(
        [
          { offerId: COURSE_OFFER, kind: 'paid' },
          { offerId: CODE_6M_OFFER, kind: 'paid' },
        ],
        skus,
      ),
    ).toEqual({ state: 'active', sku: CODE_PLAN_PRODUCT_SKU })
  })

  test('a Comunidade vence o plano pelo código', () => {
    expect(
      activeFamilyPlan(
        [
          { offerId: CODE_OFFER, kind: 'paid' },
          { offerId: COMMUNITY_OFFER, kind: 'paid' },
        ],
        skus,
      ),
    ).toEqual({ state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU })
    expect(activeFamilyPlan([{ offerId: COMMUNITY_OFFER, kind: 'manual' }], skus)).toEqual({
      state: 'active',
      sku: COMMUNITY_KIDS_PRODUCT_SKU,
    })
  })

  test('sem plano achado e com oferta não lida: desconhecido', () => {
    expect(activeFamilyPlan([{ offerId: COURSE_OFFER, kind: 'paid' }], null)).toEqual({
      state: 'unknown',
    })
    expect(
      activeFamilyPlan(
        [
          { offerId: COURSE_OFFER, kind: 'paid' },
          { offerId: UNREAD_OFFER, kind: 'paid' },
        ],
        skus,
      ),
    ).toEqual({ state: 'unknown' })
  })

  test('a Comunidade concedida à mão (sem oferta, chave-mestra Kids) conta como o plano completo', () => {
    expect(
      activeFamilyPlan([{ offerId: null, kind: 'manual', accessType: 'all_kids_courses' }], null),
    ).toEqual({ state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU })
    // Vence o plano pelo código também, e não precisa da leitura do catálogo.
    expect(
      activeFamilyPlan(
        [
          { offerId: CODE_OFFER, kind: 'paid' },
          { kind: 'manual', accessType: 'all_kids_courses' },
        ],
        skus,
      ),
    ).toEqual({ state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU })
    // Sem oferta e de um curso avulso (ou a chave-mestra adulta): não é plano.
    for (const accessType of ['course', 'all_courses', 'community', null, undefined])
      expect(activeFamilyPlan([{ offerId: null, kind: 'manual', accessType }], null)).toEqual({
        state: 'none',
      })
    // Presente com a chave-mestra Kids não conta.
    expect(
      activeFamilyPlan([{ offerId: null, kind: 'gift', accessType: 'all_kids_courses' }], null),
    ).toEqual({ state: 'none' })
  })

  test('plano achado vale mesmo com outra oferta não lida', () => {
    expect(
      activeFamilyPlan(
        [
          { offerId: UNREAD_OFFER, kind: 'paid' },
          { offerId: CODE_OFFER, kind: 'paid' },
        ],
        skus,
      ),
    ).toEqual({ state: 'active', sku: CODE_PLAN_PRODUCT_SKU })
  })
})

describe('lote 16: a cortesia da instituição e a família pagante pelo código', () => {
  const INSTITUTION_ID = '6f1c0f0e-0000-4000-8000-000000000001'
  const COURTESY_ID = '7a2d1e0f-0000-4000-8000-0000000000c1'
  const COURTESY_SOURCE = `institution:${INSTITUTION_ID}:cortesia:${COURTESY_ID}:2026-12`
  const CODE_OFFER = '10000000-0000-4000-8000-000000000002'
  const skus = new Map<string, string | null>([[CODE_OFFER, CODE_PLAN_PRODUCT_SKU]])

  test('o sourceId da cortesia: ida e volta, 102 caracteres, ids em minúsculas', () => {
    const sourceId = institutionCourtesySourceId({
      institutionId: INSTITUTION_ID.toUpperCase(),
      courtesyId: COURTESY_ID,
      month: '2026-12',
    })
    expect(sourceId).toBe(COURTESY_SOURCE)
    expect(sourceId.length).toBe(102)
    expect(sourceId.startsWith(INSTITUTION_SOURCE_PREFIX)).toBe(true)
    expect(INSTITUTION_COURTESY_SOURCE_PATTERN.test(sourceId)).toBe(true)
    expect(parseInstitutionCourtesySourceId(sourceId)).toEqual({
      institutionId: INSTITUTION_ID,
      courtesyId: COURTESY_ID,
      month: '2026-12',
    })
  })

  test('o sourceId torto não é montado', () => {
    for (const over of [
      { institutionId: 'nao-e-uuid' },
      { courtesyId: `${COURTESY_ID}0` },
      { month: '2026-13' },
      { month: '2026-1' },
      { month: '2026-12-01' },
    ])
      expect(() =>
        institutionCourtesySourceId({
          institutionId: INSTITUTION_ID,
          courtesyId: COURTESY_ID,
          month: '2026-12',
          ...over,
        }),
      ).toThrow(RangeError)
  })

  test('o parse só reconhece a cortesia', () => {
    for (const sourceId of [
      `institution:${INSTITUTION_ID}:vaga`,
      `institution:${INSTITUTION_ID}:cortesia:${COURTESY_ID}:2026-13`,
      `institution:${INSTITUTION_ID}:cortesia:${COURTESY_ID}`,
      `${COURTESY_SOURCE}:extra`,
      `x${COURTESY_SOURCE}`,
      'scholarship:r1',
      '',
    ])
      expect(parseInstitutionCourtesySourceId(sourceId)).toBe(null)
  })

  test('a origem de instituição: cortesia, outra origem institution: ou nenhuma', () => {
    expect([...INSTITUTION_ENTITLEMENT_ORIGINS]).toEqual(['institution-courtesy', 'institution'])
    expect(institutionEntitlementOrigin(COURTESY_SOURCE)).toBe('institution-courtesy')
    // A vaga paga pela escola do lote 29 (`institution:<id>:<perfil>`) e qualquer outra.
    expect(
      institutionEntitlementOrigin(
        `institution:${INSTITUTION_ID}:8b3e2f10-0000-4000-8000-0000000000d1`,
      ),
    ).toBe('institution')
    expect(institutionEntitlementOrigin(`institution:${INSTITUTION_ID}:cortesia:torta`)).toBe(
      'institution',
    )
    for (const sourceId of ['scholarship:r1', 'pagamento-1', 'xinstitution:1', ''])
      expect(institutionEntitlementOrigin(sourceId)).toBe(null)
    for (const origin of INSTITUTION_ENTITLEMENT_ORIGINS)
      expect(isInstitutionEntitlementOrigin(origin)).toBe(true)
    for (const value of [null, undefined, '', 'gift', 'Institution'])
      expect(isInstitutionEntitlementOrigin(value)).toBe(false)
  })

  test('isPaidCodePlanEntitlement: a mensal e os 6 meses contam; cortesia, presente, Comunidade e manual, não', () => {
    const paid = (over: Partial<Parameters<typeof isPaidCodePlanEntitlement>[0]>) =>
      isPaidCodePlanEntitlement({
        sourceKind: 'subscription',
        sourceId: 'assinatura-1',
        offerSlug: 'plano-familia-codigo-mensal',
        ...over,
      })
    // A mensal (também cancelada até o fim do mês pago: quem chama filtra a ATIVA).
    expect(paid({})).toBe(true)
    // Os 6 meses no Pix, e o slug igual ao SKU.
    expect(paid({ sourceKind: 'payment', offerSlug: 'plano-familia-codigo-6-meses' })).toBe(true)
    expect(paid({ sourceKind: 'payment', offerSlug: CODE_PLAN_PRODUCT_SKU })).toBe(true)
    // A cortesia: manual e com `institution:` (cada uma basta para ficar fora).
    expect(paid({ sourceKind: 'manual', sourceId: COURTESY_SOURCE })).toBe(false)
    expect(paid({ sourceKind: 'payment', sourceId: COURTESY_SOURCE })).toBe(false)
    expect(paid({ sourceId: `institution:${INSTITUTION_ID}:vaga` })).toBe(false)
    // O presente e o plano liberado à mão pela equipe.
    expect(paid({ sourceKind: 'manual', sourceId: 'scholarship:r1' })).toBe(false)
    expect(paid({ sourceKind: 'manual', sourceId: 'admin:liberado' })).toBe(false)
    // A Comunidade de R$ 97 e o slug que não é do plano (ou não é texto: chega nulo).
    expect(paid({ offerSlug: 'comunidade-dos-criadores-mensal' })).toBe(false)
    expect(paid({ offerSlug: 'plano-familia-codigos' })).toBe(false)
    expect(paid({ offerSlug: '' })).toBe(false)
    expect(paid({ offerSlug: null })).toBe(false)
  })

  test('a cortesia fica no degrau instituicao (o prefixo vem antes da oferta)', () => {
    const courtesyMaster = entitlement({
      accessType: 'all_kids_courses',
      sourceId: COURTESY_SOURCE,
      courseRef: null,
      productSku: 'todos-os-cursos-kids',
      offerSlug: 'plano-familia-codigo-mensal',
    })
    const courtesyStudio = entitlement({
      accessType: 'community',
      sourceId: COURTESY_SOURCE,
      courseRef: 'estudio-completo',
      productSku: 'estudio-completo',
      offerSlug: 'plano-familia-codigo-mensal',
    })
    expect(familyTierOrigin(courtesyMaster)).toBe('instituicao')
    expect(familyTierView([courtesyMaster, courtesyStudio])).toEqual({
      familyTier: 'instituicao',
      fullPlan: false,
    })
    // Com o plano pago junto, vale o maior; com outra matrícula, tudo como antes.
    expect(resolveFamilyTier([courtesyMaster, codePlanMaster])).toBe('plano-pelo-codigo')
    expect(resolveFamilyTier([courtesyMaster, entitlement()])).toBe('completo')
  })

  test('activeFamilyPlan: a cortesia conta como plano pelo código pela oferta', () => {
    expect(
      activeFamilyPlan(
        [{ offerId: CODE_OFFER, kind: 'manual', origin: 'institution-courtesy' }],
        skus,
      ),
    ).toEqual({ state: 'active', sku: CODE_PLAN_PRODUCT_SKU })
  })

  test('activeFamilyPlan: a matrícula de instituição sem oferta nunca é a Comunidade manual', () => {
    for (const origin of INSTITUTION_ENTITLEMENT_ORIGINS)
      expect(
        activeFamilyPlan(
          [{ offerId: null, kind: 'manual', accessType: 'all_kids_courses', origin }],
          null,
        ),
      ).toEqual({ state: 'none' })
    // Sem origem (o members antigo) ou com outra: a regra do lote 14 continua.
    for (const origin of [null, undefined, 'outra'])
      expect(
        activeFamilyPlan(
          [{ offerId: null, kind: 'manual', accessType: 'all_kids_courses', origin }],
          null,
        ),
      ).toEqual({ state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU })
  })
})
