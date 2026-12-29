import type {
  GuardedProfileDiscoveryRequest,
  GuardedProfileDiscoveryResponse,
} from '@sistemazero/core/family-identity/guarded-profile-discovery'
import type { InternalDeliveryReadWindow } from './learning-event-delivery-lifecycle.port'

/** Discovery is not permission: each returned profile must still be authorized separately. */
export interface GuardedProfileDiscovery {
  read(
    request: GuardedProfileDiscoveryRequest,
    window: InternalDeliveryReadWindow,
  ): Promise<GuardedProfileDiscoveryResponse>
}
