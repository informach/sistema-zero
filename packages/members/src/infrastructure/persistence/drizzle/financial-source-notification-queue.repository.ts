import { randomUUID } from 'node:crypto'
import type { FinancialSourceReference } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { and, eq, sql } from 'drizzle-orm'
import {
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../../domain/entitlement/financial-source.errors'
import {
  FINANCIAL_NOTIFICATION_ATTEMPT_LIMIT,
  FINANCIAL_NOTIFICATION_BATCH_LIMIT,
  FINANCIAL_NOTIFICATION_LEASE_MS,
  FinancialNotificationClaimLimitSchema,
  FinancialNotificationFinishSchema,
  FinancialNotificationReferenceSchema,
  FinancialNotificationWorkSchema,
  financialNotificationRetryMs,
} from '../../../domain/entitlement/financial-source-notification'
import type { FinancialSourceNotificationQueue } from '../../../domain/ports/financial-source-notification-queue.port'
import type { Database } from './db'
import {
  financialSourceNotifications as events,
  financialNotificationSources as sources,
} from './financial-notification-schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
class LostNotificationLease extends Error {}

async function configure(tx: Transaction) {
  await tx.execute(sql`set local lock_timeout='1500ms'`)
  await tx.execute(sql`set local statement_timeout='5000ms'`)
}
async function now(tx: Transaction) {
  const [clock] = await tx.execute<{ at: string }>(
    sql`select date_trunc('milliseconds',clock_timestamp())::text as at`,
  )
  const date = clock ? new Date(clock.at) : null
  if (!date || !Number.isFinite(date.getTime())) throw new FinancialSourceUnavailableError()
  return date
}
function referenceOf(row: typeof events.$inferSelect) {
  return FinancialNotificationReferenceSchema.parse({
    version: 1,
    eventId: row.eventId,
    source: { kind: row.sourceKind, id: row.sourceId },
    consumerId: row.consumerId,
    sourceVersion: row.sourceVersion,
    snapshotHash: row.snapshotHash,
  })
}

/** Durable intentions only; none of these rows can authorize money, a buyer or execution. */
export class DrizzleFinancialSourceNotificationQueue implements FinancialSourceNotificationQueue {
  constructor(private readonly db: Database) {}

  async record(raw: FinancialSourceReference, context: { expectedConsumerId: string }) {
    const expectedConsumerId = context.expectedConsumerId,
      checked = FinancialNotificationReferenceSchema.safeParse(raw)
    if (!checked.success || !expectedConsumerId || checked.data.consumerId !== expectedConsumerId)
      throw new FinancialSourceConflictError()
    const reference = checked.data
    return this.db.transaction(async (tx) => {
      await configure(tx)
      await tx
        .insert(sources)
        .values({
          sourceKind: reference.source.kind,
          sourceId: reference.source.id,
          consumerId: expectedConsumerId,
        })
        .onConflictDoNothing()
      const [owner] = await tx
        .select({ consumerId: sources.consumerId })
        .from(sources)
        .where(
          and(
            eq(sources.sourceKind, reference.source.kind),
            eq(sources.sourceId, reference.source.id),
          ),
        )
        .limit(1)
        .for('update')
      if (owner?.consumerId !== expectedConsumerId) throw new FinancialSourceConflictError()
      const inserted = await tx
        .insert(events)
        .values({
          eventId: reference.eventId,
          sourceKind: reference.source.kind,
          sourceId: reference.source.id,
          consumerId: expectedConsumerId,
          sourceVersion: reference.sourceVersion,
          snapshotHash: reference.snapshotHash,
        })
        .onConflictDoNothing()
        .returning({ eventId: events.eventId })
      const [stored] = await tx
        .select()
        .from(events)
        .where(eq(events.eventId, reference.eventId))
        .limit(1)
      if (!stored || canonicalJson(referenceOf(stored)) !== canonicalJson(reference))
        throw new FinancialSourceConflictError()
      return { duplicate: inserted.length === 0 }
    })
  }

  async claim(rawLimit = FINANCIAL_NOTIFICATION_BATCH_LIMIT) {
    const limit = FinancialNotificationClaimLimitSchema.parse(rawLimit)
    return this.db.transaction(async (tx) => {
      await configure(tx)
      // One eligible event per source. Locks belong to the actual source rows and are
      // skipped across replicas; the durable token survives after these SQL locks end.
      const candidates = await tx.execute<{
        eventId: string
        kind: 'payment' | 'subscription'
        sourceId: string
        expectedConsumerId: string
      }>(sql`
        with eligible as materialized (
          select distinct on (n.source_kind,n.source_id) n.event_id,n.source_kind,n.source_id,n.next_attempt_at,n.received_at,n.last_attempt_at
          from members.financial_source_notifications n
          join members.financial_notification_sources o on o.source_kind=n.source_kind and o.source_id=n.source_id
          where n.state='pending' and n.next_attempt_at<=clock_timestamp()
            and (o.token is null or o.lease_until<=clock_timestamp())
          order by n.source_kind,n.source_id,n.source_version desc,n.received_at,n.event_id
        )
        select e.event_id as "eventId",e.source_kind as kind,e.source_id as "sourceId",o.consumer_id as "expectedConsumerId"
        from eligible e join members.financial_notification_sources o on o.source_kind=e.source_kind and o.source_id=e.source_id
        where o.token is null or o.lease_until<=clock_timestamp()
        order by e.last_attempt_at nulls first,e.next_attempt_at,e.received_at,e.source_kind,e.source_id
        limit ${limit} for update of o skip locked`)
      const work: Awaited<ReturnType<FinancialSourceNotificationQueue['claim']>> = []
      for (const candidate of candidates) {
        const [event] = await tx
          .select()
          .from(events)
          .where(eq(events.eventId, candidate.eventId))
          .limit(1)
          .for('update')
        // Completion/retention can occur after the CTE snapshot but before this reread.
        // Such a candidate is no longer work; it does not invalidate other source claims.
        if (event?.state !== 'pending') continue
        const at = await now(tx)
        if (event.attempts === FINANCIAL_NOTIFICATION_ATTEMPT_LIMIT) {
          await tx
            .update(events)
            .set({
              state: 'review',
              nextAttemptAt: null,
              lastReason: 'ATTEMPT_LIMIT',
              updatedAt: at,
            })
            .where(eq(events.eventId, event.eventId))
          continue
        }
        const token = randomUUID(),
          leaseUntil = new Date(at.getTime() + FINANCIAL_NOTIFICATION_LEASE_MS)
        const [leased] = await tx
          .update(sources)
          .set({ token, eventId: event.eventId, leaseUntil, updatedAt: at })
          .where(
            and(
              eq(sources.sourceKind, candidate.kind),
              eq(sources.sourceId, candidate.sourceId),
              sql`(${sources.token} is null or ${sources.leaseUntil}<=clock_timestamp())`,
            ),
          )
          .returning({ token: sources.token })
        if (!leased) continue
        const attempt = event.attempts + 1
        await tx
          .update(events)
          .set({ attempts: attempt, lastAttemptAt: at, nextAttemptAt: leaseUntil, updatedAt: at })
          .where(eq(events.eventId, event.eventId))
        work.push(
          FinancialNotificationWorkSchema.parse({
            expectedConsumerId: candidate.expectedConsumerId,
            reference: referenceOf(event),
            token,
            attempt,
            leaseUntil: leaseUntil.toISOString(),
          }),
        )
      }
      return work
    })
  }

  async finish(
    rawWork: Parameters<FinancialSourceNotificationQueue['finish']>[0],
    rawOutcome: Parameters<FinancialSourceNotificationQueue['finish']>[1],
  ) {
    const work = FinancialNotificationWorkSchema.parse(rawWork),
      outcome = FinancialNotificationFinishSchema.parse(rawOutcome),
      ref = work.reference
    if (outcome.status === 'completed' && outcome.observedSourceVersion < ref.sourceVersion)
      throw new FinancialSourceConflictError()
    try {
      return await this.db.transaction(async (tx) => {
        await configure(tx)
        const [owner] = await tx
          .select()
          .from(sources)
          .where(and(eq(sources.sourceKind, ref.source.kind), eq(sources.sourceId, ref.source.id)))
          .limit(1)
          .for('update')
        const at = await now(tx)
        if (
          !owner ||
          owner.consumerId !== work.expectedConsumerId ||
          owner.token !== work.token ||
          owner.eventId !== ref.eventId ||
          !owner.leaseUntil ||
          owner.leaseUntil.getTime() <= at.getTime() ||
          owner.leaseUntil.toISOString() !== work.leaseUntil
        )
          return false
        const [event] = await tx
          .select()
          .from(events)
          .where(eq(events.eventId, ref.eventId))
          .limit(1)
          .for('update')
        if (
          event?.state !== 'pending' ||
          event.attempts !== work.attempt ||
          canonicalJson(referenceOf(event)) !== canonicalJson(ref)
        )
          return false
        const patch =
          outcome.status === 'completed'
            ? {
                state: 'completed' as const,
                nextAttemptAt: null,
                lastReason: null,
                outcome: outcome.outcome,
                observedSourceVersion: outcome.observedSourceVersion,
                completedAt: at,
                updatedAt: at,
              }
            : {
                state: outcome.status === 'review' ? ('review' as const) : ('pending' as const),
                nextAttemptAt:
                  outcome.status === 'review'
                    ? null
                    : new Date(at.getTime() + financialNotificationRetryMs(event.attempts)),
                lastReason: outcome.reason,
                updatedAt: at,
              }
        await tx.update(events).set(patch).where(eq(events.eventId, event.eventId))
        const [released] = await tx
          .update(sources)
          .set({ token: null, eventId: null, leaseUntil: null, updatedAt: at })
          .where(
            and(
              eq(sources.sourceKind, ref.source.kind),
              eq(sources.sourceId, ref.source.id),
              eq(sources.token, work.token),
              sql`${sources.leaseUntil}>clock_timestamp()`,
            ),
          )
          .returning({ sourceId: sources.sourceId })
        if (!released) throw new LostNotificationLease()
        return true
      })
    } catch (error) {
      if (error instanceof LostNotificationLease) return false
      throw error
    }
  }
}
