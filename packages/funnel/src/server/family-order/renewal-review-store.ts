import {
  FAMILY_RENEWAL_INSPECTION_TTL_MS,
  FAMILY_RENEWAL_REVIEW_PENDING_MS,
  FamilyRenewalInspectionSchema,
  FamilyRenewalRetryReceiptSchema,
  FamilyRenewalReviewItemSchema,
  FamilyRenewalReviewPageSchema,
  FamilyRenewalReviewQuerySchema,
  InspectFamilyRenewalSchema,
  RetryFamilyRenewalSchema,
} from '@sistemazero/core/commerce/family-renewal-review'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, isNull, lte, ne, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import {
  familyOrders,
  familyRenewalInspections as inspections,
  orderCharges,
  familyRenewalRequests as requests,
} from '../../db/schema'
import type { CurrentFamilyOperationsAuthority } from './family-operations-authority'
import {
  FamilyOrderConflictError,
  FamilyOrderInventoryUnavailableError,
  FamilyOrderNotFoundError,
} from './ports'
import { readFamilyRenewalContract } from './renewal-contracts.reader'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type RequestRow = typeof requests.$inferSelect
const conflict = () =>
  new FamilyOrderConflictError('O pedido mudou. Confira novamente antes de retomar.')
const missing = () => new FamilyOrderNotFoundError('Pedido de renovação não encontrado.')

