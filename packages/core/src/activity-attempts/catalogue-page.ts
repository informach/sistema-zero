import { z } from 'zod'
import { ActivityLevelRangeSchema } from '../activity-library/record'
import { AgeBandSchema } from '../age-bands'
import { LearningAreaSlugSchema } from '../band-authoring/area-slug'
import { IdentityUuidSchema } from '../identity'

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
  /** Nível da ficha (a criança vê o número); `null` na revisão sem ficha. Nunca trava. */
  levels: ActivityLevelRangeSchema.nullable(),
  /**
   * Trilhas por faixa (U2, "Sugerir atividade pela faixa"): a faixa e a área da trilha, da ficha;
   * `null` na revisão que ainda não as tem (ausente com members anterior). Só mostram e filtram:
   * nunca travam.
   */
  ageBand: AgeBandSchema.nullable().optional(),
  learningArea: LearningAreaSlugSchema.nullable().optional(),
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

export const GuardianCatalogueQuerySchema = ActivityCatalogueQuerySchema.extend({
  libraryId: IdentityUuidSchema.optional(),
})
