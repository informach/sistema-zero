import { and, asc, eq, exists, gt, inArray, isNull, lt, lte, notExists, or, sql } from 'drizzle-orm'
import { ValidationError } from '../../../domain/shared/errors'
import { verifiedBillingAudience } from '../../../domain/subscription-recovery/billing-audience'
import { SubscriptionRecoveryCase } from '../../../domain/subscription-recovery/recovery-case'
import type {
  RecoveryLease,
  SubscriptionRecoveryRepository,
} from '../../../domain/subscription-recovery/recovery-repository.port'
import { PG_CHANNELS } from './channels'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import {
  subscriptionRecoveryCases as cases,
  subscriptionRecoveryNotices as notices,
  outbox,
  payments,
  subscriptions,
} from './schema'

const activeStates = ['OPEN', 'PAYMENT_PENDING', 'CANCEL_PENDING', 'MANUAL_REVIEW'] as const

type RecoveryTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Shared source validation/lock order for automatic and explicitly reviewed admissions. */
export async function insertNewRecoveryCase(
  tx: RecoveryTransaction,
  item: SubscriptionRecoveryCase,
  expectedPaymentVersion?: number,
): Promise<boolean> {
  if (!item.isNew) throw new ValidationError('Caso já persistido')
  const snapshot = item.toSnapshot()
  // Subscription before payment, matching the financial writers' order. No provider I/O in this transaction.
  const [subscription] = await tx
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.id, snapshot.subscriptionId),
        eq(subscriptions.consumerId, snapshot.consumerId),
        eq(subscriptions.providerSubscriptionId, snapshot.providerSubscriptionId),
        eq(subscriptions.status, 'ACTIVE'),
        isNull(subscriptions.cancelRequestedAt),
        gt(subscriptions.cyclesCompleted, 0),
        eq(subscriptions.amountInCents, snapshot.amountInCents),
        eq(subscriptions.currency, 'BRL'),
      ),
    )
    .for('share')
  if (!subscription)
    throw new ValidationError('Assinatura mudou durante a entrada da regularização')
  const audience = verifiedBillingAudience(subscription.metadata)
  if (audience && audience !== snapshot.audience)
    throw new ValidationError('Público diverge da compra comprovada')
  const [payment] = await tx
    .select({ id: payments.id, version: payments.version })
    .from(payments)
    .where(
      and(
        eq(payments.id, snapshot.paymentId),
        eq(payments.status, 'FAILED'),
        eq(payments.subscriptionId, snapshot.subscriptionId),
        eq(payments.consumerId, snapshot.consumerId),
        eq(payments.providerPaymentId, snapshot.providerPaymentId),
        eq(payments.provider, subscription.provider),
        eq(payments.amountInCents, snapshot.amountInCents),
        eq(payments.currency, 'BRL'),
        eq(payments.method, 'CREDIT_CARD'),
      ),
    )
    .for('share')
  if (!payment) throw new ValidationError('Caso exige uma renovação recusada de assinatura já paga')
  if (expectedPaymentVersion !== undefined && payment.version !== expectedPaymentVersion)
    throw new ConcurrencyConflictError(payment.id)
  const rows = await tx
    .insert(cases)
    .values(snapshot)
    .onConflictDoNothing()
    .returning({ id: cases.id })
  return rows.length === 1
}

export class DrizzleSubscriptionRecoveryRepository implements SubscriptionRecoveryRepository {
  constructor(private readonly db: Database) {}

  async create(item: SubscriptionRecoveryCase): Promise<boolean> {
    return this.db.transaction((tx) => insertNewRecoveryCase(tx, item))
  }

  async findById(id: string): Promise<SubscriptionRecoveryCase | null> {
    const [row] = await this.db.select().from(cases).where(eq(cases.id, id)).limit(1)
    return row ? restoreCase(row) : null
  }

  async findByPaymentId(paymentId: string): Promise<SubscriptionRecoveryCase | null> {
    const [row] = await this.db.select().from(cases).where(eq(cases.paymentId, paymentId)).limit(1)
    return row ? restoreCase(row) : null
  }

  async findActiveForSubscription(
    subscriptionId: string,
  ): Promise<SubscriptionRecoveryCase | null> {
    const [row] = await this.db
      .select()
      .from(cases)
      .where(and(eq(cases.subscriptionId, subscriptionId), inArray(cases.state, activeStates)))
      .limit(1)
    return row ? restoreCase(row) : null
  }

