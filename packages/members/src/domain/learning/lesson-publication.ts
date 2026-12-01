import { COURSE_MODALITIES } from '@sistemazero/core/course/modality'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/** Snapshot of the catalogue used by the application gate, not a license or historical ownership. */
export const LearningLessonPublicationSchema = z
  .strictObject({
    courseId: IdentityUuidSchema,
    modality: z.enum(COURSE_MODALITIES),
    structureRevision: IdentityUuidSchema.nullable(),
    blocks: z
      .array(
        z.strictObject({
          id: IdentityUuidSchema,
          revision: z.string().min(1),
          kind: z.string().min(1),
          sortOrder: z.number().int(),
        }),
      )
      .refine(
        (blocks) => new Set(blocks.map((block) => block.id)).size === blocks.length,
        'Blocos duplicados na publicação.',
      )
      .readonly(),
  })
  .readonly()
export type LearningLessonPublication = z.infer<typeof LearningLessonPublicationSchema>
