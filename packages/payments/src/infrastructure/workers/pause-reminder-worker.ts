import type { SendPauseReminderService } from '../../application/subscription-pause/send-pause-reminder.service'
import type { PauseReminderRepository } from '../../domain/subscription-pause/pause-reminder.port'
import type { Logger } from '../logging/logger'
import { ConcurrencyConflictError } from '../persistence/drizzle/concurrency.error'

/** Lembretes da pausa vencidos, um de cada vez, com posse curta (proposta Família). */
export class PauseReminderWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight: Promise<void> | null = null
  private stopping = false
  constructor(
    private readonly reminders: Pick<PauseReminderRepository, 'claimDue'>,
    private readonly service: Pick<SendPauseReminderService, 'process'>,
    private readonly logger: Logger,
    private readonly options: { intervalMs: number; batchSize: number; leaseMs: number },
    private readonly clock: () => Date = () => new Date(),
  ) {}
  start(): void {
    if (this.timer) return
    this.stopping = false
    void this.tick()
    this.timer = setInterval(() => {
      void this.tick()
    }, this.options.intervalMs)
  }
  async stop(): Promise<void> {
    this.stopping = true
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    await this.inFlight
  }
  tick(): Promise<void> {
    if (this.stopping) return Promise.resolve()
    if (this.inFlight) return this.inFlight
    const work = this.runTick()
    this.inFlight = work
    void work.finally(() => {
      if (this.inFlight === work) this.inFlight = null
    })
    return work
  }
  private async runTick(): Promise<void> {
    try {
      for (let count = 0; count < this.options.batchSize; count++) {
        if (this.stopping) return
        const [lease] = await this.reminders.claimDue({
          now: this.clock(),
          limit: 1,
          leaseMs: this.options.leaseMs,
        })
        if (!lease) break
        try {
          await this.service.process(lease)
        } catch (error) {
          // A posse vence sozinha e o lembrete volta à fila; só ids no log.
          this.logger.warn(
            error instanceof ConcurrencyConflictError
              ? 'subscription.pause.reminder_lost_race'
              : 'subscription.pause.reminder_pending',
            { subscriptionId: lease.reminder.subscriptionId },
          )
        }
      }
    } catch {
      this.logger.error('subscription.pause.reminder_scan_failed')
    }
  }
}
