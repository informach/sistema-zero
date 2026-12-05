import type { RecurringAmountReviewListQuery } from '@sistemazero/core/commerce/family-order'
import { and, asc, getTableColumns, sql } from 'drizzle-orm'
import type { RecurringAmountReviewRepository } from '../../../domain/ports/recurring-amount-review.port'
import { ValidationError } from '../../../domain/shared/errors'
import {
  CurrentRecurringReviewAuthority,
  RecurringReviewAuthorityUnavailableError,
} from '../../../domain/subscription/current-recurring-review-authority'
import {
  decodeRecurringReviewCursor,
  encodeRecurringReviewCursor,
} from '../../../domain/subscription/recurring-review-cursor'
import type { SubscriptionAggregate } from '../../../domain/subscription/subscription.aggregate'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import { subscriptions } from './schema'
import {
  type DrizzleSubscriptionRepository,
  restoreSubscriptionRow,
} from './subscription.repository'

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
  listInReview(query: RecurringAmountReviewListQuery, current: CurrentRecurringReviewAuthority) {
    current.assertFor(null, 'list', query)
    const cursor = decodeRecurringReviewCursor(query.cursor)
    return this.transaction(current, false, async (tx, beforeSql) => {
      await beforeSql()
      const rows = await tx
        .select({
          ...getTableColumns(subscriptions),
          cursorCreatedAt: sql<string>`to_char(${subscriptions.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        })
        .from(subscriptions)
        .where(
          and(
            sql`${subscriptions.metadata}->'recurringAmountChanges' @> '[{"state":"REVIEW"}]'::jsonb`,
            cursor
              ? sql`(${subscriptions.createdAt},${subscriptions.id}) > (${cursor.createdAt}::timestamptz,${cursor.id}::uuid)`
              : undefined,
          ),
        )
        .orderBy(asc(subscriptions.createdAt), asc(subscriptions.id))
        .limit(query.limit + 1)
      const visible = rows.slice(0, query.limit)
      const last = visible.at(-1)
      return {
        subscriptions: visible.map(restoreSubscriptionRow),
        nextCursor:
          rows.length > query.limit && last
            ? encodeRecurringReviewCursor({
                version: 1,
                createdAt: last.cursorCreatedAt,
                id: last.id,
              })
            : null,
      }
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
