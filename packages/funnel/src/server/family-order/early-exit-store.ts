import {
  type FamilyEarlyExitLine,
  FamilyEarlyExitLineSchema,
  type FamilyEarlyExitView,
} from '@sistemazero/core/commerce/family-order'
import type { PurchasedOfferComponent } from '@sistemazero/core/family-commerce'
import { and, asc, desc, eq, inArray, lt, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import {
  componentEarlyExits,
  familyOrders,
  fulfillmentOperations,
  orderFundings,
  purchasedComponents,
} from '../../db/schema'
import {
  type EarlyExitMoney,
  type EarlyExitStore,
  earlyExitRole,
  earlyExitState,
} from './early-exit'
import { FamilyOrderConflictError } from './ports'
import { readOrderSnapshot } from './snapshot'

type Row = typeof componentEarlyExits.$inferSelect
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

function view(row: Row): FamilyEarlyExitView {
  return {
    operationId: row.operationId,
    familyId: row.familyId,
    orderId: row.orderId,
    componentId: row.componentId,
    actorId: row.actorId,
    reason: row.reason,
    endsAt: row.endsAt.toISOString(),
    state: row.state,
    note: row.note,
    // A linha gravada é conferida na leitura: valor inválido nunca vira devolução.
    lines: row.lines.map((line) => FamilyEarlyExitLineSchema.parse(line)),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

/** Componente do snapshot conferido (contrato e hash); snapshot inválido não entra. */
function componentOf(
  order: Readonly<{ id: string; snapshot: unknown; snapshotSha256: string }>,
  componentId: string,
): PurchasedOfferComponent | null {
  const read = readOrderSnapshot(order)
  return read.ok ? (read.snapshot.components.find((item) => item.id === componentId) ?? null) : null
}

/** Dinheiro confirmado por componente: só pagamentos (crédito não é dinheiro devolvido). */
async function moneyOf(
  db: Pick<Database, 'select'>,
  pairs: readonly Readonly<{ orderId: string; componentId: string }>[],
): Promise<Map<string, { paymentIds: (string | null)[]; paidCents: number }>> {
  const result = new Map<string, { paymentIds: (string | null)[]; paidCents: number }>()
  const orderIds = [...new Set(pairs.map((pair) => pair.orderId))]
  if (!orderIds.length) return result
  const rows = await db
    .select({
      orderId: orderFundings.orderId,
      componentId: orderFundings.componentId,
      paymentId: orderFundings.paymentId,
      amountCents: orderFundings.amountCents,
    })
    .from(orderFundings)
    .where(
      and(
        inArray(orderFundings.orderId, orderIds),
        eq(orderFundings.sourceKind, 'payment'),
        eq(orderFundings.state, 'confirmed'),
      ),
    )
  for (const row of rows) {
    const key = `${row.orderId}:${row.componentId}`
    const current = result.get(key) ?? { paymentIds: [], paidCents: 0 }
    // Financiamento confirmado sem pagamento conhecido fica para a equipe conferir.
    current.paymentIds.push(row.paymentId)
    current.paidCents += row.amountCents
    result.set(key, current)
  }
  return result
}

export function createEarlyExitStore(db: Database): EarlyExitStore {
  async function locked<T>(operationId: string, effect: (row: Row, tx: Tx) => Promise<T>) {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(componentEarlyExits)
        .where(eq(componentEarlyExits.operationId, operationId))
        .for('update')
      if (!row) throw new FamilyOrderConflictError('Saída antecipada não encontrada.')
      return effect(row, tx)
    })
  }

  /** A extra aponta uma base real da mesma família; preço ou prazo restante não provam anual. */
  async function annualParentOf(
    order: typeof familyOrders.$inferSelect,
    component: PurchasedOfferComponent,
  ): Promise<boolean> {
    if (component.delivery.kind !== 'family_profile_extension') return false
    const parent = component.delivery.parent
    if (parent.kind === 'purchase_component') {
      const base = componentOf(order, parent.componentId)
      const [funding] = await db
        .select({ kind: purchasedComponents.fundingKind, state: purchasedComponents.fundingState })
        .from(purchasedComponents)
        .where(
          and(
            eq(purchasedComponents.orderId, order.id),
            eq(purchasedComponents.componentId, parent.componentId),
          ),
        )
        .limit(1)
      return (
        base !== null && funding?.state === 'funded' && earlyExitRole(base, funding.kind) === 'base'
      )
    }
    if (component.duration.kind !== 'co_termed') return false
    // Uma licença pode ter renovações. O contrato precisa explicar o mesmo término adquirido
    // pela extra; uma compra anual antiga da família não torna anual uma base mensal atual.
    const rows = await db
      .select({
        order: familyOrders,
        componentId: fulfillmentOperations.componentId,
        fundingKind: purchasedComponents.fundingKind,
      })
      .from(fulfillmentOperations)
      .innerJoin(familyOrders, eq(familyOrders.id, fulfillmentOperations.orderId))
      .innerJoin(
        purchasedComponents,
        and(
          eq(purchasedComponents.orderId, fulfillmentOperations.orderId),
          eq(purchasedComponents.componentId, fulfillmentOperations.componentId),
        ),
      )
      .where(
        and(
          eq(familyOrders.familyId, order.familyId),
          eq(fulfillmentOperations.state, 'completed'),
          eq(purchasedComponents.fundingState, 'funded'),
          sql`${fulfillmentOperations.receipt}->'source'->>'id' = ${parent.licenseId}`,
          sql`(${fulfillmentOperations.period}->>'endsAt')::timestamptz = ${component.duration.endsAt}::timestamptz`,
        ),
      )
      .limit(201)
    if (rows.length > 200)
      throw new FamilyOrderConflictError('Histórico da base exige conferência antes da saída.')
    const owners = new Map(rows.map((row) => [`${row.order.id}:${row.componentId}`, row]))
    if (owners.size !== 1) return false
    const source = [...owners.values()][0]
    if (!source) return false
    const base = componentOf(source.order, source.componentId)
    return base !== null && earlyExitRole(base, source.fundingKind) === 'base'
  }

  return {
    async componentFacts(orderId, componentId) {
      const [row] = await db
        .select({
          order: familyOrders,
          fundingKind: purchasedComponents.fundingKind,
          fundingState: purchasedComponents.fundingState,
          reviewReason: purchasedComponents.reviewReason,
        })
        .from(purchasedComponents)
        .innerJoin(familyOrders, eq(familyOrders.id, purchasedComponents.orderId))
        .where(
          and(
            eq(purchasedComponents.orderId, orderId),
            eq(purchasedComponents.componentId, componentId),
          ),
        )
      if (!row) return null
      const component = componentOf(row.order, componentId)
      if (!component) return null
      const [operation] = await db
        .select({ period: fulfillmentOperations.period })
        .from(fulfillmentOperations)
        .where(
          and(
            eq(fulfillmentOperations.orderId, orderId),
            eq(fulfillmentOperations.componentId, componentId),
            eq(fulfillmentOperations.state, 'completed'),
            eq(fulfillmentOperations.generation, 1),
          ),
        )
      const period =
        operation?.period?.endsAt != null
          ? { startsAt: operation.period.startsAt, endsAt: operation.period.endsAt }
          : null
      // Mesma régua dos avisos do anual: renovação paga da família começando no fim deste período.
      const renewal = period
        ? await db.execute<{ found: number }>(sql`
            select 1 as found from funil.family_orders r
            join funil.purchased_components rc
              on rc.order_id = r.id and rc.funding_state = 'funded'
            cross join lateral jsonb_array_elements(r.snapshot->'components') as rv(value)
            where r.family_id = ${row.order.familyId}::uuid and r.id <> ${orderId}::uuid
              and rv.value->>'id' = rc.component_id::text
              and rv.value->'acquisition'->>'kind' = 'renew_license'
              and (rv.value->'acquisition'->>'acquiredStartsAt')::timestamptz
                = ${period.endsAt}::timestamptz
            limit 1`)
        : []
      return {
        familyId: row.order.familyId,
        component,
        annualParent: await annualParentOf(row.order, component),
        fundingKind: row.fundingKind,
        funded: row.fundingState === 'funded',
        reviewReason: row.reviewReason ?? row.order.reviewReason,
        period,
        renewalPaid: [...renewal].length > 0,
      }
    },

    async begin(input) {
      return db.transaction(async (tx) => {
        await tx
          .insert(componentEarlyExits)
          .values({
            operationId: input.operationId,
            familyId: input.familyId,
            orderId: input.orderId,
            componentId: input.componentId,
            actorId: input.actorId,
            reason: input.reason,
            endsAt: input.endsAt,
            state: 'requested',
            note: null,
            lines: [],
            createdAt: input.now,
            updatedAt: input.now,
          })
          .onConflictDoNothing()
        const [row] = await tx
          .select()
          .from(componentEarlyExits)
          .where(eq(componentEarlyExits.operationId, input.operationId))
        if (
          !row ||
          row.orderId !== input.orderId ||
          row.componentId !== input.componentId ||
          row.reason !== input.reason
        )
          throw new FamilyOrderConflictError('Esta saída já foi pedida com outros dados.')
        return view(row)
      })
    },

    async get(operationId) {
      const [row] = await db
        .select()
        .from(componentEarlyExits)
        .where(eq(componentEarlyExits.operationId, operationId))
      return row ? view(row) : null
    },

    async sourceMoney(sourceIds) {
      const result = new Map<string, EarlyExitMoney[]>()
      if (!sourceIds.length) return result
      const rows = await db
        .select({
          orderId: fulfillmentOperations.orderId,
          componentId: fulfillmentOperations.componentId,
          sourceId: sql<string>`${fulfillmentOperations.receipt}->'source'->>'id'`,
        })
        .from(fulfillmentOperations)
        .where(
          and(
            eq(fulfillmentOperations.state, 'completed'),
            inArray(sql`${fulfillmentOperations.receipt}->'source'->>'id'`, [...sourceIds]),
          ),
        )
      const owners = new Map<string, Map<string, { orderId: string; componentId: string }>>()
      for (const row of rows) {
        const pairs = owners.get(row.sourceId) ?? new Map()
        pairs.set(`${row.orderId}:${row.componentId}`, row)
        owners.set(row.sourceId, pairs)
      }
      const money = await moneyOf(
        db,
        [...owners.values()].flatMap((pairs) => [...pairs.values()]),
      )
      for (const [sourceId, pairs] of owners)
        result.set(
          sourceId,
          [...pairs.values()].map((pair) => {
            const paid = money.get(`${pair.orderId}:${pair.componentId}`)
            return {
              orderId: pair.orderId,
              componentId: pair.componentId,
              paymentIds: paid?.paymentIds ?? [],
              paidCents: paid?.paidCents ?? 0,
            }
          }),
        )
      return result
    },

    async refundedBefore(operationId, pairs) {
      const result = new Map<string, number>()
      if (!pairs.length) return result
      const rows = await db
        .select({ lines: componentEarlyExits.lines, operationId: componentEarlyExits.operationId })
        .from(componentEarlyExits)
        .where(
          inArray(componentEarlyExits.orderId, [...new Set(pairs.map((pair) => pair.orderId))]),
        )
      const wanted = new Set(pairs.map((pair) => `${pair.orderId}:${pair.componentId}`))
      for (const row of rows) {
        if (row.operationId === operationId) continue
        for (const line of row.lines) {
          const key = `${line.orderId}:${line.componentId}`
          if (!wanted.has(key) || line.refundState === 'rejected') continue
          result.set(key, (result.get(key) ?? 0) + line.refundCents)
        }
      }
      return result
    },

    async settle(operationId, input, now) {
      return locked(operationId, async (row, tx) => {
        if (row.state !== 'requested') return view(row)
        const [updated] = await tx
          .update(componentEarlyExits)
          .set({ state: input.state, note: input.note, lines: input.lines, updatedAt: now })
          .where(eq(componentEarlyExits.operationId, operationId))
          .returning()
        if (!updated) throw new FamilyOrderConflictError('Saída antecipada não encontrada.')
        return view(updated)
      })
    },

    async updateLine(operationId, sourceId, patch, now) {
      return locked(operationId, async (row, tx) => {
        const lines = view(row).lines
        const index = lines.findIndex((line) => line.sourceId === sourceId)
        const current = lines[index]
        if (current?.refundState !== 'pending') return view(row)
        const next: FamilyEarlyExitLine[] = lines.map((line, position) =>
          position === index ? FamilyEarlyExitLineSchema.parse({ ...line, ...patch }) : line,
        )
        const [updated] = await tx
          .update(componentEarlyExits)
          .set({ lines: next, state: earlyExitState(next), updatedAt: now })
          .where(eq(componentEarlyExits.operationId, operationId))
          .returning()
        if (!updated) throw new FamilyOrderConflictError('Saída antecipada não encontrada.')
        return view(updated)
      })
    },

    async candidates(familyId, now) {
      const rows = await db
        .select({
          order: familyOrders,
          componentId: purchasedComponents.componentId,
          fundingKind: purchasedComponents.fundingKind,
          period: fulfillmentOperations.period,
        })
        .from(purchasedComponents)
        .innerJoin(familyOrders, eq(familyOrders.id, purchasedComponents.orderId))
        .innerJoin(
          fulfillmentOperations,
          and(
            eq(fulfillmentOperations.orderId, purchasedComponents.orderId),
            eq(fulfillmentOperations.componentId, purchasedComponents.componentId),
            eq(fulfillmentOperations.generation, 1),
            eq(fulfillmentOperations.state, 'completed'),
          ),
        )
        .where(
          and(
            eq(familyOrders.familyId, familyId),
            eq(purchasedComponents.fundingKind, 'one_time'),
            eq(purchasedComponents.fundingState, 'funded'),
            sql`${purchasedComponents.reviewReason} is null`,
            sql`(${fulfillmentOperations.period}->>'startsAt')::timestamptz <= ${now.toISOString()}::timestamptz`,
            sql`(${fulfillmentOperations.period}->>'endsAt')::timestamptz > ${now.toISOString()}::timestamptz`,
          ),
        )
        .orderBy(asc(familyOrders.createdAt), asc(purchasedComponents.position))
        .limit(200)
      const money = await moneyOf(
        db,
        rows.map((row) => ({ orderId: row.order.id, componentId: row.componentId })),
      )
      const candidates: EarlyExitCandidateFacts[] = []
      for (const row of rows) {
        const component = componentOf(row.order, row.componentId)
        const period = row.period
        if (!component || !period?.endsAt) continue
        const annualParent = await annualParentOf(row.order, component)
        if (!earlyExitRole(component, row.fundingKind, annualParent)) continue
        const paid = money.get(`${row.order.id}:${row.componentId}`)
        candidates.push({
          orderId: row.order.id,
          componentId: row.componentId,
          component,
          annualParent,
          fundingKind: row.fundingKind,
          period: { startsAt: period.startsAt, endsAt: period.endsAt },
          paymentIds: paid?.paymentIds ?? [],
          paidCents: paid?.paidCents ?? 0,
        })
      }
      return candidates
    },

    async list(familyId) {
      const rows = await db
        .select()
        .from(componentEarlyExits)
        .where(eq(componentEarlyExits.familyId, familyId))
        .orderBy(desc(componentEarlyExits.createdAt))
        .limit(200)
      return rows.map(view)
    },

    async due(cutoff, limit, attemptedAt) {
      // Tentativa durável, não ACK: uma dependência caída não prende sempre o mesmo prefixo.
      // A transação acaba ANTES de qualquer RPC; workers disputam só a seleção, não o provedor.
      return db.transaction(async (tx) => {
        const rows = await tx
          .select({ operationId: componentEarlyExits.operationId })
          .from(componentEarlyExits)
          .where(
            and(
              inArray(componentEarlyExits.state, ['requested', 'refunding']),
              lt(componentEarlyExits.updatedAt, cutoff),
            ),
          )
          .orderBy(asc(componentEarlyExits.updatedAt), asc(componentEarlyExits.operationId))
          .limit(limit)
          .for('update', { skipLocked: true })
        const ids = rows.map((row) => row.operationId)
        if (ids.length)
          await tx
            .update(componentEarlyExits)
            .set({ updatedAt: attemptedAt })
            .where(inArray(componentEarlyExits.operationId, ids))
        return ids
      })
    },
  }
}
