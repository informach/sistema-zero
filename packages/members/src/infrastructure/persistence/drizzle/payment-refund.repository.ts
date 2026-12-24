import { and, eq, inArray, or, sql } from 'drizzle-orm'
import {
  type PaymentRefundInput,
  paymentRefundPlan,
} from '../../../domain/entitlement/payment-refund'
import type { PaymentRefundRepository } from '../../../domain/ports/payment-refund.port'
import type { Database } from './db'
import { entitlements, paymentRefunds } from './schema'

/** Decisão 5: marca e revogação do estorno do fluxo antigo, numa transação só. */
export class DrizzlePaymentRefundRepository implements PaymentRefundRepository {
  constructor(private readonly db: Database) {}

  async refund(input: PaymentRefundInput, now: Date, graceDays: number) {
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio do estorno inválido.')
    return this.db.transaction(async (tx) => {
      await tx
        .insert(paymentRefunds)
        .values({
          paymentId: input.paymentId,
          subscriptionId: input.subscriptionId,
          periodStartsAt: input.period?.startsAt ?? null,
          periodEndsAt: input.period?.endsAt ?? null,
          recordedAt: now,
        })
        .onConflictDoNothing()
      const bySource = and(
        eq(entitlements.sourceKind, 'payment'),
        eq(entitlements.sourceId, input.paymentId),
      )
      const rows = await tx
        .select({
          id: entitlements.id,
          userId: entitlements.userId,
          status: entitlements.status,
          sourceKind: entitlements.sourceKind,
          sourceId: entitlements.sourceId,
          subscriptionId: entitlements.subscriptionId,
          expiresAt: entitlements.expiresAt,
        })
        .from(entitlements)
        .where(
          input.subscriptionId
            ? or(bySource, eq(entitlements.subscriptionId, input.subscriptionId))
            : bySource,
        )
        .orderBy(entitlements.id)
        .for('update')
      const plan = paymentRefundPlan(rows, input, now, graceDays)
      if (plan.revoke.length)
        await tx
          .update(entitlements)
          .set({
            status: 'revoked',
            revokedAt: now,
            updatedAt: now,
            version: sql`${entitlements.version} + 1`,
          })
          .where(inArray(entitlements.id, [...plan.revoke]))
      for (const cut of plan.cutTo)
        await tx
          .update(entitlements)
          .set({
            expiresAt: cut.expiresAt,
            updatedAt: now,
            version: sql`${entitlements.version} + 1`,
          })
          .where(eq(entitlements.id, cut.id))
      return plan
    })
  }

  async findRefund(paymentId: string): Promise<PaymentRefundInput | null> {
    const [row] = await this.db
      .select()
      .from(paymentRefunds)
      .where(eq(paymentRefunds.paymentId, paymentId))
      .limit(1)
    if (!row) return null
    return {
      paymentId: row.paymentId,
      subscriptionId: row.subscriptionId,
      period:
        row.periodStartsAt && row.periodEndsAt
          ? { startsAt: row.periodStartsAt, endsAt: row.periodEndsAt }
          : null,
    }
  }
}
