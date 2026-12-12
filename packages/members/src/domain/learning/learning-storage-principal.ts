import { canonicalJson } from '@sistemazero/core/creations'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'

/** Correlation across a fresh capture after external work; never an authorization or a lease. */
export function learningStoragePrincipalKey(input: LearningStorageContext) {
  const context = LearningStorageContextSchema.parse(input)
  if (context.kind === 'adult_account')
    return canonicalJson({ kind: context.kind, accountId: context.accountId })
  if (context.kind === 'owned_learner_profile')
    return canonicalJson({
      kind: context.kind,
      identity: context.scope.identity,
      actor: context.scope.request.actor,
      ownershipVersion: context.scope.ownershipVersion,
      userVersion: context.scope.session.userVersion,
      profileAgeVersion: context.scope.profileAgeVersion,
      generationCreatedAt: context.scope.authCreatedAtUTC6,
    })
  const scope = context.scope
  return 'principal' in scope
    ? canonicalJson({
        kind: 'school',
        identity: scope.identity,
        request: scope.request,
        generationCreatedAt: scope.generationCreatedAt,
        version: scope.authorizationVersion,
        registrationId: scope.registrationId,
        deviceId: scope.deviceId,
        badgeId: scope.badgeId,
      })
    : canonicalJson({
        kind: 'study',
        identity: scope.identity,
        actor: scope.actor,
        version: scope.authorizationVersion,
        familyId: scope.verifiedActor.familyId,
        ...(scope.authCreatedAtUTC6 ? { generationCreatedAt: scope.authCreatedAtUTC6 } : {}),
      })
}
