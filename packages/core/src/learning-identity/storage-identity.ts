import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

export const LearnerStorageIdentitySchema = z
  .strictObject({
    kind: z.literal('learner_profile'),
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
  })
  .readonly()
export type LearnerStorageIdentity = z.infer<typeof LearnerStorageIdentitySchema>
export const LearningStorageIdentitySchema = z
  .union([
    LearnerStorageIdentitySchema,
    z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }).readonly(),
  ])
  .readonly()
export type LearningStorageIdentity = z.infer<typeof LearningStorageIdentitySchema>
