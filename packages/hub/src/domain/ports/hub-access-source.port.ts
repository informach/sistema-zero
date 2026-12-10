import type {
  HubAccessFacts,
  HubCommunityTarget,
  ResolvedHubAccessCheck,
} from '@sistemazero/core/hub-access'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
export type HubAccessLease = Readonly<{ scope: ResolvedHubAccessCheck; assertCurrent(): number }>
export interface HubAccessSource {
  checkAccessForActor(
    actor: LearningDeliveryActor,
    courseRefs: readonly string[],
    communityRefs: readonly string[],
    window?: Pick<HubActorIdentityContext, 'validUntil' | 'assertCurrent'>,
    communityTargets?: readonly HubCommunityTarget[],
  ): Promise<HubAccessLease>
}
export type HubAccessAuthority = Readonly<{
  accept(lease: HubAccessLease): HubAccessFacts
  deny(): never
  validUntil: string
  assertCurrent(): number
}>
