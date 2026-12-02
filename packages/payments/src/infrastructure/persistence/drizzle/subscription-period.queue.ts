import { and, eq, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'
import type { SubscriptionPeriodQueue } from '../../../domain/ports/subscription-period-queue.port'
import { ValidationError } from '../../../domain/shared/errors'
import type { Database } from './db'
import { payments } from './schema'

export class DrizzleSubscriptionPeriodQueue implements SubscriptionPeriodQueue {
  constructor(private readonly db: Database) {}
  async claimDue(input: Parameters<SubscriptionPeriodQueue['claimDue']>[0]): Promise<string[]> {
    const next = new Date(input.now.getTime() + input.idleMs)
    if (
      !Number.isFinite(input.now.getTime()) ||
      !Number.isFinite(next.getTime()) ||
      !Number.isSafeInteger(input.limit) ||
      input.limit < 1 ||
      input.limit > 100 ||
      !Number.isSafeInteger(input.idleMs) ||
      input.idleMs < 1
    )
      throw new ValidationError('Reivindicação de períodos inválida')
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select({ id: payments.id })
        .from(payments)
        .where(
          and(
            eq(payments.status, 'PAID'),
            eq(payments.method, 'CREDIT_CARD'),
            isNotNull(payments.subscriptionId),
            isNotNull(payments.providerPaymentId),
            sql`(${payments.cycleAccess} is null or ${payments.cycleAccess}->>'kind' = 'REVIEW_REQUIRED')`,
            or(isNull(payments.periodNextAttemptAt), lte(payments.periodNextAttemptAt, input.now)),
          ),
        )
        .orderBy(
          sql`${payments.periodNextAttemptAt} asc nulls first`,
          payments.createdAt,
          payments.id,
        )
        .limit(input.limit)
        .for('update', { skipLocked: true })
      if (!rows.length) return []
      const ids = rows.map((row) => row.id)
      await tx.update(payments).set({ periodNextAttemptAt: next }).where(inArray(payments.id, ids))
      return ids
    })
  }
}
