import { describe, expect, test } from 'bun:test'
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
}
describe('cobertura familiar por licença', () => {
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
})
