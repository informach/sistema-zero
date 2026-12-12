import type { LearningDeliveryActor, LearningSubject } from '@sistemazero/core/learning-identity'
import type { ProtectedRequester } from '../ports/protected-hub-report.port'

/** The contact for a regular owner is the account; its report may originate on an older profile. */
export function protectedRequesterMatchesActor(
  requester: ProtectedRequester,
  actor: LearningDeliveryActor,
) {
  return actor.kind === 'learner_profile'
    ? requester.kind === 'learner_profile' && requester.id === actor.actor.profileId
    : requester.kind === 'adult_account' && requester.id === actor.accountId
}

export function protectedReporterMatchesSubject(
  reporter: { subjectKind: 'learner_profile' | 'adult_account'; subjectId: string },
  subject: LearningSubject,
) {
  return (
    reporter.subjectKind === subject.kind &&
    reporter.subjectId ===
      (subject.kind === 'adult_account' ? subject.accountId : subject.profileId)
  )
}
