import type {
  HubModerationDeliveryPurpose,
  HubModerationDeliveryReceipt,
  HubModerationDeliveryRequest,
} from '@sistemazero/core/hub-moderation-delivery'

export interface GeneralModerationDeliveryRepository {
  claim(now: Date): Promise<HubModerationDeliveryPurpose | null>
  purpose(request: HubModerationDeliveryRequest): Promise<HubModerationDeliveryPurpose>
  acknowledge(receipt: HubModerationDeliveryReceipt, now: Date): Promise<void>
}
export interface GeneralModerationDeliveryTarget {
  apply(request: HubModerationDeliveryRequest): Promise<HubModerationDeliveryReceipt>
}
