import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { CourseAudience } from '../../../domain/course/course'

export function learningAudience(kind: LearningStorageIdentity['kind']): CourseAudience {
  return kind === 'learner_profile' ? 'kids' : 'adult'
}

/** Physical legacy column names; accountId here is provenance, never the current payer/guardian. */
export function learningSubjectCoordinates(identity: LearningStorageIdentity) {
  return identity.kind === 'adult_account'
    ? { userId: identity.accountId, accountId: identity.accountId }
    : { userId: identity.profileId, accountId: identity.creatorAccountSnapshotId }
}
