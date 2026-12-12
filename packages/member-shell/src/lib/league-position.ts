import { z } from 'zod'

/** Somente a posição própria; a celebração não recebe a lista de colegas. */
export const LeaguePositionReplySchema = z.strictObject({
  league: z
    .strictObject({
      tier: z.string().min(1).max(40),
      position: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    })
    .nullable(),
})
export type LeaguePosition = NonNullable<z.infer<typeof LeaguePositionReplySchema>['league']>
