import { randomUUID } from 'node:crypto'
import type {
  FamilyRecurringRiderView,
  FamilyRiderReviewItem,
} from '@sistemazero/core/commerce/family-order'
import {
  FamilyRiderReviewEndRequestSchema,
  FamilyRiderReviewRetryRequestSchema,
  RecurringAmountCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  isFamilyBaseDelivery,
  type PurchasedOfferSnapshotV2,
} from '@sistemazero/core/family-commerce'
import { and, asc, desc, eq, inArray, isNotNull, isNull, lte, ne, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../db/client'
import {
  familyOrders,
  fulfillmentOperations,
  orderCharges,
  orderCycles,
  recurringRiders,
  riderReviewAcceptances,
} from '../../db/schema'
import type { CurrentFamilyOperationsAuthority } from './family-operations-authority'
import type { RiderPlan } from './plan'
import {
  FamilyOrderConflictError,
  FamilyOrderInventoryUnavailableError,
  OrderDependencyUnavailableError,
} from './ports'
import type { CurrentRiderFamilyAuthority } from './recurring-rider-authority'
import {
  type PendingRiderChange,
  type PreparedRiderChange,
  type RecurringRiderStore,
  RIDER_ABANDONED_RETRY_MS,
  RIDER_BUSY_RETRY_MS,
  RIDER_UNAVAILABLE_RETRY_MS,
  recurringItemName,
  recurringRiderKey,
  riderRetryDelay,
} from './recurring-riders'
import { readOrderSnapshot } from './snapshot'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Reader = Pick<Database, 'select' | 'execute'>
type RiderRow = typeof recurringRiders.$inferSelect
type OperationRow = typeof fulfillmentOperations.$inferSelect

const MISSED_RENEWAL_NOTE =
  'A mensalidade da base renovou antes de a criança extra entrar nela; a extra termina no fim do período pago.'
const BASE_INACTIVE_NOTE = 'A assinatura da base não está mais ativa.'

async function lockKey(tx: Tx, key: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`)
}

/** Criança extra numa base VIGENTE (pai `existing_family_license`, duração coterminal). */
function cotermExtra(component: PurchasedOfferSnapshotV2['components'][number]) {
  return (
    component.delivery.kind === 'family_profile_extension' &&
    component.delivery.parent.kind === 'existing_family_license' &&
    component.duration.kind === 'co_termed'
  )
}

/** Extra mensal comprada junto à base: já integra a cobrança aceita, sem RPC de entrada. */
function initialMonthlyExtra(component: PurchasedOfferSnapshotV2['components'][number]) {
  return (
    component.delivery.kind === 'family_profile_extension' &&
    component.delivery.parent.kind === 'purchase_component' &&
    component.duration.kind === 'billing_cycle' &&
    component.duration.intervalMonths === 1
  )
}

/** Fim do período já entregue de um componente (a maior vigência das gerações concluídas). */
function coveredUntil(
  operations: readonly Pick<OperationRow, 'componentId' | 'state' | 'period'>[],
  componentId: string,
): number {
  return Math.max(
    0,
    ...operations
      .filter((item) => item.componentId === componentId && item.state === 'completed')
      .map((item) => (item.period?.endsAt ? Date.parse(item.period.endsAt) : 0)),
  )
}

/**
 * Sob a trava do pedido (`settle`): a extra mensal inicial já entra ativa pela cobrança e ciclo
 * entregues do mesmo pedido. A coterminal de outro pedido entra pela fila, depois de localizar
 * a base mensal pela fonte entregue (`licenseId`). Base anual/mês de crédito/sem assinatura
 * paga não cria linha de renovação: a extra conserva somente seu período pago.
 */
export async function ensureRecurringRiders(
  tx: Tx,
  input: Readonly<{
    order: Readonly<{ id: string; familyId: string }>
    snapshot: PurchasedOfferSnapshotV2
    operations: readonly OperationRow[]
    now: Date
  }>,
): Promise<void> {
  const extras = input.snapshot.components.filter(
    (component) =>
      (cotermExtra(component) || initialMonthlyExtra(component)) &&
      input.operations.some(
        (item) =>
          item.componentId === component.id && item.generation === 1 && item.state === 'completed',
      ),
  )
  if (!extras.length) return
  const known = await tx
    .select({ componentId: recurringRiders.componentId })
    .from(recurringRiders)
    .where(eq(recurringRiders.orderId, input.order.id))
  for (const extra of extras) {
    if (known.some((row) => row.componentId === extra.id)) continue
    if (initialMonthlyExtra(extra)) {
      if (
        extra.delivery.kind !== 'family_profile_extension' ||
        extra.delivery.parent.kind !== 'purchase_component'
      )
        continue
      const baseId = extra.delivery.parent.componentId
      const base = input.snapshot.components.find((item) => item.id === baseId)
      const delivered = input.operations.find(
        (item) =>
          item.componentId === extra.id && item.generation === 1 && item.state === 'completed',
      )
      if (
        !base ||
        !isFamilyBaseDelivery(base.delivery) ||
        base.duration.kind !== 'billing_cycle' ||
        base.duration.intervalMonths !== 1 ||
        !delivered?.cyclePaymentId ||
        !input.operations.some(
          (item) =>
            item.componentId === baseId &&
            item.generation === 1 &&
            item.state === 'completed' &&
            item.cyclePaymentId === delivered.cyclePaymentId,
        )
      )
        continue
      const [charge] = await tx
        .select()
        .from(orderCharges)
        .where(
          and(
            eq(orderCharges.orderId, input.order.id),
            eq(orderCharges.kind, 'subscription'),
            eq(orderCharges.state, 'paid'),
            isNotNull(orderCharges.subscriptionId),
            sql`${orderCharges.componentIds} @> ${JSON.stringify([baseId, extra.id])}::jsonb`,
          ),
        )
      if (!charge) continue
      const [cycle] = await tx
        .select()
        .from(orderCycles)
        .where(
          and(
            eq(orderCycles.chargeId, charge.id),
            eq(orderCycles.paymentId, delivered.cyclePaymentId),
            eq(orderCycles.state, 'verified'),
          ),
        )
      if (
        !delivered.period ||
        !cycle?.period ||
        cycle.period.startsAt !== delivered.period.startsAt ||
        cycle.period.endsAt !== delivered.period.endsAt
      )
        continue
      await tx
        .insert(recurringRiders)
        .values({
          orderId: input.order.id,
          componentId: extra.id,
          familyId: input.order.familyId,
          baseOrderId: input.order.id,
          baseComponentId: baseId,
          baseChargeId: charge.id,
          monthlyCents: extra.grossCents,
          state: 'active',
          joinedAt: cycle.paidAt,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .onConflictDoNothing()
      continue
    }
    if (
      extra.delivery.kind !== 'family_profile_extension' ||
      extra.delivery.parent.kind !== 'existing_family_license'
    )
      continue
    const base = await monthlyBase(tx, input.order, extra.delivery.parent.licenseId)
    if (!base) continue
    await tx
      .insert(recurringRiders)
      .values({
        orderId: input.order.id,
        componentId: extra.id,
        familyId: input.order.familyId,
        baseOrderId: base.orderId,
        baseComponentId: base.componentId,
        baseChargeId: base.chargeId,
        monthlyCents: extra.grossCents,
        state: 'joining',
        createdAt: input.now,
        updatedAt: input.now,
      })
      .onConflictDoNothing()
  }
}

async function monthlyBase(
  tx: Tx,
  order: Readonly<{ id: string; familyId: string }>,
  licenseId: string,
): Promise<{ orderId: string; componentId: string; chargeId: string } | null> {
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
        eq(familyOrders.familyId, order.familyId),
        ne(familyOrders.id, order.id),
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
    return component?.duration.kind === 'billing_cycle' && component.duration.intervalMonths === 1
  })
  if (monthly.length !== 1) return null
  const [base] = monthly
  if (!base) return null
  const [charge] = await tx
    .select({ id: orderCharges.id })
    .from(orderCharges)
    .where(
      and(
        eq(orderCharges.orderId, base.orderId),
        eq(orderCharges.kind, 'subscription'),
        eq(orderCharges.state, 'paid'),
        isNotNull(orderCharges.subscriptionId),
        sql`${orderCharges.componentIds} @> ${JSON.stringify([base.componentId])}::jsonb`,
      ),
    )
    .limit(1)
  return charge
    ? { orderId: base.orderId, componentId: base.componentId, chargeId: charge.id }
    : null
}

/** O que o plano de entrega precisa das extras deste pedido que já entraram na mensalidade. */
export async function recurringRiderPlans(reader: Reader, orderId: string): Promise<RiderPlan[]> {
  const riders = await reader
    .select()
    .from(recurringRiders)
    .where(
      and(
        eq(recurringRiders.orderId, orderId),
        isNotNull(recurringRiders.joinedAt),
        // Em conferência, nenhuma geração nova: a equipe decide com a cobrança na mão.
        inArray(recurringRiders.state, ['active', 'leaving', 'ended']),
      ),
    )
  const plans: RiderPlan[] = []
  for (const rider of riders) {
    if (!rider.joinedAt) continue
    const cycles = await reader
      .select()
      .from(orderCycles)
      .where(and(eq(orderCycles.chargeId, rider.baseChargeId), eq(orderCycles.state, 'verified')))
    const base = await reader
      .select({
        cyclePaymentId: fulfillmentOperations.cyclePaymentId,
        state: fulfillmentOperations.state,
      })
      .from(fulfillmentOperations)
      .where(
        and(
          eq(fulfillmentOperations.orderId, rider.baseOrderId),
          eq(fulfillmentOperations.componentId, rider.baseComponentId),
          isNotNull(fulfillmentOperations.cyclePaymentId),
        ),
      )
    plans.push({
      componentId: rider.componentId,
      joinedAt: rider.joinedAt,
      leftAt: rider.leftAt,
      cycles: cycles.flatMap((cycle) =>
        cycle.period
          ? [
              {
                paymentId: cycle.paymentId,
                paidAt: cycle.paidAt,
                period: cycle.period,
                baseDelivered: base.some(
                  (item) => item.cyclePaymentId === cycle.paymentId && item.state === 'completed',
                ),
              },
            ]
          : [],
      ),
    })
  }
  return plans
}

/** Pedidos de extras que acompanham esta base: o `settle` da base os deriva de novo. */
export async function recurringRiderDependents(
  reader: Pick<Database, 'selectDistinct'>,
  baseOrderId: string,
): Promise<string[]> {
  const rows = await reader
    .selectDistinct({ orderId: recurringRiders.orderId })
    .from(recurringRiders)
    .where(
      and(
        eq(recurringRiders.baseOrderId, baseOrderId),
        ne(recurringRiders.orderId, baseOrderId),
        isNotNull(recurringRiders.joinedAt),
      ),
    )
    .orderBy(asc(recurringRiders.orderId))
  return rows.map((row) => row.orderId)
}

/** Assinatura da base encerrada: nenhuma extra dela renova nem muda o valor. */
export async function endRidersOfCharge(tx: Tx, chargeId: string, now: Date): Promise<number> {
  const ended = await tx
    .update(recurringRiders)
    .set({
      state: 'ended',
      leftAt: now,
      pendingChange: null,
      leaseUntil: null,
      retryAt: null,
      note: BASE_INACTIVE_NOTE,
      updatedAt: now,
    })
    .where(
      and(
        eq(recurringRiders.baseChargeId, chargeId),
        // Em conferência também: sem a assinatura da base não há mensalidade a conferir.
        inArray(recurringRiders.state, ['joining', 'active', 'leaving', 'review']),
      ),
    )
    .returning({ orderId: recurringRiders.orderId })
  return ended.length
}

/**
 * Versão da base no ciclo que a geração da extra entrega: a do recibo da entrega da base daquele
 * mesmo ciclo. `null` sem extra registrada ou sem a entrega da base concluída.
 */
export async function riderBaseVersion(
  reader: Pick<Database, 'select'>,
  operation: Pick<OperationRow, 'orderId' | 'componentId' | 'cyclePaymentId'>,
): Promise<number | null> {
  if (!operation.cyclePaymentId) return null
  const [rider] = await reader
    .select()
    .from(recurringRiders)
    .where(
      and(
        eq(recurringRiders.orderId, operation.orderId),
        eq(recurringRiders.componentId, operation.componentId),
      ),
    )
  if (!rider) return null
  const [base] = await reader
    .select({ receipt: fulfillmentOperations.receipt })
    .from(fulfillmentOperations)
    .where(
      and(
        eq(fulfillmentOperations.orderId, rider.baseOrderId),
        eq(fulfillmentOperations.componentId, rider.baseComponentId),
        eq(fulfillmentOperations.cyclePaymentId, operation.cyclePaymentId),
        eq(fulfillmentOperations.state, 'completed'),
      ),
    )
  return base?.receipt?.status === 'completed' ? base.receipt.source.version : null
}

/**
 * Primeira intenção: base qualificada + extras já incluídas e, na saída, esta.
 * A conferência manual reutiliza o comando persistido, sem refazer esta soma.
 */
function riderChange(
  rider: RiderRow,
  direction: 'join' | 'leave',
  baseCents: number,
  others: readonly RiderRow[],
): PendingRiderChange {
  const inside = others.filter((item) => item.state === 'active' || item.state === 'leaving')
  const previousCents =
    baseCents +
    inside.reduce((sum, item) => sum + item.monthlyCents, 0) +
    (direction === 'leave' ? rider.monthlyCents : 0)
  return {
    key: recurringRiderKey(rider.orderId, rider.componentId, direction, rider.changeSeq),
    direction,
    amountCents:
      direction === 'join'
        ? previousCents + rider.monthlyCents
        : previousCents - rider.monthlyCents,
    previousCents,
    itemName: recurringItemName(inside.length + (direction === 'join' ? 1 : 0)),
  }
}

/** Em conferência, o sentido da mudança que estava sendo pedida: quem já entrou estava saindo. */
function reviewDirection(rider: Pick<RiderRow, 'joinedAt'>): 'join' | 'leave' {
  return rider.joinedAt ? 'leave' : 'join'
}
const PendingChangeSchema = RecurringAmountCommandSchema.extend({
  direction: z.enum(['join', 'leave']),
  previousCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
})
function originalChange(rider: RiderRow): PendingRiderChange | null {
  if (rider.pendingChange === null) return null
  const parsed = PendingChangeSchema.safeParse(rider.pendingChange)
  if (
    !parsed.success ||
    parsed.data.itemName !== rider.pendingChange.itemName ||
    parsed.data.key !==
      recurringRiderKey(rider.orderId, rider.componentId, parsed.data.direction, rider.changeSeq) ||
    parsed.data.amountCents !==
      parsed.data.previousCents +
        (parsed.data.direction === 'join' ? rider.monthlyCents : -rider.monthlyCents)
  )
    throw new FamilyOrderInventoryUnavailableError(
      'O comando original da mensalidade precisa de conferência.',
    )
  return parsed.data
}

/** A extra continua em conferência e a chave é a da tela; devolve o sentido da mudança. */
function assertReviewKey(rider: RiderRow, key: string): 'join' | 'leave' {
  if (rider.state !== 'review')
    throw new FamilyOrderConflictError('Esta criança extra não está mais em conferência.')
  const direction = reviewDirection(rider)
  if (recurringRiderKey(rider.orderId, rider.componentId, direction, rider.changeSeq) !== key)
    throw new FamilyOrderConflictError(
      'A conferência desta criança extra mudou desde que a lista foi aberta. Atualize a lista.',
    )
  return direction
}

async function siblingsOf(tx: Tx, rider: RiderRow): Promise<RiderRow[]> {
  const rows = await tx
    .select()
    .from(recurringRiders)
    .where(eq(recurringRiders.baseChargeId, rider.baseChargeId))
  return rows.filter(
    (item) => item.orderId !== rider.orderId || item.componentId !== rider.componentId,
  )
}

function view(row: RiderRow, covered: number): FamilyRecurringRiderView {
  return {
    orderId: row.orderId,
    componentId: row.componentId,
    state: row.state,
    monthlyCents: row.monthlyCents,
    coveredUntil: covered > 0 ? new Date(covered).toISOString() : null,
    joinedAt: row.joinedAt?.toISOString() ?? null,
    leftAt: row.leftAt?.toISOString() ?? null,
    leaveRequestedAt: row.leaveRequestedAt?.toISOString() ?? null,
  }
}

export function createRecurringRiderStore(db: Database): RecurringRiderStore {
  async function authorized<T>(
    authority: CurrentRiderFamilyAuthority,
    familyId: string,
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
  ): Promise<T> {
    authority.assertFor(familyId)
    try {
      const result = await db.transaction(async (tx) => {
        const beforeSql = async () => {
          authority.assertFor(familyId)
          const timeout = `${authority.remainingMs()}ms`
          await tx.execute(
            sql`select set_config('statement_timeout', ${timeout}, true), set_config('lock_timeout', ${timeout}, true)`,
          )
          authority.assertFor(familyId)
        }
        const result = await work(tx, beforeSql)
        await beforeSql()
        // Run deferred checks while the original statement budget and rollback still apply.
        await tx.execute(sql`set constraints all immediate`)
        await beforeSql()
        return result
      })
      authority.assertFor(familyId)
      return result
    } catch (error) {
      authority.assertFor(familyId)
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error.code === '57014' || error.code === '55P03')
      )
        throw new OrderDependencyUnavailableError(
          'P1-02',
          'A conferência familiar excedeu a janela original.',
        )
      throw error
    }
  }

  async function coverage(reader: Pick<Database, 'select'>, rows: readonly RiderRow[]) {
    const orderIds = [...new Set(rows.map((row) => row.orderId))]
    if (!orderIds.length) return []
    return reader
      .select({
        orderId: fulfillmentOperations.orderId,
        componentId: fulfillmentOperations.componentId,
        state: fulfillmentOperations.state,
        period: fulfillmentOperations.period,
      })
      .from(fulfillmentOperations)
      .where(inArray(fulfillmentOperations.orderId, orderIds))
  }

  /** Trava da família (a mesma de todo pedido dela) e a linha da extra. */
  async function locked<T>(
    orderId: string,
    componentId: string,
    effect: (tx: Tx, rider: RiderRow) => Promise<T>,
  ): Promise<T | null> {
    return db.transaction((tx) => underRiderLock(tx, orderId, componentId, async () => {}, effect))
  }

  async function underRiderLock<T>(
    tx: Tx,
    orderId: string,
    componentId: string,
    beforeSql: () => Promise<void>,
    effect: (tx: Tx, rider: RiderRow) => Promise<T>,
  ): Promise<T | null> {
    await beforeSql()
    const [owner] = await tx
      .select({ familyId: recurringRiders.familyId })
      .from(recurringRiders)
      .where(
        and(eq(recurringRiders.orderId, orderId), eq(recurringRiders.componentId, componentId)),
      )
    if (!owner) return null
    await beforeSql()
    await lockKey(tx, `family-order:${owner.familyId}`)
    await beforeSql()
    const [rider] = await tx
      .select()
      .from(recurringRiders)
      .where(
        and(eq(recurringRiders.orderId, orderId), eq(recurringRiders.componentId, componentId)),
      )
      .for('update')
    return rider ? effect(tx, rider) : null
  }
  function reviewLocked<T>(
    authority: CurrentFamilyOperationsAuthority,
    action: 'rider-review-retry' | 'rider-review-end',
    command: unknown,
    ref: { orderId: string; componentId: string },
    effect: (tx: Tx, rider: RiderRow, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    authority.assertFor(action, command)
    return authority.write(db, (tx, budget) => {
      const beforeSql = async () => {
        authority.assertFor(action, command)
        await budget()
      }
      return underRiderLock(tx, ref.orderId, ref.componentId, beforeSql, (tx, rider) =>
        effect(tx, rider, beforeSql),
      )
    })
  }

  async function finish(tx: Tx, rider: RiderRow, values: Partial<RiderRow>, now: Date) {
    await tx
      .update(recurringRiders)
      .set({ leaseUntil: null, ...values, updatedAt: now })
      .where(
        and(
          eq(recurringRiders.orderId, rider.orderId),
          eq(recurringRiders.componentId, rider.componentId),
        ),
      )
  }

  async function accepted(
    tx: Tx,
    rider: RiderRow,
    action: 'rider-review-retry' | 'rider-review-end',
    command: { orderId: string; componentId: string; key: string; note?: string },
    beforeSql: () => Promise<void>,
  ) {
    await beforeSql()
    const [record] = await tx
      .select()
      .from(riderReviewAcceptances)
      .where(
        and(
          eq(riderReviewAcceptances.orderId, rider.orderId),
          eq(riderReviewAcceptances.componentId, rider.componentId),
          eq(riderReviewAcceptances.action, action),
          eq(riderReviewAcceptances.changeKey, command.key),
        ),
      )
      .orderBy(desc(riderReviewAcceptances.acceptedAt), desc(riderReviewAcceptances.id))
      .limit(1)
    if (!record) return null
    const parsed =
      action === 'rider-review-retry'
        ? FamilyRiderReviewRetryRequestSchema.parse(record.command)
        : FamilyRiderReviewEndRequestSchema.parse(record.command)
    if (JSON.stringify(parsed) !== JSON.stringify(command))
      throw new FamilyOrderConflictError('Este aceite pertence a outro comando de conferência.')
    return PendingChangeSchema.parse(record.financialCommand)
  }
  async function accept(
    tx: Tx,
    rider: RiderRow,
    action: 'rider-review-retry' | 'rider-review-end',
    command: typeof riderReviewAcceptances.$inferInsert.command,
    change: PendingRiderChange,
    authority: CurrentFamilyOperationsAuthority,
    beforeSql: () => Promise<void>,
  ) {
    const proof = authority.acceptance(action, command)
    await beforeSql()
    await tx.insert(riderReviewAcceptances).values({
      id: randomUUID(),
      orderId: rider.orderId,
      componentId: rider.componentId,
      changeKey: change.key,
      action,
      command,
      financialCommand: change,
      ...proof,
    })
  }

  return {
    async claim(input) {
      return db.transaction(async (tx) => {
        const rows = await tx
          .select({ orderId: recurringRiders.orderId, componentId: recurringRiders.componentId })
          .from(recurringRiders)
          .where(
            and(
              inArray(recurringRiders.state, ['joining', 'leaving']),
              or(isNull(recurringRiders.retryAt), lte(recurringRiders.retryAt, input.now)),
              or(isNull(recurringRiders.leaseUntil), lte(recurringRiders.leaseUntil, input.now)),
            ),
          )
          .orderBy(asc(recurringRiders.createdAt), asc(recurringRiders.orderId))
          .limit(input.limit)
          .for('update', { skipLocked: true })
        for (const row of rows)
          await tx
            .update(recurringRiders)
            .set({ leaseUntil: new Date(input.now.getTime() + input.leaseMs) })
            .where(
              and(
                eq(recurringRiders.orderId, row.orderId),
                eq(recurringRiders.componentId, row.componentId),
              ),
            )
        return rows
      })
    },

    async prepare(orderId, componentId, now) {
      const result = await locked(
        orderId,
        componentId,
        async (tx, rider): Promise<PreparedRiderChange | null> => {
          if (rider.state !== 'joining' && rider.state !== 'leaving') {
            await finish(tx, rider, {}, now)
            return null
          }
          const [charge] = await tx
            .select()
            .from(orderCharges)
            .where(eq(orderCharges.id, rider.baseChargeId))
          const subscriptionId = charge?.subscriptionId
          if (rider.pendingChange) {
            if (!subscriptionId) {
              await finish(
                tx,
                rider,
                { state: 'review', pendingChange: null, note: BASE_INACTIVE_NOTE },
                now,
              )
              return null
            }
            const change = originalChange(rider)
            if (!change) throw new FamilyOrderInventoryUnavailableError('Comando pendente ausente.')
            return { orderId, componentId, subscriptionId, change }
          }
          if (!subscriptionId || charge.kind !== 'subscription' || charge.state !== 'paid') {
            await finish(tx, rider, { state: 'ended', leftAt: now, note: BASE_INACTIVE_NOTE }, now)
            return null
          }
          // Retirada antes de entrar: nada a mudar na mensalidade.
          if (rider.state === 'joining' && rider.leaveRequestedAt) {
            await finish(tx, rider, { state: 'ended', leftAt: now }, now)
            return null
          }
          if (rider.state === 'joining') {
            const operations = await tx
              .select()
              .from(fulfillmentOperations)
              .where(eq(fulfillmentOperations.orderId, orderId))
            const covered = coveredUntil(operations, componentId)
            const renewed = await tx
              .select({ period: orderCycles.period })
              .from(orderCycles)
              .where(
                and(
                  eq(orderCycles.chargeId, rider.baseChargeId),
                  eq(orderCycles.state, 'verified'),
                ),
              )
            if (
              renewed.some((cycle) => cycle.period && Date.parse(cycle.period.startsAt) >= covered)
            ) {
              await finish(
                tx,
                rider,
                { state: 'ended', leftAt: now, note: MISSED_RENEWAL_NOTE },
                now,
              )
              return null
            }
          }
          const others = await siblingsOf(tx, rider)
          // Uma mudança por assinatura; extra em conferência segura as outras (valor incerto).
          if (others.some((item) => item.pendingChange || item.state === 'review')) {
            await finish(tx, rider, { retryAt: new Date(now.getTime() + RIDER_BUSY_RETRY_MS) }, now)
            return null
          }
          const siblings = [rider, ...others]
          // A cobrança original já contém as extras iniciais. Retire-as antes de somar as
          // linhas ainda ativas, incluindo as coterminais adicionadas em compras posteriores.
          const [baseOrder] = await tx
            .select()
            .from(familyOrders)
            .where(eq(familyOrders.id, charge.orderId))
          const source = baseOrder ? readOrderSnapshot(baseOrder) : null
          if (!source?.ok)
            throw new FamilyOrderInventoryUnavailableError(
              'A cobrança da base e suas extras iniciais precisam de conferência.',
            )
          const initial = source.snapshot.components.filter(
            (item) =>
              initialMonthlyExtra(item) &&
              item.delivery.kind === 'family_profile_extension' &&
              item.delivery.parent.kind === 'purchase_component' &&
              item.delivery.parent.componentId === rider.baseComponentId &&
              charge.componentIds.includes(item.id),
          )
          const baseCents =
            charge.amountCents - initial.reduce((sum, item) => sum + item.grossCents, 0)
          if (
            baseCents <= 0 ||
            initial.some(
              (item) =>
                item.netCents !== item.grossCents ||
                !siblings.some(
                  (row) =>
                    row.orderId === charge.orderId &&
                    row.componentId === item.id &&
                    row.monthlyCents === item.grossCents,
                ),
            )
          )
            throw new FamilyOrderInventoryUnavailableError(
              'A cobrança da base e suas extras iniciais precisam de conferência.',
            )
          const direction = rider.state === 'joining' ? 'join' : 'leave'
          const change = riderChange(rider, direction, baseCents, others)
          await tx
            .update(recurringRiders)
            .set({ pendingChange: change, updatedAt: now })
            .where(
              and(
                eq(recurringRiders.orderId, orderId),
                eq(recurringRiders.componentId, componentId),
              ),
            )
          return { orderId, componentId, subscriptionId, change }
        },
      )
      return result ?? null
    },

    async resolve(orderId, componentId, key, outcome, now) {
      await locked(orderId, componentId, async (tx, rider) => {
        const change = rider.pendingChange
        if (!change || change.key !== key) return
        if (outcome.kind === 'confirmed') {
          const values: Partial<RiderRow> =
            change.direction === 'join'
              ? {
                  state: rider.leaveRequestedAt ? 'leaving' : 'active',
                  joinedAt: outcome.resolvedAt,
                }
              : { state: 'ended', leftAt: outcome.resolvedAt }
          await finish(
            tx,
            rider,
            {
              ...values,
              pendingChange: null,
              changeSeq: rider.changeSeq + 1,
              attempts: 0,
              retryAt: null,
              note: null,
            },
            now,
          )
          return
        }
        if (outcome.kind === 'retry') {
          await finish(
            tx,
            rider,
            {
              attempts: rider.attempts + 1,
              retryAt: new Date(now.getTime() + riderRetryDelay(rider.attempts + 1)),
              note: outcome.error.slice(0, 500),
            },
            now,
          )
          return
        }
        if (outcome.kind === 'abandoned') {
          await finish(
            tx,
            rider,
            {
              pendingChange: null,
              changeSeq: rider.changeSeq + 1,
              attempts: 0,
              retryAt: new Date(now.getTime() + RIDER_ABANDONED_RETRY_MS),
            },
            now,
          )
          return
        }
        if (outcome.kind === 'unavailable') {
          // A chave não foi gravada no Payments (só chave nova é recusada assim): fica para depois.
          await finish(
            tx,
            rider,
            {
              pendingChange: null,
              attempts: 0,
              retryAt: new Date(now.getTime() + RIDER_UNAVAILABLE_RETRY_MS),
            },
            now,
          )
          return
        }
        await finish(
          tx,
          rider,
          { state: 'review', retryAt: null, note: outcome.note.slice(0, 500) },
          now,
        )
      })
    },

    async reviews(page, authority) {
      authority.assertFor('rider-reviews', page)
      return authority.read(db, async (tx, beforeSql) => {
        await beforeSql()
        const rows = await tx
          .select({
            rider: recurringRiders,
            subscriptionId: orderCharges.subscriptionId,
            cursorAt: sql<string>`to_char(${recurringRiders.updatedAt} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(recurringRiders)
          .leftJoin(orderCharges, eq(orderCharges.id, recurringRiders.baseChargeId))
          .where(
            and(
              eq(recurringRiders.state, 'review'),
              page.after
                ? sql`(${recurringRiders.updatedAt},${recurringRiders.orderId},${recurringRiders.componentId}) > (${page.after.updatedAt}::timestamptz,${page.after.orderId}::uuid,${page.after.componentId}::uuid)`
                : undefined,
            ),
          )
          .orderBy(
            asc(recurringRiders.updatedAt),
            asc(recurringRiders.orderId),
            asc(recurringRiders.componentId),
          )
          .limit(page.limit + 1)
        const selected = rows.slice(0, page.limit)
        const items = selected.map(({ rider, subscriptionId }): FamilyRiderReviewItem => {
          const direction = reviewDirection(rider)
          return {
            orderId: rider.orderId,
            componentId: rider.componentId,
            familyId: rider.familyId,
            monthlyCents: rider.monthlyCents,
            direction,
            key: recurringRiderKey(rider.orderId, rider.componentId, direction, rider.changeSeq),
            subscriptionId: subscriptionId ?? null,
            note: rider.note,
            joinedAt: rider.joinedAt?.toISOString() ?? null,
            leaveRequestedAt: rider.leaveRequestedAt?.toISOString() ?? null,
            updatedAt: rider.updatedAt.toISOString(),
          }
        })
        const last = selected.at(-1)
        return {
          items,
          nextCursor:
            rows.length > page.limit && last
              ? {
                  updatedAt: last.cursorAt,
                  orderId: last.rider.orderId,
                  componentId: last.rider.componentId,
                }
              : null,
        }
      })
    },

    async reopenReview(ref, key, now, authority) {
      return reviewLocked(
        authority,
        'rider-review-retry',
        { ...ref, key },
        ref,
        async (tx, rider, beforeSql) => {
          if (rider.state !== 'review') {
            const replay = await accepted(
              tx,
              rider,
              'rider-review-retry',
              { ...ref, key },
              beforeSql,
            )
            if (replay) {
              await beforeSql()
              const [charge] = await tx
                .select({ subscriptionId: orderCharges.subscriptionId })
                .from(orderCharges)
                .where(eq(orderCharges.id, rider.baseChargeId))
              if (charge?.subscriptionId)
                return { ...ref, subscriptionId: charge.subscriptionId, change: replay }
            }
          }
          const direction = assertReviewKey(rider, key)
          await beforeSql()
          const [charge] = await tx
            .select()
            .from(orderCharges)
            .where(eq(orderCharges.id, rider.baseChargeId))
          const subscriptionId = charge?.subscriptionId
          if (!charge || !subscriptionId || charge.kind !== 'subscription')
            throw new FamilyOrderConflictError(
              'A base desta criança extra não tem assinatura para conferir.',
            )
          await beforeSql()
          const others = await siblingsOf(tx, rider)
          if (others.some((item) => item.pendingChange || item.state === 'review'))
            throw new FamilyOrderConflictError(
              'Outra criança extra desta assinatura está mudando o valor agora. Tente em alguns minutos.',
            )
          const change = originalChange(rider)
          if (!change)
            throw new FamilyOrderConflictError(
              'O comando original desta conferência não está preservado. Mantenha a extra em conferência até conciliar o registro na fonte.',
            )
          if (change.key !== key || change.direction !== direction)
            throw new FamilyOrderConflictError('O comando original diverge desta conferência.')
          await accept(
            tx,
            rider,
            'rider-review-retry',
            { ...ref, key },
            change,
            authority,
            beforeSql,
          )
          await beforeSql()
          await finish(
            tx,
            rider,
            {
              state: direction === 'join' ? 'joining' : 'leaving',
              pendingChange: change,
              attempts: 0,
              retryAt: null,
              note: null,
            },
            now,
          )
          return { ...ref, subscriptionId, change }
        },
      )
    },

    async reviewIntent(input, authority) {
      authority.assertFor('rider-review-end', input)
      return authority.read(db, async (tx, beforeSql) => {
        await beforeSql()
        const [row] = await tx
          .select({ rider: recurringRiders, subscriptionId: orderCharges.subscriptionId })
          .from(recurringRiders)
          .leftJoin(orderCharges, eq(orderCharges.id, recurringRiders.baseChargeId))
          .where(
            and(
              eq(recurringRiders.orderId, input.orderId),
              eq(recurringRiders.componentId, input.componentId),
            ),
          )
        if (!row) return null
        if (row.rider.state === 'ended') {
          const replay = await accepted(tx, row.rider, 'rider-review-end', input, beforeSql)
          if (replay && row.subscriptionId)
            return {
              orderId: input.orderId,
              componentId: input.componentId,
              subscriptionId: row.subscriptionId,
              change: replay,
              acceptedOutcome: {
                orderId: input.orderId,
                componentId: input.componentId,
                state: 'ended' as const,
                note: row.rider.note,
              },
            }
        }
        if (assertReviewKey(row.rider, input.key) !== 'join')
          throw new FamilyOrderConflictError(
            'Esta criança extra já está na mensalidade: confira a saída na origem financeira.',
          )
        const change = originalChange(row.rider)
        if (!change || !row.subscriptionId)
          throw new FamilyOrderConflictError(
            'O comando original desta conferência não está preservado. Mantenha a extra em conferência até conciliar o registro na fonte.',
          )
        return {
          orderId: input.orderId,
          componentId: input.componentId,
          subscriptionId: row.subscriptionId,
          change,
        }
      })
    },

    async endReview(ref, input, now, authority, expected, lookup) {
      return reviewLocked(
        authority,
        'rider-review-end',
        { ...ref, ...input },
        ref,
        async (tx, rider, beforeSql) => {
          if (assertReviewKey(rider, input.key) !== 'join')
            throw new FamilyOrderConflictError(
              'Esta criança extra já está na mensalidade: a Efí precisa parar de cobrar. Confira de novo para pedir a saída.',
            )
          const change = originalChange(rider)
          if (!change || JSON.stringify(change) !== JSON.stringify(expected.change))
            throw new FamilyOrderConflictError(
              'O comando desta conferência mudou; atualize a lista.',
            )
          await beforeSql()
          const [charge] = await tx
            .select({ subscriptionId: orderCharges.subscriptionId })
            .from(orderCharges)
            .where(eq(orderCharges.id, rider.baseChargeId))
          const result = lookup.result
          if (
            charge?.subscriptionId !== expected.subscriptionId ||
            lookup.request.subscriptionId !== expected.subscriptionId ||
            lookup.request.command.key !== change.key ||
            lookup.request.command.amountCents !== change.amountCents ||
            lookup.request.command.itemName !== change.itemName ||
            result.state !== 'found' ||
            result.executionOutcome !== 'NOT_SENT' ||
            result.receipt.state !== 'abandoned' ||
            result.receipt.previousCents !== change.previousCents ||
            result.receipt.currentCents !== change.previousCents ||
            result.receipt.resolvedAt === null
          )
            throw new FamilyOrderConflictError(
              'A origem financeira ainda não comprova uma mudança abandonada sem execução. Mantenha esta extra em conferência.',
            )
          const note = `Encerrada pela equipe: ${input.note}`.slice(0, 500)
          await accept(
            tx,
            rider,
            'rider-review-end',
            { ...ref, ...input },
            change,
            authority,
            beforeSql,
          )
          await beforeSql()
          await finish(
            tx,
            rider,
            { state: 'ended', leftAt: now, pendingChange: null, retryAt: null, note },
            now,
          )
          return { ...ref, state: 'ended', note }
        },
      )
    },

    async outcome(ref, authority, command) {
      authority.assertFor('rider-review-retry', command)
      return authority.read(db, async (tx, beforeSql) => {
        await beforeSql()
        const [rider] = await tx
          .select({ state: recurringRiders.state, note: recurringRiders.note })
          .from(recurringRiders)
          .where(
            and(
              eq(recurringRiders.orderId, ref.orderId),
              eq(recurringRiders.componentId, ref.componentId),
            ),
          )
        return rider ? { ...ref, state: rider.state, note: rider.note } : null
      })
    },

    async list(familyId, authority) {
      return authorized(authority, familyId, async (tx, beforeSql) => {
        await beforeSql()
        const rows = await tx
          .select()
          .from(recurringRiders)
          .where(
            and(
              eq(recurringRiders.familyId, familyId),
              or(
                ne(recurringRiders.state, 'ended'),
                sql`exists (select 1 from ${fulfillmentOperations}
              where ${fulfillmentOperations.orderId}=${recurringRiders.orderId}
                and ${fulfillmentOperations.componentId}=${recurringRiders.componentId}
                and ${fulfillmentOperations.state}='completed'
                and (${fulfillmentOperations.period}->>'endsAt')::timestamptz > ${authority.asOf().toISOString()}::timestamptz)`,
              ),
            ),
          )
          .orderBy(asc(recurringRiders.createdAt), asc(recurringRiders.orderId))
          .limit(51)
        if (rows.length > 50)
          throw new FamilyOrderInventoryUnavailableError(
            'Não foi possível conferir o inventário completo das extras da família.',
          )
        await beforeSql()
        const operations = await coverage(tx, rows)
        return rows.map((row) =>
          view(
            row,
            coveredUntil(
              operations.filter((item) => item.orderId === row.orderId),
              row.componentId,
            ),
          ),
        )
      })
    },

    async requestLeave(input, authority) {
      return authorized(authority, input.familyId, async (tx, beforeSql) => {
        await beforeSql()
        await lockKey(tx, `family-order:${input.familyId}`)
        await beforeSql()
        const [rider] = await tx
          .select()
          .from(recurringRiders)
          .where(
            and(
              eq(recurringRiders.orderId, input.orderId),
              eq(recurringRiders.componentId, input.componentId),
              eq(recurringRiders.familyId, input.familyId),
            ),
          )
          .for('update')
        await beforeSql()
        if (!rider) return null
        if (rider.state === 'review')
          throw new FamilyOrderConflictError(
            'A equipe está conferindo a mensalidade desta criança extra. Fale com a ajuda.',
          )
        let next = rider
        if (rider.state === 'active' || (rider.state === 'joining' && rider.pendingChange)) {
          ;[next = rider] = await tx
            .update(recurringRiders)
            .set({
              state: rider.state === 'active' ? 'leaving' : rider.state,
              leaveRequestedAt: rider.leaveRequestedAt ?? input.now,
              retryAt: null,
              updatedAt: input.now,
            })
            .where(
              and(
                eq(recurringRiders.orderId, input.orderId),
                eq(recurringRiders.componentId, input.componentId),
              ),
            )
            .returning()
        } else if (rider.state === 'joining') {
          // Ainda fora da mensalidade e sem mudança no meio: só não entra.
          ;[next = rider] = await tx
            .update(recurringRiders)
            .set({
              state: 'ended',
              leftAt: input.now,
              leaveRequestedAt: input.now,
              retryAt: null,
              updatedAt: input.now,
            })
            .where(
              and(
                eq(recurringRiders.orderId, input.orderId),
                eq(recurringRiders.componentId, input.componentId),
              ),
            )
            .returning()
        }
        await beforeSql()
        const operations = await coverage(tx, [next])
        return view(next, coveredUntil(operations, next.componentId))
      })
    },
  }
}
