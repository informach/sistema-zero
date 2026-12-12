import {
  type CurrentLearningActorHttpOptions,
  createCurrentLearningActorHttpSource,
} from '@sistemazero/core/learning-identity/current-actor-http'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../domain/identity/hub-actor-identity'
import type { HubActorIdentitySource } from '../../domain/ports/hub-actor-identity-source.port'

export function createHubActorIdentityHttpGateway(
  options: Omit<CurrentLearningActorHttpOptions, 'consumerId' | 'errors' | 'includeTeamAccess'>,
): HubActorIdentitySource {
  return createCurrentLearningActorHttpSource({
    ...options,
    consumerId: 'hub',
    errors: {
      denied: HubActorIdentityDeniedError,
      unavailable: HubActorIdentityUnavailableError,
    },
  })
}
