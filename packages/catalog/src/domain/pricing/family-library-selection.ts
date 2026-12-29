import {
  ActivityLibraryCommercialAnswerSchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import type { QualifiedFamilyLibraryDirectory } from '../ports/family-library-directory.port'
import { FamilyLibrarySourceUnavailableError } from './family-library-source.errors'
import { FamilyPricingError } from './family-price-revision'

/** O recorte é derivado da leitura interna; dados enviados pelo operador só escolhem a referência. */
export function selectedFamilyLibrary(
  proof: QualifiedFamilyLibraryDirectory,
  expected: { libraryId?: string; slug?: string; fingerprint?: string },
) {
  proof.assertCurrent()
  const parsed = ActivityLibraryCommercialAnswerSchema.safeParse(proof.answer)
  if (!parsed.success || parsed.data.entries.length !== 1)
    throw new FamilyLibrarySourceUnavailableError()
  const entry = parsed.data.entries[0],
    library = entry?.library
  if (!entry || !library || !entry.sellable)
    throw new FamilyPricingError(
      'FAMILY_PRICE_UNAVAILABLE',
      'Escolha uma biblioteca publicada com atividade vigente.',
    )
  if (
    (expected.libraryId !== undefined && library.libraryId !== expected.libraryId) ||
    (expected.slug !== undefined && library.slug !== expected.slug) ||
    library.fingerprint !== sha256Hex(activityLibraryCommercialIdentityText(library))
  )
    throw new FamilyLibrarySourceUnavailableError()
  if (expected.fingerprint !== undefined && library.fingerprint !== expected.fingerprint)
    throw new FamilyPricingError(
      'FAMILY_PRICE_CONFLICT',
      'Os metadados da biblioteca mudaram. Confira a seleção atual.',
    )
  proof.assertCurrent()
  return library
}
