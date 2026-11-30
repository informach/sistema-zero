import type { HandleSubscriptionNotificationService } from '../../application/handle-subscription-notification/handle-subscription-notification.service'
import type { PaidPeriodRecoveryQueue } from '../../domain/ports/paid-period-recovery.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { DomainError } from '../../domain/shared/errors'
import type { Logger } from '../logging/logger'
import { ConcurrencyConflictError } from '../persistence/drizzle/concurrency.error'

/** Re-observes existing paid captures. It never submits a debit, refund or cancellation. */
export class PaidPeriodRecoveryWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight: Promise<void> | null = null
  private stopping = false
  constructor(
    private readonly queue: PaidPeriodRecoveryQueue,
    private readonly subscriptions: Pick<SubscriptionRepository, 'findById'>,
    private readonly cycles: Pick<HandleSubscriptionNotificationService, 'handleCycle'>,
    private readonly logger: Logger,
    private readonly options: { intervalMs: number; batchSize: number; retryAfterMs: number },
  ) {
    if (
      !Number.isSafeInteger(options.intervalMs) ||
      options.intervalMs < 1 ||
      !Number.isSafeInteger(options.batchSize) ||
      options.batchSize < 1 ||
      options.batchSize > 100 ||
      !Number.isSafeInteger(options.retryAfterMs) ||
      options.retryAfterMs < 1 ||
      options.retryAfterMs > 86_400_000
    )
      throw new Error('Limites de recuperação de período inválidos')
  }
  start() {
    if (this.timer) return
    this.stopping = false
    void this.tick()
    this.timer = setInterval(() => {
      void this.tick()
    }, this.options.intervalMs)
  }
  async stop() {
    this.stopping = true
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    if (this.inFlight) await this.inFlight
  }
  tick(): Promise<void> {
    if (this.stopping) return Promise.resolve()
    if (this.inFlight) return this.inFlight
    const work = this.runTick()
    this.inFlight = work
    void work.finally(() => {
      this.inFlight = null
    })
    return work
  }
  private async runTick() {
    try {
      const jobs = await this.queue.claimDue({
        limit: this.options.batchSize,
        retryAfterMs: this.options.retryAfterMs,
      })
      for (const job of jobs) {
        if (this.stopping) break
        try {
          if (await this.queue.completeResolved(job.paymentId)) continue
          const parent = job.subscriptionId
            ? await this.subscriptions.findById(job.subscriptionId)
            : null
          if (
            !parent?.providerSubscriptionId ||
            !job.providerPaymentId ||
            parent.consumerId !== job.consumerId ||
            parent.provider !== job.provider
          )
            throw new Error('A captura não corresponde à assinatura registrada')
          await this.cycles.handleCycle({
            subscriptionId: parent.providerSubscriptionId,
            chargeId: job.providerPaymentId,
          })
          const resolved = await this.queue.completeResolved(job.paymentId)
          if (!resolved && job.attempts % 10 === 0)
            this.logger.error('subscription.period.review_pending', {
              paymentId: job.paymentId,
              attempts: job.attempts,
            })
        } catch (error) {
          if (error instanceof ConcurrencyConflictError) {
            this.logger.info('subscription.period.recovery_lost_race', { paymentId: job.paymentId })
            continue
          }
          this.logger.error('subscription.period.recovery_failed', {
            paymentId: job.paymentId,
            error:
              error instanceof DomainError
                ? error.code
                : error instanceof Error
                  ? error.name
                  : 'unknown',
          })
        }
      }
    } catch (error) {
      this.logger.error('subscription.period.recovery_tick_failed', {
        error:
          error instanceof DomainError
            ? error.code
            : error instanceof Error
              ? error.name
              : 'unknown',
      })
    }
  }
}
