import {
  ActivityLibraryCommercialAnswerSchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  FamilyLibraryDirectory,
  QualifiedFamilyLibraryDirectory,
} from '../ports/family-library-directory.port'
import { FamilyLibrarySourceUnavailableError } from './family-library-source.errors'
import { FamilyPricingError } from './family-price-revision'

export type FamilyLibraryReference = { readonly libraryId?: string; readonly slug: string }

/** Seleção fechada da compra, nunca enum de assuntos nem inventário global. */
export async function familyLibraryAvailability(
  directory: FamilyLibraryDirectory,
  references: readonly FamilyLibraryReference[],
) {
  const queries = [
    {
      by: 'id' as const,
      values: [
        ...new Set(references.flatMap((ref) => (ref.libraryId ? [ref.libraryId] : []))),
      ].sort(),
    },
    {
      by: 'slug' as const,
      values: [
        ...new Set(references.filter((ref) => !ref.libraryId).map((ref) => ref.slug)),
      ].sort(),
    },
  ].filter((query) => query.values.length > 0)
  const proofs = await Promise.all(queries.map((query) => directory.read(query)))
  const bindings = new Map<string, { readonly libraryId: string; readonly slug: string }>()
  for (const [index, proof] of proofs.entries()) {
    proof.assertCurrent()
    const answer = ActivityLibraryCommercialAnswerSchema.safeParse(proof.answer),
      query = queries[index]
    if (!answer.success || !query || JSON.stringify(answer.data.request) !== JSON.stringify(query))
      throw new FamilyLibrarySourceUnavailableError()
    for (const entry of answer.data.entries) {
      const library = entry.library
      if (!library || !entry.sellable)
        throw new FamilyPricingError(
          'FAMILY_PRICE_UNAVAILABLE',
          'Biblioteca indisponível para nova contratação.',
        )
      if (library.fingerprint !== sha256Hex(activityLibraryCommercialIdentityText(library)))
        throw new FamilyLibrarySourceUnavailableError()
      const previous = bindings.get(library.slug)
      if (previous && previous.libraryId !== library.libraryId)
        throw new FamilyLibrarySourceUnavailableError()
      bindings.set(library.slug, { libraryId: library.libraryId, slug: library.slug })
    }
  }
  for (const ref of references) {
    const binding = bindings.get(ref.slug)
    if (!binding || (ref.libraryId !== undefined && binding.libraryId !== ref.libraryId))
      throw new FamilyLibrarySourceUnavailableError()
  }
  return {
    bindings,
    proofs,
    assertCurrent() {
      let at: number | null = null
      for (const proof of proofs) at = Math.max(at ?? -Infinity, proof.assertCurrent())
      return at
    },
    earliestProof(): QualifiedFamilyLibraryDirectory | undefined {
      return proofs.reduce<QualifiedFamilyLibraryDirectory | undefined>(
        (earliest, proof) => (!earliest || proof.deadline < earliest.deadline ? proof : earliest),
        undefined,
      )
    },
  }
}
