import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Original school registration, independent of current custody or the school now attended. */
export const InstitutionalLearningProvenanceSchema = z
  .strictObject({
    kind: z.literal('institution'),
    institutionId: IdentityUuidSchema,
    registrationId: IdentityUuidSchema,
  })
  .readonly()
export const InstitutionalLearnerStorageIdentitySchema = z
  .strictObject({
    kind: z.literal('learner_profile'),
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: z.null(),
    provenance: InstitutionalLearningProvenanceSchema,
  })
  .readonly()
export type InstitutionalLearnerStorageIdentity = z.infer<
  typeof InstitutionalLearnerStorageIdentitySchema
>

export type InstitutionalLearningProvenance = z.infer<typeof InstitutionalLearningProvenanceSchema>
