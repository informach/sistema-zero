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
  type FamilyDraftOffer,
  FamilyDraftOfferSchema,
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
  `biblioteca-${library.libraryId}-${period}-v2`
export function draftsWithExampleLibraries(options: Parameters<typeof buildFamilyPriceDrafts>[0]) {
  return [
    ...buildFamilyPriceDrafts(options),
    ...buildFamilyLibraryPriceDrafts(schoolLibrary, options),
    ...buildFamilyLibraryPriceDrafts(autonomyLibrary, options),
  ]
}
/**
 * Avulsos de jogo e criação livre que a fonte atual não gera mais (o pacote familiar já os
 * inclui), mas que um documento antigo ou uma oferta futura "se ofertados" ainda pode trazer.
 * Servem para provar que a elegibilidade continua recusando a recompra.
 */
export function legacyStandaloneDrafts(
  options: Parameters<typeof buildFamilyPriceDrafts>[0],
): readonly FamilyDraftOffer[] {
  const [model] = buildFamilyPriceDrafts(options)
  if (!model) throw new Error('Fonte sem rascunhos.')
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
  const entries = [
    ['arquipelago-mensal-legado', 'game_profile', 1990, 1, { ...empty, game: true }],
    ['arquipelago-12-meses-legado', 'game_profile', 19900, 12, { ...empty, game: true }],
    [
      'ferramentas-livres-mensal-legado',
      'free_tool_profile',
      1990,
      1,
      { ...empty, freeTools: true },
    ],
    [
      'ferramentas-livres-12-meses-legado',
      'free_tool_profile',
      19900,
      12,
      { ...empty, freeTools: true },
    ],
  ] as const
  return entries.map(([code, unit, cents, months, benefits]) =>
    FamilyDraftOfferSchema.parse({
      ...model,
      code,
      pricingMode: months === 1 ? 'subscription' : 'one_time',
      billingIntervalMonths: months === 1 ? 1 : null,
      accessPolicy: months === 1 ? { mode: 'billing_cycle' } : { mode: 'fixed', months },
      benefits,
      schedule: {
        ...model.schedule,
        id: options.scheduleIdForCode(code),
        unit,
        bands: [{ from: 1, through: null, unitPriceCents: cents }],
      },
    }),
  )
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
