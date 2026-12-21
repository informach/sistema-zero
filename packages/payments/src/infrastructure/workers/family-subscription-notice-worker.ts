import type {
  FamilySubscriptionNoticeService,
  FamilySubscriptionNoticeSweeper,
} from '../../application/family-billing/family-subscription-notice.service'
import type { FamilySubscriptionNoticeRepository } from '../../domain/family-billing/family-billing'
import type { Logger } from '../logging/logger'
import { ConcurrencyConflictError } from '../persistence/drizzle/concurrency.error'

/**
 * Os avisos da família (Mesa da família, lote 6, revisão), no molde do `PauseReminderWorker`: a
 * cada volta, grava os avisos que faltam das ações aceitas (`FamilySubscriptionNoticeSweeper`) e
 * entrega os vencidos, um de cada vez, com posse curta (`FOR UPDATE SKIP LOCKED`: várias réplicas
 * não entregam o mesmo). `wake()` adianta a volta logo depois de um aceite.
 */
export class FamilySubscriptionNoticeWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight: Promise<void> | null = null
  private again = false
  private stopping = false
  constructor(
    private readonly notices: Pick<FamilySubscriptionNoticeRepository, 'claimDue'>,
    private readonly sweeper: Pick<FamilySubscriptionNoticeSweeper, 'sweep'>,
    private readonly service: Pick<FamilySubscriptionNoticeService, 'process'>,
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

  /** Adianta a volta (um aceite acabou de gravar avisos). Nunca lança. */
  wake(): void {
    if (this.inFlight) this.again = true
    else void this.tick()
  }

  tick(): Promise<void> {
    if (this.stopping) return Promise.resolve()
    if (this.inFlight) return this.inFlight
    const work = this.runTick()
    this.inFlight = work
    void work.finally(() => {
      if (this.inFlight === work) this.inFlight = null
      if (this.again && !this.stopping) {
        this.again = false
        void this.tick()
      }
    })
    return work
  }

  private async runTick(): Promise<void> {
    try {
      await this.sweeper.sweep(this.options.batchSize)
    } catch {
      this.logger.error('family_subscription.notice_sweep_failed')
    }
    try {
      for (let count = 0; count < this.options.batchSize; count++) {
        if (this.stopping) return
        const [lease] = await this.notices.claimDue({
          now: this.clock(),
          limit: 1,
          leaseMs: this.options.leaseMs,
        })
        if (!lease) break
        try {
          await this.service.process(lease)
        } catch (error) {
          // A posse vence sozinha e o aviso volta à fila; só ids no log.
          this.logger.warn(
            error instanceof ConcurrencyConflictError
              ? 'family_subscription.notice_lost_race'
              : 'family_subscription.notice_pending',
            { subscriptionId: lease.notice.subscriptionId },
          )
        }
      }
    } catch {
      this.logger.error('family_subscription.notice_scan_failed')
    }
  }
}
