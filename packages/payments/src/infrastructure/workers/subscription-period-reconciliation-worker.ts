import type { ConfirmSubscriptionPeriodService } from '../../application/subscription-recovery/confirm-subscription-period.service'
import type { SubscriptionPeriodQueue } from '../../domain/ports/subscription-period-queue.port'
import type { Logger } from '../logging/logger'

/** Repairs evidence using GETs only, independently of subscription status and financial inbox. */
export class SubscriptionPeriodReconciliationWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight: Promise<void> | null = null
  constructor(
    private readonly queue: SubscriptionPeriodQueue,
    private readonly periods: Pick<ConfirmSubscriptionPeriodService, 'executeObserved'>,
    private readonly logger: Logger,
    private readonly options: { intervalMs: number; batchSize: number },
    private readonly clock: () => Date = () => new Date(),
  ) {}

  start(): void {
    if (this.timer) return
    void this.tick()
    this.timer = setInterval(() => {
      void this.tick()
    }, this.options.intervalMs)
  }
  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    await this.inFlight
  }
  tick(): Promise<void> {
    if (this.inFlight) return this.inFlight
    const work = this.run()
    this.inFlight = work
    void work.finally(() => {
      if (this.inFlight === work) this.inFlight = null
    })
    return work
  }
  private async run(): Promise<void> {
    try {
      const ids = await this.queue.claimDue({
        now: this.clock(),
        limit: Math.max(1, Math.min(5, this.options.batchSize)),
        idleMs: Math.max(120_000, this.options.intervalMs),
      })
      for (const paymentId of ids) {
        try {
          if (await this.periods.executeObserved(paymentId))
            this.logger.info('subscription.period.reconciled', { paymentId })
        } catch {
          this.logger.warn('subscription.period.pending', { paymentId })
        }
      }
    } catch {
      this.logger.error('subscription.period.scan_failed')
    }
  }
}
