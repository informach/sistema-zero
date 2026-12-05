import { asc, sql } from 'drizzle-orm'
import type { RecurringAmountReviewRepository } from '../../../domain/ports/recurring-amount-review.port'
import { ValidationError } from '../../../domain/shared/errors'
import {
  CurrentRecurringReviewAuthority,
  RecurringReviewAuthorityUnavailableError,
} from '../../../domain/subscription/current-recurring-review-authority'
import type { SubscriptionAggregate } from '../../../domain/subscription/subscription.aggregate'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import { subscriptions } from './schema'
import type { DrizzleSubscriptionRepository } from './subscription.repository'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export class DrizzleRecurringAmountReviewRepository implements RecurringAmountReviewRepository {
  constructor(
    private db: Database,
    private writer: DrizzleSubscriptionRepository,
  ) {}
  private async transaction<T>(
    current: CurrentRecurringReviewAuthority,
    write: boolean,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    if (!(current instanceof CurrentRecurringReviewAuthority))
      throw new RecurringReviewAuthorityUnavailableError()
    current.assertCurrent()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const timeout = `${current.remainingMs()}ms`
            await tx.execute(
              sql`select set_config('statement_timeout',${timeout},true),set_config('lock_timeout',${timeout},true)`,
            )
            current.assertCurrent()
          }
          await beforeSql()
          const result = await work(tx, beforeSql)
          await beforeSql()
          if (write) {
            await tx.execute(sql`set constraints all immediate`)
            await beforeSql()
          }
          return result
        },
        {
          isolationLevel: write ? 'read committed' : 'repeatable read',
          accessMode: write ? 'read write' : 'read only',
        },
      )
      current.assertCurrent()
      return result
    } catch (error) {
      current.assertCurrent()
      if (error instanceof ConcurrencyConflictError || error instanceof ValidationError) throw error
      // Drizzle can wrap PostgreSQL errors in `cause`. Keep storage/timeouts private and typed
      // even when PostgreSQL cancels one millisecond before the original application deadline.
      throw new RecurringReviewAuthorityUnavailableError()
    }
  }
  listSubscriptionIdsInReview(limit: number, current: CurrentRecurringReviewAuthority) {
    return this.transaction(current, false, async (tx, beforeSql) => {
      await beforeSql()
      const rows = await tx
        .select({ id: subscriptions.id })
        .from(subscriptions)
        .where(
          sql`${subscriptions.metadata}->'recurringAmountChanges' @> '[{"state":"REVIEW"}]'::jsonb`,
        )
        .orderBy(asc(subscriptions.updatedAt), asc(subscriptions.id))
        .limit(limit)
      return rows.map((row) => row.id)
    })
  }
  findById(id: string, current: CurrentRecurringReviewAuthority) {
    current.assertTarget(id)
    return this.transaction(current, false, (tx, beforeSql) =>
      this.writer.findByIdOn(tx, id, beforeSql),
    )
  }
  async save(subscription: SubscriptionAggregate, current: CurrentRecurringReviewAuthority) {
    current.assertTarget(subscription.id, true)
    // A review changes only the loaded aggregate's resolution, never another financial event.
    if (subscription.isNew || subscription.events.length)
      throw new ValidationError('Resolução de revisão inválida.')
    await this.transaction(current, true, (tx, beforeSql) =>
      this.writer.writeOn(tx, subscription, beforeSql),
    )
    subscription.pullEvents()
  }
}
