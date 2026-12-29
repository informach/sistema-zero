import type { FamilyWorkshopRefundView } from '@sistemazero/core/commerce/family-order'
import { desc, eq } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { familyOrders, workshopCancellationRefunds, workshopWithdrawals } from '../../db/schema'
import type { WorkshopWithdrawalLine } from './workshop-withdrawal-types'

const totals = (lines: readonly WorkshopWithdrawalLine[]) => ({
  totalCents: lines.reduce((sum, line) => sum + line.amountCents, 0),
  refundedCents: lines
    .filter((line) => line.state === 'succeeded')
    .reduce((sum, line) => sum + line.amountCents, 0),
  paymentIds: lines.flatMap((line) => (line.paymentId ? [line.paymentId] : [])).slice(0, 20),
})

/**
 * As devoluções de oficina da família para a equipe (Admin › Família, junto da saída antecipada):
 * a da turma cancelada por não formar (`workshop_cancellation_refunds`, pelo pedido) e a da
 * desistência da turma exclusiva (`workshop_withdrawals`). A que está em `review` pede o estorno
 * pela equipe financeira (o cartão não tem devolução parcial automática no Payments).
 */
export function createFamilyWorkshopRefunds(db: Database) {
  return async function familyWorkshopRefunds(
    familyId: string,
  ): Promise<FamilyWorkshopRefundView[]> {
    const [cancellations, withdrawals] = await Promise.all([
      db
        .select({ refund: workshopCancellationRefunds })
        .from(workshopCancellationRefunds)
        .innerJoin(familyOrders, eq(familyOrders.id, workshopCancellationRefunds.orderId))
        .where(eq(familyOrders.familyId, familyId))
        .orderBy(desc(workshopCancellationRefunds.updatedAt))
        .limit(100),
      db
        .select()
        .from(workshopWithdrawals)
        .where(eq(workshopWithdrawals.familyId, familyId))
        .orderBy(desc(workshopWithdrawals.updatedAt))
        .limit(100),
    ])
    return [
      ...cancellations.map(({ refund }) => ({
        kind: 'cancellation' as const,
        orderId: refund.orderId,
        componentId: refund.componentId,
        cohortId: refund.cohortId,
        state: refund.state,
        ...totals(refund.lines),
        note: refund.note,
        updatedAt: refund.updatedAt.toISOString(),
      })),
      ...withdrawals.map((row) => ({
        kind: 'withdrawal' as const,
        orderId: row.orderId,
        componentId: row.componentId,
        cohortId: row.cohortId,
        state: row.state,
        ...totals(row.lines),
        note: row.note,
        updatedAt: row.updatedAt.toISOString(),
      })),
    ]
  }
}
