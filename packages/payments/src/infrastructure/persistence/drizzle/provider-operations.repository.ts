import {
  type ProviderCreationReviewItem,
  ProviderNotificationRecheckSchema,
  type ProviderNotificationReviewItem,
  type ProviderOperationsPage,
  ProviderOperationsPageSchema,
  type ProviderOperationsQuery,
  ProviderOperationsQuerySchema,
} from '@sistemazero/core/billing'
import { and, count, desc, eq, sql } from 'drizzle-orm'
import { ProviderNotificationNotFoundError } from '../../../domain/payment/provider-notification.errors'
import type { ProviderOperationsRepository } from '../../../domain/ports/provider-operations.port'
import { ValidationError } from '../../../domain/shared/errors'
import { readProviderCreation } from '../../../domain/shared/provider-creation'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import {
  providerNotificationRecheckAudit as audit,
  providerNotificationRequests as notifications,
  payments,
  subscriptions,
} from './schema'

export class DrizzleProviderOperationsRepository implements ProviderOperationsRepository {
  constructor(private readonly db: Database) {}

  async list(input: ProviderOperationsQuery): Promise<ProviderOperationsPage> {
    const query = ProviderOperationsQuerySchema.parse(input)
    return this.db.transaction(
      (tx) =>
        query.kind === 'CREATION'
          ? this.listCreations(query, tx)
          : this.listNotifications(query, tx),
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  private async listNotifications(
    query: ProviderOperationsQuery,
    db: Pick<Database, 'select'>,
  ): Promise<ProviderOperationsPage> {
    const where = and(
      eq(notifications.provider, 'EFI'),
      sql`${notifications.completedVersion}<${notifications.requestedVersion}`,
    )
    const [items, [total]] = await Promise.all([
      db
        .select({
          id: notifications.id,
          provider: notifications.provider,
          state: sql<
            ProviderNotificationReviewItem['state']
          >`case when ${notifications.leaseUntil}>clock_timestamp() then 'PROCESSING' when ${notifications.nextAttemptAt} is null then 'REVIEW' else 'PENDING' end`,
          requestedVersion: notifications.requestedVersion,
          completedVersion: notifications.completedVersion,
          attempts: notifications.attempts,
          lastReason: notifications.lastReason,
          lastReceivedAt: notifications.lastReceivedAt,
          lastAttemptAt: notifications.lastAttemptAt,
          lastFinishedAt: notifications.lastFinishedAt,
          nextAttemptAt: notifications.nextAttemptAt,
          leaseUntil: notifications.leaseUntil,
        })
        .from(notifications)
        .where(where)
        .orderBy(desc(notifications.lastReceivedAt), notifications.id)
        .limit(query.limit)
        .offset(query.offset),
      db.select({ total: count() }).from(notifications).where(where),
    ])
    return ProviderOperationsPageSchema.parse({
      items: items.map((row) => ({
        ...row,
        kind: 'NOTIFICATION' as const,
        requestedVersion: row.requestedVersion.toString(),
        completedVersion: row.completedVersion.toString(),
        lastReceivedAt: row.lastReceivedAt.toISOString(),
        lastAttemptAt: row.lastAttemptAt?.toISOString() ?? null,
        lastFinishedAt: row.lastFinishedAt?.toISOString() ?? null,
        nextAttemptAt: row.nextAttemptAt?.toISOString() ?? null,
        leaseUntil: row.leaseUntil?.toISOString() ?? null,
      })),
      total: total?.total ?? 0,
      limit: query.limit,
      offset: query.offset,
    })
  }

  private async listCreations(
    query: ProviderOperationsQuery,
    db: Pick<Database, 'select'>,
  ): Promise<ProviderOperationsPage> {
    const uncertain = db
      .select({
        kind: sql<'PAYMENT' | 'SUBSCRIPTION'>`'PAYMENT'`.as('kind'),
        id: payments.id,
        consumerId: payments.consumerId,
        provider: payments.provider,
        creation: payments.providerCreation,
        externalId: payments.providerPaymentId,
        lastReadAttemptAt: payments.reconciliationAttemptedAt,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .where(sql`${payments.providerCreation}->>'state' in ('EXECUTING','UNKNOWN')`)
      .unionAll(
        db
          .select({
            kind: sql<'PAYMENT' | 'SUBSCRIPTION'>`'SUBSCRIPTION'`,
            id: subscriptions.id,
            consumerId: subscriptions.consumerId,
            provider: subscriptions.provider,
            creation: subscriptions.providerCreation,
            externalId: subscriptions.providerSubscriptionId,
            lastReadAttemptAt: subscriptions.lastReconciledAt,
            createdAt: subscriptions.createdAt,
          })
          .from(subscriptions)
          .where(sql`${subscriptions.providerCreation}->>'state' in ('EXECUTING','UNKNOWN')`),
      )
      .as('uncertain')
    const [rows, [total]] = await Promise.all([
      db
        .select()
        .from(uncertain)
        .orderBy(desc(uncertain.createdAt), uncertain.id, uncertain.kind)
        .limit(query.limit)
        .offset(query.offset),
      db.select({ total: count() }).from(uncertain),
    ])
    const items: ProviderCreationReviewItem[] = rows.map((row) => {
      const creation = readProviderCreation(row.creation)
      if (
        !creation?.executionId ||
        !creation.startedAt ||
        (creation.state !== 'EXECUTING' && creation.state !== 'UNKNOWN')
      ) {
        throw new Error('Invalid uncertain provider creation')
      }
      return {
        kind: row.kind,
        id: row.id,
        consumerId: row.consumerId,
        provider: row.provider,
        state: creation.state,
        executionId: creation.executionId,
        startedAt: creation.startedAt,
        externalId: row.externalId,
        lastReadAttemptAt: row.lastReadAttemptAt?.toISOString() ?? null,
      }
    })
    return ProviderOperationsPageSchema.parse({
      items,
      total: total?.total ?? 0,
      limit: query.limit,
      offset: query.offset,
    })
  }

  async requestNotificationRecheck(
    input: Parameters<ProviderOperationsRepository['requestNotificationRecheck']>[0],
  ) {
    const parsed = ProviderNotificationRecheckSchema.safeParse({
      expectedVersion: input.expectedVersion,
      requestId: input.requestId,
    })
    if (!parsed.success || !/^[!-~]{1,128}$/.test(input.actorId))
      throw new ValidationError('Pedido de conferência inválido.')
    const expected = BigInt(parsed.data.expectedVersion)
    return this.db.transaction(async (tx) => {
      // The audit's unique request key serializes duplicate calls, including calls for different receipts.
      // It is committed only with the queue update. Any missing source/conflict rolls both back.
      const [inserted] = await tx
        .insert(audit)
        .values({
          actorId: input.actorId,
          requestId: input.requestId,
          receiptId: input.receiptId,
          expectedVersion: expected,
          requestedVersion: expected + 1n,
        })
        .onConflictDoNothing({ target: [audit.actorId, audit.requestId] })
        .returning()
      if (!inserted) {
        const [previous] = await tx
          .select({
            receiptId: audit.receiptId,
            expectedVersion: audit.expectedVersion,
            requestedVersion: audit.requestedVersion,
          })
          .from(audit)
          .where(and(eq(audit.actorId, input.actorId), eq(audit.requestId, input.requestId)))
        if (
          !previous ||
          previous.receiptId !== input.receiptId ||
          previous.expectedVersion !== expected
        )
          throw new ConcurrencyConflictError('provider-notification-request')
        return {
          receiptId: previous.receiptId,
          requestedVersion: previous.requestedVersion.toString(),
        }
      }
      const [current] = await tx
        .select({ id: notifications.id, requestedVersion: notifications.requestedVersion })
        .from(notifications)
        .where(and(eq(notifications.id, input.receiptId), eq(notifications.provider, 'EFI')))
        .for('update')
      if (!current) throw new ProviderNotificationNotFoundError()
      if (current.requestedVersion !== expected)
        throw new ConcurrencyConflictError('provider-notification-request')
      await tx
        .update(notifications)
        .set({
          requestedVersion: expected + 1n,
          nextAttemptAt: sql`clock_timestamp()`,
          updatedAt: sql`clock_timestamp()`,
        })
        .where(eq(notifications.id, current.id))
      return { receiptId: current.id, requestedVersion: (expected + 1n).toString() }
    })
  }
}