const fields = {
  request: requests,
  requestedAtExact: sql<string>`to_char(${requests.requestedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  completedAtExact: sql<
    string | null
  >`to_char(${requests.completedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  nextAttemptAtExact: sql<
    string | null
  >`to_char(${requests.nextAttemptAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  leaseUntilExact: sql<
    string | null
  >`to_char(${requests.leaseUntil} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
}
function item(row: RequestRow, at: Date) {
  if (row.state === 'canceled') throw conflict()
  const issue = FamilyRenewalReviewItemSchema.shape.issue.safeParse(row.lastError)
  return FamilyRenewalReviewItemSchema.parse({
    operationId: row.id,
    familyId: row.familyId,
    target: { orderId: row.orderId, chargeId: row.chargeId, subscriptionId: row.subscriptionId },
    state: row.state,
    requestedAt: row.requestedAt.toISOString(),
    attempts: row.attempts,
    nextAttemptAt: row.nextAttemptAt?.toISOString() ?? null,
    workerActive: row.leaseUntil !== null && row.leaseUntil > at,
    issue: issue.success ? issue.data : 'unclassified',
  })
}
function due(row: RequestRow, at: Date) {
  return (
    row.state === 'needs_review' ||
    (row.state === 'requested' &&
      row.requestedAt.getTime() <= at.getTime() - FAMILY_RENEWAL_REVIEW_PENDING_MS)
  )
}
function contractMatches(
  row: RequestRow,
  order: typeof familyOrders.$inferSelect | undefined,
  charge: typeof orderCharges.$inferSelect | undefined,
) {
  if (
    !order ||
    !charge ||
    order.id !== row.orderId ||
    order.familyId !== row.familyId ||
    charge.orderId !== row.orderId ||
    charge.id !== row.chargeId ||
    charge.subscriptionId !== row.subscriptionId
  )
    return false
  try {
    readFamilyRenewalContract(order, charge)
    return true
  } catch (cause) {
    if (cause instanceof FamilyOrderInventoryUnavailableError) return false
    throw cause
  }
}
async function readRequest(tx: Tx, operationId: string, budget: () => Promise<void>, lock = false) {
  await budget()
  const query = tx.select(fields).from(requests).where(eq(requests.id, operationId)).limit(1)
  const [row] = lock ? await query.for('update') : await query
  if (!row) throw missing()
  return row
}
function checkedInspection(row: typeof inspections.$inferSelect) {
  const parsed = FamilyRenewalInspectionSchema.safeParse(row.snapshot)
  if (!parsed.success) throw new FamilyOrderInventoryUnavailableError('Conferência indisponível.')
  const snapshot = parsed.data
  if (
    snapshot.inspectionId !== row.id ||
    snapshot.inspectionHash !== row.inspectionHash ||
    snapshot.snapshot.operationId !== row.operationId ||
    snapshot.checkedAt !== row.createdAt.toISOString() ||
    snapshot.expiresAt !== row.expiresAt.toISOString()
  )
    throw conflict()
  return snapshot
}
function inspectionReplay(
  row: typeof inspections.$inferSelect,
  operationId: string,
  operator: { accountId: string; sessionId: string; role: string; at: Date },
) {
  if (
    row.operationId !== operationId ||
    row.actorId !== operator.accountId ||
    row.actorSessionId !== operator.sessionId ||
    row.actorRole !== operator.role ||
    row.createdAt > operator.at ||
    row.expiresAt <= operator.at
  )
    throw conflict()
  return checkedInspection(row)
}
const sourceHashOf = (
  row: unknown,
  order: typeof familyOrders.$inferSelect | undefined,
  charge: typeof orderCharges.$inferSelect | undefined,
) => sha256Hex(JSON.stringify({ row, order, charge }))

/** Read-only inventory and explicit, audited retries of the original immutable human intent. */
export function createFamilyRenewalReviewStore(db: Database, clock: () => Date = () => new Date()) {
  return {
    list(raw: unknown, authority: CurrentFamilyOperationsAuthority) {
      const query = FamilyRenewalReviewQuerySchema.parse(raw)
      authority.assertFor('renewal-reviews', query)
      return authority.read(db, async (tx, budget) => {
        const at = clock()
        await budget()
        const rows = await tx
          .select({ request: requests, requestedAtExact: fields.requestedAtExact })
          .from(requests)
          .where(
            and(
              ne(requests.state, 'canceled'),
              or(
                eq(requests.state, 'needs_review'),
                and(
                  eq(requests.state, 'requested'),
                  lte(
                    requests.requestedAt,
                    new Date(at.getTime() - FAMILY_RENEWAL_REVIEW_PENDING_MS),
                  ),
                ),
              ),
              query.cursor
                ? sql`(${requests.requestedAt},${requests.id}) > (${query.cursor.requestedAt}::timestamptz,${query.cursor.operationId}::uuid)`
                : undefined,
            ),
          )
          .orderBy(asc(requests.requestedAt), asc(requests.id))
          .limit(query.limit + 1)
        const page = rows.slice(0, query.limit),
          last = page.at(-1)
        return FamilyRenewalReviewPageSchema.parse({
          items: page.map((row) => item(row.request, at)),
          nextCursor:
            rows.length > query.limit && last
              ? { requestedAt: last.requestedAtExact, operationId: last.request.id }
              : null,
        })
      })
    },
    inspect(raw: unknown, authority: CurrentFamilyOperationsAuthority) {
      const command = InspectFamilyRenewalSchema.parse(raw)
      authority.assertFor('renewal-inspect', command)
      return authority.write(db, async (tx, budget) => {
        const operator = authority.operator('renewal-inspect', command)
        await budget()
        const [existing] = await tx
          .select()
          .from(inspections)
          .where(eq(inspections.id, command.requestId))
          .limit(1)
        if (existing) {
          return inspectionReplay(existing, command.operationId, operator)
        }
        const row = await readRequest(tx, command.operationId, budget)
        if (!due(row.request, operator.at)) throw conflict()
        await budget()
        const [contract] = await tx
          .select({ order: familyOrders, charge: orderCharges })
          .from(familyOrders)
          .innerJoin(
            orderCharges,
            and(
              eq(orderCharges.orderId, familyOrders.id),
              eq(orderCharges.id, row.request.chargeId),
            ),
          )
          .where(eq(familyOrders.id, row.request.orderId))
          .limit(1)
        const matched = contractMatches(row.request, contract?.order, contract?.charge)
        const view = item(row.request, operator.at),
          expiresAt = new Date(operator.at.getTime() + FAMILY_RENEWAL_INSPECTION_TTL_MS)
        const sourceHash = sourceHashOf(row, contract?.order, contract?.charge)
        const inspectionHash = sha256Hex(
          JSON.stringify({
            purpose: 'family-renewal-review-v1',
            request: command,
            operator,
            sourceHash,
            matched,
            view,
            expiresAt: expiresAt.toISOString(),
          }),
        )
        const snapshot = FamilyRenewalInspectionSchema.parse({
          inspectionId: command.requestId,
          inspectionHash,
          snapshot: view,
          contract: matched ? 'matched' : 'changed',
          checkedAt: operator.at.toISOString(),
          expiresAt: expiresAt.toISOString(),
          canRetry: matched && !view.workerActive && authority.canPerform('renewal-retry'),
        })
        await budget()
        const inserted = await tx
          .insert(inspections)
          .values({
            id: command.requestId,
            operationId: command.operationId,
            actorId: operator.accountId,
            actorSessionId: operator.sessionId,
            actorRole: operator.role,
            inspectionHash,
            sourceHash,
            snapshot,
            createdAt: operator.at,
            expiresAt,
          })
          .onConflictDoNothing()
          .returning({ id: inspections.id })
        if (!inserted.length) {
          await budget()
          const [saved] = await tx
            .select()
            .from(inspections)
            .where(eq(inspections.id, command.requestId))
            .limit(1)
          if (!saved) throw conflict()
          return inspectionReplay(saved, command.operationId, operator)
        }
        return snapshot
      })
    },
    retry(raw: unknown, authority: CurrentFamilyOperationsAuthority) {
      const command = RetryFamilyRenewalSchema.parse(raw)
      authority.assertFor('renewal-retry', command)
      return authority.write(db, async (tx, budget) => {
        const hint = await readRequest(tx, command.operationId, budget)
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-renewal:${hint.request.familyId}`},0))`,
        )
        await budget()
        const [order] = await tx
          .select()
          .from(familyOrders)
          .where(
            and(
              eq(familyOrders.id, hint.request.orderId),
              eq(familyOrders.familyId, hint.request.familyId),
            ),
          )
          .for('update')
          .limit(1)
        await budget()
        const [charge] = await tx
          .select()
          .from(orderCharges)
          .where(
            and(
              eq(orderCharges.id, hint.request.chargeId),
              eq(orderCharges.orderId, hint.request.orderId),
            ),
          )
          .for('update')
          .limit(1)
        const row = await readRequest(tx, command.operationId, budget, true)
        const operator = authority.operator('renewal-retry', command)
        await budget()
        const [inspection] = await tx
          .select()
          .from(inspections)
          .where(eq(inspections.id, command.inspectionId))
          .for('update')
          .limit(1)
        if (
          !inspection ||
          inspection.operationId !== command.operationId ||
          inspection.inspectionHash !== command.inspectionHash ||
          inspection.actorId !== operator.accountId ||
          inspection.actorSessionId !== operator.sessionId ||
          inspection.actorRole !== operator.role ||
          !contractMatches(row.request, order, charge)
        )
          throw conflict()
        const snapshot = checkedInspection(inspection)
        if (inspection.retryRequestId !== null) {
          if (inspection.retryRequestId !== command.requestId || !inspection.retriedAt)
            throw conflict()
          return FamilyRenewalRetryReceiptSchema.parse({
            operationId: command.operationId,
            inspectionId: command.inspectionId,
            requestId: command.requestId,
            state: 'accepted',
            acceptedAt: inspection.retriedAt.toISOString(),
          })
        }
        if (
          inspection.createdAt > operator.at ||
          inspection.expiresAt <= operator.at ||
          !snapshot.canRetry ||
          !due(row.request, operator.at) ||
          (row.request.leaseUntil !== null && row.request.leaseUntil > operator.at) ||
          sourceHashOf(row, order, charge) !== inspection.sourceHash
        )
          throw conflict()
        await budget()
        await tx
          .update(requests)
          .set({
            state: 'requested',
            completedAt: null,
            nextAttemptAt: operator.at,
            lastError: null,
            leaseToken: null,
            leaseUntil: null,
          })
          .where(eq(requests.id, command.operationId))
        await budget()
        const accepted = await tx
          .update(inspections)
          .set({ retryRequestId: command.requestId, retriedAt: operator.at })
          .where(and(eq(inspections.id, command.inspectionId), isNull(inspections.retriedAt)))
          .returning({ id: inspections.id })
        if (accepted.length !== 1) throw conflict()
        return FamilyRenewalRetryReceiptSchema.parse({
          operationId: command.operationId,
          inspectionId: command.inspectionId,
          requestId: command.requestId,
          state: 'accepted',
          acceptedAt: operator.at.toISOString(),
        })
      })
    },
  }
}
