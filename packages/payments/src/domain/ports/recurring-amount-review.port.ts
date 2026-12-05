import type { CurrentRecurringReviewAuthority } from '../subscription/current-recurring-review-authority'
import type { SubscriptionAggregate } from '../subscription/subscription.aggregate'
/** Every manual read/write retains the original current-human capability. */
export interface RecurringAmountReviewRepository {
  listSubscriptionIdsInReview(
    limit: number,
    current: CurrentRecurringReviewAuthority,
  ): Promise<string[]>
  findById(
    id: string,
    current: CurrentRecurringReviewAuthority,
  ): Promise<SubscriptionAggregate | null>
  save(subscription: SubscriptionAggregate, current: CurrentRecurringReviewAuthority): Promise<void>
}
