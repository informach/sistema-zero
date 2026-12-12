import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type {
  CurrentLearningActorContext,
  CurrentLearningActorRequirements,
} from '@sistemazero/core/learning-identity/current-actor'

/** Fresh session, identity and provenance; not a content license. */
export interface CurrentLearningActorAuthority {
  resolve(
    actor: LearningDeliveryActor,
    signal?: AbortSignal,
    requirements?: CurrentLearningActorRequirements,
  ): Promise<CurrentLearningActorContext>
}
