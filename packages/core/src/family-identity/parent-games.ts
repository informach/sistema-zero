import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { HubShowcaseCursorSchema } from '../hub-subject-report'
import { IdentityUuidSchema } from '../identity'
export const ParentGamesSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      profileId: IdentityUuidSchema,
      state: z.literal('available'),
      games: z
        .array(
          z.strictObject({
            id: IdentityUuidSchema,
            title: z.string(),
            playId: z.string().nullable(),
            publishedAt: InstantSchema,
          }),
        )
        .max(20)
        .readonly(),
      nextCursor: HubShowcaseCursorSchema.nullable(),
    }),
    z.strictObject({
      profileId: IdentityUuidSchema,
      state: z.literal('classification_pending'),
      games: z
        .array(
          z.strictObject({
            id: IdentityUuidSchema,
            title: z.string(),
            playId: z.string().nullable(),
            publishedAt: InstantSchema,
          }),
        )
        .max(20)
        .readonly(),
      nextCursor: HubShowcaseCursorSchema.nullable(),
    }),
    z.strictObject({
      profileId: IdentityUuidSchema,
      state: z.literal('unavailable'),
      games: z.null(),
      nextCursor: z.null(),
    }),
  ])
  .readonly()
export type ParentGames = z.infer<typeof ParentGamesSchema>
