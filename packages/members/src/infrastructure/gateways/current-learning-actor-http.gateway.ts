import {
  type CurrentLearningActorHttpOptions,
  createCurrentLearningActorHttpSource,
} from '@sistemazero/core/learning-identity/current-actor-http'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'

export function createCurrentLearningActorHttpGateway(
  options: Omit<CurrentLearningActorHttpOptions, 'consumerId' | 'errors'>,
): CurrentLearningActorAuthority {
  return createCurrentLearningActorHttpSource({
    ...options,
    consumerId: 'members',
    errors: {
      denied: AccessDeniedError,
      unavailable: LearningIdentityUnavailableError,
    },
  })
}
