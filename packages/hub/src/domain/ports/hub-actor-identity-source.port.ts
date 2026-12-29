import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
/** Identity only. Not a content license, institution role, storage bypass or durable job grant. */
export interface HubActorIdentitySource {
  resolve(actor: LearningDeliveryActor): Promise<HubActorIdentityContext>
}