  async claimDue(input: { now: Date; leaseMs: number; limit: number }): Promise<RecoveryLease[]> {
    if (
      !Number.isFinite(input.now.getTime()) ||
      !Number.isSafeInteger(input.leaseMs) ||
      input.leaseMs < 10_000 ||
      input.leaseMs > 900_000 ||
      !Number.isSafeInteger(input.limit) ||
      input.limit < 1 ||
      input.limit > 100
    )
      throw new ValidationError('Lote de regularização inválido')
    const leaseUntil = new Date(input.now.getTime() + input.leaseMs)
    return this.db.transaction(async (tx) => {
      // Closing the financial case does not discard uncertain enqueue/withdrawal
      // work. Retry its original envelopes only, within 24h of closing and 2min backoff.
      const pendingCloseout = tx
        .select({ id: notices.id })
        .from(notices)
        .where(
          and(
            eq(notices.caseId, cases.id),
            gt(cases.closedAt, new Date(input.now.getTime() - 86_400_000)),
            or(
              and(
                isNull(notices.messageId),
                inArray(notices.purpose, ['RECOVERED', 'CANCELED']),
                lt(notices.attemptCount, 5),
              ),
              and(
                inArray(notices.purpose, ['INITIAL', 'REMINDER']),
                lt(notices.attemptCount, 10),
                or(
                  isNull(notices.messageId),
                  inArray(notices.messageStatus, ['QUEUED', 'SCHEDULED', 'SENDING']),
                ),
              ),
            ),
            or(
              isNull(notices.lastAttemptAt),
              lte(notices.lastAttemptAt, new Date(input.now.getTime() - 120_000)),
            ),
          ),
        )
      // A receipt wakes the family case before D3/D7. It is a signal to recheck
      // the provider, never authority to close the case or send a confirmation.
      const received = tx
        .select({ id: payments.id })
        .from(payments)
        .where(
          and(
            eq(payments.id, cases.paymentId),
            eq(payments.subscriptionId, cases.subscriptionId),
            eq(payments.consumerId, cases.consumerId),
            eq(payments.status, 'PAID'),
            sql`${payments.cycleAccess}->>'kind' = 'VERIFIED_PERIOD'`,
          ),
        )
      const rows = await tx
        .select()
        .from(cases)
        .where(
          and(
            or(
              lte(cases.nextActionAt, input.now),
              and(
                eq(cases.state, 'OPEN'),
                sql`${cases.policy}->>'program' = 'family'`,
                // Preserve the coordinator's short backoff on a transient error.
                gt(cases.nextActionAt, new Date(input.now.getTime() + 120_000)),
                exists(received),
              ),
              and(inArray(cases.state, ['RECOVERED', 'CANCELED']), exists(pendingCloseout)),
              and(
                eq(cases.state, 'RECOVERED'),
                eq(cases.reason, 'SUBSEQUENT_CYCLE_PAID'),
                gt(cases.closedAt, new Date(input.now.getTime() - 86_400_000)),
                lte(cases.closedAt, input.now),
                notExists(
                  tx
                    .select({ id: notices.id })
                    .from(notices)
                    .where(and(eq(notices.caseId, cases.id), eq(notices.purpose, 'RECOVERED'))),
                ),
              ),
            ),
            or(isNull(cases.leaseUntil), lte(cases.leaseUntil, input.now)),
          ),
        )
        .orderBy(asc(cases.nextActionAt), asc(cases.id))
        .limit(input.limit)
        .for('update', { skipLocked: true })
      const claimed: RecoveryLease[] = []
      for (const row of rows) {
        const leaseId = crypto.randomUUID()
        await tx
          .update(cases)
          .set({ leaseId, leaseUntil, version: row.version + 1 })
          .where(eq(cases.id, row.id))
        claimed.push({
          item: restoreCase({ ...row, version: row.version + 1 }),
          leaseId,
          leaseUntil: new Date(leaseUntil),
        })
      }
      return claimed
    })
  }

  async saveOwned(lease: RecoveryLease, now: Date): Promise<void> {
    await this.writeOwned(lease, now, true)
  }

  async checkpointOwned(lease: RecoveryLease, now: Date): Promise<RecoveryLease> {
    const row = await this.writeOwned(lease, now, false)
    if (!row.leaseId || !row.leaseUntil)
      throw new ValidationError('Checkpoint perdeu a autoridade do caso')
    return { item: restoreCase(row), leaseId: row.leaseId, leaseUntil: row.leaseUntil }
  }

  async assertOwned(lease: RecoveryLease, now: Date, minimumRemainingMs = 0): Promise<void> {
    if (
      !Number.isFinite(now.getTime()) ||
      !Number.isSafeInteger(minimumRemainingMs) ||
      minimumRemainingMs < 0 ||
      minimumRemainingMs > 900_000
    )
      throw new ValidationError('Conferência da autoridade inválida')
    const [row] = await this.db
      .select({ id: cases.id })
      .from(cases)
      .where(
        and(
          eq(cases.id, lease.item.id),
          eq(cases.version, lease.item.toSnapshot().version),
          eq(cases.state, lease.item.state),
          eq(cases.leaseId, lease.leaseId),
          gt(cases.leaseUntil, new Date(now.getTime() + minimumRemainingMs)),
        ),
      )
    if (!row) throw new ConcurrencyConflictError(lease.item.id)
  }

  private async writeOwned(
    lease: RecoveryLease,
    now: Date,
    release: boolean,
  ): Promise<typeof cases.$inferSelect> {
    if (!Number.isFinite(now.getTime()) || lease.item.isNew)
      throw new ValidationError('Escrita do caso exige lease válido')
    const snapshot = lease.item.toSnapshot()
    const events = [...lease.item.events]
    const saved = await this.db.transaction(async (tx) => {
      const rows = await tx
        .update(cases)
        .set({
          ...snapshot,
          version: snapshot.version + 1,
          ...(release ? { leaseId: null, leaseUntil: null } : {}),
        })
        .where(
          and(
            eq(cases.id, snapshot.id),
            eq(cases.version, snapshot.version),
            eq(cases.leaseId, lease.leaseId),
            gt(cases.leaseUntil, now),
          ),
        )
        .returning()
      if (rows.length !== 1) throw new ConcurrencyConflictError(snapshot.id)
      if (events.length) {
        await tx.insert(outbox).values(
          events.map((event) => ({
            aggregateId: event.aggregateId,
            eventName: event.eventName,
            payload: event.toPayload(),
          })),
        )
        await tx.execute(sql`select pg_notify(${PG_CHANNELS.outbox}, '')`)
      }
      const row = rows[0]
      if (!row) throw new ConcurrencyConflictError(snapshot.id)
      return row
    })
    lease.item.pullEvents()
    return saved
  }
}

function restoreCase(row: typeof cases.$inferSelect): SubscriptionRecoveryCase {
  const { leaseId: _leaseId, leaseUntil: _leaseUntil, ...snapshot } = row
  return SubscriptionRecoveryCase.restore(snapshot)
}
