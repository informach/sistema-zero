import {
  ComponentFulfillmentReceiptSchema,
  canonicalEarlyExitAcceptance,
  EarlyExitAcceptanceRecordSchema,
  type FamilyEarlyExitLine,
  FamilyEarlyExitLineSchema,
  type FamilyEarlyExitView,
} from '@sistemazero/core/commerce/family-order'
import type { PurchasedOfferComponent } from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, desc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import {
  componentEarlyExits,
  familyOrders,
  fulfillmentOperations,
  orderFundings,
  purchasedComponents,
} from '../../db/schema'
import {
  type EarlyExitCandidateFacts,
  type EarlyExitMoney,
  type EarlyExitStore,
  earlyExitRole,
  earlyExitState,
} from './early-exit'
import { FamilyOrderConflictError } from './ports'
import { readOrderSnapshot } from './snapshot'
import { captureFamilyOrderState } from './store'

const noop = async () => {}
function acceptanceOf(row: Row) {
  if (!row.acceptanceRecord) return null
  const record = EarlyExitAcceptanceRecordSchema.parse(row.acceptanceRecord)
  if (
    record.recordHash !== sha256Hex(canonicalEarlyExitAcceptance(record)) ||
    record.command.operationId !== row.operationId ||
    record.command.orderId !== row.orderId ||
    record.command.componentId !== row.componentId ||
    record.command.reason !== row.reason ||
    record.familyId !== row.familyId ||
    record.operator.accountId !== row.actorId ||
    record.endsAt !== row.endsAt.toISOString()
  )
    throw new FamilyOrderConflictError('Aceite da saída inconsistente.')
  return record
}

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
  beforeSql = noop,
): Promise<Map<string, { paymentIds: (string | null)[]; paidCents: number }>> {
  const result = new Map<string, { paymentIds: (string | null)[]; paidCents: number }>()
  const orderIds = [...new Set(pairs.map((pair) => pair.orderId))]
  if (!orderIds.length) return result
  await beforeSql()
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
    reader: Pick<Database, 'select'> = db,
    beforeSql = noop,
  ): Promise<boolean> {
    if (component.delivery.kind !== 'family_profile_extension') return false
    const parent = component.delivery.parent
    if (parent.kind === 'purchase_component') {
      const base = componentOf(order, parent.componentId)
      await beforeSql()
      const [funding] = await reader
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
    await beforeSql()
    const rows = await reader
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
    async componentFacts(orderId, componentId, authority) {
      return authority.read(db, async (reader, beforeSql) => {
        await beforeSql()
        const [binding] = await reader
          .select({ familyId: familyOrders.familyId })
          .from(familyOrders)
          .where(eq(familyOrders.id, orderId))
        if (!binding) return null
        await beforeSql()
        const expectedState = await captureFamilyOrderState(reader, binding.familyId)
        await beforeSql()
        const [row] = await reader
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
        await beforeSql()
        const [operation] = await reader
          .select({
            id: fulfillmentOperations.id,
            receipt: fulfillmentOperations.receipt,
            period: fulfillmentOperations.period,
          })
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
        await beforeSql()
        const renewal = period
          ? await reader.execute<{ found: number }>(sql`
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
          expectedState,
          basis:
            period && operation?.receipt
              ? (() => {
                  const receipt = ComponentFulfillmentReceiptSchema.parse(operation.receipt)
                  if (receipt.status !== 'completed' || receipt.operationId !== operation.id)
                    throw new FamilyOrderConflictError(
                      'Entrega concluída sem recibo correlacionado.',
                    )
                  return {
                    sourceId: receipt.source.id,
                    sourceVersion: receipt.source.version,
                    fulfillmentOperationId: operation.id,
                    componentHash: sha256Hex(JSON.stringify(component)),
                    period,
                  }
                })()
              : null,
          component,
          annualParent: await annualParentOf(row.order, component, reader, beforeSql),
          fundingKind: row.fundingKind,
          funded: row.fundingState === 'funded',
          reviewReason: row.reviewReason ?? row.order.reviewReason,
          period,
          renewalPaid: [...renewal].length > 0,
        }
      })
    },

    async begin(input, authority) {
      authority.assertFor('early-exit', {
        operationId: input.operationId,
        orderId: input.orderId,
        componentId: input.componentId,
        reason: input.reason,
      })
      const result = await authority.write(db, async (tx, beforeSql) => {
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-order:${input.familyId}`},0))`,
        )
        await beforeSql()
        const [prior] = await tx
          .select()
          .from(componentEarlyExits)
          .where(eq(componentEarlyExits.operationId, input.operationId))
        if (prior) {
          if (
            prior.orderId !== input.orderId ||
            prior.componentId !== input.componentId ||
            prior.reason !== input.reason
          )
            throw new FamilyOrderConflictError('Esta saída já foi pedida com outros dados.')
          if (!acceptanceOf(prior))
            throw new FamilyOrderConflictError(
              'Pedido histórico sem aceite comprovado; requer revisão explícita.',
            )
          authority.assertCurrent()
          return view(prior)
        }
        await beforeSql()
        if ((await captureFamilyOrderState(tx, input.familyId)) !== input.expectedState)
          throw new FamilyOrderConflictError(
            'A família mudou durante a conferência; confira novamente.',
          )
        // Novos pedidos abertos, financiamento incerto ou renovação paga ainda não entregue
        // impedem aceitar a saída; o witness também cobre concorrência entre coleta e aceite.
        await beforeSql()
        const unsafe = await tx.execute(sql`select 1 from funil.family_orders o
          where o.family_id=${input.familyId}::uuid and (
            o.state='awaiting_payment' or exists(select 1 from funil.order_fundings f where f.order_id=o.id and f.state='pending')
            or exists(select 1 from funil.order_charges h where h.order_id=o.id and (h.state='dispatched' or (h.state='pending' and h.attempted_at is not null)))
            or exists(select 1 from funil.purchased_components p cross join lateral jsonb_array_elements(o.snapshot->'components') rv(value) where p.order_id=o.id and p.funding_state='funded' and rv.value->>'id'=p.component_id::text and rv.value->'acquisition'->>'kind'='renew_license' and (rv.value->'acquisition'->>'acquiredStartsAt')::timestamptz=${input.basis.period.endsAt}::timestamptz)
            or exists(select 1 from funil.purchased_components c where c.order_id=o.id and c.funding_state='funded' and c.delivery_state<>'completed')
          ) limit 1`)
        if (unsafe.length)
          throw new FamilyOrderConflictError(
            'Há outro pedido ou financiamento pendente na família; confira antes da saída.',
          )
        const acceptanceRecord = authority.acceptance({
          command: {
            operationId: input.operationId,
            orderId: input.orderId,
            componentId: input.componentId,
            reason: input.reason,
          },
          familyId: input.familyId,
          endsAt: input.endsAt.toISOString(),
          basis: input.basis,
        })
        await beforeSql()
        const [row] = await tx
          .insert(componentEarlyExits)
          .values({
            operationId: input.operationId,
            familyId: input.familyId,
            orderId: input.orderId,
            componentId: input.componentId,
            actorId: authority.actorId,
            reason: input.reason,
            endsAt: input.endsAt,
            state: 'requested',
            note: null,
            lines: [],
            acceptanceRecord,
            attemptedAt: null,
            createdAt: input.now,
            updatedAt: input.now,
          })
          .returning()
        if (!row) throw new FamilyOrderConflictError('Não foi possível registrar a saída.')
        authority.assertCurrent()
        return view(row)
      })
      authority.assertCurrent()
      return result
    },

    async get(operationId, authority) {
      const read = async (reader: Pick<Database, 'select'>, beforeSql = noop) => {
        await beforeSql()
        const [row] = await reader
          .select()
          .from(componentEarlyExits)
          .where(eq(componentEarlyExits.operationId, operationId))
        if (row && authority && authority.action !== 'early-exits' && !acceptanceOf(row))
          throw new FamilyOrderConflictError(
            'Pedido histórico sem aceite comprovado; requer revisão explícita.',
          )
        return row ? view(row) : null
      }
      return authority ? authority.read(db, read) : read(db)
    },
    async acceptance(operationId) {
      const [row] = await db
        .select()
        .from(componentEarlyExits)
        .where(eq(componentEarlyExits.operationId, operationId))
      return row ? acceptanceOf(row) : null
    },
    async rearm(operationId, authority) {
      authority.assertFor('early-exit-resume', { operationId })
      const result = await authority.write(db, async (tx) => {
        await authority.beforeSql(tx)
        const [row] = await tx
          .select()
          .from(componentEarlyExits)
          .where(eq(componentEarlyExits.operationId, operationId))
          .for('update')
        if (!row) throw new FamilyOrderConflictError('Saída antecipada não encontrada.')
        if (!acceptanceOf(row))
          throw new FamilyOrderConflictError(
            'Pedido histórico sem aceite comprovado; requer revisão explícita.',
          )
        if (row.state === 'requested' || row.state === 'refunding') {
          await authority.beforeSql(tx)
          await tx
            .update(componentEarlyExits)
            .set({ attemptedAt: null })
            .where(eq(componentEarlyExits.operationId, operationId))
        }
        authority.assertCurrent()
        return view(row)
      })
      authority.assertCurrent()
      return result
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

    async candidates(familyId, now, authority) {
      const read = async (reader: Pick<Database, 'select' | 'execute'>, beforeSql = noop) => {
        // O lote é de transporte, não de elegibilidade. A mesma RR/janela cobre toda a varredura.
        const eligible: Omit<EarlyExitCandidateFacts, 'paymentIds' | 'paidCents'>[] = []
        let cursor:
          | { createdAt: string; orderId: string; position: number; componentId: string }
          | undefined
        while (true) {
          await beforeSql()
          const rows = await reader
            .select({
              order: familyOrders,
              componentId: purchasedComponents.componentId,
              fundingKind: purchasedComponents.fundingKind,
              position: purchasedComponents.position,
              // Cursor SQL mantém microssegundos; Date de JS não é chave suficiente.
              createdAtKey: sql<string>`to_char(${familyOrders.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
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
                // Histórico integral, inclusive tuplas encerradas como linha da saída da base.
                // A lista Admin de200 é só apresentação e nunca prova ausência de saída anterior.
                sql`not exists(select 1 from ${componentEarlyExits} e
                where e.family_id=${familyId}::uuid and e.state<>'not_active' and (
                  (e.order_id=${purchasedComponents.orderId} and e.component_id=${purchasedComponents.componentId})
                  or exists(select 1 from jsonb_array_elements(e.lines) line(value)
                    where lower(line.value->>'orderId')=${purchasedComponents.orderId}::text
                    and lower(line.value->>'componentId')=${purchasedComponents.componentId}::text)
                ))`,
                cursor
                  ? sql`(${familyOrders.createdAt},${familyOrders.id},${purchasedComponents.position},${purchasedComponents.componentId}) > (${cursor.createdAt}::timestamptz,${cursor.orderId}::uuid,${cursor.position}::integer,${cursor.componentId}::uuid)`
                  : undefined,
              ),
            )
            .orderBy(
              asc(familyOrders.createdAt),
              asc(familyOrders.id),
              asc(purchasedComponents.position),
              asc(purchasedComponents.componentId),
            )
            .limit(200)
          // Cache restrito ao lote; validação/hash existentes, sem reler catálogo.
          const snapshots = new Map<string, ReturnType<typeof readOrderSnapshot>>()
          for (const row of rows) {
            let snapshot = snapshots.get(row.order.id)
            if (!snapshot) {
              snapshot = readOrderSnapshot(row.order)
              snapshots.set(row.order.id, snapshot)
            }
            if (!snapshot.ok) continue
            const component = snapshot.snapshot.components.find(
                (item) => item.id === row.componentId,
              ),
              period = row.period
            if (!component || !period?.endsAt) continue
            const annualParent = await annualParentOf(row.order, component, reader, beforeSql)
            if (!earlyExitRole(component, row.fundingKind, annualParent)) continue
            eligible.push({
              orderId: row.order.id,
              componentId: row.componentId,
              component,
              annualParent,
              fundingKind: row.fundingKind,
              period: { startsAt: period.startsAt, endsAt: period.endsAt },
            })
            if (eligible.length > 200)
              throw new FamilyOrderConflictError(
                'Mais de 200 componentes anuais disponíveis; o inventário exige conferência antes da saída.',
              )
          }
          const last = rows.at(-1)
          if (rows.length < 200 || !last) break
          cursor = {
            createdAt: last.createdAtKey,
            orderId: last.order.id,
            position: last.position,
            componentId: last.componentId,
          }
        }
        const money = await moneyOf(reader, eligible, beforeSql)
        return eligible.map((fact) => {
          const paid = money.get(`${fact.orderId}:${fact.componentId}`)
          return { ...fact, paymentIds: paid?.paymentIds ?? [], paidCents: paid?.paidCents ?? 0 }
        })
      }
      return authority ? authority.read(db, read) : read(db)
    },

    async list(familyId, authority) {
      const read = async (reader: Pick<Database, 'select'>, beforeSql = noop) => {
        await beforeSql()
        const rows = await reader
          .select()
          .from(componentEarlyExits)
          .where(eq(componentEarlyExits.familyId, familyId))
          .orderBy(desc(componentEarlyExits.createdAt))
          .limit(200)
        return rows.map(view)
      }
      return authority ? authority.read(db, read) : read(db)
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
              or(
                isNull(componentEarlyExits.attemptedAt),
                lt(componentEarlyExits.attemptedAt, cutoff),
              ),
            ),
          )
          .orderBy(
            sql`${componentEarlyExits.attemptedAt} asc nulls first`,
            asc(componentEarlyExits.createdAt),
            asc(componentEarlyExits.operationId),
          )
          .limit(limit)
          .for('update', { skipLocked: true })
        const ids = rows.map((row) => row.operationId)
        if (ids.length)
          await tx
            .update(componentEarlyExits)
            .set({ attemptedAt, updatedAt: attemptedAt })
            .where(inArray(componentEarlyExits.operationId, ids))
        return ids
      })
    },
  }
}
