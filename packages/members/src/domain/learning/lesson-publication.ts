import { COURSE_MODALITIES } from '@sistemazero/core/course/modality'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/** Snapshot of the catalogue used by the application gate, not a license or historical ownership. */
export const LearningLessonPublicationSchema = z
  .strictObject({
    courseId: IdentityUuidSchema,
    modality: z.enum(COURSE_MODALITIES),
    structureRevision: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type LearningLessonPublication = z.infer<typeof LearningLessonPublicationSchema>
