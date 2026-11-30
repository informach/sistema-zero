import { readSubscriptionCycleAccess } from '@sistemazero/core/billing'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { asc, eq, inArray, lte, sql } from 'drizzle-orm'
import type { PaidPeriodRecoveryQueue } from '../../../domain/ports/paid-period-recovery.port'
import { ValidationError } from '../../../domain/shared/errors'
import type { Database } from './db'
import { paidPeriodRecovery, payments } from './schema'

export class DrizzlePaidPeriodRecoveryQueue implements PaidPeriodRecoveryQueue {
  constructor(private readonly db: Database) {}
  async claimDue(input: { limit: number; retryAfterMs: number }) {
    if (
      !Number.isSafeInteger(input.limit) ||
      input.limit < 1 ||
      input.limit > 100 ||
      !Number.isSafeInteger(input.retryAfterMs) ||
      input.retryAfterMs < 1 ||
      input.retryAfterMs > 86_400_000
    )
      throw new ValidationError('Limites de recuperação de período inválidos')
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const selected = await tx
        .select({ paymentId: paidPeriodRecovery.paymentId })
        .from(paidPeriodRecovery)
        .where(lte(paidPeriodRecovery.nextAttemptAt, sql`clock_timestamp()`))
        .orderBy(asc(paidPeriodRecovery.nextAttemptAt), asc(paidPeriodRecovery.paymentId))
        .limit(input.limit)
        .for('update', { skipLocked: true })
      if (!selected.length) return []
      await tx
        .update(paidPeriodRecovery)
        .set({
          nextAttemptAt: sql`clock_timestamp() + ${input.retryAfterMs} * interval '1 millisecond'`,
          attempts: sql`case when ${paidPeriodRecovery.attempts}<2147483647 then ${paidPeriodRecovery.attempts}+1 else ${paidPeriodRecovery.attempts} end`,
        })
        .where(
          inArray(
            paidPeriodRecovery.paymentId,
            selected.map((row) => row.paymentId),
          ),
        )
      return tx
        .select({
          paymentId: payments.id,
          subscriptionId: payments.subscriptionId,
          providerPaymentId: payments.providerPaymentId,
          consumerId: payments.consumerId,
          provider: payments.provider,
          attempts: paidPeriodRecovery.attempts,
        })
        .from(paidPeriodRecovery)
        .innerJoin(payments, eq(payments.id, paidPeriodRecovery.paymentId))
        .where(
          inArray(
            paidPeriodRecovery.paymentId,
            selected.map((row) => row.paymentId),
          ),
        )
    })
  }
  async completeResolved(rawPaymentId: string) {
    const paymentId = IdentityUuidSchema.parse(rawPaymentId)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      // Same order as the financial writer: payment first, derived queue second.
      const [payment] = await tx
        .select({ status: payments.status, access: payments.cycleAccess })
        .from(payments)
        .where(eq(payments.id, paymentId))
        .for('update')
      if (!payment) return true // The local FK removed the candidate with its payment.
      if (
        payment.status === 'PAID' &&
        readSubscriptionCycleAccess(payment.access)?.kind !== 'VERIFIED_PERIOD'
      )
        return false
      await tx.delete(paidPeriodRecovery).where(eq(paidPeriodRecovery.paymentId, paymentId))
      return true
    })
  }
}
