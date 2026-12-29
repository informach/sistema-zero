import { and, eq, isNull, lte, or } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { orderFundings, workshopCancellationRefunds } from '../../db/schema'
import type { WorkshopCancellationRecord, WorkshopCancellationStore } from './workshop-cancellation'

type Row = typeof workshopCancellationRefunds.$inferSelect

function recordOf(row: Row): WorkshopCancellationRecord {
  return {
    operationId: row.operationId,
    orderId: row.orderId,
    componentId: row.componentId,
    cohortId: row.cohortId,
    canceledAt: row.canceledAt.toISOString(),
    state: row.state,
    lines: row.lines.map((line) => ({ ...line })),
    note: row.note,
    attempts: row.attempts,
  }
}

/** A devolução da turma cancelada por não formar, gravada em `workshop_cancellation_refunds`. */
export function createWorkshopCancellationStore(db: Database): WorkshopCancellationStore {
  return {
    async begin(input, now) {
      const [inserted] = await db
        .insert(workshopCancellationRefunds)
        .values({
          ...input,
          canceledAt: new Date(input.canceledAt),
          state: 'refunding',
          note: null,
          attempts: 0,
          retryAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({
          target: [workshopCancellationRefunds.orderId, workshopCancellationRefunds.componentId],
        })
        .returning()
      if (inserted) return recordOf(inserted)
      const [existing] = await db
        .select()
        .from(workshopCancellationRefunds)
        .where(
          and(
            eq(workshopCancellationRefunds.orderId, input.orderId),
            eq(workshopCancellationRefunds.componentId, input.componentId),
          ),
        )
      if (!existing)
        throw new Error('workshop_cancellation_refunds: operação sumiu depois do conflito')
      return recordOf(existing)
    },

    async claim(operationId, now, leaseMs) {
      const [row] = await db
        .update(workshopCancellationRefunds)
        .set({ leaseUntil: new Date(now.getTime() + leaseMs) })
        .where(
          and(
            eq(workshopCancellationRefunds.operationId, operationId),
            eq(workshopCancellationRefunds.state, 'refunding'),
            or(
              isNull(workshopCancellationRefunds.leaseUntil),
              lte(workshopCancellationRefunds.leaseUntil, now),
            ),
          ),
        )
        .returning()
      return row ? recordOf(row) : null
    },

    async save(record, now, retryAt) {
      await db
        .update(workshopCancellationRefunds)
        .set({
          state: record.state,
          lines: record.lines,
          note: record.note,
          attempts: record.attempts,
          retryAt,
          leaseUntil: null,
          updatedAt: now,
        })
        .where(eq(workshopCancellationRefunds.operationId, record.operationId))
    },

    async payments(orderId, componentId) {
      return db
        .select({ paymentId: orderFundings.paymentId, amountCents: orderFundings.amountCents })
        .from(orderFundings)
        .where(
          and(
            eq(orderFundings.orderId, orderId),
            eq(orderFundings.componentId, componentId),
            eq(orderFundings.sourceKind, 'payment'),
            eq(orderFundings.state, 'confirmed'),
          ),
        )
    },

    async due(now, limit) {
      const rows = await db
        .select({ operationId: workshopCancellationRefunds.operationId })
        .from(workshopCancellationRefunds)
        .where(
          and(
            eq(workshopCancellationRefunds.state, 'refunding'),
            lte(workshopCancellationRefunds.retryAt, now),
            or(
              isNull(workshopCancellationRefunds.leaseUntil),
              lte(workshopCancellationRefunds.leaseUntil, now),
            ),
          ),
        )
        .orderBy(workshopCancellationRefunds.retryAt)
        .limit(limit)
      return rows.map((row) => row.operationId)
    },
  }
}
