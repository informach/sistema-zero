import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { ValidationError } from '../errors'
import { IdentityUuidSchema } from '../identity'
import { ActivityLibraryViewSchema } from './library'
import { ActivityMaterialRecordSchema } from './materials'

export const ACTIVITY_AUTHORING_PAGE_LIMIT = 20
export const ACTIVITY_AUTHORING_CURSOR_MAX_CHARS = 600
export const ActivityAuthoringCursorSchema = z
  .strictObject({
    kind: z.enum(['libraries', 'activities', 'materials']),
    libraryId: IdentityUuidSchema.nullable(),
    createdAt: z.iso.datetime({ precision: 6 }),
    id: IdentityUuidSchema,
  })
  .refine(
    (cursor) => (cursor.kind === 'activities') === (cursor.libraryId !== null),
    'Cursor inconsistente.',
  )
export type ActivityAuthoringCursor = z.infer<typeof ActivityAuthoringCursorSchema>
export const ActivityAuthoringQuerySchema = z.strictObject({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(ACTIVITY_AUTHORING_PAGE_LIMIT)
    .default(ACTIVITY_AUTHORING_PAGE_LIMIT),
  after: z.string().min(1).max(ACTIVITY_AUTHORING_CURSOR_MAX_CHARS).optional(),
})
export type ActivityAuthoringQuery = z.infer<typeof ActivityAuthoringQuerySchema>
export function parseActivityAuthoringQuery(input: unknown): ActivityAuthoringQuery {
  const parsed = ActivityAuthoringQuerySchema.safeParse(input)
  if (!parsed.success) throw new ValidationError('Página inválida. Abra a lista novamente.')
  return parsed.data
}
export function activityAuthoringCursor(
  query: ActivityAuthoringQuery,
  kind: ActivityAuthoringCursor['kind'],
  libraryId: string | null = null,
) {
  if (query.after === undefined) return null
  let raw: unknown
  try {
    raw = JSON.parse(query.after)
  } catch {
    throw new ValidationError('Página inválida. Abra a lista novamente.')
  }
  const parsed = ActivityAuthoringCursorSchema.safeParse(raw)
  if (
    !parsed.success ||
    parsed.data.kind !== kind ||
    parsed.data.libraryId?.toLowerCase() !== libraryId?.toLowerCase()
  )
    throw new ValidationError('Página inválida. Abra a lista novamente.')
  return parsed.data
}
export function activityAuthoringPageSchema<T extends z.ZodType>(
  item: T,
  kind: ActivityAuthoringCursor['kind'],
) {
  return z
    .strictObject({
      items: z.array(item).max(ACTIVITY_AUTHORING_PAGE_LIMIT),
      nextCursor: ActivityAuthoringCursorSchema.refine((cursor) => cursor.kind === kind).nullable(),
      hasMore: z.boolean(),
    })
    .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')
}
/** Source projection shared by Members and Admin; no draft body or private file key. */
export const ActivityLibraryActivitySummarySchema = z
  .strictObject({
    activityId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    draftId: IdentityUuidSchema,
    draftVersion: VersionSchema,
    title: z.string().max(160),
    currentRevisionId: IdentityUuidSchema.nullable(),
    currentRevisionNumber: z.number().int().min(1).nullable(),
    updatedAt: InstantSchema,
  })
  .readonly()
export type ActivityLibraryActivitySummary = z.infer<typeof ActivityLibraryActivitySummarySchema>
export const ActivityAuthoringLibrariesPageSchema = activityAuthoringPageSchema(
  ActivityLibraryViewSchema,
  'libraries',
)
export const ActivityAuthoringActivitiesPageSchema = activityAuthoringPageSchema(
  ActivityLibraryActivitySummarySchema,
  'activities',
)
export const ActivityAuthoringMaterialsPageSchema = activityAuthoringPageSchema(
  ActivityMaterialRecordSchema,
  'materials',
)
export type ActivityAuthoringLibrariesPage = z.infer<typeof ActivityAuthoringLibrariesPageSchema>
export type ActivityAuthoringActivitiesPage = z.infer<typeof ActivityAuthoringActivitiesPageSchema>
export type ActivityAuthoringMaterialsPage = z.infer<typeof ActivityAuthoringMaterialsPageSchema>
