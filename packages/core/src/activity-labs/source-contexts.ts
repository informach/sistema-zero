/** Referências editoriais da fonte. Este módulo nunca entra no player. */
import { z } from 'zod'
import { ACTIVITY_LAB_SOURCE_COMMIT } from './catalog'
import data from './source-contexts.json'
import { toolFamilySchema } from './types'

const ids = z
  .array(z.string().min(1).max(200))
  .refine((values) => new Set(values).size === values.length)
export const ActivityLabSourceContextsSchema = z.strictObject({
  schemaVersion: z.literal(1),
  source: z.strictObject({
    repository: z.literal('informach/informach-apps'),
    commit: z.literal(ACTIVITY_LAB_SOURCE_COMMIT),
    path: z.literal('apps/missao-saber/src/features/labs/runtime'),
  }),
  files: z.array(z.strictObject({ path: z.string(), sha256: z.string().regex(/^[a-f0-9]{64}$/) })),
  modes: z
    .array(
      z.strictObject({
        family: toolFamilySchema,
        mode: z.string(),
        grades: z.array(z.number().int().min(2).max(12)).min(1),
        skills: z
          .array(
            z.strictObject({
              id: z.string(),
              label: z.string(),
              grades: z.array(z.number().int().min(2).max(12)).min(1),
              homeSupport: z.array(z.string()),
              trackIds: ids,
            }),
          )
          .min(1),
        lessons: ids.min(1),
        items: ids,
        problemFamilies: ids,
      }),
    )
    .length(379),
})

export type ActivityLabSourceContexts = z.infer<typeof ActivityLabSourceContextsSchema>
export const ACTIVITY_LAB_SOURCE_CONTEXTS = ActivityLabSourceContextsSchema.parse(data)
