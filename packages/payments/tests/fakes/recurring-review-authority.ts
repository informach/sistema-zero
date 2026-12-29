import type { RecurringAmountReviewRepository } from '../../src/domain/ports/recurring-amount-review.port'
import type { SubscriptionRepository } from '../../src/domain/ports/subscription-repository.port'
import {
  CurrentRecurringReviewAuthority,
  type RecurringReviewActor,
  type RecurringReviewAuthoritySource,
  type RecurringReviewKind,
} from '../../src/domain/subscription/current-recurring-review-authority'
export const REVIEW_ACTOR = '00000000-0000-4000-8000-000000000059'
/** Explicit Auth-protocol double; the real nominal capturer still checks actor/role/window. */
export function syntheticReviewSource(
  clock: () => number = Date.now,
  role: 'admin' | 'staff' | 'customer' = 'admin',
): RecurringReviewAuthoritySource {
  return {
    capture: (actor, id, kind, body) =>
      CurrentRecurringReviewAuthority.capture({
        actor,
        subscriptionId: id,
        kind,
        body,
        clock,
        read: async (request) => {
          const at = clock()
          return {
            state: 'resolved',
            request,
            accountId: request.actor.userId,
            role,
            userVersion: 1,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2000).toISOString(),
          }
        },
      }),
  }
}
export function syntheticReviewAuthority(
  id: string | null,
  kind: RecurringReviewKind,
  body: unknown = {},
  clock: () => number = Date.now,
  actorId = REVIEW_ACTOR,
) {
  const actor: RecurringReviewActor = {
    userId: actorId,
    sessionId: '00000000-0000-4000-8000-000000000060',
    sessionExpiresAt: new Date(clock() + 60000).toISOString(),
  }
  return syntheticReviewSource(clock).capture(actor, id, kind, body)
}
/** Memory persistence double only: SQL rollback/deferred checks are covered by the native repo. */
export function memoryReviewRepository(
  subscriptions: SubscriptionRepository,
  ids: () => Promise<string[]>,
): RecurringAmountReviewRepository {
  return {
    async listInReview(query, current) {
      current.assertCurrent()
      const rows = await ids()
      current.assertCurrent()
      const found = await Promise.all(rows.map((id) => subscriptions.findById(id)))
      const visible = found.filter(
        (item): item is NonNullable<typeof item> =>
          item?.recurringAmountChanges.some((change) => change.state === 'REVIEW') === true,
      )
      return { subscriptions: visible.slice(0, query.limit), nextCursor: null }
    },
    async findById(id, current) {
      current.assertTarget(id)
      const row = await subscriptions.findById(id)
      current.assertCurrent()
      return row
    },
    async save(subscription, current) {
      current.assertTarget(subscription.id, true)
      await subscriptions.save(subscription)
      current.assertCurrent()
    },
  }
}
