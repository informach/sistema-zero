import { describe, expect, test } from 'bun:test'
import { grantResourceCovers } from '../src/access-rights'
import { FamilyOfferBenefitsSchema } from '../src/family-commerce'

const empty = {
  familyProfileCapacity: 0,
  libraryProfileCapacity: 0,
  additionalProfileCapacity: 0,
  journey: false,
  globalCommunity: false,
  freeTools: false,
  game: false,
  library: null,
  includesNewLibraryPublications: false,
  digitalCatalog: false,
}
describe('cobertura familiar por licença', () => {
  test('F49: pacote integral usa catálogo digital sem exigir Jornada; capacidade isolada segue inválida', () => {
    const current = {
      ...empty,
      familyProfileCapacity: 2,
      digitalCatalog: true,
      globalCommunity: true,
      freeTools: true,
      game: true,
    }
    const parsed = FamilyOfferBenefitsSchema.safeParse(current)
    expect(parsed.success).toBe(true)
    if (!parsed.success) throw parsed.error
    expect(parsed.data.journey).toBe(false)
    expect(
      FamilyOfferBenefitsSchema.safeParse({ ...empty, familyProfileCapacity: 2 }).success,
    ).toBe(false)
    expect(
      FamilyOfferBenefitsSchema.safeParse({ ...empty, familyProfileCapacity: 2, journey: true })
        .success,
    ).toBe(true)
  })
  test('extra não amplia biblioteca nem vende de novo jogo ou ferramentas', () => {
    const extra = { ...empty, additionalProfileCapacity: 1 }
    expect(FamilyOfferBenefitsSchema.safeParse(extra).success).toBe(true)
    for (const patch of [
      { familyProfileCapacity: 2, journey: true },
      { game: true },
      { freeTools: true },
      { library: 'school', libraryProfileCapacity: 2, includesNewLibraryPublications: true },
    ])
      expect(FamilyOfferBenefitsSchema.safeParse({ ...extra, ...patch }).success).toBe(false)
  })
  test('biblioteca exige sua cobertura e acervo dinâmico, mantendo capacidade familiar separada', () => {
    const library = {
      ...empty,
      library: 'school',
      libraryProfileCapacity: 2,
      includesNewLibraryPublications: true,
    }
    const parsed = FamilyOfferBenefitsSchema.parse(library)
    expect(parsed.libraryProfileCapacity).toBe(2)
    expect(Reflect.set(parsed, 'familyProfileCapacity', 3)).toBe(false)
    for (const patch of [
      { library: null },
      { libraryProfileCapacity: 0 },
      { includesNewLibraryPublications: false },
      { familyProfileCapacity: 2, journey: true },
    ])
      expect(FamilyOfferBenefitsSchema.safeParse({ ...library, ...patch }).success).toBe(false)
  })
  test('a biblioteca é qualquer slug criado pela autoria, nunca uma lista fixa de tipos', () => {
    const library = {
      ...empty,
      libraryProfileCapacity: 2,
      includesNewLibraryPublications: true,
    }
    for (const slug of ['matematica', 'biblia', 'autonomy_coexistence', 'ciencias-6-ano'])
      expect(FamilyOfferBenefitsSchema.safeParse({ ...library, library: slug }).success).toBe(true)
    for (const slug of ['', 'a', 'Matemática', 'com espaço', '-inicio', 'fim-', 'x'.repeat(61)])
      expect(FamilyOfferBenefitsSchema.safeParse({ ...library, library: slug }).success).toBe(false)
  })
  test('catálogo digital vem só no pacote completo e lê documento antigo como ausente', () => {
    const familyPackage = {
      ...empty,
      familyProfileCapacity: 2,
      journey: true,
      globalCommunity: true,
      freeTools: true,
      game: true,
      digitalCatalog: true,
    }
    expect(FamilyOfferBenefitsSchema.parse(familyPackage).digitalCatalog).toBe(true)
    const { digitalCatalog: _absent, ...legacy } = familyPackage
    expect(FamilyOfferBenefitsSchema.parse(legacy).digitalCatalog).toBe(false)
    for (const patch of [
      { game: false },
      { freeTools: false },
      { globalCommunity: false },
      { familyProfileCapacity: 0, journey: false },
    ])
      expect(FamilyOfferBenefitsSchema.safeParse({ ...familyPackage, ...patch }).success).toBe(
        false,
      )
    expect(
      FamilyOfferBenefitsSchema.safeParse({
        ...empty,
        additionalProfileCapacity: 1,
        digitalCatalog: true,
      }).success,
    ).toBe(false)
    expect(
      FamilyOfferBenefitsSchema.safeParse({
        ...empty,
        library: 'school',
        libraryProfileCapacity: 2,
        includesNewLibraryPublications: true,
        digitalCatalog: true,
      }).success,
    ).toBe(false)
  })
  test('o catálogo digital cobre cursos e bibliotecas da família, nunca oficina ou instituição', () => {
    const catalog = { kind: 'digital_catalog', audience: 'family' } as const
    const id = '7f1c2a8e-3b4d-4c5e-8f9a-0b1c2d3e4f5a'
    expect(grantResourceCovers(catalog, { kind: 'course', courseId: id })).toBe(true)
    expect(
      grantResourceCovers(catalog, {
        kind: 'activity_library',
        libraryId: id,
        catalogAudience: 'family',
      }),
    ).toBe(true)
    expect(
      grantResourceCovers(catalog, {
        kind: 'activity_library',
        libraryId: id,
        catalogAudience: 'institution',
      }),
    ).toBe(false)
    expect(grantResourceCovers(catalog, { kind: 'workshop_occurrence', occurrenceId: id })).toBe(
      false,
    )
    expect(grantResourceCovers(catalog, { kind: 'arquipelago', worldRef: 'vagalume' })).toBe(false)
    expect(
      grantResourceCovers({ kind: 'course', courseId: id }, { kind: 'course', courseId: id }),
    ).toBe(true)
    expect(grantResourceCovers({ kind: 'course', courseId: id }, catalog)).toBe(false)
  })
})
