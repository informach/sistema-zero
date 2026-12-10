import { z } from 'zod'
import { ActivityLevelRangeSchema } from '../activity-library/record'
import { AgeBandSchema } from '../age-bands'
import { LearningAreaSlugSchema } from '../band-authoring/area-slug'
import { IdentityUuidSchema } from '../identity'
import { LearnerPedagogicalClassificationsSchema } from '../learning-difficulty'

export const ACTIVITY_CATALOGUE_PAGE_LIMIT = 20
/** Exact PG timestamp, never rounded through JavaScript Date for keyset pagination. */
export const ActivityCatalogueCursorSchema = z
  .strictObject({
    kind: z.enum(['libraries', 'activities']),
    libraryId: IdentityUuidSchema.nullable(),
    createdAt: z.iso.datetime({ precision: 6 }),
    id: IdentityUuidSchema,
  })
  .refine(
    (cursor) => (cursor.kind === 'libraries') === (cursor.libraryId === null),
    'Cursor inconsistente.',
  )
export type ActivityCatalogueCursor = z.infer<typeof ActivityCatalogueCursorSchema>
export const ActivityCatalogueQuerySchema = z.strictObject({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(ACTIVITY_CATALOGUE_PAGE_LIMIT)
    .default(ACTIVITY_CATALOGUE_PAGE_LIMIT),
  after: z.string().min(1).max(600).optional(),
})
export type ActivityCatalogueQuery = z.infer<typeof ActivityCatalogueQuerySchema>

export function activityCataloguePageSchema<T extends z.ZodType>(item: T) {
  return z
    .strictObject({
      items: z.array(item).max(ACTIVITY_CATALOGUE_PAGE_LIMIT),
      nextCursor: ActivityCatalogueCursorSchema.nullable(),
      hasMore: z.boolean(),
    })
    .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')
}

export const ActivityCatalogueLibrarySchema = z.strictObject({
  libraryId: IdentityUuidSchema,
  title: z.string().min(1).max(120),
  description: z.string().max(2000),
})
export const ActivityCatalogueLibraryPageSchema = activityCataloguePageSchema(
  ActivityCatalogueLibrarySchema,
)
export const LearnerLibraryAccessSchema = ActivityCatalogueLibrarySchema.extend({
  libraryLicenseId: IdentityUuidSchema,
})
export const LearnerLibraryPageSchema = activityCataloguePageSchema(LearnerLibraryAccessSchema)

export const ActivityCatalogueItemSchema = z.strictObject({
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  number: z.number().int().min(1),
  title: z.string().min(1).max(160),
  publishedAt: z.iso.datetime(),
  variants: z
    .array(z.strictObject({ id: IdentityUuidSchema, title: z.string().min(1).max(200) }))
    .max(100),
  /** Referência curricular histórica; `null` na revisão sem ficha. Não é dificuldade nem trava. */
  levels: ActivityLevelRangeSchema.nullable(),
  /**
   * Trilhas por faixa (U2, "Sugerir atividade pela faixa"): a faixa e a área da trilha, da ficha;
   * `null` na revisão que ainda não as tem (ausente com members anterior). Só mostram e filtram:
   * nunca travam.
   */
  ageBand: AgeBandSchema.nullable().optional(),
  learningArea: LearningAreaSlugSchema.nullable().optional(),
  pedagogicalClassifications: LearnerPedagogicalClassificationsSchema.optional(),
})
export const ActivityCataloguePageSchema = activityCataloguePageSchema(ActivityCatalogueItemSchema)
export const GuardianCataloguePageSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('libraries'), page: ActivityCatalogueLibraryPageSchema }),
  z.strictObject({
    kind: z.literal('activities'),
    libraryId: IdentityUuidSchema,
    page: ActivityCataloguePageSchema,
  }),
])
export type LearnerLibraryPage = z.infer<typeof LearnerLibraryPageSchema>
export type ActivityCataloguePage = z.infer<typeof ActivityCataloguePageSchema>
export type ActivityCatalogueLibraryPage = z.infer<typeof ActivityCatalogueLibraryPageSchema>
export type GuardianCataloguePage = z.infer<typeof GuardianCataloguePageSchema>

/**
 * O filtro das atividades de uma biblioteca pela faixa (trilhas por faixa, U2: prancha Fam-Sugerir),
 * feito no servidor para a paginação valer: `faixa` = as atividades da faixa e as livres (sem faixa
 * na ficha); `desafio` = só as da faixa pedida (a seguinte à da criança).
 */
export const ACTIVITY_BAND_FILTER_MODES = ['faixa', 'desafio'] as const
export type ActivityBandFilterMode = (typeof ACTIVITY_BAND_FILTER_MODES)[number]
export interface ActivityBandFilter {
  band: z.infer<typeof AgeBandSchema>
  mode: ActivityBandFilterMode
}

export const GuardianCatalogueQuerySchema = ActivityCatalogueQuerySchema.extend({
  libraryId: IdentityUuidSchema.optional(),
  band: AgeBandSchema.optional(),
  bandMode: z.enum(ACTIVITY_BAND_FILTER_MODES).optional(),
})
  .refine(
    (query) => (query.band === undefined) === (query.bandMode === undefined),
    'A faixa e o modo do filtro vêm juntos.',
  )
  .refine(
    (query) => query.band === undefined || query.libraryId !== undefined,
    'O filtro pela faixa vale só dentro de uma biblioteca.',
  )

/** O filtro pedido na página do responsável (`null` = todas as atividades). */
export function activityBandFilterOf(query: {
  band?: ActivityBandFilter['band']
  bandMode?: ActivityBandFilterMode
}): ActivityBandFilter | null {
  return query.band && query.bandMode ? { band: query.band, mode: query.bandMode } : null
}
