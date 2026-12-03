import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Storage subject, independent of the current authorizer, payer and custody. */
export const LearningSubjectSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('learner_profile'), profileId: IdentityUuidSchema }),
  ])
  .readonly()
export type LearningSubject = z.infer<typeof LearningSubjectSchema>
