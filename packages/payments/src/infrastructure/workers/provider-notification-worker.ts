import { notificationFailure } from '../../application/provider-notification-outcome'
import type {
  NotificationLease,
  NotificationResult,
  ProviderNotificationQueue,
} from '../../domain/ports/provider-notification-queue.port'
import type { Logger } from '../logging/logger'

export interface ProviderNotificationWorkerOptions {
  intervalMs: number
  batchSize: number
  concurrency: number
  leaseMs: number
  renewEveryMs: number
}

/** A restart repeats authenticated reads, never financial creation requests. */
export class ProviderNotificationWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight: Promise<void> | null = null
  private stopping = false
  constructor(
    private readonly queue: ProviderNotificationQueue,
    private readonly handler: { execute(input: { token: string }): Promise<NotificationResult> },
    private readonly logger: Logger,
    private readonly options: ProviderNotificationWorkerOptions = {
      intervalMs: 1_000,
      batchSize: 20,
      concurrency: 2,
      leaseMs: 60_000,
      renewEveryMs: 20_000,
    },
    private readonly pixHandler?: {
      execute(input: { items: { txid: string }[] }): Promise<NotificationResult>
    },
  ) {
    const o = options
    if (
      !Number.isSafeInteger(o.intervalMs) ||
      o.intervalMs < 1 ||
      !Number.isSafeInteger(o.batchSize) ||
      o.batchSize < 1 ||
      o.batchSize > 100 ||
      !Number.isSafeInteger(o.concurrency) ||
      o.concurrency < 1 ||
      o.concurrency > o.batchSize ||
      !Number.isSafeInteger(o.leaseMs) ||
      o.leaseMs < 1_000 ||
      o.leaseMs > 300_000 ||
      !Number.isSafeInteger(o.renewEveryMs) ||
      o.renewEveryMs < 1 ||
      o.renewEveryMs * 2 >= o.leaseMs
    ) {
      throw new Error('Invalid provider notification worker options')
    }
  }

  start(): void {
    if (this.timer) return
    this.stopping = false
    this.timer = setInterval(() => {
      void this.tick()
    }, this.options.intervalMs)
    void this.tick()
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
    const work = this.run()
    this.inFlight = work
    void work.then(() => {
      if (this.inFlight === work) this.inFlight = null
    })
    return work
  }

  private async run(): Promise<void> {
    try {
      let claimed = 0
      while (!this.stopping && claimed < this.options.batchSize) {
        // Claim only slots that can start now. No queued item spends its lease waiting for another GET.
        const leases = await this.queue.claim(
          Math.min(this.options.concurrency, this.options.batchSize - claimed),
          this.options.leaseMs,
        )
        if (!leases.length) break
        claimed += leases.length
        await Promise.all(leases.map((lease) => this.process(lease)))
      }
    } catch {
      this.logger.error('provider.notification.scan_failed')
    }
  }

  private async process(lease: NotificationLease): Promise<void> {
    let lost = false
    let renewal: Promise<void> | null = null
    const timer = setInterval(() => {
      if (lost || renewal) return
      renewal = this.queue
        .renew(lease, this.options.leaseMs)
        .then(
          (owned) => {
            if (!owned) lost = true
          },
          () => {
            lost = true
          },
        )
        .finally(() => {
          renewal = null
        })
    }, this.options.renewEveryMs)
    let result: NotificationResult
    try {
      result =
        lease.kind === 'TOKEN'
          ? await this.handler.execute({ token: lease.token })
          : this.pixHandler
            ? await this.pixHandler.execute({ items: [{ txid: lease.txid }] })
            : { kind: 'RETRY', reason: 'LOCAL_FAILURE' }
    } catch (error) {
      result = notificationFailure(error)
    } finally {
      clearInterval(timer)
      await renewal
    }
    if (lost) {
      this.logger.warn('provider.notification.lease_lost', { receiptId: lease.id })
      return
    }
    try {
      if (!(await this.queue.finish(lease, result))) {
        this.logger.warn('provider.notification.completion_fenced', { receiptId: lease.id })
      }
    } catch {
      // Keep the lease and unfinished generation. Another worker reclaims after expiry.
      this.logger.error('provider.notification.finish_failed', { receiptId: lease.id })
    }
  }
}
