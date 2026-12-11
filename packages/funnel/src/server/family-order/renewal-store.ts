import { FamilyRenewalReceiptSchema } from '@sistemazero/core/commerce/family-renewal'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { and, eq, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { familyOrders, familyRenewalRequests, orderCharges } from '../../db/schema'
import { FamilyOrderConflictError, FamilyOrderNotFoundError } from './ports'
import type { FamilyRenewalStore } from './renewal'
import {
  readFamilyRenewalContract as contract,
  familyRenewalInventoryError as inventoryError,
  readFamilyRenewalContracts,
  sameRenewalRequestTarget as sameTarget,
} from './renewal-contracts.reader'

type RequestRow = typeof familyRenewalRequests.$inferSelect
const receipt = (row: RequestRow) =>
  FamilyRenewalReceiptSchema.parse({
    operationId: row.id,
    familyId: row.familyId,
    target: { orderId: row.orderId, chargeId: row.chargeId, subscriptionId: row.subscriptionId },
    state: row.state,
    requestedAt: row.requestedAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
    reminderDays: row.reminderDays,
  })

export function createFamilyRenewalStore(
  db: Database,
  clock: () => Date = () => new Date(),
): FamilyRenewalStore {
  return {
    async list(input, authority) {
      const assertScope = () => authority.assertFamilyListAccess(input.familyId)
      return readFamilyRenewalContracts(
        db,
        { kind: 'family', familyId: input.familyId },
        input,
        authority.account,
        assertScope,
      )
    },
    async listOwned(input, account) {
      const assertScope = () => account.assertAccount(account.accountId)
      return readFamilyRenewalContracts(
        db,
        { kind: 'purchaser', accountId: account.accountId },
        input,
        account,
        assertScope,
      )
    },
    async ownsContract(familyId, target, account) {
      account.assertAccount(account.accountId)
      return account.read(db, async (tx, beforeSql) => {
        await beforeSql()
        const [row] = await tx
          .select({ order: familyOrders, charge: orderCharges })
          .from(familyOrders)
          .innerJoin(orderCharges, eq(orderCharges.orderId, familyOrders.id))
          .where(
            and(
              eq(familyOrders.accountId, account.accountId),
              eq(familyOrders.familyId, familyId),
              eq(familyOrders.id, target.orderId),
              eq(orderCharges.id, target.chargeId),
              eq(orderCharges.subscriptionId, target.subscriptionId),
            ),
          )
          .limit(1)
        if (!row) return false
        contract(row.order, row.charge)
        account.assertCurrent()
        return true
      })
    },
    async request(input, authority) {
      authority.assertFor(input.familyId)
      authority.account.requireRecentAuthentication()
      return authority.account.write(db, async (tx, beforeSql) => {
        const lockOrder = async () => {
          await beforeSql()
          const [order] = await tx
            .select()
            .from(familyOrders)
            .where(
              and(
                eq(familyOrders.id, input.target.orderId),
                eq(familyOrders.familyId, input.familyId),
                authority.kind === 'original_purchaser'
                  ? eq(familyOrders.accountId, authority.actorId)
                  : undefined,
              ),
            )
            .for('update')
          if (!order) throw new FamilyOrderNotFoundError('Contrato familiar não encontrado.')
          return order
        }
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-renewal:${input.familyId}`},0))`,
        )
        // O comprador que saiu da família não herda a autoridade de quem pediu antes.
        let order = authority.kind === 'original_purchaser' ? await lockOrder() : null
        if (order) authority.assertContract(order, input.target)
        await beforeSql()
        const [replay] = await tx
          .select()
          .from(familyRenewalRequests)
          .where(eq(familyRenewalRequests.id, input.operationId))
          .limit(1)
        if (replay) {
          if (
            !sameTarget(replay, input.familyId, input.target) ||
            replay.reminderDays !== (input.reminderDays ?? null)
          )
            throw new FamilyOrderConflictError('Esta confirmação já corresponde a outro contrato.')
          return receipt(replay)
        }
        order ??= await lockOrder()
        authority.assertContract(order, input.target)
        await beforeSql()
        const [charge] = await tx
          .select()
          .from(orderCharges)
          .where(
            and(
              eq(orderCharges.id, input.target.chargeId),
              eq(orderCharges.orderId, order.id),
              eq(orderCharges.subscriptionId, input.target.subscriptionId),
            ),
          )
          .for('update')
        if (!charge) throw new FamilyOrderNotFoundError('Contrato familiar não encontrado.')
        const base = contract(order, charge)
        if (
          input.reminderDays &&
          (base.duration.kind !== 'billing_cycle' || base.duration.intervalMonths !== 1)
        )
          throw new FamilyOrderConflictError('O lembrete de pausa vale para o pacote mensal.')
        await beforeSql()
        const [existing] = await tx
          .select()
          .from(familyRenewalRequests)
          .where(eq(familyRenewalRequests.subscriptionId, input.target.subscriptionId))
          .for('update')
        if (existing) {
          if (!sameTarget(existing, input.familyId, input.target)) throw inventoryError()
          if (existing.reminderDays !== (input.reminderDays ?? null))
            throw new FamilyOrderConflictError(
              'Já existe um pedido com outra escolha de lembrete. Confira os contratos.',
            )
          return receipt(existing)
        }
        const now = clock()
        await beforeSql()
        const [created] = await tx
          .insert(familyRenewalRequests)
          .values({
            id: input.operationId,
            familyId: input.familyId,
            actorId: authority.actorId,
            requestAuthority: authority.kind,
            orderId: input.target.orderId,
            chargeId: input.target.chargeId,
            subscriptionId: input.target.subscriptionId,
            recipientAccountIds: [...authority.recipientAccountIds],
            reminderDays: input.reminderDays ?? null,
            state: 'requested',
            requestedAt: now,
            nextAttemptAt: now,
          })
          .returning()
        if (!created) throw inventoryError()
        authority.assertFor(input.familyId)
        return receipt(created)
      })
    },
    async claim(now, limit, leaseMs) {
      if (
        !Number.isFinite(now.getTime()) ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 4 ||
        !Number.isInteger(leaseMs) ||
        leaseMs <= 0 ||
        leaseMs > 120_000
      )
        throw new Error('Seleção de renovação inválida.')
      return db.transaction(async (tx) => {
        await tx.execute(sql`set local statement_timeout='2000ms'`)
        await tx.execute(sql`set local lock_timeout='2000ms'`)
        const due = await tx
          .select({ id: familyRenewalRequests.id })
          .from(familyRenewalRequests)
          .where(
            and(
              isNotNull(familyRenewalRequests.nextAttemptAt),
              lte(familyRenewalRequests.nextAttemptAt, now),
              or(
                isNull(familyRenewalRequests.leaseUntil),
                lte(familyRenewalRequests.leaseUntil, now),
              ),
            ),
          )
          .orderBy(familyRenewalRequests.nextAttemptAt, familyRenewalRequests.id)
          .limit(limit)
          .for('update', { skipLocked: true })
        if (!due.length) return []
        const rows = await tx
          .update(familyRenewalRequests)
          .set({
            leaseToken: sql`gen_random_uuid()`,
            leaseUntil: new Date(now.getTime() + leaseMs),
            attempts: sql`least(${familyRenewalRequests.attempts},2147483646)+1`,
          })
          .where(
            inArray(
              familyRenewalRequests.id,
              due.map((row) => row.id),
            ),
          )
          .returning()
        return rows.map((row) => {
          if (!row.leaseToken || !row.leaseUntil) throw inventoryError()
          return {
            receipt: receipt(row),
            actorId: row.actorId,
            recipientAccountIds: row.recipientAccountIds,
            notifiedAccountIds: row.notifiedAccountIds,
            attempt: row.attempts,
            leaseToken: row.leaseToken,
            leaseUntil: row.leaseUntil.toISOString(),
          }
        })
      })
    },
    async finish(claim, result, at) {
      if (claim.receipt.state !== 'requested' && result.state !== claim.receipt.state)
        throw new FamilyOrderConflictError('Resultado terminal da renovação não pode mudar.')
      if (
        new Set(result.notifiedAccountIds).size !== result.notifiedAccountIds.length ||
        result.notifiedAccountIds.some((id) => !claim.recipientAccountIds.includes(id)) ||
        claim.notifiedAccountIds.some((id) => !result.notifiedAccountIds.includes(id))
      )
        throw new FamilyOrderConflictError('Recibo de aviso divergente.')
      const value = FamilyRenewalReceiptSchema.parse({
        ...claim.receipt,
        state: result.state,
        completedAt: result.completedAt,
      })
      const pending =
        result.state === 'requested' ||
        result.notifiedAccountIds.length !== claim.recipientAccountIds.length
      if (
        pending !== (result.retryAt !== null) ||
        (result.retryAt && result.retryAt.getTime() < at.getTime())
      )
        throw new FamilyOrderConflictError('Retomada da renovação inconsistente.')
      const window = createAuthorityWindow({ clock, unavailable: inventoryError })
      window.narrow(claim.leaseUntil)
      return db.transaction(async (tx) => {
        const ms = String(window.remainingMs())
        await tx.execute(
          sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true)`,
        )
        window.current()
        const rows = await tx
          .update(familyRenewalRequests)
          .set({
            state: value.state,
            completedAt: value.completedAt ? new Date(value.completedAt) : null,
            notifiedAccountIds: [...result.notifiedAccountIds],
            lastError: result.lastError,
            nextAttemptAt: result.retryAt,
            leaseToken: null,
            leaseUntil: null,
          })
          .where(
            and(
              eq(familyRenewalRequests.id, claim.receipt.operationId),
              eq(familyRenewalRequests.state, claim.receipt.state),
              eq(familyRenewalRequests.leaseToken, claim.leaseToken),
              eq(familyRenewalRequests.leaseUntil, new Date(claim.leaseUntil)),
              eq(familyRenewalRequests.attempts, claim.attempt),
              sql`${familyRenewalRequests.leaseUntil}>${at.toISOString()}::timestamptz`,
              lte(familyRenewalRequests.requestedAt, at),
            ),
          )
          .returning({ id: familyRenewalRequests.id })
        window.current()
        return rows.length === 1
      })
    },
  }
}
