import {
  ActivityLibraryCommercialAnswerSchema,
  ActivityLibraryCommercialQuerySchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import type { FamilyLibraryDirectory } from '../../src/domain/ports/family-library-directory.port'
import {
  buildFamilyLibraryPriceDrafts,
  buildFamilyPriceDrafts,
} from '../../src/domain/pricing/pricing-table'

/** Dados sintéticos do domínio, sem qualificar o produtor. O aceite de fonte real está no probe2DB. */
export function libraryIdentityFixture(libraryId: string, slug: string, title: string) {
  const value = { libraryId, slug, title, metadataVersion: 1 }
  return { ...value, fingerprint: sha256Hex(activityLibraryCommercialIdentityText(value)) }
}
export const schoolLibrary = libraryIdentityFixture(
  '11111111-1111-4111-8111-111111111111',
  'school',
  'Atividades escolares',
)
export const autonomyLibrary = libraryIdentityFixture(
  '22222222-2222-4222-8222-222222222222',
  'autonomy_coexistence',
  'Autonomia e convivência',
)
export const libraryCode = (library: typeof schoolLibrary, period: 'mensal' | '12-meses') =>
  `biblioteca-${library.libraryId}-${period}-v1`
export function draftsWithExampleLibraries(options: Parameters<typeof buildFamilyPriceDrafts>[0]) {
  return [
    ...buildFamilyPriceDrafts(options),
    ...buildFamilyLibraryPriceDrafts(schoolLibrary, options),
    ...buildFamilyLibraryPriceDrafts(autonomyLibrary, options),
  ]
}
export function fixtureLibraryDirectory(clock: () => Date): FamilyLibraryDirectory {
  return {
    read: async (input) => {
      const request = ActivityLibraryCommercialQuerySchema.parse(input),
        at = clock().getTime(),
        answer = ActivityLibraryCommercialAnswerSchema.parse({
          request,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
          entries: request.values.map((lookupKey) => {
            const library =
              [schoolLibrary, autonomyLibrary].find(
                (item) => (request.by === 'id' ? item.libraryId : item.slug) === lookupKey,
              ) ?? null
            return { lookupKey, library, sellable: library !== null }
          }),
        })
      return { answer, deadline: at + 2000, assertCurrent: () => at }
    },
  }
}
