import type { RecurringAmountReviewListQuery } from '@sistemazero/core/commerce/family-order'
import type { CurrentRecurringReviewAuthority } from '../subscription/current-recurring-review-authority'
import type { SubscriptionAggregate } from '../subscription/subscription.aggregate'
/** Every manual read/write retains the original current-human capability. */
export interface RecurringAmountReviewRepository {
  listInReview(
    query: RecurringAmountReviewListQuery,
    current: CurrentRecurringReviewAuthority,
  ): Promise<{ subscriptions: SubscriptionAggregate[]; nextCursor: string | null }>
  findById(
    id: string,
    current: CurrentRecurringReviewAuthority,
  ): Promise<SubscriptionAggregate | null>
  save(subscription: SubscriptionAggregate, current: CurrentRecurringReviewAuthority): Promise<void>
}
