import {
  type RecurringAmountCommand,
  RecurringAmountCommandSchema,
  RecurringAmountLookupViewSchema,
} from '@sistemazero/core/commerce/family-order'
import { sql } from 'drizzle-orm'
import { receipt } from '../../../application/subscription/recurring-amount.service'
import { RecurringAmountConflictError } from '../../../domain/subscription/recurring-amount'
import {
  type RecurringAmountLookupReader,
  RecurringAmountLookupUnavailableError,
  type RecurringAmountLookupWindow,
} from '../../../domain/subscription/recurring-amount-lookup'
import { SubscriptionNotFoundError } from '../../../domain/subscription/subscription.errors'
import type { Database } from './db'
import type { DrizzleSubscriptionRepository } from './subscription.repository'

/** Uses only the existing aggregate projection in one read-only RR; never calls its writer. */
export class DrizzleRecurringAmountLookupReader implements RecurringAmountLookupReader {
  constructor(
    private db: Database,
    private subscriptions: Pick<DrizzleSubscriptionRepository, 'findByIdOn'>,
  ) {}
  async read(
    consumerId: string,
    subscriptionId: string,
    raw: RecurringAmountCommand,
    window: RecurringAmountLookupWindow,
  ) {
    window.assertCurrent()
    const command = RecurringAmountCommandSchema.parse(raw)
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const timeout = `${window.remainingMs()}ms`
            await tx.execute(
              sql`select set_config('statement_timeout',${timeout},true),set_config('lock_timeout',${timeout},true)`,
            )
            window.assertCurrent()
          }
          const subscription = await this.subscriptions.findByIdOn(tx, subscriptionId, beforeSql)
          if (!subscription || subscription.consumerId !== consumerId)
            throw new SubscriptionNotFoundError(subscriptionId)
          const change = subscription.recurringAmountChanges.find(
            (item) => item.consumerId === consumerId && item.key === command.key,
          )
          if (
            change &&
            (change.toCents !== String(command.amountCents) || change.itemName !== command.itemName)
          )
            throw new RecurringAmountConflictError(
              'Esta mudança já foi pedida com outro valor ou nome.',
            )
          const result = change
            ? {
                state: 'found' as const,
                receipt: receipt(subscription, change),
                executionOutcome: change.execution?.outcome ?? null,
              }
            : { state: 'missing' as const }
          await beforeSql()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      window.assertCurrent()
      const view = RecurringAmountLookupViewSchema.parse({
        request: { subscriptionId, command },
        checkedAt: window.checkedAt,
        validUntil: window.validUntil,
        result,
      })
      window.assertCurrent()
      return view
    } catch (error) {
      window.assertCurrent()
      if (
        error instanceof SubscriptionNotFoundError ||
        error instanceof RecurringAmountConflictError
      )
        throw error
      throw new RecurringAmountLookupUnavailableError()
    }
  }
}
