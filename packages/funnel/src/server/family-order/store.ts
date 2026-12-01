import type {
  ComponentFulfillmentReceipt,
  FamilyOrderState,
  FulfillmentOperationState,
} from '@sistemazero/core/commerce/family-order'
import type { PurchasedOfferSnapshotV2 } from '@sistemazero/core/family-commerce'
import { and, asc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import {
  componentAcceptances,
  familyOrders,
  fulfillmentOperations,
  orderCharges,
  orderFundings,
  purchasedComponents,
} from '../../db/schema'
import { FamilyOrderConflictError } from './ports'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export type OrderRow = typeof familyOrders.$inferSelect
export type ComponentRow = typeof purchasedComponents.$inferSelect
export type ChargeRow = typeof orderCharges.$inferSelect
export type FundingRow = typeof orderFundings.$inferSelect
export type OperationRow = typeof fulfillmentOperations.$inferSelect

export type NewFamilyOrder = Readonly<{
  order: Readonly<{
    id: string
    accountId: string
    familyId: string
    idempotencyKey: string
    requestHash: string
    snapshot: PurchasedOfferSnapshotV2
    snapshotSha256: string
    quoteId: string
    creditApplicationId: string | null
  }>
  components: readonly Omit<ComponentRow, 'fundingState' | 'fundedAt' | 'deliveryState'>[]
  acceptances: readonly Omit<typeof componentAcceptances.$inferInsert, never>[]
  charges: readonly Omit<
    ChargeRow,
    'paymentId' | 'subscriptionId' | 'state' | 'createdAt' | 'updatedAt'
  >[]
  fundings: readonly Omit<FundingRow, 'state' | 'confirmedAt' | 'paymentId'>[]
}>

export type OrderDetail = Readonly<{
  order: OrderRow
  components: ComponentRow[]
  charges: ChargeRow[]
  fundings: FundingRow[]
  operations: OperationRow[]
}>

async function lockKey(tx: Tx, key: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`)
}

/** Persistência do pedido familiar (P1-05). O snapshot é gravado uma vez; nada o atualiza. */
export function createFamilyOrderStore(db: Database) {
  async function recompute(tx: Tx, orderId: string, now: Date) {
    const components = await tx
      .select()
      .from(purchasedComponents)
      .where(eq(purchasedComponents.orderId, orderId))
    const [order] = await tx.select().from(familyOrders).where(eq(familyOrders.id, orderId))
    if (!order || order.state === 'canceled' || order.state === 'expired') return
    let state: FamilyOrderState
    if (components.some((item) => item.deliveryState === 'needs_review')) state = 'needs_review'
    else if (components.every((item) => item.fundingState === 'funded'))
      state = components.every((item) => item.deliveryState === 'completed')
        ? 'fulfilled'
        : 'paid_pending_fulfillment'
    else if (components.some((item) => item.fundingState === 'funded'))
      state = 'paid_pending_fulfillment'
    else state = 'awaiting_payment'
    if (state !== order.state)
      await tx
        .update(familyOrders)
        .set({ state, updatedAt: now })
        .where(eq(familyOrders.id, orderId))
  }

  return {
    async findByIdempotency(accountId: string, idempotencyKey: string) {
      const [row] = await db
        .select()
        .from(familyOrders)
        .where(
          and(
            eq(familyOrders.accountId, accountId),
            eq(familyOrders.idempotencyKey, idempotencyKey),
          ),
        )
      return row ?? null
    },

    /**
     * Cria o pedido sob a trava da família: uma família não tem dois pedidos aguardando pagamento
     * ao mesmo tempo (compras paralelas incompatíveis serializadas antes de cobrar).
     */
    async create(input: NewFamilyOrder, now: Date): Promise<OrderRow> {
      return db.transaction(async (tx) => {
        await lockKey(tx, `family-order:${input.order.familyId}`)
        const [same] = await tx
          .select()
          .from(familyOrders)
          .where(
            and(
              eq(familyOrders.accountId, input.order.accountId),
              eq(familyOrders.idempotencyKey, input.order.idempotencyKey),
            ),
          )
        if (same) {
          if (same.requestHash !== input.order.requestHash)
            throw new FamilyOrderConflictError('Esta chave já foi usada com outro pedido.')
          return same
        }
        const [open] = await tx
          .select({ id: familyOrders.id })
          .from(familyOrders)
          .where(
            and(
              eq(familyOrders.familyId, input.order.familyId),
              eq(familyOrders.state, 'awaiting_payment'),
            ),
          )
          .limit(1)
        if (open)
          throw new FamilyOrderConflictError(
            'A família já tem um pedido aguardando pagamento; conclua ou cancele antes.',
          )
        const snapshot = input.order.snapshot
        const [row] = await tx
          .insert(familyOrders)
          .values({
            ...input.order,
            state: 'awaiting_payment',
            saleTotalCents: snapshot.saleTotalCents,
            appliedCreditCents: snapshot.appliedCreditCents,
            newMoneyCents: snapshot.newMoneyChargedCents,
            creditState: snapshot.appliedCreditCents > 0 ? 'reserved' : 'none',
            createdAt: now,
            updatedAt: now,
          })
          .returning()
        if (!row) throw new FamilyOrderConflictError('Pedido não gravado.')
        await tx.insert(purchasedComponents).values(
          input.components.map((item) => ({
            ...item,
            fundingState: 'pending' as const,
            fundedAt: null,
            deliveryState: 'pending' as const,
          })),
        )
        await tx.insert(componentAcceptances).values([...input.acceptances])
        if (input.charges.length)
          await tx.insert(orderCharges).values(
            input.charges.map((charge) => ({
              ...charge,
              paymentId: null,
              subscriptionId: null,
              state: 'pending' as const,
              createdAt: now,
              updatedAt: now,
            })),
          )
        await tx.insert(orderFundings).values(
          input.fundings.map((funding) => ({
            ...funding,
            paymentId: null,
            state: 'pending' as const,
            confirmedAt: null,
          })),
        )
        return row
      })
    },

    async detail(orderId: string): Promise<OrderDetail | null> {
      const [order] = await db.select().from(familyOrders).where(eq(familyOrders.id, orderId))
      if (!order) return null
      const [components, charges, fundings, operations] = await Promise.all([
        db
          .select()
          .from(purchasedComponents)
          .where(eq(purchasedComponents.orderId, orderId))
          .orderBy(asc(purchasedComponents.position)),
        db.select().from(orderCharges).where(eq(orderCharges.orderId, orderId)),
        db.select().from(orderFundings).where(eq(orderFundings.orderId, orderId)),
        db
          .select()
          .from(fulfillmentOperations)
          .where(eq(fulfillmentOperations.orderId, orderId))
          .orderBy(asc(fulfillmentOperations.createdAt)),
      ])
      return { order, components, charges, fundings, operations }
    },

    async recordCharge(
      chargeId: string,
      result: Readonly<{ paymentId: string; subscriptionId: string | null }> | 'failed',
      now: Date,
    ) {
      await db
        .update(orderCharges)
        .set(
          result === 'failed'
            ? { state: 'failed', updatedAt: now }
            : {
                state: 'dispatched',
                paymentId: result.paymentId,
                subscriptionId: result.subscriptionId,
                updatedAt: now,
              },
        )
        .where(and(eq(orderCharges.id, chargeId), eq(orderCharges.state, 'pending')))
    },

    async chargeForPayment(paymentId: string, subscriptionId: string | null) {
      const [byPayment] = await db
        .select()
        .from(orderCharges)
        .where(eq(orderCharges.paymentId, paymentId))
      if (byPayment) return byPayment
      if (!subscriptionId) return null
      const [bySubscription] = await db
        .select()
        .from(orderCharges)
        .where(eq(orderCharges.subscriptionId, subscriptionId))
      return bySubscription ?? null
    },

    /** Confirma o financiamento por pagamento; idempotente (webhook repetido ou fora de ordem). */
    async confirmCharge(chargeId: string, paymentId: string, paidAt: Date, now: Date) {
      return db.transaction(async (tx) => {
        const [charge] = await tx
          .select()
          .from(orderCharges)
          .where(eq(orderCharges.id, chargeId))
          .for('update')
        if (!charge) return null
        await lockKey(tx, `family-order-state:${charge.orderId}`)
        if (charge.state !== 'paid')
          await tx
            .update(orderCharges)
            .set({ state: 'paid', paymentId: charge.paymentId ?? paymentId, updatedAt: now })
            .where(eq(orderCharges.id, chargeId))
        await tx
          .update(orderFundings)
          .set({
            state: 'confirmed',
            confirmedAt: paidAt,
            paymentId: charge.paymentId ?? paymentId,
          })
          .where(and(eq(orderFundings.chargeId, chargeId), eq(orderFundings.state, 'pending')))
        return charge.orderId
      })
    },

    async setCredit(orderId: string, state: 'applied' | 'released', confirmedAt: Date, now: Date) {
      await db.transaction(async (tx) => {
        await lockKey(tx, `family-order-state:${orderId}`)
        await tx
          .update(familyOrders)
          .set({ creditState: state, updatedAt: now })
          .where(eq(familyOrders.id, orderId))
        if (state === 'applied')
          await tx
            .update(orderFundings)
            .set({ state: 'confirmed', confirmedAt })
            .where(
              and(
                eq(orderFundings.orderId, orderId),
                eq(orderFundings.sourceKind, 'credit'),
                eq(orderFundings.state, 'pending'),
              ),
            )
      })
    },

    /** Componentes com todo o financiamento confirmado passam a financiados (uma vez). */
    async fundComplete(orderId: string, now: Date) {
      return db.transaction(async (tx) => {
        await lockKey(tx, `family-order-state:${orderId}`)
        const fundings = await tx
          .select()
          .from(orderFundings)
          .where(eq(orderFundings.orderId, orderId))
        const components = await tx
          .select()
          .from(purchasedComponents)
          .where(
            and(
              eq(purchasedComponents.orderId, orderId),
              eq(purchasedComponents.fundingState, 'pending'),
            ),
          )
        const funded: { componentId: string; fundedAt: Date }[] = []
        for (const component of components) {
          const own = fundings.filter((item) => item.componentId === component.componentId)
          const confirmed = own.filter((item) => item.state === 'confirmed')
          const total = confirmed.reduce((sum, item) => sum + item.amountCents, 0)
          if (own.length === 0 || confirmed.length !== own.length || total !== component.netCents)
            continue
          const fundedAt = new Date(
            Math.max(...confirmed.map((item) => item.confirmedAt?.getTime() ?? now.getTime())),
          )
          await tx
            .update(purchasedComponents)
            .set({ fundingState: 'funded', fundedAt })
            .where(
              and(
                eq(purchasedComponents.orderId, orderId),
                eq(purchasedComponents.componentId, component.componentId),
              ),
            )
          funded.push({ componentId: component.componentId, fundedAt })
        }
        await recompute(tx, orderId, now)
        return funded
      })
    },

    async ensureOperation(
      input: Readonly<{
        id: string
        orderId: string
        componentId: string
        generation: number
        fundedAt: Date
        period: { startsAt: string; endsAt: string | null } | null
      }>,
      now: Date,
    ) {
      await db
        .insert(fulfillmentOperations)
        .values({ ...input, state: 'pending', createdAt: now, updatedAt: now })
        .onConflictDoNothing()
      const [row] = await db
        .select()
        .from(fulfillmentOperations)
        .where(
          and(
            eq(fulfillmentOperations.orderId, input.orderId),
            eq(fulfillmentOperations.componentId, input.componentId),
            eq(fulfillmentOperations.generation, input.generation),
          ),
        )
      return row ?? null
    },

    async operationsOf(orderId: string, componentId: string) {
      return db
        .select()
        .from(fulfillmentOperations)
        .where(
          and(
            eq(fulfillmentOperations.orderId, orderId),
            eq(fulfillmentOperations.componentId, componentId),
          ),
        )
        .orderBy(asc(fulfillmentOperations.generation))
    },

    /** Reivindica operações pendentes (várias réplicas: `SKIP LOCKED` + lease). */
    async claimOperations(now: Date, limit: number, leaseMs: number): Promise<OperationRow[]> {
      return db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(fulfillmentOperations)
          .where(
            and(
              inArray(fulfillmentOperations.state, ['pending', 'running']),
              or(
                isNull(fulfillmentOperations.leaseUntil),
                lt(fulfillmentOperations.leaseUntil, now),
              ),
            ),
          )
          .orderBy(asc(fulfillmentOperations.createdAt))
          .limit(limit)
          .for('update', { skipLocked: true })
        if (!rows.length) return []
        await tx
          .update(fulfillmentOperations)
          .set({
            state: 'running',
            leaseUntil: new Date(now.getTime() + leaseMs),
            attempts: sql`${fulfillmentOperations.attempts} + 1`,
            updatedAt: now,
          })
          .where(
            inArray(
              fulfillmentOperations.id,
              rows.map((row) => row.id),
            ),
          )
        return rows
      })
    },

    async finishOperation(
      operation: OperationRow,
      outcome:
        | Readonly<{ receipt: ComponentFulfillmentReceipt }>
        | Readonly<{ retryAt: Date; error: string }>,
      now: Date,
    ) {
      await db.transaction(async (tx) => {
        await lockKey(tx, `family-order-state:${operation.orderId}`)
        if ('receipt' in outcome) {
          const state: FulfillmentOperationState = outcome.receipt.status
          await tx
            .update(fulfillmentOperations)
            .set({
              state,
              receipt: outcome.receipt,
              leaseUntil: null,
              lastError: null,
              updatedAt: now,
            })
            .where(eq(fulfillmentOperations.id, operation.id))
          await tx
            .update(purchasedComponents)
            .set({ deliveryState: state })
            .where(
              and(
                eq(purchasedComponents.orderId, operation.orderId),
                eq(purchasedComponents.componentId, operation.componentId),
              ),
            )
        } else
          await tx
            .update(fulfillmentOperations)
            .set({
              state: 'pending',
              leaseUntil: outcome.retryAt,
              lastError: outcome.error.slice(0, 500),
              updatedAt: now,
            })
            .where(eq(fulfillmentOperations.id, operation.id))
        await recompute(tx, operation.orderId, now)
      })
    },

    async markReview(orderId: string, reason: string, now: Date) {
      await db
        .update(familyOrders)
        .set({ state: 'needs_review', reviewReason: reason.slice(0, 500), updatedAt: now })
        .where(eq(familyOrders.id, orderId))
    },

    /** Pagos sem entrega concluída há mais tempo que o limite (visível para a operação). */
    async attention(cutoff: Date, limit = 100) {
      return db
        .select()
        .from(familyOrders)
        .where(
          and(
            inArray(familyOrders.state, ['paid_pending_fulfillment', 'needs_review']),
            lt(familyOrders.updatedAt, cutoff),
          ),
        )
        .orderBy(asc(familyOrders.updatedAt))
        .limit(limit)
    },
  }
}
export type FamilyOrderStore = ReturnType<typeof createFamilyOrderStore>
