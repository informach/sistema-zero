import { z } from 'zod'
import { Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

const UtcMicrosecondInstantSchema = z.iso.datetime({ precision: 6 })

export const OWNED_ACTIVITY_DEMO_PURPOSE = 'activity_demo_owned_v1'
export const OwnedActivityDemoPageQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(20).default(20),
  after: z.string().min(1).max(600).optional(),
})
export type OwnedActivityDemoPageQuery = z.infer<typeof OwnedActivityDemoPageQuerySchema>
/** scopeHash = SHA256(JSON.stringify([purpose, authoritativeOwnerId, authorizedProfileId])). */
export const OwnedActivityDemoCursorSchema = z.strictObject({
  purpose: z.literal(OWNED_ACTIVITY_DEMO_PURPOSE),
  scopeHash: Sha256Schema,
  createdAt: UtcMicrosecondInstantSchema,
  id: IdentityUuidSchema,
})
export type OwnedActivityDemoCursor = z.infer<typeof OwnedActivityDemoCursorSchema>
export const OwnedActivityDemoPageSchema = z
  .strictObject({
    items: z
      .array(
        z.strictObject({
          demoId: IdentityUuidSchema,
          libraryId: IdentityUuidSchema,
          activityId: IdentityUuidSchema,
          revisionId: IdentityUuidSchema,
          variantId: IdentityUuidSchema,
          title: z.string().min(1).max(2000),
          createdAt: UtcMicrosecondInstantSchema,
          originState: z.enum(['recorded', 'unqualified']),
        }),
      )
      .max(20),
    nextCursor: OwnedActivityDemoCursorSchema.nullable(),
    hasMore: z.boolean(),
  })
  .superRefine((page, ctx) => {
    if (page.hasMore !== (page.nextCursor !== null) || (page.hasMore && page.items.length === 0))
      ctx.addIssue({ code: 'custom', message: 'Página de experimentos incompleta.' })
  })
export type OwnedActivityDemoPage = z.infer<typeof OwnedActivityDemoPageSchema>
