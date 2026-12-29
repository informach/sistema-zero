import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { MAX_SUBMISSION_MESSAGE_CHARS } from '../course/lesson-block'

/** Server-canonical document. Document/tool validation precedes admission of a new effect. */
export const LearningSubmissionCommandSchema = z.strictObject({
  id: IdentityUuidSchema,
  lessonId: IdentityUuidSchema,
  blockId: IdentityUuidSchema,
  revision: z.string().min(1),
  project: z.unknown(),
  message: z.string().max(MAX_SUBMISSION_MESSAGE_CHARS).nullable(),
  messageSpoken: z.boolean(),
  contentFingerprint: z.string().max(70).nullable(),
})
