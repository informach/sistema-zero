import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import type {
  FamilyRenewalStatus,
  FamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import type { SubscriptionStatus } from './subscription.status'

/** Both the read projection and the executor require the original family contract. */
export function matchesFamilyRenewalContract(
  subscription: { id: string; consumerId: string; metadata: Record<string, unknown> },
  consumerId: string,
  familyId: string,
  target: FamilyRenewalTarget,
): boolean {
  return (
    subscription.id === target.subscriptionId &&
    subscription.consumerId === consumerId &&
    subscription.metadata.billingAudienceSource === FAMILY_ORDER_BILLING_SOURCE &&
    subscription.metadata.familyId === familyId &&
    subscription.metadata.familyOrderId === target.orderId &&
    subscription.metadata.chargeId === target.chargeId
  )
}

export function familyRenewalStatus(value: {
  status: SubscriptionStatus
  cancelRequestedAt: Date | null
}): FamilyRenewalStatus {
  if (value.status === 'CANCELED') return 'canceled'
  if (value.status === 'EXPIRED') return 'expired'
  if (value.cancelRequestedAt) return 'cancellation_pending'
  return value.status === 'ACTIVE' ? 'renewing' : 'pending'
}
