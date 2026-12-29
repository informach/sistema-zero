import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

export const AdminHistorySubjectKindSchema = z.enum(['adult_account', 'learner_profile'])
export const AdminHistoryCursorSchema = z.strictObject({
  at: InstantSchema.regex(/\.\d{6}Z$/),
  id: IdentityUuidSchema,
})
export const AdminHistoryQuerySchema = z
  .strictObject({
    subjectKind: AdminHistorySubjectKindSchema,
    audience: z.enum(['adult', 'kids']).optional(),
    learner: z.enum(['child', 'parents']).optional(),
    afterAt: AdminHistoryCursorSchema.shape.at.optional(),
    afterId: IdentityUuidSchema.optional(),
  })
  .refine(
    (query) => Boolean(query.afterAt) === Boolean(query.afterId),
    'Informe o cursor completo.',
  )
export type AdminHistoryScope = z.infer<typeof AdminHistoryQuerySchema>
const metadata = {
  subject: LearningSubjectSchema,
  nextCursor: AdminHistoryCursorSchema.nullable(),
  legacyState: z.enum(['known', 'classification_pending']),
}
export const AdminRatingHistorySchema = z
  .strictObject({
    ...metadata,
    ratings: z
      .array(
        z.strictObject({
          courseId: IdentityUuidSchema,
          courseRef: z.string().nullable(),
          courseTitle: z.string().nullable(),
          rating: z.number().min(1).max(5).multipleOf(0.5),
          comment: z.string().max(5000).nullable(),
          updatedAt: InstantSchema,
        }),
      )
      .max(100),
  })
  .transform(({ ratings, ...meta }) => ({ ...meta, records: ratings }))
export const AdminCertificateHistorySchema = z
  .strictObject({
    ...metadata,
    certificates: z
      .array(
        z.strictObject({
          id: IdentityUuidSchema,
          serial: z.string(),
          courseRef: z.string(),
          courseTitle: z.string(),
          studentName: z.string(),
          issuedAt: InstantSchema,
          completedAt: InstantSchema,
          revokedAt: InstantSchema.nullable(),
          workloadHours: z.number().int().nullable(),
        }),
      )
      .max(100),
  })
  .transform(({ certificates, ...meta }) => ({ ...meta, records: certificates }))

export function adminHistoryQuery(url: string) {
  return AdminHistoryQuerySchema.safeParse(Object.fromEntries(new URL(url).searchParams))
}

/** Retira apenas o filtro de catálogo; a identidade do histórico continua explícita. */
export function completeAdminHistoryQuery(query: string): string {
  const parsed = AdminHistoryQuerySchema.parse(Object.fromEntries(new URLSearchParams(query)))
  return `?${new URLSearchParams({ subjectKind: parsed.subjectKind })}`
}

export function adminHistoryPagePath(
  path: string,
  cursor: z.infer<typeof AdminHistoryCursorSchema> | null,
) {
  const url = new URL(path, 'https://admin.invalid')
  if (cursor) {
    const parsed = AdminHistoryCursorSchema.parse(cursor)
    url.searchParams.set('afterAt', parsed.at)
    url.searchParams.set('afterId', parsed.id)
  }
  return `${url.pathname}${url.search}`
}
