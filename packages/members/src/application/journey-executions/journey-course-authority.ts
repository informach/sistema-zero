import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import { sameLearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { ActivityLearnerInput } from '../activity-attempts/activity-attempt.service'
import type { LearningCourseAuthorization } from '../learning/learning-course-authorization'

export interface JourneyCourseLease {
  context: Extract<AccountSessionLearningStorageContext, { kind: 'learner_profile' }>
  assertCurrent(): number
}
export interface JourneyCourseAuthority {
  authorize(
    input: ActivityLearnerInput,
    courseId: string,
    action?: 'read' | 'create',
  ): Promise<JourneyCourseLease>
}

/** Same course decision as the lesson, including profile grants and the real financial origin. */
export class LearningJourneyCourseAuthority implements JourneyCourseAuthority {
  constructor(private readonly courses: Pick<LearningCourseAuthorization, 'course'>) {}
  async authorize(
    input: ActivityLearnerInput,
    courseId: string,
    action: 'read' | 'create' = 'read',
  ): Promise<JourneyCourseLease> {
    const original = await input.subject.storage.resolve()
    if (
      input.subject.preview ||
      original.kind !== 'learner_profile' ||
      original.scope.identity.profileId !== input.actor.userId ||
      (action === 'create' && original.scope.verifiedActor.supportCaseId !== null)
    )
      throw new LearningIdentityUnavailableError()
    const authorized = await this.courses.course(
      {
        actor: {
          userId: input.actor.userId,
          accountId: original.scope.actor.userId,
          privileged: false,
          session: { app: 'kids', subjectKind: 'learner_profile', schoolStaff: false },
        },
        storage: input.subject.storage,
      },
      { kind: 'id', courseId },
      'kids',
    )
    if (
      authorized.mode !== 'study' ||
      authorized.context.kind !== 'learner_profile' ||
      !sameLearningStorageIdentity(original.scope.identity, authorized.context.scope.identity)
    )
      throw new LearningIdentityUnavailableError()
    authorized.assertCurrent()
    return { context: authorized.context, assertCurrent: authorized.assertCurrent }
  }
}
