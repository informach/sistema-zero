import { and, desc, eq, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import {
  familyOrders,
  orderFundings,
  purchasedComponents,
  workshopWithdrawals,
} from '../../db/schema'
import type {
  WorkshopGroupPurchase,
  WorkshopWithdrawalRecord,
  WorkshopWithdrawalStore,
} from './workshop-withdrawal'

type Row = typeof workshopWithdrawals.$inferSelect

function recordOf(row: Row): WorkshopWithdrawalRecord {
  return {
    operationId: row.operationId,
    accountId: row.accountId,
    familyId: row.familyId,
    orderId: row.orderId,
    componentId: row.componentId,
    cohortId: row.cohortId,
    groupBookingId: row.groupBookingId,
    state: row.state,
    withdrawnAt: row.withdrawnAt ? row.withdrawnAt.toISOString() : null,
    lines: row.lines.map((line) => ({ ...line })),
    note: row.note,
    attempts: row.attempts,
  }
}

/** O recurso da turma exclusiva no componente gravado (`official_workshop_group`). */
type GroupResource = { kind?: string; offeringId?: string; groupBookingId?: string }

export function createWorkshopWithdrawalStore(db: Database): WorkshopWithdrawalStore {
  return {
    async groupPurchase(accountId, cohortId): Promise<WorkshopGroupPurchase | null> {
      // O pedido da conta cujo componente entrega a turma exclusiva desta turma.
      const rows = await db
        .select({
          orderId: familyOrders.id,
          familyId: familyOrders.familyId,
          snapshot: familyOrders.snapshot,
          componentId: purchasedComponents.componentId,
          fundingState: purchasedComponents.fundingState,
        })
        .from(familyOrders)
        .innerJoin(purchasedComponents, eq(purchasedComponents.orderId, familyOrders.id))
        .where(
          and(
            eq(familyOrders.accountId, accountId),
            sql`${familyOrders.snapshot} @> ${JSON.stringify({
              components: [
                {
                  delivery: {
                    resources: [{ kind: 'official_workshop_group', offeringId: cohortId }],
                  },
                },
              ],
            })}::jsonb`,
          ),
        )
        .orderBy(desc(familyOrders.createdAt))
      for (const row of rows) {
        const component = row.snapshot.components.find((item) => item.id === row.componentId)
        const resources = (component?.delivery as { resources?: GroupResource[] } | undefined)
          ?.resources
        const group = resources?.find(
          (resource) =>
            resource.kind === 'official_workshop_group' && resource.offeringId === cohortId,
        )
        if (!group?.groupBookingId) continue
        return {
          orderId: row.orderId,
          componentId: row.componentId,
          familyId: row.familyId,
          groupBookingId: group.groupBookingId,
          funded: row.fundingState === 'funded',
        }
      }
      return null
    },

    async begin(input, now) {
      const [inserted] = await db
        .insert(workshopWithdrawals)
        .values({
          ...input,
          state: 'requested',
          withdrawnAt: null,
          lines: [],
          note: null,
          attempts: 0,
          retryAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({
          target: [workshopWithdrawals.orderId, workshopWithdrawals.componentId],
        })
        .returning()
      if (inserted) return recordOf(inserted)
      const [existing] = await db
        .select()
        .from(workshopWithdrawals)
        .where(
          and(
            eq(workshopWithdrawals.orderId, input.orderId),
            eq(workshopWithdrawals.componentId, input.componentId),
          ),
        )
      if (!existing) throw new Error('workshop_withdrawals: operação sumiu depois do conflito')
      return recordOf(existing)
    },

    async claim(operationId, now, leaseMs) {
      const [row] = await db
        .update(workshopWithdrawals)
        .set({ leaseUntil: new Date(now.getTime() + leaseMs) })
        .where(
          and(
            eq(workshopWithdrawals.operationId, operationId),
            inArray(workshopWithdrawals.state, ['requested', 'refunding']),
            or(isNull(workshopWithdrawals.leaseUntil), lte(workshopWithdrawals.leaseUntil, now)),
          ),
        )
        .returning()
      return row ? recordOf(row) : null
    },

    async save(record, now, retryAt) {
      await db
        .update(workshopWithdrawals)
        .set({
          state: record.state,
          withdrawnAt: record.withdrawnAt ? new Date(record.withdrawnAt) : null,
          lines: record.lines,
          note: record.note,
          attempts: record.attempts,
          retryAt,
          leaseUntil: null,
          updatedAt: now,
        })
        .where(eq(workshopWithdrawals.operationId, record.operationId))
    },

    async discard(operationId) {
      await db
        .delete(workshopWithdrawals)
        .where(
          and(
            eq(workshopWithdrawals.operationId, operationId),
            eq(workshopWithdrawals.state, 'requested'),
          ),
        )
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
        .select({ operationId: workshopWithdrawals.operationId })
        .from(workshopWithdrawals)
        .where(
          and(
            inArray(workshopWithdrawals.state, ['requested', 'refunding']),
            lte(workshopWithdrawals.retryAt, now),
            or(isNull(workshopWithdrawals.leaseUntil), lte(workshopWithdrawals.leaseUntil, now)),
          ),
        )
        .orderBy(workshopWithdrawals.retryAt)
        .limit(limit)
      return rows.map((row) => row.operationId)
    },
  }
}
