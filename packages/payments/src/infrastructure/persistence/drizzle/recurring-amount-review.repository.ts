import { asc, sql } from 'drizzle-orm'
import type { RecurringAmountReviewQuery } from '../../../domain/ports/recurring-amount-review.port'
import type { Database } from './db'
import { subscriptions } from './schema'

/** `metadata.recurringAmountChanges` contém uma mudança em `REVIEW` (containment do jsonb). */
export class DrizzleRecurringAmountReviewQuery implements RecurringAmountReviewQuery {
  constructor(private readonly db: Database) {}

  async listSubscriptionIdsInReview(limit: number): Promise<string[]> {
    const rows = await this.db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        sql`${subscriptions.metadata}->'recurringAmountChanges' @> '[{"state":"REVIEW"}]'::jsonb`,
      )
      .orderBy(asc(subscriptions.updatedAt), asc(subscriptions.id))
      .limit(limit)
    return rows.map((row) => row.id)
  }
}
