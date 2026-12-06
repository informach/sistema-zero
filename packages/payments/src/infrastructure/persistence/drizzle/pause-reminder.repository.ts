import {
  type FamilyPauseReminderDays,
  familyPauseReminderAt,
  isFamilyPauseReminderDays,
} from '@sistemazero/core/family-commerce'
import { and, asc, eq, inArray, isNull, lte, or } from 'drizzle-orm'
import { ValidationError } from '../../../domain/shared/errors'
import type {
  PauseReminder,
  PauseReminderLease,
  PauseReminderSkipReason,
  PauseReminderState,
} from '../../../domain/subscription-pause/pause-reminder'
import type { PauseReminderRepository } from '../../../domain/subscription-pause/pause-reminder.port'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import { subscriptionPauseReminders as reminders } from './schema'

type Row = typeof reminders.$inferSelect

function toReminder(row: Row): PauseReminder {
  if (!isFamilyPauseReminderDays(row.days))
    throw new ValidationError('Lembrete da pausa com dias inválidos')
  return {
    subscriptionId: row.subscriptionId,
    consumerId: row.consumerId,
    actorId: row.actorId,
    days: row.days as FamilyPauseReminderDays,
    pausedFrom: row.pausedFrom,
    remindAt: row.remindAt,
    state: row.state as PauseReminderState,
    attempts: row.attempts,
    nextAttemptAt: row.nextAttemptAt,
    messageId: row.messageId,
    skipReason: row.skipReason as PauseReminderSkipReason | null,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
  }
}

function validClock(now: Date): void {
  if (!Number.isFinite(now.getTime())) throw new ValidationError('Relógio inválido')
}

export class DrizzlePauseReminderRepository implements PauseReminderRepository {
  constructor(private readonly db: Database) {}

  async request(input: Parameters<PauseReminderRepository['request']>[0]): Promise<PauseReminder> {
    validClock(input.now)
    if (!isFamilyPauseReminderDays(input.days) || input.pausedFrom >= input.remindAt)
      throw new ValidationError('Lembrete da pausa inválido')
    return this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(reminders)
        .values({
          subscriptionId: input.subscriptionId,
          consumerId: input.consumerId,
          actorId: input.actorId,
          days: input.days,
          pausedFrom: input.pausedFrom,
          remindAt: input.remindAt,
          nextAttemptAt: input.remindAt,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .onConflictDoNothing()
        .returning()
      if (created) return toReminder(created)
      const [current] = await tx
        .select()
        .from(reminders)
        .where(eq(reminders.subscriptionId, input.subscriptionId))
        .for('update')
      if (!current || current.consumerId !== input.consumerId)
        throw new ConcurrencyConflictError(`pause-reminder:${input.subscriptionId}`)
      // Só o lembrete que ainda espera, fora de envio, troca de dias. O resto devolve o gravado.
      if (
        current.state !== 'PENDING' ||
        current.attempts > 0 ||
        (current.leaseUntil && current.leaseUntil > input.now) ||
        current.days === input.days
      )
        return toReminder(current)
      const remindAt = new Date(
        familyPauseReminderAt({
          paidEndsAt: current.pausedFrom.toISOString(),
          requestedAt: current.createdAt.toISOString(),
          days: input.days,
        }),
      )
      const [updated] = await tx
        .update(reminders)
        .set({
          actorId: input.actorId,
          days: input.days,
          // Repetir ou trocar de dias não reinicia uma pausa já aceita.
          remindAt,
          nextAttemptAt: remindAt,
          updatedAt: input.now,
        })
        .where(eq(reminders.subscriptionId, input.subscriptionId))
        .returning()
      if (!updated) throw new ConcurrencyConflictError(`pause-reminder:${input.subscriptionId}`)
      return toReminder(updated)
    })
  }

  async findBySubscription(subscriptionId: string): Promise<PauseReminder | null> {
    const [row] = await this.db
      .select()
      .from(reminders)
      .where(eq(reminders.subscriptionId, subscriptionId))
    return row ? toReminder(row) : null
  }

