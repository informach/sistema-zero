import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import type {
  ComponentFulfillmentReceipt,
  FulfillmentOperationState,
} from '@sistemazero/core/commerce/family-order'
import {
  isFamilyBaseDelivery,
  type PurchasedOfferSnapshotV2,
  PurchasedOfferSnapshotV2Schema,
} from '@sistemazero/core/family-commerce'
import {
  and,
  asc,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  ne,
  notExists,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { Database } from '../../db/client'
import {
  componentAcceptances,
  componentEarlyExits,
  courseCreditAuthorizations,
  familyOrders,
  fulfillmentOperations,
  orderCharges,
  orderCycles,
  orderFundings,
  purchasedComponents,
} from '../../db/schema'
import { CurrentFamilyAccountAuthority } from './account-authority'
import type { AttentionInput } from './attention'
import { stableUuid } from './build-order'
import { deriveDelivery, deriveOrderState, planOperations } from './plan'
import { FamilyOrderConflictError } from './ports'
import {
  endRidersOfCharge,
  ensureRecurringRiders,
  recurringRiderDependents,
  recurringRiderPlans,
  riderBaseVersion,
} from './recurring-rider-store'
import { readOrderSnapshot } from './snapshot'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export type OrderRow = typeof familyOrders.$inferSelect
export type ComponentRow = typeof purchasedComponents.$inferSelect
export type ChargeRow = typeof orderCharges.$inferSelect
export type FundingRow = typeof orderFundings.$inferSelect
export type CycleRow = typeof orderCycles.$inferSelect
export type OperationRow = typeof fulfillmentOperations.$inferSelect

export type NewFamilyOrder = Readonly<{
  /** Estado local observado ANTES da leitura de cobertura; não é prova de licença. */
  expectedFamilyState: string
  order: Readonly<{
    id: string
    accountId: string
    familyId: string
    idempotencyKey: string
    requestHash: string
    snapshot: PurchasedOfferSnapshotV2
    snapshotSha256: string
    quoteId: string
    creditSourcePaymentId: string | null
  }>
  components: readonly Omit<
    ComponentRow,
    'fundingState' | 'fundedAt' | 'deliveryState' | 'reviewReason'
  >[]
  acceptances: readonly (typeof componentAcceptances.$inferInsert)[]
  charges: readonly Omit<
    ChargeRow,
    | 'paymentId'
    | 'subscriptionId'
    | 'state'
    | 'attemptedAt'
    | 'initialOutcome'
    | 'createdAt'
    | 'updatedAt'
  >[]
  fundings: readonly Omit<
    FundingRow,
    'state' | 'confirmedAt' | 'paymentId' | 'creditApplicationId'
  >[]
}>

export type OrderDetail = Readonly<{
  order: OrderRow
  components: ComponentRow[]
  charges: ChargeRow[]
  fundings: FundingRow[]
  cycles: CycleRow[]
  operations: OperationRow[]
}>

export const LATE_PAYMENT_REASON =
  'Pagamento confirmado depois que o pedido foi encerrado; conferir antes de entregar ou devolver.'

/** Snapshot ilegível conta como base: na dúvida, não abre segunda base nem crédito de primeira. */
function baseComponentRow(row: Readonly<{ snapshot: unknown; componentId: string }>) {
  const parsed = PurchasedOfferSnapshotV2Schema.safeParse(row.snapshot)
  if (!parsed.success) return true
  const component = parsed.data.components.find((item) => item.id === row.componentId)
  return component ? isFamilyBaseDelivery(component.delivery) : false
}

async function lockKey(tx: Tx, key: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`)
}

/**
 * Cerca otimista sem relógio: uma consulta lê todas as versões locais da família.
 * O resultado é só um hash, sem limitar a população nem transportar dados de cobrança.
 * Mudanças de lease podem invalidar conservadoramente uma cotação; nunca liberam compra.
 */
export async function captureFamilyOrderState(
  reader: Pick<Database, 'execute'>,
  familyId: string,
): Promise<string> {
  const [row] = await reader.execute<{ fingerprint: string }>(sql`
    select encode(sha256(convert_to(jsonb_build_array(coalesce(jsonb_agg(jsonb_build_array(
      o.id, o.xmin::text,
      (select jsonb_agg(jsonb_build_array(p.component_id, p.xmin::text) order by p.component_id)
        from ${purchasedComponents} p where p.order_id = o.id),
      (select jsonb_agg(jsonb_build_array(c.id, c.xmin::text) order by c.id)
        from ${orderCharges} c where c.order_id = o.id),
      (select jsonb_agg(jsonb_build_array(f.id, f.xmin::text) order by f.id)
        from ${orderFundings} f where f.order_id = o.id),
      (select jsonb_agg(jsonb_build_array(c.payment_id, c.xmin::text) order by c.payment_id)
        from ${orderCycles} c where c.order_id = o.id),
      (select jsonb_agg(jsonb_build_array(f.id, f.xmin::text) order by f.id)
        from ${fulfillmentOperations} f where f.order_id = o.id)
    ) order by o.id), '[]'::jsonb),
      (select coalesce(jsonb_agg(jsonb_build_array(a.id, a.xmin::text) order by a.id), '[]'::jsonb)
        from ${courseCreditAuthorizations} a where a.family_id = ${familyId}::uuid),
      (select coalesce(jsonb_agg(jsonb_build_array(e.operation_id, e.xmin::text) order by e.operation_id), '[]'::jsonb)
        from ${componentEarlyExits} e where e.family_id = ${familyId}::uuid)
    )::text, 'UTF8')), 'hex') as fingerprint
    from ${familyOrders} o where o.family_id = ${familyId}::uuid`)
  if (!row) throw new FamilyOrderConflictError('Estado da família indisponível; confira de novo.')
  return row.fingerprint
}

async function loadMany(
  reader: Pick<Database, 'select'>,
  orderIds: readonly string[],
  beforeSql?: () => Promise<void>,
): Promise<OrderDetail[]> {
  if (!orderIds.length) return []
  await beforeSql?.()
  const orders = await reader
    .select()
    .from(familyOrders)
    .where(inArray(familyOrders.id, [...orderIds]))
  if (!orders.length) return []
  await beforeSql?.()
  const components = await reader
    .select()
    .from(purchasedComponents)
    .where(inArray(purchasedComponents.orderId, [...orderIds]))
    .orderBy(asc(purchasedComponents.position))
  await beforeSql?.()
  const charges = await reader
    .select()
    .from(orderCharges)
    .where(inArray(orderCharges.orderId, [...orderIds]))
    .orderBy(asc(orderCharges.id))
  await beforeSql?.()
  const fundings = await reader
    .select()
    .from(orderFundings)
    .where(inArray(orderFundings.orderId, [...orderIds]))
  await beforeSql?.()
  const cycles = await reader
    .select()
    .from(orderCycles)
    .where(inArray(orderCycles.orderId, [...orderIds]))
    .orderBy(asc(orderCycles.paidAt))
  await beforeSql?.()
  const operations = await reader
    .select()
    .from(fulfillmentOperations)
    .where(inArray(fulfillmentOperations.orderId, [...orderIds]))
    .orderBy(asc(fulfillmentOperations.generation), asc(fulfillmentOperations.componentId))
  return orders.map((order) => ({
    order,
    components: components.filter((item) => item.orderId === order.id),
    charges: charges.filter((item) => item.orderId === order.id),
    fundings: fundings.filter((item) => item.orderId === order.id),
    cycles: cycles.filter((item) => item.orderId === order.id),
    operations: operations.filter((item) => item.orderId === order.id),
  }))
}

async function load(
  reader: Pick<Database, 'select'>,
  orderId: string,
  beforeSql?: () => Promise<void>,
): Promise<OrderDetail | null> {
  return (await loadMany(reader, [orderId], beforeSql))[0] ?? null
}

/** Mesmas projeções literais, também disponíveis à leitura privada qualificada. */
export { load as readFamilyOrderDetail, loadMany as readFamilyOrderDetails }

/**
 * Persistência do pedido familiar (P1-05). O snapshot é gravado uma vez e nada o atualiza. Toda
 * mudança passa por `change`: trava do pedido, efeito e `settle` na mesma transação.
 */
export function createFamilyOrderStore(db: Database) {
  /** Deriva do que está gravado: componentes pagos, operações que faltam e estados. */
  async function settle(tx: Tx, orderId: string, now: Date) {
    const detail = await load(tx, orderId)
    if (!detail) return
    const { order, fundings, charges, cycles } = detail
    const components = detail.components.map((item) => ({ ...item }))
    const operations = [...detail.operations]
    for (const component of components) {
      if (component.fundingState === 'funded') continue
      const own = fundings.filter((item) => item.componentId === component.componentId)
      const total = own.reduce((sum, item) => sum + item.amountCents, 0)
      if (
        !own.length ||
        own.some((item) => item.state !== 'confirmed') ||
        total !== component.netCents
      )
        continue
      component.fundingState = 'funded'
      component.fundedAt = new Date(
        Math.max(...own.map((item) => item.confirmedAt?.getTime() ?? now.getTime())),
      )
    }
    let reviewReason = order.reviewReason
    const read = readOrderSnapshot(order)
    if (!read.ok) {
      reviewReason ??= read.reason
      if (!order.snapshotInvalidAt)
        await tx
          .update(familyOrders)
          .set({ snapshotInvalidAt: now })
          .where(eq(familyOrders.id, orderId))
    } else if (!reviewReason) {
      const plan = planOperations({
        snapshot: read.snapshot,
        components,
        fundings,
        charges,
        cycles,
        operations,
        riders: await recurringRiderPlans(tx, orderId),
      })
      for (const review of plan.reviews) {
        const component = components.find((item) => item.componentId === review.componentId)
        if (component) component.reviewReason ??= review.reason
      }
      if (plan.operations.length)
        operations.push(
          ...(await tx
            .insert(fulfillmentOperations)
            .values(
              plan.operations.map((item) => ({
                ...item,
                id: stableUuid(orderId, 'fulfillment', item.componentId, String(item.generation)),
                orderId,
                state: 'pending' as const,
                createdAt: now,
                updatedAt: now,
              })),
            )
            .returning()),
        )
    }
    // Extra coterminal entregue numa base mensal passa a acompanhar a mensalidade (fila própria).
    if (read.ok)
      await ensureRecurringRiders(tx, { order, snapshot: read.snapshot, operations, now })
    for (const component of components) {
      const before = detail.components.find((item) => item.componentId === component.componentId)
      component.deliveryState = deriveDelivery(
        component.reviewReason,
        operations.filter((item) => item.componentId === component.componentId),
      )
      if (
        before?.fundingState === component.fundingState &&
        before.deliveryState === component.deliveryState &&
        before.reviewReason === component.reviewReason
      )
        continue
      await tx
        .update(purchasedComponents)
        .set({
          fundingState: component.fundingState,
          fundedAt: component.fundedAt,
          deliveryState: component.deliveryState,
          reviewReason: component.reviewReason,
        })
        .where(
          and(
            eq(purchasedComponents.orderId, orderId),
            eq(purchasedComponents.componentId, component.componentId),
          ),
        )
    }
    const state = deriveOrderState({
      current: order.state,
      reviewReason,
      components,
      fundings,
      cycles,
    })
    if (state !== order.state || reviewReason !== order.reviewReason)
      await tx
        .update(familyOrders)
        .set({ state, reviewReason, updatedAt: now })
        .where(eq(familyOrders.id, orderId))
  }

  /** Única porta de escrita depois da criação: trava o pedido, aplica o efeito e deriva o resto. */
  async function change<T>(
    orderId: string,
    now: Date,
    effect: (tx: Tx) => Promise<T>,
    authorization?: Readonly<{ assertCurrent(): void }>,
  ): Promise<T> {
    return db.transaction(async (tx) => {
      const [owner] = await tx
        .select({ familyId: familyOrders.familyId })
        .from(familyOrders)
        .where(eq(familyOrders.id, orderId))
      // Mesma ordem em toda mutação: família, depois pedido. Nenhum RPC nesta transação.
      if (owner) await lockKey(tx, `family-order:${owner.familyId}`)
      await lockKey(tx, `family-order-state:${orderId}`)
      authorization?.assertCurrent()
      const result = await effect(tx)
      await settle(tx, orderId, now)
      // A base mudou: os pedidos das extras que a acompanham na mensalidade derivam de novo (um
      // ciclo da base entregue renova a extra). Mesma ordem de travas: família, depois pedidos.
      for (const dependent of await recurringRiderDependents(tx, orderId)) {
        await lockKey(tx, `family-order-state:${dependent}`)
        await settle(tx, dependent, now)
      }
      authorization?.assertCurrent()
      return result
    })
  }

  async function failFundings(tx: Tx, orderId: string, where?: SQL) {
    await tx
      .update(orderFundings)
      .set({ state: 'failed' })
      .where(and(eq(orderFundings.orderId, orderId), eq(orderFundings.state, 'pending'), where))
  }

  async function hasAttemptedCharge(tx: Tx, orderId: string) {
    const [live] = await tx
      .select({ id: orderCharges.id })
      .from(orderCharges)
      .where(
        and(
          eq(orderCharges.orderId, orderId),
          or(
            inArray(orderCharges.state, ['dispatched', 'paid']),
            and(eq(orderCharges.state, 'pending'), isNotNull(orderCharges.attemptedAt)),
          ),
        ),
      )
      .limit(1)
    return live !== undefined
  }

  return {
    captureFamilyState: (familyId: string, account?: CurrentFamilyAccountAuthority) =>
      account
        ? account.read(db, async (tx, beforeSql) => {
            await beforeSql()
            return captureFamilyOrderState(tx, familyId)
          })
        : captureFamilyOrderState(db, familyId),
    async findByIdempotency(
      accountId: string,
      idempotencyKey: string,
      account?: CurrentFamilyAccountAuthority,
    ) {
      account?.assertAccount(accountId)
      const read = async (reader: Pick<Database, 'select'>, beforeSql: () => Promise<void>) => {
        await beforeSql()
        const [row] = await reader
          .select()
          .from(familyOrders)
          .where(
            and(
              eq(familyOrders.accountId, accountId),
              eq(familyOrders.idempotencyKey, idempotencyKey),
            ),
          )
        return row ?? null
      }
      return account ? account.read(db, read) : read(db, async () => {})
    },

    async detailForAccount(
      accountId: string,
      orderId: string,
      account: CurrentFamilyAccountAuthority,
    ) {
      account.assertAccount(accountId)
      return account.read(db, async (tx, beforeSql) => {
        await beforeSql()
        const [own] = await tx
          .select({ id: familyOrders.id })
          .from(familyOrders)
          .where(and(eq(familyOrders.id, orderId), eq(familyOrders.accountId, accountId)))
        return own ? load(tx, orderId, beforeSql) : null
      })
    },

    /**
     * Cria o pedido sob a trava da família. Enquanto houver financiamento em aberto (inclusive num
     * pedido já pago em parte), a família não abre outro: compras paralelas são serializadas antes
     * de reservar crédito ou cobrar.
     */
    async create(
      input: NewFamilyOrder,
      now: Date,
      authorization?: CurrentFamilyAccountAuthority | Readonly<{ assertCurrent(): void }>,
    ): Promise<OrderRow> {
      if (authorization instanceof CurrentFamilyAccountAuthority)
        authorization.assertAccount(input.order.accountId)
      const work = async (tx: Tx, beforeSql: () => Promise<void>): Promise<OrderRow> => {
        await beforeSql()
        await lockKey(tx, `family-order:${input.order.familyId}`)
        authorization?.assertCurrent()
        await beforeSql()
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
          authorization?.assertCurrent()
          return same
        }
        await beforeSql()
        const [exitPending] = await tx
          .select({ id: componentEarlyExits.operationId })
          .from(componentEarlyExits)
          .where(
            and(
              eq(componentEarlyExits.familyId, input.order.familyId),
              eq(componentEarlyExits.state, 'requested'),
            ),
          )
          .limit(1)
        if (exitPending)
          throw new FamilyOrderConflictError(
            'A saída deste plano ainda está sendo confirmada; aguarde antes de contratar novamente.',
          )
        await beforeSql()
        const [open] = await tx
          .select({ id: familyOrders.id })
          .from(familyOrders)
          .where(
            and(
              eq(familyOrders.familyId, input.order.familyId),
              or(
                eq(familyOrders.state, 'awaiting_payment'),
                and(
                  eq(familyOrders.state, 'needs_review'),
                  sql`exists (select 1 from ${orderFundings} where ${orderFundings.orderId} = ${familyOrders.id} and ${orderFundings.state} = 'pending')`,
                ),
              ),
            ),
          )
          .limit(1)
        if (open)
          throw new FamilyOrderConflictError(
            'A família já tem um pedido aguardando pagamento; conclua ou cancele antes.',
          )
        // Uma base por família (proposta Família): a base paga e ainda não entregue não aparece na
        // cobertura do Members, então a cotação não a vê; quem segura a segunda é esta trava.
        if (input.order.snapshot.components.some((item) => isFamilyBaseDelivery(item.delivery))) {
          await beforeSql()
          const undelivered = await tx
            .select({
              snapshot: familyOrders.snapshot,
              componentId: purchasedComponents.componentId,
            })
            .from(purchasedComponents)
            .innerJoin(familyOrders, eq(familyOrders.id, purchasedComponents.orderId))
            .where(
              and(
                eq(familyOrders.familyId, input.order.familyId),
                inArray(familyOrders.state, ['paid_pending_fulfillment', 'needs_review']),
                eq(purchasedComponents.fundingState, 'funded'),
                ne(purchasedComponents.deliveryState, 'completed'),
              ),
            )
            .limit(200)
          if (undelivered.length >= 200 || undelivered.some(baseComponentRow))
            throw new FamilyOrderConflictError(
              'O plano da família já foi pago e está sendo liberado; aguarde antes de comprar outro.',
            )
        }
        await beforeSql()
        if ((await captureFamilyOrderState(tx, input.order.familyId)) !== input.expectedFamilyState)
          throw new FamilyOrderConflictError(
            'A família mudou durante a conferência; solicite uma nova cotação.',
          )
        const snapshot = input.order.snapshot
        await beforeSql()
        const [row] = await tx
          .insert(familyOrders)
          .values({
            ...input.order,
            state: 'awaiting_payment',
            saleTotalCents: snapshot.saleTotalCents,
            appliedCreditCents: snapshot.appliedCreditCents,
            newMoneyCents: snapshot.newMoneyChargedCents,
            creditState: snapshot.appliedCreditCents > 0 ? 'pending' : 'none',
            createdAt: now,
            updatedAt: now,
          })
          .returning()
        if (!row) throw new FamilyOrderConflictError('Pedido não gravado.')
        await beforeSql()
        await tx.insert(purchasedComponents).values(
          input.components.map((item) => ({
            ...item,
            fundingState: 'pending' as const,
            deliveryState: 'pending' as const,
          })),
        )
        await beforeSql()
        await tx.insert(componentAcceptances).values([...input.acceptances])
        if (input.charges.length) {
          await beforeSql()
          await tx.insert(orderCharges).values(
            input.charges.map((charge) => ({
              ...charge,
              state: 'pending' as const,
              createdAt: now,
              updatedAt: now,
            })),
          )
        }
        await beforeSql()
        await tx
          .insert(orderFundings)
          .values(input.fundings.map((funding) => ({ ...funding, state: 'pending' as const })))
        authorization?.assertCurrent()
        return row
      }
      return authorization instanceof CurrentFamilyAccountAuthority
        ? authorization.write(db, work)
        : db.transaction((tx) => work(tx, async () => {}))
    },

    detail: (orderId: string): Promise<OrderDetail | null> => load(db, orderId),

    /**
     * A família já teve uma base financiada (paga ou coberta por crédito) em outro pedido: o crédito
     * do curso avulso é só da primeira assinatura. Mais de 200 componentes financiados também conta.
     */
    async familyHadBase(familyId: string, exceptOrderId: string | null): Promise<boolean> {
      const rows = await db
        .select({ snapshot: familyOrders.snapshot, componentId: purchasedComponents.componentId })
        .from(purchasedComponents)
        .innerJoin(familyOrders, eq(familyOrders.id, purchasedComponents.orderId))
        .where(
          and(
            eq(familyOrders.familyId, familyId),
            exceptOrderId ? ne(familyOrders.id, exceptOrderId) : undefined,
            eq(purchasedComponents.fundingState, 'funded'),
          ),
        )
        .limit(200)
      return rows.length >= 200 || rows.some(baseComponentRow)
    },

    /** Reserva feita no Payments: o pedido e os financiamentos passam a apontar para ela. */
    async attachCredit(orderId: string, creditApplicationId: string, now: Date) {
      await change(orderId, now, async (tx) => {
        const updated = await tx
          .update(familyOrders)
          .set({ creditApplicationId, creditState: 'reserved', updatedAt: now })
          .where(and(eq(familyOrders.id, orderId), eq(familyOrders.creditState, 'pending')))
          .returning({ id: familyOrders.id })
        if (updated.length)
          await tx
            .update(orderFundings)
            .set({ creditApplicationId })
            .where(and(eq(orderFundings.orderId, orderId), eq(orderFundings.sourceKind, 'credit')))
      })
    },

    async creditApplied(orderId: string, confirmedAt: Date, now: Date) {
      await change(orderId, now, async (tx) => {
        await tx
          .update(familyOrders)
          .set({ creditState: 'applied', updatedAt: now })
          .where(and(eq(familyOrders.id, orderId), eq(familyOrders.creditState, 'reserved')))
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

    async creditReleased(orderId: string, now: Date) {
      await change(orderId, now, async (tx) => {
        await tx
          .update(familyOrders)
          .set({ creditState: 'released', updatedAt: now })
          .where(
            and(
              eq(familyOrders.id, orderId),
              inArray(familyOrders.creditState, ['pending', 'reserved']),
            ),
          )
        await failFundings(tx, orderId, eq(orderFundings.sourceKind, 'credit'))
      })
    },

    /** O Payments recusou de vez o crédito: os componentes que dependem dele vão para revisão. */
    async holdCredit(orderId: string, reason: string, now: Date) {
      await change(orderId, now, async (tx) => {
        const [current] = await tx
          .select({ state: familyOrders.creditState })
          .from(familyOrders)
          .where(eq(familyOrders.id, orderId))
        if (!current || (current.state !== 'pending' && current.state !== 'reserved')) return
        await tx
          .update(purchasedComponents)
          .set({
            reviewReason: sql`coalesce(${purchasedComponents.reviewReason}, ${reason.slice(0, 500)})`,
          })
          .where(
            and(eq(purchasedComponents.orderId, orderId), gt(purchasedComponents.creditCents, 0)),
          )
        await tx.update(familyOrders).set({ updatedAt: now }).where(eq(familyOrders.id, orderId))
      })
    },

    /**
     * Abre a tentativa sob a trava do pedido, antes de chamar o Payments. `false` = a cobrança foi
     * encerrada nesse meio-tempo e não pode mais ser feita. Resposta perdida deixa `attemptedAt`
     * marcado: aquela cobrança nunca é tratada como "não feita".
     */
    async beginDispatch(
      charge: Pick<ChargeRow, 'id' | 'orderId'>,
      now: Date,
      authorization?: Readonly<{ assertCurrent(): void }>,
    ): Promise<boolean> {
      return change(
        charge.orderId,
        now,
        async (tx) => {
          const [order] = await tx
            .select()
            .from(familyOrders)
            .where(eq(familyOrders.id, charge.orderId))
          if (
            order?.state !== 'awaiting_payment' ||
            order.snapshotInvalidAt ||
            !readOrderSnapshot(order).ok
          )
            return false
          const rows = await tx
            .update(orderCharges)
            .set({
              attemptedAt: sql`coalesce(${orderCharges.attemptedAt}, ${now.toISOString()}::timestamptz)`,
              updatedAt: now,
            })
            .where(
              and(
                eq(orderCharges.id, charge.id),
                eq(orderCharges.orderId, charge.orderId),
                eq(orderCharges.state, 'pending'),
              ),
            )
            .returning({ id: orderCharges.id })
          return rows.length > 0
        },
        authorization,
      )
    },

    async recordDispatch(
      charge: Pick<ChargeRow, 'id' | 'orderId'>,
      result: Readonly<{
        paymentId: string | null
        subscriptionId: string | null
        initialOutcome: ChargeRow['initialOutcome']
      }>,
      now: Date,
    ) {
      await change(charge.orderId, now, async (tx) => {
        await tx
          .update(orderCharges)
          .set({
            state: 'dispatched',
            paymentId: result.paymentId,
            subscriptionId: result.subscriptionId,
            initialOutcome: result.initialOutcome,
            updatedAt: now,
          })
          .where(
            and(
              eq(orderCharges.id, charge.id),
              eq(orderCharges.orderId, charge.orderId),
              eq(orderCharges.state, 'pending'),
            ),
          )
      })
    },

    /**
     * Decisão 5: o que o pagamento estornado financiou. Os ciclos de assinatura (e as extras que
     * acompanham a mensalidade da base, em outros pedidos) apontam o pagamento na operação; a
     * cobrança avulsa financia as operações dos componentes dela que não são de ciclo. O pedido
     * entra mesmo sem operação ainda (estorno antes da confirmação).
     */
    async refundTargets(paymentId: string) {
      const byCycle = await db
        .select()
        .from(fulfillmentOperations)
        .where(eq(fulfillmentOperations.cyclePaymentId, paymentId))
      const charges = await db
        .select()
        .from(orderCharges)
        .where(eq(orderCharges.paymentId, paymentId))
      const cycles = await db
        .select({ orderId: orderCycles.orderId })
        .from(orderCycles)
        .where(eq(orderCycles.paymentId, paymentId))
      const oneTime = charges.filter((charge) => charge.kind === 'one_time')
      const byCharge = oneTime.length
        ? (
            await db
              .select()
              .from(fulfillmentOperations)
              .where(
                and(
                  inArray(
                    fulfillmentOperations.orderId,
                    oneTime.map((charge) => charge.orderId),
                  ),
                  isNull(fulfillmentOperations.cyclePaymentId),
                ),
              )
          ).filter((operation) =>
            oneTime.some(
              (charge) =>
                charge.orderId === operation.orderId &&
                charge.componentIds.includes(operation.componentId),
            ),
          )
        : []
      const operations = [...byCycle, ...byCharge].sort(
        (a, b) =>
          a.orderId.localeCompare(b.orderId) ||
          a.componentId.localeCompare(b.componentId) ||
          a.generation - b.generation,
      )
      const orderIds = [
        ...new Set([
          ...charges.map((charge) => charge.orderId),
          ...cycles.map((cycle) => cycle.orderId),
          ...operations.map((operation) => operation.orderId),
        ]),
      ]
      const orders = orderIds.length
        ? await db
            .select({ id: familyOrders.id, accountId: familyOrders.accountId })
            .from(familyOrders)
            .where(inArray(familyOrders.id, orderIds))
        : []
      return { orders, operations }
    },

    async chargeForPayment(paymentId: string | null, subscriptionId: string | null) {
      if (paymentId) {
        const [byPayment] = await db
          .select()
          .from(orderCharges)
          .where(eq(orderCharges.paymentId, paymentId))
        if (byPayment) return byPayment
      }
      if (!subscriptionId) return null
      const [bySubscription] = await db
        .select()
        .from(orderCharges)
        .where(eq(orderCharges.subscriptionId, subscriptionId))
      return bySubscription ?? null
    },

    /**
     * Cobrança cuja resposta se perdeu: o pagamento existe no Payments com o id da cobrança na
     * `metadata`. Só adota se ela é deste pedido, foi mesmo tentada, nunca foi ligada a outro
     * pagamento e tem o mesmo valor.
     */
    async adoptPayment(
      input: Readonly<{
        orderId: string
        chargeId: string
        amountCents: number
        paymentId: string
        subscriptionId: string | null
      }>,
      now: Date,
    ): Promise<ChargeRow | null> {
      return change(input.orderId, now, async (tx) => {
        const [adopted] = await tx
          .update(orderCharges)
          .set({
            paymentId: input.paymentId,
            subscriptionId: input.subscriptionId,
            state: sql`case when ${orderCharges.state} = 'pending' then 'dispatched' else ${orderCharges.state} end`,
            updatedAt: now,
          })
          .where(
            and(
              eq(orderCharges.id, input.chargeId),
              eq(orderCharges.orderId, input.orderId),
              // O pagamento perdido é o da primeira cobrança: a reduzida pelo crédito, se houver.
              eq(
                sql`coalesce(${orderCharges.firstChargeCents}, ${orderCharges.amountCents})`,
                input.amountCents,
              ),
              eq(orderCharges.kind, input.subscriptionId ? 'subscription' : 'one_time'),
              inArray(orderCharges.state, ['pending', 'failed']),
              isNotNull(orderCharges.attemptedAt),
              isNull(orderCharges.paymentId),
              isNull(orderCharges.subscriptionId),
            ),
          )
          .returning()
        return adopted ?? null
      })
    },

    /**
     * Dinheiro confirmado. Financiamento, ciclo, operação de entrega e estado mudam na mesma
     * transação; repetir o mesmo pagamento não muda nada. Se a cobrança já tinha sido encerrada,
     * os componentes dela param em revisão: o valor entrou, mas o pedido não vale mais sozinho.
     */
    async recordPayment(
      input: Readonly<{
        orderId: string
        chargeId: string
        paymentId: string
        paidAt: Date
        access: SubscriptionCycleAccess | null
      }>,
      now: Date,
    ) {
      await change(input.orderId, now, async (tx) => {
        const [charge] = await tx
          .select()
          .from(orderCharges)
          .where(and(eq(orderCharges.id, input.chargeId), eq(orderCharges.orderId, input.orderId)))
        if (!charge) throw new FamilyOrderConflictError('Cobrança fora do pedido.')
        if (charge.kind === 'subscription') {
          const cycles = await tx
            .select()
            .from(orderCycles)
            .where(eq(orderCycles.chargeId, charge.id))
          const known = cycles.find((item) => item.paymentId === input.paymentId)
          const verified = input.access?.kind === 'VERIFIED_PERIOD' ? input.access.period : null
          if (!known) {
            // Dinheiro pago não demonstra a âncora da recorrência, inclusive
            // na primeira captura ou com notificações fora de ordem.
            await tx.insert(orderCycles).values({
              paymentId: input.paymentId,
              orderId: input.orderId,
              chargeId: charge.id,
              paidAt: input.paidAt,
              state: verified ? 'verified' : 'awaiting_period',
              period: verified,
              createdAt: now,
              updatedAt: now,
            })
          } else if (known.state === 'awaiting_period' && verified)
            await tx
              .update(orderCycles)
              .set({ state: 'verified', period: verified, updatedAt: now })
              .where(eq(orderCycles.paymentId, known.paymentId))
        }
        if (charge.state === 'paid') return
        const paymentId = charge.paymentId ?? input.paymentId
        await tx
          .update(orderCharges)
          .set({ state: 'paid', paymentId, updatedAt: now })
          .where(eq(orderCharges.id, charge.id))
        await tx
          .update(orderFundings)
          .set({ state: 'confirmed', confirmedAt: input.paidAt, paymentId })
          .where(and(eq(orderFundings.chargeId, charge.id), ne(orderFundings.state, 'confirmed')))
        if (charge.state === 'failed')
          await tx
            .update(purchasedComponents)
            .set({ reviewReason: LATE_PAYMENT_REASON })
            .where(
              and(
                eq(purchasedComponents.orderId, input.orderId),
                inArray(purchasedComponents.componentId, charge.componentIds),
              ),
            )
      })
    },

    /**
     * Cobrança recusada ou vencida. Se nada mais foi cobrado nem tentado, o pedido inteiro é
     * encerrado e a família pode comprar de novo. Cobrança paga nunca é encerrada aqui.
     */
    /** Assinatura da base encerrada (cancelada a pedido ou pela operadora): as extras param. */
    async endRecurringRiders(charge: Pick<ChargeRow, 'id' | 'orderId'>, now: Date) {
      return change(charge.orderId, now, (tx) => endRidersOfCharge(tx, charge.id, now))
    },

    /** Versão da base no ciclo que esta geração da extra entrega (`null` = não conferível). */
    riderBaseVersion: (
      operation: Pick<OperationRow, 'orderId' | 'componentId' | 'cyclePaymentId'>,
    ) => riderBaseVersion(db, operation),

    async closeCharge(charge: Pick<ChargeRow, 'id' | 'orderId'>, now: Date) {
      await change(charge.orderId, now, async (tx) => {
        const [closed] = await tx
          .update(orderCharges)
          .set({ state: 'failed', updatedAt: now })
          .where(
            and(
              eq(orderCharges.id, charge.id),
              inArray(orderCharges.state, ['pending', 'dispatched']),
            ),
          )
          .returning()
        if (!closed) return
        await failFundings(tx, charge.orderId, eq(orderFundings.chargeId, charge.id))
        if (closed.kind === 'one_time')
          await failFundings(tx, charge.orderId, eq(orderFundings.sourceKind, 'credit'))
        const charges = await tx
          .select()
          .from(orderCharges)
          .where(eq(orderCharges.orderId, charge.orderId))
        const untouched = charges.every(
          (item) => item.state === 'failed' || (item.state === 'pending' && !item.attemptedAt),
        )
        if (!untouched) return
        await tx
          .update(orderCharges)
          .set({ state: 'failed', updatedAt: now })
          .where(and(eq(orderCharges.orderId, charge.orderId), eq(orderCharges.state, 'pending')))
        await failFundings(tx, charge.orderId)
      })
    },

    /** Só a recusa durável do Payments prova que esta operação nunca reservou crédito. */
    async creditReservationRefused(orderId: string, now: Date): Promise<boolean> {
      return change(orderId, now, async (tx) => {
        const [order] = await tx.select().from(familyOrders).where(eq(familyOrders.id, orderId))
        if (
          order?.creditState !== 'pending' ||
          order.creditApplicationId ||
          !['awaiting_payment', 'canceled', 'expired'].includes(order.state) ||
          (await hasAttemptedCharge(tx, orderId))
        )
          return false
        await tx
          .update(familyOrders)
          .set({
            state: order.state === 'expired' ? 'expired' : 'canceled',
            creditState: 'released',
            updatedAt: now,
          })
          .where(eq(familyOrders.id, orderId))
        await tx
          .update(orderCharges)
          .set({ state: 'failed', updatedAt: now })
          .where(and(eq(orderCharges.orderId, orderId), eq(orderCharges.state, 'pending')))
        await failFundings(tx, orderId)
        return true
      })
    },

    /** A missing dispatch receipt does not prove that an attempted charge was never created. */
    async closeUncharged(orderId: string, state: 'canceled' | 'expired', now: Date) {
      return change(orderId, now, async (tx) => {
        if (await hasAttemptedCharge(tx, orderId)) return false
        const [order] = await tx
          .update(familyOrders)
          .set({ state, updatedAt: now })
          .where(and(eq(familyOrders.id, orderId), eq(familyOrders.state, 'awaiting_payment')))
          .returning({ id: familyOrders.id })
        if (!order) return false
        await tx
          .update(orderCharges)
          .set({ state: 'failed', updatedAt: now })
          .where(and(eq(orderCharges.orderId, orderId), eq(orderCharges.state, 'pending')))
        await failFundings(tx, orderId)
        return true
      })
    },

    /** Refaz a derivação (retomada da compra): completa o que um processo interrompido deixou. */
    settle: (orderId: string, now: Date) => change(orderId, now, async () => undefined),

    /** Only never-attempted intentions expire; uncertain execution retains the family lock. */
    async staleOrders(cutoff: Date, limit = 50) {
      const rows = await db
        .select({ id: familyOrders.id })
        .from(familyOrders)
        .where(
          and(
            eq(familyOrders.state, 'awaiting_payment'),
            lt(familyOrders.createdAt, cutoff),
            sql`exists (select 1 from ${orderCharges} where ${orderCharges.orderId} = ${familyOrders.id} and ${orderCharges.state} = 'pending')`,
            sql`not exists (select 1 from ${orderCharges} where ${orderCharges.orderId} = ${familyOrders.id}
              and (${orderCharges.state} in ('dispatched', 'paid') or (${orderCharges.state} = 'pending' and ${orderCharges.attemptedAt} is not null)))`,
          ),
        )
        .orderBy(asc(familyOrders.createdAt))
        .limit(limit)
      return rows.map((row) => row.id)
    },

    /**
     * Marca a rodada antes do RPC: erro não mantém os primeiros pedidos sempre na frente.
     * Recência só agenda retomada; a operação idempotente do Payments continua sendo a cerca.
     */
    /** Recência agenda leituras; nunca constitui prova financeira ou liberação de UNKNOWN. */
    async claimPaymentLookups(input: Readonly<{ cutoff: Date; now: Date; limit: number }>) {
      return db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(orderCharges)
          .where(
            and(
              eq(orderCharges.kind, 'one_time'),
              inArray(orderCharges.state, ['pending', 'dispatched', 'failed']),
              isNotNull(orderCharges.attemptedAt),
              lt(orderCharges.updatedAt, input.cutoff),
            ),
          )
          .orderBy(asc(orderCharges.updatedAt), asc(orderCharges.id))
          .limit(input.limit)
          .for('update', { skipLocked: true })
        if (rows.length)
          await tx
            .update(orderCharges)
            .set({ updatedAt: input.now })
            .where(
              inArray(
                orderCharges.id,
                rows.map((row) => row.id),
              ),
            )
        return rows
      })
    },

    async claimCreditDue(input: Readonly<{ cutoff: Date; now: Date; limit: number }>) {
      const { cutoff, now, limit } = input
      const charge = (condition: SQL) =>
        sql`exists (select 1 from ${orderCharges} where ${orderCharges.orderId} = ${familyOrders.id} and ${condition})`
      const open = (kind: 'one_time' | 'subscription') =>
        charge(
          sql`${orderCharges.kind} = ${kind} and ${orderCharges.state} in ('pending', 'dispatched')`,
        )
      return db.transaction(async (tx) => {
        const rows = await tx
          .select({ id: familyOrders.id })
          .from(familyOrders)
          .where(
            and(
              lt(familyOrders.updatedAt, cutoff),
              isNull(familyOrders.snapshotInvalidAt),
              notExists(sql`(select 1 from ${purchasedComponents}
              where ${purchasedComponents.orderId}=${familyOrders.id}
              and ${purchasedComponents.creditCents}>0 and ${purchasedComponents.reviewReason} is not null)`),
              or(
                eq(familyOrders.creditState, 'pending'),
                and(
                  eq(familyOrders.creditState, 'reserved'),
                  or(
                    sql`exists (select 1 from ${orderFundings} where ${orderFundings.orderId} = ${familyOrders.id} and ${orderFundings.sourceKind} = 'credit' and ${orderFundings.state} = 'failed')`,
                    sql`case when ${charge(sql`${orderCharges.kind} = 'one_time'`)} then not ${open('one_time')} else not ${open('subscription')} end`,
                  ),
                ),
              ),
            ),
          )
          .orderBy(asc(familyOrders.updatedAt), asc(familyOrders.id))
          .limit(limit)
          .for('update', { skipLocked: true })
        if (rows.length)
          await tx
            .update(familyOrders)
            .set({ updatedAt: now })
            .where(
              inArray(
                familyOrders.id,
                rows.map((row) => row.id),
              ),
            )
        return rows.map((row) => row.id)
      })
    },

    /**
     * Reivindica operações de entrega (várias réplicas: `SKIP LOCKED` + lease). Uma geração só sai
     * depois que todas as anteriores do componente foram concluídas: a versão da fonte no Members
     * acompanha a geração. O `attempts` devolvido é a cerca de quem reivindicou.
     */
    async claimOperations(
      input: Readonly<{ now: Date; limit: number; leaseMs: number; orderId?: string }>,
    ): Promise<OperationRow[]> {
      const earlier = alias(fulfillmentOperations, 'earlier')
      return db.transaction(async (tx) => {
        const rows = await tx
          .select({ id: fulfillmentOperations.id })
          .from(fulfillmentOperations)
          .where(
            and(
              input.orderId ? eq(fulfillmentOperations.orderId, input.orderId) : undefined,
              inArray(fulfillmentOperations.state, ['pending', 'running']),
              or(
                isNull(fulfillmentOperations.leaseUntil),
                lt(fulfillmentOperations.leaseUntil, input.now),
              ),
              notExists(
                tx
                  .select({ one: sql`1` })
                  .from(earlier)
                  .where(
                    and(
                      eq(earlier.orderId, fulfillmentOperations.orderId),
                      eq(earlier.componentId, fulfillmentOperations.componentId),
                      lt(earlier.generation, fulfillmentOperations.generation),
                      ne(earlier.state, 'completed'),
                    ),
                  ),
              ),
            ),
          )
          .orderBy(asc(fulfillmentOperations.createdAt), asc(fulfillmentOperations.id))
          .limit(input.limit)
          .for('update', { skipLocked: true })
        if (!rows.length) return []
        return tx
          .update(fulfillmentOperations)
          .set({
            state: 'running',
            leaseUntil: new Date(input.now.getTime() + input.leaseMs),
            attempts: sql`${fulfillmentOperations.attempts} + 1`,
            updatedAt: input.now,
          })
          .where(
            inArray(
              fulfillmentOperations.id,
              rows.map((row) => row.id),
            ),
          )
          .returning()
      })
    },

    /**
     * Grava o desfecho da entrega. Só quem ainda tem a reivindicação escreve; a exceção é o recibo
     * `completed`, que é verdade no Members seja qual for a tentativa que o trouxe.
     */
    async finishOperation(
      operation: Pick<OperationRow, 'id' | 'orderId' | 'attempts'>,
      outcome:
        | Readonly<{ receipt: ComponentFulfillmentReceipt }>
        | Readonly<{ retryAt: Date; error: string }>,
      now: Date,
    ): Promise<boolean> {
      return change(operation.orderId, now, async (tx) => {
        const state: FulfillmentOperationState =
          'receipt' in outcome ? outcome.receipt.status : 'pending'
        const rows = await tx
          .update(fulfillmentOperations)
          .set(
            'receipt' in outcome
              ? {
                  state,
                  receipt: outcome.receipt,
                  leaseUntil: null,
                  lastError: null,
                  updatedAt: now,
                }
              : {
                  state,
                  leaseUntil: outcome.retryAt,
                  lastError: outcome.error.slice(0, 500),
                  updatedAt: now,
                },
          )
          .where(
            state === 'completed'
              ? and(
                  eq(fulfillmentOperations.id, operation.id),
                  ne(fulfillmentOperations.state, 'completed'),
                )
              : and(
                  eq(fulfillmentOperations.id, operation.id),
                  eq(fulfillmentOperations.state, 'running'),
                  eq(fulfillmentOperations.attempts, operation.attempts),
                ),
          )
          .returning({ id: fulfillmentOperations.id })
        return rows.length > 0
      })
    },

    /**
     * Dinheiro confirmado há mais que o limite sem a entrega correspondente (renovação inclusive)
     * e tudo que está em revisão. Pedido que só espera pagamento não entra.
     */
    async attention(cutoff: Date, pagination: AttentionInput) {
      const before = sql`${cutoff.toISOString()}::timestamptz`
      const rows = await db
        .select({
          id: familyOrders.id,
          createdAt: sql<string>`to_char(${familyOrders.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        })
        .from(familyOrders)
        .where(
          and(
            pagination.after
              ? sql`(${familyOrders.createdAt}, ${familyOrders.id}) >
            (${pagination.after.createdAt}::timestamptz, ${pagination.after.orderId}::uuid)`
              : undefined,
            or(
              eq(familyOrders.state, 'needs_review'),
              sql`(${familyOrders.reviewReason} is null and ${familyOrders.snapshotInvalidAt} is null
                and exists (select 1 from ${orderCycles} c
                  inner join ${orderCharges} ch on ch.id=c.charge_id and ch.order_id=c.order_id
                  inner join ${purchasedComponents} pc on pc.order_id=c.order_id
                    and ch.component_ids @> jsonb_build_array(pc.component_id::text)
                  where c.order_id=${familyOrders.id} and c.state='verified' and c.period is not null
                    and c.created_at < ${before} and ch.kind='subscription'
                    and pc.funding_kind='recurring' and pc.funding_state='funded' and pc.review_reason is null
                    and not exists (select 1 from ${fulfillmentOperations} o
                      where o.order_id=c.order_id and o.component_id=pc.component_id
                        and o.cycle_payment_id=c.payment_id)))`,
              sql`exists (select 1 from ${orderFundings} f
              inner join ${purchasedComponents} c on c.order_id=f.order_id and c.component_id=f.component_id
              where f.order_id=${familyOrders.id} and f.source_kind='payment' and f.state='confirmed'
              and f.confirmed_at < ${before} and c.funding_state='pending')`,
              sql`exists (select 1 from ${fulfillmentOperations} where ${fulfillmentOperations.orderId} = ${familyOrders.id} and ${fulfillmentOperations.state} <> 'completed' and ${fulfillmentOperations.createdAt} < ${before})`,
              sql`exists (select 1 from ${orderCycles} where ${orderCycles.orderId} = ${familyOrders.id} and ${orderCycles.state} = 'awaiting_period' and ${orderCycles.createdAt} < ${before})`,
              sql`exists (select 1 from ${purchasedComponents} where ${purchasedComponents.orderId} = ${familyOrders.id} and ${purchasedComponents.fundingState} = 'funded' and ${purchasedComponents.fundedAt} < ${before} and not exists (select 1 from ${fulfillmentOperations} where ${fulfillmentOperations.orderId} = ${purchasedComponents.orderId} and ${fulfillmentOperations.componentId} = ${purchasedComponents.componentId}))`,
            ),
          ),
        )
        .orderBy(asc(familyOrders.createdAt), asc(familyOrders.id))
        .limit(pagination.limit + 1)
      const page = rows.slice(0, pagination.limit)
      const last = page.at(-1)
      return {
        ids: page.map((row) => row.id),
        nextCursor:
          rows.length > pagination.limit && last
            ? { createdAt: last.createdAt, orderId: last.id }
            : null,
      }
    },
  }
}
export type FamilyOrderStore = ReturnType<typeof createFamilyOrderStore>
