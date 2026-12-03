import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { beginCurrentLearningActor } from '@sistemazero/core/learning-identity/current-actor'
import { DomainError } from '../shared/errors'

export type {
  CurrentLearningActorAcceptedFrames as HubActorIdentityAcceptedFrames,
  CurrentLearningActorContext as HubActorIdentityContext,
  CurrentLearningActorFrames as HubActorIdentityFrames,
} from '@sistemazero/core/learning-identity/current-actor'

export class HubActorIdentityDeniedError extends DomainError {
  readonly code = 'HUB_ACTOR_IDENTITY_DENIED'
  constructor() {
    super('A sessão não autoriza esta identidade no Hub.')
  }
}
export class HubActorIdentityUnavailableError extends DomainError {
  readonly code = 'HUB_ACTOR_IDENTITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a identidade atual no Hub.')
  }
}

/** Same factual qualification, with Hub's public error codes preserved. */
export function beginHubActorIdentity(
  input: LearningDeliveryActor,
  clock: () => Date,
  operationId: string,
) {
  return beginCurrentLearningActor(input, clock, operationId, {
    denied: HubActorIdentityDeniedError,
    unavailable: HubActorIdentityUnavailableError,
  })
}
