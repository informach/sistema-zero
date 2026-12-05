import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { CourseAudience } from '../../../domain/course/course'
import type { LessonFactOwner } from '../../../domain/learning/legacy-lesson-fact-kind'

export function learningAudience(kind: LearningStorageIdentity['kind']): CourseAudience {
  return kind === 'learner_profile' ? 'kids' : 'adult'
}

/**
 * Physical legacy column names; accountId here is provenance, never the current payer/guardian.
 * `subjectKind` qualifies `userId` in every lesson fact key (Jornada única): an adult account and
 * a profile with the same UUID own separate facts on the same lesson and block.
 */
export function learningSubjectCoordinates(identity: LearningStorageIdentity) {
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

/** Lesson fact owner: who the fact belongs to, qualified by subject kind. */
export type { LessonFactOwner }

/** Coordinates of a native learning write: owner, provenance account and subject kind. */
export type LearningFactCoordinates = LessonFactOwner & { accountId: string | null }
