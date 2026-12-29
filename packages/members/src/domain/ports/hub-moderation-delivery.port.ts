import type {
  HubModerationDeliveryPurpose,
  HubModerationDeliveryReceipt,
  HubModerationDeliveryRequest,
} from '@sistemazero/core/hub-moderation-delivery'
import type { AcceptedHubModerationScope } from '../learning/hub-moderation-delivery'
import type { InternalDeliveryReadWindow } from './learning-event-delivery-lifecycle.port'

export interface HubModerationDeliverySource {
  read(
    request: HubModerationDeliveryRequest,
    window: InternalDeliveryReadWindow,
  ): Promise<HubModerationDeliveryPurpose>
}
export interface HubModerationDeliveryRepository {
  accepted(
    request: HubModerationDeliveryRequest,
    window?: InternalDeliveryReadWindow,
  ): Promise<HubModerationDeliveryReceipt | null>
  apply(scope: AcceptedHubModerationScope): Promise<HubModerationDeliveryReceipt>
}
