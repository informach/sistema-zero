import {
  type FamilyOwnedRenewalQuery,
  FamilyOwnedRenewalQuerySchema,
  type FamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import { isFamilyBaseDelivery } from '@sistemazero/core/family-commerce'
import { and, desc, eq, isNotNull, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import {
  familyOrders,
  familyRenewalRequests,
  fulfillmentOperations,
  orderCharges,
} from '../../db/schema'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import { familyBaseDeliveryPredicate } from './family-base-delivery.sql'
import { FamilyOrderInventoryUnavailableError } from './ports'
import { readOrderSnapshot } from './snapshot'

export const familyRenewalInventoryError = () =>
  new FamilyOrderInventoryUnavailableError('Contrato familiar indisponível para conferência.')
const inventoryError = familyRenewalInventoryError
export function sameRenewalRequestTarget(
  row: Pick<
    typeof familyRenewalRequests.$inferSelect,
    'familyId' | 'orderId' | 'chargeId' | 'subscriptionId'
  >,
  familyId: string,
  target: FamilyRenewalTarget,
) {
  return (
    row.familyId === familyId &&
    row.orderId === target.orderId &&
    row.chargeId === target.chargeId &&
    row.subscriptionId === target.subscriptionId
  )
}
export function readFamilyRenewalContract(
  order: typeof familyOrders.$inferSelect,
  charge: typeof orderCharges.$inferSelect,
) {
  const parsed = readOrderSnapshot(order)
  if (
    !parsed.ok ||
    order.snapshotInvalidAt ||
    charge.orderId !== order.id ||
    charge.kind !== 'subscription' ||
    !charge.subscriptionId
  )
    throw inventoryError()
  const bases = parsed.snapshot.components.filter(
    (component) =>
      charge.componentIds.includes(component.id) && isFamilyBaseDelivery(component.delivery),
  )
  const base = bases[0]
  if (
    bases.length !== 1 ||
    !base ||
    !base.autoRenew ||
    base.duration.kind !== 'billing_cycle' ||
    base.billingAgreementRef !== charge.agreementRef
  )
    throw inventoryError()
  return base
}

/** Uma página e um lote de períodos; a origem da autoridade limita o SQL antes do LIMIT. */
export async function readFamilyRenewalContracts(
  db: Database,
  scope: { kind: 'family'; familyId: string } | { kind: 'purchaser'; accountId: string },
  raw: FamilyOwnedRenewalQuery,
  account: CurrentFamilyAccountAuthority,
  assertScope: () => void,
) {
  const input = FamilyOwnedRenewalQuerySchema.parse({ cursor: raw.cursor, limit: raw.limit })
  account.assertAccount(scope.kind === 'purchaser' ? scope.accountId : account.accountId)
  assertScope()
  return account.read(db, async (tx, beforeSql) => {
    await beforeSql()
    const rows = await tx
      .select({
        order: familyOrders,
        charge: orderCharges,
        request: familyRenewalRequests,
        cursorCreatedAt: sql<string>`to_char(${familyOrders.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(familyOrders)
      .innerJoin(orderCharges, eq(orderCharges.orderId, familyOrders.id))
      .leftJoin(
        familyRenewalRequests,
        eq(familyRenewalRequests.subscriptionId, orderCharges.subscriptionId),
      )
      .where(
        and(
          scope.kind === 'family'
            ? eq(familyOrders.familyId, scope.familyId)
            : eq(familyOrders.accountId, scope.accountId),
          eq(orderCharges.kind, 'subscription'),
          isNotNull(orderCharges.subscriptionId),
          input.cursor
            ? sql`(${familyOrders.createdAt},${familyOrders.id},${orderCharges.id}) < (${input.cursor.createdAt}::timestamptz,${input.cursor.orderId}::uuid,${input.cursor.chargeId}::uuid)`
            : undefined,
          sql`exists(select 1 from jsonb_array_elements(${familyOrders.snapshot}->'components') as component(value)
              where ${orderCharges.componentIds} @> jsonb_build_array(component.value->>'id')
              and ${familyBaseDeliveryPredicate(sql`component.value->'delivery'`)})`,
        ),
      )
      .orderBy(desc(familyOrders.createdAt), desc(familyOrders.id), desc(orderCharges.id))
      .limit(input.limit + 1)
    const page = rows
      .slice(0, input.limit)
      .map((row) => ({ ...row, base: readFamilyRenewalContract(row.order, row.charge) }))
    await beforeSql()
    const periods = page.length
      ? await tx
          .select({
            orderId: fulfillmentOperations.orderId,
            componentId: fulfillmentOperations.componentId,
            end: sql<
              string | null
            >`max((${fulfillmentOperations.period}->>'endsAt')::timestamptz)::text`,
          })
          .from(fulfillmentOperations)
          .where(
            and(
              eq(fulfillmentOperations.state, 'completed'),
              or(
                ...page.map((row) =>
                  and(
                    eq(fulfillmentOperations.orderId, row.order.id),
                    eq(fulfillmentOperations.componentId, row.base.id),
                  ),
                ),
              ),
            ),
          )
          .groupBy(fulfillmentOperations.orderId, fulfillmentOperations.componentId)
      : []
    const ends = new Map(periods.map((row) => [`${row.orderId}:${row.componentId}`, row.end]))
    const items = page.map((row) => {
      if (
        !row.charge.subscriptionId ||
        (row.request &&
          !sameRenewalRequestTarget(row.request, row.order.familyId, {
            orderId: row.order.id,
            chargeId: row.charge.id,
            subscriptionId: row.charge.subscriptionId,
          }))
      )
        throw inventoryError()
      const end = ends.get(`${row.order.id}:${row.base.id}`)
      const paidUntil = end ? new Date(end).toISOString() : null
      return {
        familyId: row.order.familyId,
        target: {
          orderId: row.order.id,
          chargeId: row.charge.id,
          subscriptionId: row.charge.subscriptionId,
        },
        label: row.base.description,
        paidUntil,
        requestState: row.request?.state ?? null,
        pauseAvailable:
          row.base.duration.kind === 'billing_cycle' && row.base.duration.intervalMonths === 1,
      }
    })
    const last = page.at(-1)
    assertScope()
    return {
      items,
      nextCursor:
        rows.length > input.limit && last
          ? {
              createdAt: last.cursorCreatedAt,
              orderId: last.order.id,
              chargeId: last.charge.id,
            }
          : null,
    }
  })
}
