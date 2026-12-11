import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from '../../db/client'
import { familySubscriptionClosures as closures, familyOrders, orderCharges } from '../../db/schema'
import { stableUuid } from './build-order'
import { FamilyOrderConflictError, FamilyOrderInventoryUnavailableError } from './ports'
import type { FamilyBillingParticipantsProof } from './renewal-authority'
import { readFamilyRenewalContract } from './renewal-contracts.reader'
import type {
  FamilySubscriptionClosureClaim,
  FamilySubscriptionClosureFact,
  FamilySubscriptionClosureNoticeStore,
} from './subscription-closure-notices'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
const unavailable = () =>
  new FamilyOrderInventoryUnavailableError('Aviso de encerramento indisponível.')
const conflict = () =>
  new FamilyOrderConflictError('O encerramento não corresponde ao contrato original.')
const recipientsSchema = z
  .array(IdentityUuidSchema)
  .max(2)
  .refine((ids) => new Set(ids).size === ids.length)
const factSchema = z.strictObject({
  sourceStatus: z.enum(['canceled', 'expired']),
  cancellationOrigin: z.string().min(1).max(100).nullable(),
})
function claimOf(row: typeof closures.$inferSelect): FamilySubscriptionClosureClaim {
  if (!row.leaseToken || !row.leaseUntil) throw unavailable()
  return {
    id: row.id,
    familyId: row.familyId,
    recipientAccountIds: row.recipientAccountIds,
    notifiedAccountIds: row.notifiedAccountIds,
    attempt: row.attempts,
    leaseToken: row.leaseToken,
    leaseUntil: row.leaseUntil.toISOString(),
  }
}
const ownsLease = (claim: FamilySubscriptionClosureClaim, at: Date) =>
  and(
    eq(closures.id, claim.id),
    eq(closures.familyId, claim.familyId),
    eq(closures.leaseToken, claim.leaseToken),
    eq(closures.leaseUntil, new Date(claim.leaseUntil)),
    gt(closures.leaseUntil, at),
  )

export function createFamilySubscriptionClosureStore(
  db: Database,
  clock: () => Date = () => new Date(),
) {
  async function transaction<T>(
    work: (tx: Tx, beforeSql: () => Promise<void>) => Promise<T>,
    proof?: FamilyBillingParticipantsProof,
  ) {
    const window = createAuthorityWindow({ clock, unavailable })
    const current = () => {
      window.current()
      proof?.assertCurrent()
    }
    return db.transaction(async (tx) => {
      const budget = async () => {
        current()
        const remaining = Math.min(window.remainingMs(), proof?.remainingMs() ?? 2000)
        if (!Number.isFinite(remaining) || remaining <= 0) throw unavailable()
        const ms = Math.max(1, Math.floor(remaining))
        await tx.execute(
          sql`select set_config('statement_timeout',${String(ms)},true),set_config('lock_timeout',${String(ms)},true)`,
        )
        current()
      }
      const result = await work(tx, budget)
      current()
      return result
    })
  }
  const queue: FamilySubscriptionClosureNoticeStore = {
    claim(now) {
      return transaction(async (tx, budget) => {
        await budget()
        const due = await tx
          .select({ id: closures.id })
          .from(closures)
          .where(
            and(
              lte(closures.nextAttemptAt, now),
              or(isNull(closures.leaseUntil), lte(closures.leaseUntil, now)),
            ),
          )
          .orderBy(closures.nextAttemptAt, closures.id)
          .limit(4)
          .for('update', { skipLocked: true })
        if (!due.length) return []
        await budget()
        const rows = await tx
          .update(closures)
          .set({
            leaseToken: sql`gen_random_uuid()`,
            leaseUntil: new Date(+now + 120000),
            attempts: sql`least(${closures.attempts},2147483646)+1`,
          })
          .where(
            inArray(
              closures.id,
              due.map((row) => row.id),
            ),
          )
          .returning()
        return rows.map(claimOf)
      })
    },
    resolveRecipients(claim, proof) {
      if (proof.familyId !== claim.familyId) throw conflict()
      const ids = recipientsSchema.parse(proof.adultAccountIds).sort()
      return transaction(async (tx, budget) => {
        await budget()
        const now = clock()
        const [row] = await tx
          .update(closures)
          .set({
            recipientAccountIds: ids,
            ...(ids.length ? {} : { completedAt: now, nextAttemptAt: null }),
          })
          .where(and(ownsLease(claim, now), isNull(closures.recipientAccountIds)))
          .returning()
        return row ? claimOf(row) : null
      }, proof)
    },
    finish(claim, notified, issue) {
      const ids = recipientsSchema.parse(notified).sort(),
        recipients = claim.recipientAccountIds
      if (
        (recipients === null && ids.length > 0) ||
        ids.some((id) => !recipients?.includes(id)) ||
        claim.notifiedAccountIds.some((id) => !ids.includes(id))
      )
        throw conflict()
      const complete = recipients !== null && ids.length === recipients.length
      return transaction(async (tx, budget) => {
        await budget()
        const now = clock()
        const rows = await tx
          .update(closures)
          .set({
            notifiedAccountIds: ids,
            completedAt: complete ? now : null,
            nextAttemptAt: complete
              ? null
              : new Date(+now + Math.min(60000 * 2 ** Math.min(claim.attempt - 1, 5), 1800000)),
            lastError: issue,
            leaseToken: null,
            leaseUntil: null,
          })
          .where(
            and(
              ownsLease(claim, now),
              recipients === null
                ? isNull(closures.recipientAccountIds)
                : eq(closures.recipientAccountIds, [...recipients]),
            ),
          )
          .returning({ id: closures.id })
        return rows.length === 1
      })
    },
  }
  return {
    ...queue,
    record(
      charge: { id: string; orderId: string; subscriptionId: string | null },
      raw: FamilySubscriptionClosureFact,
      at: Date,
    ) {
      const fact = factSchema.parse(raw)
      if (!charge.subscriptionId) throw conflict()
      const subscriptionId = IdentityUuidSchema.parse(charge.subscriptionId)
      return transaction(async (tx, budget) => {
        await budget()
        const [source] = await tx
          .select({ order: familyOrders, charge: orderCharges })
          .from(familyOrders)
          .innerJoin(
            orderCharges,
            and(eq(orderCharges.orderId, familyOrders.id), eq(orderCharges.id, charge.id)),
          )
          .where(eq(familyOrders.id, charge.orderId))
          .limit(1)
        if (!source || source.charge.subscriptionId !== subscriptionId) throw conflict()
        readFamilyRenewalContract(source.order, source.charge)
        await budget()
        await tx
          .insert(closures)
          .values({
            id: stableUuid(subscriptionId, 'closure-notice'),
            familyId: source.order.familyId,
            orderId: source.order.id,
            chargeId: source.charge.id,
            subscriptionId,
            ...fact,
            observedAt: at,
            nextAttemptAt: at,
          })
          .onConflictDoNothing()
        await budget()
        const [saved] = await tx
          .select()
          .from(closures)
          .where(eq(closures.subscriptionId, subscriptionId))
          .limit(1)
        if (
          !saved ||
          saved.familyId !== source.order.familyId ||
          saved.orderId !== source.order.id ||
          saved.chargeId !== source.charge.id
        )
          throw conflict()
        return saved.id
      })
    },
  }
}
