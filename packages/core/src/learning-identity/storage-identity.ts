import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import type { LearningStorageContext } from './index'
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

/** Historical physical columns. The provenance account is never the current payer or guardian. */
export function learningStorageCoordinates(identity: LearningStorageIdentity) {
  return identity.kind === 'adult_account'
    ? {
        userId: identity.accountId,
        accountId: identity.accountId,
        subjectKind: 'adult_account' as const,
      }
    : {
        userId: identity.profileId,
        accountId: identity.creatorAccountSnapshotId,
        subjectKind: 'learner_profile' as const,
      }
}

/** Original storage coordinates; does not decide presentation, permissions or license. */
export function learningStorageIdentity(context: LearningStorageContext): LearningStorageIdentity {
  return context.kind === 'adult_account'
    ? { kind: 'adult_account', accountId: context.accountId }
    : context.scope.identity
}

/** Presentation follows the current authenticated experience, while storage retains its origin. */
export function learningPresentationAudience(
  context: Pick<LearningStorageContext, 'kind'>,
): 'kids' | 'adult' {
  return context.kind === 'learner_profile' ? 'kids' : 'adult'
}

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
