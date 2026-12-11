import {
  FamilyRiderReviewEndRequestSchema,
  FamilyRiderReviewPageRequestSchema,
  FamilyRiderReviewRetryRequestSchema,
} from '@sistemazero/core/commerce/family-order'
import type { FamilyOperationsAuthoritySource } from './family-operations-authority'
import { handleFamilyOperationsAction } from './family-operations-http'
import type { RecurringRiders } from './recurring-riders'

/** Extras recorrentes em conferência; preserva o protocolo já publicado. */
export function handleRiderReviewAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    riders: Pick<RecurringRiders, 'reviews' | 'retryReview' | 'endReview'>
    authority: FamilyOperationsAuthoritySource
  }>,
) {
  return handleFamilyOperationsAction(request, action, {
    ...deps,
    forbiddenCode: 'RIDER_REVIEW_FORBIDDEN',
    operations: {
      'rider-reviews': {
        action: 'rider-reviews',
        prepare(raw) {
          const command = FamilyRiderReviewPageRequestSchema.parse(raw)
          return { command, execute: (authority) => deps.riders.reviews(command, authority) }
        },
      },
      'rider-review-retry': {
        action: 'rider-review-retry',
        prepare(raw) {
          const command = FamilyRiderReviewRetryRequestSchema.parse(raw)
          return { command, execute: (authority) => deps.riders.retryReview(command, authority) }
        },
      },
      'rider-review-end': {
        action: 'rider-review-end',
        prepare(raw) {
          const command = FamilyRiderReviewEndRequestSchema.parse(raw)
          return { command, execute: (authority) => deps.riders.endReview(command, authority) }
        },
      },
    },
  })
}
