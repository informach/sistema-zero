import { and, desc, eq, isNotNull, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { familyOrders, fulfillmentOperations, orderCharges, orderCycles } from '../../db/schema'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import { readOrderSnapshot } from './snapshot'

/**
 * A mensalidade da base vigente, como o funil a conhece, para a criança extra depois de assinar
 * (Mesa da família, lote 6). `none`: a base não é cobrada por assinatura (12 meses, ou o mês pago
 * pelo crédito do curso): a extra termina com o período e nada mais é conferido. `ambiguous`: mais
 * de uma base mensal entregue com a mesma licença, ou a base sem a cobrança da assinatura: a extra
 * não teria em que mensalidade entrar. `monthly`: o estado da cobrança da assinatura, até quando o
 * último ciclo conferido pagou (`paidThrough`, o dia da próxima cobrança) e se há um ciclo pago
 * ainda sem o período conferido.
 */
export type ExtraBaseBilling =
  | Readonly<{ kind: 'none' }>
  | Readonly<{ kind: 'ambiguous' }>
  | Readonly<{
      kind: 'monthly'
      chargeState: (typeof orderCharges.$inferSelect)['state']
      paidThrough: string | null
      awaitingPeriod: boolean
    }>

export interface ExtraBaseBillingReader {
  billing(
    familyId: string,
    licenseId: string,
    account: CurrentFamilyAccountAuthority,
  ): Promise<ExtraBaseBilling>
}

export function createExtraBaseBillingStore(db: Database): ExtraBaseBillingReader {
  return {
    billing(familyId, licenseId, account) {
      return account.read(db, async (tx, beforeSql) => {
        // A mesma régua do `monthlyBase` da fila das extras: a entrega concluída da geração 1
        // cuja fonte é a licença da base, num pedido desta família.
        const candidates = await tx
          .select({
            orderId: fulfillmentOperations.orderId,
            componentId: fulfillmentOperations.componentId,
            order: familyOrders,
          })
          .from(fulfillmentOperations)
          .innerJoin(familyOrders, eq(familyOrders.id, fulfillmentOperations.orderId))
          .where(
            and(
              eq(familyOrders.familyId, familyId),
              eq(fulfillmentOperations.generation, 1),
              eq(fulfillmentOperations.state, 'completed'),
              sql`${fulfillmentOperations.receipt}->'source'->>'id' = ${licenseId}`,
            ),
          )
          .limit(5)
        const monthly = candidates.filter((row) => {
          const read = readOrderSnapshot(row.order)
          const component = read.ok
            ? read.snapshot.components.find((item) => item.id === row.componentId)
            : null
          return (
            component?.duration.kind === 'billing_cycle' && component.duration.intervalMonths === 1
          )
        })
        if (monthly.length === 0) return { kind: 'none' as const }
        const [base] = monthly
        if (monthly.length !== 1 || !base) return { kind: 'ambiguous' as const }
        await beforeSql()
        const [charge] = await tx
          .select({ id: orderCharges.id, state: orderCharges.state })
          .from(orderCharges)
          .where(
            and(
              eq(orderCharges.orderId, base.orderId),
              eq(orderCharges.kind, 'subscription'),
              isNotNull(orderCharges.subscriptionId),
              sql`${orderCharges.componentIds} @> ${JSON.stringify([base.componentId])}::jsonb`,
            ),
          )
          .orderBy(desc(orderCharges.createdAt))
          .limit(1)
        if (!charge) return { kind: 'ambiguous' as const }
        await beforeSql()
        const [cycles] = await tx
          .select({
            paidThrough: sql<
              string | null
            >`max((${orderCycles.period}->>'endsAt')::timestamptz) filter (where ${orderCycles.state} = 'verified')`,
            awaiting: sql<number>`count(*) filter (where ${orderCycles.state} = 'awaiting_period')`,
          })
          .from(orderCycles)
          .where(eq(orderCycles.chargeId, charge.id))
        const paidThrough = cycles?.paidThrough ? new Date(cycles.paidThrough) : null
        return {
          kind: 'monthly' as const,
          chargeState: charge.state,
          paidThrough:
            paidThrough && Number.isFinite(paidThrough.getTime())
              ? paidThrough.toISOString()
              : null,
          awaitingPeriod: Number(cycles?.awaiting ?? 0) > 0,
        }
      })
    },
  }
}
