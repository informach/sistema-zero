import type { RefundPaymentService } from '../../application/refund-payment/refund-payment.service'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { Logger } from '../logging/logger'

/** Reconciliação pode rodar em várias réplicas: só GET no provedor; CAS decide evento único. */
export class RefundReconciliationWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private inFlight: Promise<void> | null = null
  private afterId: string | undefined
  constructor(
    private readonly payments: Pick<PaymentRepository, 'findPendingRefundIds'>,
    private readonly refunds: Pick<RefundPaymentService, 'reconcile'>,
    private readonly logger: Logger,
    private readonly options: { intervalMs: number; batchSize: number; staleAfterMs?: number },
  ) {}
  start(): void {
    if (this.timer) return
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
      // Cursor por identidade estável: um agregado ilegível não ocupa para sempre o LIMIT.
      // Não depende de timestamp arredondado pelo driver nem altera a reserva financeira.
      const paymentIds = await this.payments.findPendingRefundIds(
        this.options.batchSize,
        this.options.staleAfterMs ?? 120_000,
        this.afterId,
      )
      for (const paymentId of paymentIds) {
        try {
          await this.refunds.reconcile(paymentId)
        } catch {
          this.logger.error('payment.refund.reconciliation_failed', { paymentId })
        } finally {
          this.afterId = paymentId
        }
      }
      if (paymentIds.length < this.options.batchSize) this.afterId = undefined
    } catch {
      this.logger.error('payment.refund.scan_failed')
    }
  }
}
