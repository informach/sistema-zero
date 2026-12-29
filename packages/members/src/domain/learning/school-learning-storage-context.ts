import type {
  LearningStorageContext,
  SchoolLearningStorageContext,
} from '@sistemazero/core/learning-identity'

/**
 * Revisão do C2b (Sistema Zero Escola): the storage context of a school badge request (the current
 * Auth source of the badge session). It says WHO acts, never where the profile came from: a badge
 * can point to a profile of institutional origin or to a profile created by a family account (the
 * family redeemed the ticket with `link_existing`). The account session scope has no `request`.
 */
export function isSchoolLearningStorageContext(
  context: LearningStorageContext,
): context is SchoolLearningStorageContext {
  return (
    context.kind === 'learner_profile' &&
    'request' in context.scope &&
    context.scope.request.purpose === 'school_learning_scope_v1'
  )
}
