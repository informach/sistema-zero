import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { InstitutionalLearnerStorageIdentitySchema } from './institutional-provenance'

export const AccountCreatedLearnerStorageIdentitySchema = z
  .strictObject({
    kind: z.literal('learner_profile'),
    profileId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
  })
  .readonly()
export const LearnerStorageIdentitySchema = z
  .union([AccountCreatedLearnerStorageIdentitySchema, InstitutionalLearnerStorageIdentitySchema])
  .readonly()
export type LearnerStorageIdentity = z.infer<typeof LearnerStorageIdentitySchema>
export const LearningStorageIdentitySchema = z
  .union([
    LearnerStorageIdentitySchema,
    z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }).readonly(),
  ])
  .readonly()
export type LearningStorageIdentity = z.infer<typeof LearningStorageIdentitySchema>

/** Same subject and immutable origin. Equal NULL creator fields do not prove equal school origins. */
export function sameLearningStorageIdentity(
  left: LearningStorageIdentity,
  right: LearningStorageIdentity,
): boolean {
  if (left.kind === 'adult_account')
    return right.kind === 'adult_account' && left.accountId === right.accountId
  if (
    right.kind !== 'learner_profile' ||
    left.profileId !== right.profileId ||
    left.creatorAccountSnapshotId !== right.creatorAccountSnapshotId
  )
    return false
  if (left.creatorAccountSnapshotId !== null) return true
  return (
    right.creatorAccountSnapshotId === null &&
    left.provenance.institutionId === right.provenance.institutionId &&
    left.provenance.registrationId === right.provenance.registrationId
  )
}