  async listForSubscriptions(subscriptionIds: readonly string[]): Promise<PauseReminder[]> {
    if (subscriptionIds.length === 0) return []
    const rows = await this.db
      .select()
      .from(reminders)
      .where(inArray(reminders.subscriptionId, [...subscriptionIds]))
    return rows.map(toReminder)
  }

  async claimDue(input: {
    now: Date
    limit: number
    leaseMs: number
  }): Promise<PauseReminderLease[]> {
    validClock(input.now)
    if (!Number.isSafeInteger(input.limit) || input.limit < 1 || input.limit > 100)
      throw new ValidationError('Lote de lembretes inválido')
    if (!Number.isSafeInteger(input.leaseMs) || input.leaseMs < 30_000 || input.leaseMs > 900_000)
      throw new ValidationError('Posse de lembrete inválida')
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(reminders)
        .where(
          and(
            eq(reminders.state, 'PENDING'),
            lte(reminders.nextAttemptAt, input.now),
            or(isNull(reminders.leaseUntil), lte(reminders.leaseUntil, input.now)),
          ),
        )
        .orderBy(asc(reminders.nextAttemptAt), asc(reminders.subscriptionId))
        .limit(input.limit)
        .for('update', { skipLocked: true })
      const leases: PauseReminderLease[] = []
      for (const row of rows) {
        const token = crypto.randomUUID()
        const leaseUntil = new Date(input.now.getTime() + input.leaseMs)
        await tx
          .update(reminders)
          .set({ leaseToken: token, leaseUntil, updatedAt: input.now })
          .where(eq(reminders.subscriptionId, row.subscriptionId))
        leases.push({ reminder: toReminder(row), token, leaseUntil })
      }
      return leases
    })
  }

  async markSent(lease: PauseReminderLease, messageId: string, now: Date): Promise<void> {
    if (!messageId.trim()) throw new ValidationError('Mensagem do lembrete inválida')
    await this.finish(lease, now, { state: 'SENT', messageId, resolvedAt: now })
  }

  async markSkipped(
    lease: PauseReminderLease,
    reason: PauseReminderSkipReason,
    now: Date,
  ): Promise<void> {
    await this.finish(lease, now, { state: 'SKIPPED', skipReason: reason, resolvedAt: now })
  }

  async postpone(
    lease: PauseReminderLease,
    nextAttemptAt: Date,
    countsAsAttempt: boolean,
    now: Date,
  ): Promise<void> {
    if (!Number.isFinite(nextAttemptAt.getTime()) || nextAttemptAt <= now)
      throw new ValidationError('Próxima tentativa inválida')
    await this.finish(lease, now, {
      nextAttemptAt,
      attempts: lease.reminder.attempts + (countsAsAttempt ? 1 : 0),
    })
  }

  async markFailed(lease: PauseReminderLease, now: Date): Promise<void> {
    await this.finish(lease, now, {
      state: 'FAILED',
      attempts: lease.reminder.attempts + 1,
      resolvedAt: now,
    })
  }

  /** Grava o resultado só com a posse viva do mesmo token; perdeu a posse = conflito. */
  private async finish(
    lease: PauseReminderLease,
    now: Date,
    values: Partial<typeof reminders.$inferInsert>,
  ): Promise<void> {
    validClock(now)
    if (now >= lease.leaseUntil)
      throw new ConcurrencyConflictError(`pause-reminder:${lease.reminder.subscriptionId}`)
    const updated = await this.db
      .update(reminders)
      .set({ ...values, leaseToken: null, leaseUntil: null, updatedAt: now })
      .where(
        and(
          eq(reminders.subscriptionId, lease.reminder.subscriptionId),
          eq(reminders.state, 'PENDING'),
          eq(reminders.leaseToken, lease.token),
        ),
      )
      .returning({ subscriptionId: reminders.subscriptionId })
    if (updated.length !== 1)
      throw new ConcurrencyConflictError(`pause-reminder:${lease.reminder.subscriptionId}`)
  }
}
