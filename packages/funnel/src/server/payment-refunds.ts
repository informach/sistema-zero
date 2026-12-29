import { and, eq, sql } from 'drizzle-orm'
import type { Database } from '../db/client'
import { paymentRefunds } from '../db/schema'

export type PaymentRefundFlow = 'family_order' | 'lead' | 'unknown'
export type PaymentRefundState = 'pending' | 'applied' | 'review' | 'not_found'

/**
 * Decisão 5 (24/12/2026): o registro de cada estorno que chegou do Payments. O total é a marca
 * gravada ANTES de revogar: a confirmação atrasada do mesmo pagamento não concede nada. A devolução
 * parcial não revoga; fica para a equipe conferir (`state = review`).
 */
export interface PaymentRefundStore {
  /** Grava a notícia (a primeira fica; repetir não muda o que já foi decidido). */
  begin(
    input: Readonly<{ id: string; paymentId: string; kind: 'full' | 'partial' }>,
    now: Date,
  ): Promise<void>
  finish(
    id: string,
    outcome: Readonly<{
      flow: PaymentRefundFlow
      state: Exclude<PaymentRefundState, 'pending'>
      reason: string | null
      details: Record<string, unknown> | null
    }>,
    now: Date,
  ): Promise<void>
  /** O pagamento teve estorno TOTAL registrado (mesmo antes de a revogação terminar). */
  isRefunded(paymentId: string): Promise<boolean>
}

export function createPaymentRefundStore(db: Database): PaymentRefundStore {
  return {
    async begin(input, now) {
      await db
        .insert(paymentRefunds)
        .values({
          id: input.id,
          paymentId: input.paymentId,
          kind: input.kind,
          state: 'pending',
          recordedAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
    },
    async finish(id, outcome, now) {
      await db
        .update(paymentRefunds)
        .set({
          flow: outcome.flow,
          state: outcome.state,
          reason: outcome.reason === null ? null : outcome.reason.slice(0, 1000),
          details: outcome.details,
          updatedAt: now,
        })
        .where(eq(paymentRefunds.id, id))
    },
    async isRefunded(paymentId) {
      const [row] = await db
        .select({ one: sql<number>`1` })
        .from(paymentRefunds)
        .where(and(eq(paymentRefunds.paymentId, paymentId), eq(paymentRefunds.kind, 'full')))
        .limit(1)
      return row !== undefined
    },
  }
}
