import type { FamilyPauseReminderDays } from '@sistemazero/core/family-commerce'
import type { PauseReminder, PauseReminderLease, PauseReminderSkipReason } from './pause-reminder'

export interface PauseReminderRepository {
  /**
   * Grava o lembrete pedido. Repetir o mesmo pedido devolve o gravado; outro número de dias só
   * troca enquanto o lembrete ainda espera e não está em envio.
   */
  request(input: {
    subscriptionId: string
    consumerId: string
    actorId: string
    days: FamilyPauseReminderDays
    pausedFrom: Date
    remindAt: Date
    now: Date
  }): Promise<PauseReminder>
  findBySubscription(subscriptionId: string): Promise<PauseReminder | null>
  listForSubscriptions(subscriptionIds: readonly string[]): Promise<PauseReminder[]>
  /** Toma os lembretes vencidos (PENDING, tentativa devida, sem posse viva). */
  claimDue(input: { now: Date; limit: number; leaseMs: number }): Promise<PauseReminderLease[]>
  markSent(lease: PauseReminderLease, messageId: string, now: Date): Promise<void>
  markSkipped(lease: PauseReminderLease, reason: PauseReminderSkipReason, now: Date): Promise<void>
  /** Volta a esperar até `nextAttemptAt`; `countsAsAttempt` soma uma falha. */
  postpone(
    lease: PauseReminderLease,
    nextAttemptAt: Date,
    countsAsAttempt: boolean,
    now: Date,
  ): Promise<void>
  markFailed(lease: PauseReminderLease, now: Date): Promise<void>
}
