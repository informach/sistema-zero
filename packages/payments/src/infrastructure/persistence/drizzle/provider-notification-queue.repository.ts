import { and, eq, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm'
import {
  NOTIFICATION_REASONS,
  type NotificationLease,
  type NotificationResult,
  type ProviderNotificationQueue,
} from '../../../domain/ports/provider-notification-queue.port'
import { validateProviderNotificationToken } from '../../../domain/ports/provider-notification-token'
import { validateProviderPixBatch } from '../../../domain/ports/provider-pix-receipt'
import { ValidationError } from '../../../domain/shared/errors'
import type { Database } from './db'
import { providerNotificationRequests as rows } from './schema'

const clock = sql`clock_timestamp()`

/** The SQL clock and persisted lease generation fence completion, including after renewal. */
export class DrizzleProviderNotificationQueue implements ProviderNotificationQueue {
  constructor(
    private readonly db: Database,
    private readonly provider = 'EFI',
  ) {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(provider)) throw new ValidationError('Provedor inválido')
  }

  async enqueue(token: string): Promise<void> {
    validateProviderNotificationToken(token)
    await this.db
      .insert(rows)
      .values({ provider: this.provider, token })
      .onConflictDoUpdate({
        target: [rows.provider, rows.token],
        set: {
          requestedVersion: sql`${rows.requestedVersion} + 1`,
          nextAttemptAt: clock,
          lastReceivedAt: clock,
          updatedAt: clock,
        },
      })
  }

  async enqueuePix(txids: readonly string[]): Promise<void> {
    validateProviderPixBatch(txids)
    // A single statement is atomic, including conflict increments. Sort to avoid inverted row locks.
    await this.db
      .insert(rows)
      .values(
        [...new Set(txids)].sort().map((pixTxid) => ({
          provider: this.provider,
          targetKind: 'PIX' as const,
          pixTxid,
        })),
      )
      .onConflictDoUpdate({
        target: [rows.provider, rows.pixTxid],
        set: {
          requestedVersion: sql`${rows.requestedVersion} + 1`,
          nextAttemptAt: clock,
          lastReceivedAt: clock,
          updatedAt: clock,
        },
      })
  }

  async claim(limit: number, leaseMs: number): Promise<NotificationLease[]> {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100)
      throw new ValidationError('Lote inválido')
    validateLeaseMs(leaseMs)
    return this.db.transaction(async (tx) => {
      const candidates = await tx
        .select({ id: rows.id })
        .from(rows)
        .where(
          and(
            eq(rows.provider, this.provider),
            sql`${rows.completedVersion} < ${rows.requestedVersion}`,
            lte(rows.nextAttemptAt, clock),
            or(isNull(rows.leaseUntil), lte(rows.leaseUntil, clock)),
          ),
        )
        .orderBy(rows.nextAttemptAt, rows.id)
        .limit(limit)
        .for('update', { skipLocked: true })
      if (!candidates.length) return []
      return tx
        .update(rows)
        .set({
          leaseId: sql`gen_random_uuid()`,
          leasedVersion: rows.requestedVersion,
          leaseUntil: sql`${clock} + ${leaseMs} * interval '1 millisecond'`,
          attempts: sql`least(${rows.attempts}, 2147483646) + 1`,
          lastAttemptAt: clock,
          updatedAt: clock,
        })
        .where(
          inArray(
            rows.id,
            candidates.map((row) => row.id),
          ),
        )
        .returning({
          id: rows.id,
          token: rows.token,
          kind: rows.targetKind,
          txid: rows.pixTxid,
          requestedVersion: rows.leasedVersion,
          leaseId: rows.leaseId,
          leaseUntil: rows.leaseUntil,
        })
        .then((claimed) =>
          claimed.map((row) => {
            if (row.requestedVersion === null || !row.leaseId || !row.leaseUntil)
              throw new Error('Invalid notification lease')
            const identity = {
              id: row.id,
              requestedVersion: row.requestedVersion,
              leaseId: row.leaseId,
              leaseUntil: row.leaseUntil,
            }
            if (row.kind === 'TOKEN' && row.token !== null && row.txid === null)
              return { ...identity, kind: 'TOKEN' as const, token: row.token, txid: null }
            if (row.kind === 'PIX' && row.txid !== null && row.token === null)
              return { ...identity, kind: 'PIX' as const, token: null, txid: row.txid }
            throw new Error('Invalid notification target')
          }),
        )
    })
  }

  async renew(lease: NotificationLease, leaseMs: number): Promise<boolean> {
    validateLeaseMs(leaseMs)
    const renewed = await this.db
      .update(rows)
      .set({
        leaseUntil: sql`${clock} + ${leaseMs} * interval '1 millisecond'`,
        updatedAt: clock,
      })
      .where(this.ownedLease(lease))
      .returning({ id: rows.id })
    return renewed.length === 1
  }

  async finish(lease: NotificationLease, result: NotificationResult): Promise<boolean> {
    validateResult(result)
    const newer = sql`${rows.requestedVersion} > ${lease.requestedVersion}`
    const retryAt =
      result.kind === 'RETRY'
        ? sql`${clock} + least(3600000, 1000 * power(2, least(${rows.attempts}, 12))) * interval '1 millisecond'`
        : sql`null`
    const finished = await this.db
      .update(rows)
      .set({
        completedVersion:
          result.kind === 'COMPLETE' ? lease.requestedVersion : rows.completedVersion,
        nextAttemptAt: sql`case when ${newer} then ${clock} else ${retryAt} end`,
        lastOutcome: result.kind,
        lastReason: result.kind === 'COMPLETE' ? null : result.reason,
        leaseId: null,
        leasedVersion: null,
        leaseUntil: null,
        lastFinishedAt: clock,
        updatedAt: clock,
      })
      .where(this.ownedLease(lease))
      .returning({ id: rows.id })
    return finished.length === 1
  }

  async cleanup(olderThan: Date): Promise<number> {
    if (!Number.isFinite(olderThan.getTime()))
      throw new ValidationError('Data de retenção inválida')
    const deleted = await this.db
      .delete(rows)
      .where(
        and(
          eq(rows.provider, this.provider),
          sql`${rows.completedVersion} = ${rows.requestedVersion}`,
          isNull(rows.leaseId),
          lt(rows.lastReceivedAt, olderThan),
          lt(rows.lastFinishedAt, olderThan),
        ),
      )
      .returning({ id: rows.id })
    return deleted.length
  }

  private ownedLease(lease: NotificationLease) {
    return and(
      eq(rows.id, lease.id),
      eq(rows.provider, this.provider),
      eq(rows.targetKind, lease.kind),
      lease.kind === 'TOKEN' ? eq(rows.token, lease.token) : eq(rows.pixTxid, lease.txid),
      eq(rows.leaseId, lease.leaseId),
      eq(rows.leasedVersion, lease.requestedVersion),
      sql`${rows.leaseUntil} > ${clock}`,
    )
  }
}

function validateLeaseMs(ms: number): void {
  if (!Number.isSafeInteger(ms) || ms < 1_000 || ms > 300_000)
    throw new ValidationError('Prazo de reserva inválido')
}

function validateResult(result: NotificationResult): void {
  if (
    !result ||
    !['COMPLETE', 'RETRY', 'REVIEW'].includes(result.kind) ||
    (result.kind !== 'COMPLETE' && !NOTIFICATION_REASONS.includes(result.reason))
  ) {
    throw new ValidationError('Resultado de notificação inválido')
  }
}
