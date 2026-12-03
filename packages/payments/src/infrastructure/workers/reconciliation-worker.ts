import { notificationFailure } from '../../application/provider-notification-outcome'
import type { RecoverProviderCreationService } from '../../application/recover-provider-creation/recover-provider-creation.service'
import { readPaymentSettlement } from '../../application/settlement/read-payment-settlement'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { Logger } from '../logging/logger'
import { ConcurrencyConflictError } from '../persistence/drizzle/concurrency.error'

export interface ReconciliationWorkerOptions {
  intervalMs: number
  batchSize: number
  /** Idade mínima sem confirmação para reconsultar. Padrão 120s. */
  staleAfterMs?: number
  /** Only the canonical cycle handler can confirm a recurring capture and its parent ledger. */
  reconcileSubscriptionPayment?: (payment: PaymentAggregate) => Promise<void>
  creationRecovery?: Pick<RecoverProviderCreationService, 'recoverCharge'>
}

/**
 * Rede de segurança para webhooks perdidos: varre pagamentos PENDING com
 * cobrança criada porém não confirmados há um tempo e **re-consulta a Efí** (a
 * fonte da verdade). `markPaid` é idempotente, então rodar em várias réplicas é
 * seguro.
 */
export class ReconciliationWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private inFlight: Promise<void> | null = null

  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly options: ReconciliationWorkerOptions,
    private readonly cycles?: { handlePayment(paymentId: string): Promise<void> },
  ) {}

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => {
      this.inFlight = this.tick().finally(() => {
        this.inFlight = null
      })
    }, this.options.intervalMs)
    this.logger.info('reconcile.worker.started', { intervalMs: this.options.intervalMs })
  }

  /** Para o agendamento e drena o ciclo em andamento (shutdown gracioso). */
  async stop(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    if (this.inFlight) await this.inFlight
  }

  async tick(): Promise<void> {
    if (this.running) return
    this.running = true
    try {
      const stale = await this.payments.findStalePendingCharges(
        this.options.batchSize,
        this.options.staleAfterMs ?? 120_000,
      )
      for (let payment of stale) {
        try {
          if (!payment.providerPaymentId && payment.method.type === 'PIX') {
            const recovered = await this.options.creationRecovery?.recoverCharge({
              kind: 'PIX',
              txid: this.gateway.pixCreationReference(payment.id),
              paymentId: payment.id,
            })
            if (!recovered || recovered.kind === 'REVIEW') continue
            const current = await this.payments.findById(payment.id)
            if (!current?.providerPaymentId || current.status !== 'PENDING') continue
            payment = current
          }
          if (payment.subscriptionId) {
            if (this.cycles) await this.cycles.handlePayment(payment.id)
            else if (this.options.reconcileSubscriptionPayment)
              await this.options.reconcileSubscriptionPayment(payment)
            else
              this.logger.warn('reconcile.subscription_handler_unavailable', {
                paymentId: payment.id,
              })
            continue
          }
          if (!payment.providerPaymentId || (payment.method.type === 'PIX' && !payment.txid))
            continue
          const settlement = await readPaymentSettlement(this.payments, this.gateway, payment)
          if (settlement.kind === 'REFUNDED') continue
          payment = settlement.payment
          const charge = settlement.charge
          if (charge.status === 'PAID') {
            payment.markPaid(charge.paidAt)
            await settlement.save()
            this.logger.info('reconcile.paid', { paymentId: payment.id })
          } else if (charge.status === 'EXPIRED') {
            payment.markExpired()
            await settlement.save()
            this.logger.info('reconcile.expired', { paymentId: payment.id })
          }
        } catch (error) {
          // O agendamento da leitura é durável, mas não é uma autorização de
          // escrita financeira. Uma consulta pode correr contra um webhook
          // ou uma leitura posterior; o perdedor conflita no `save`. É o caminho
          // ESPERADO da concorrência otimista ("o outro venceu"), não uma falha:
          // log info, sem alarme.
          if (error instanceof ConcurrencyConflictError) {
            this.logger.info('reconcile.lost_race', { paymentId: payment.id })
            continue
          }
          const disposition = notificationFailure(error)
          if (disposition.kind === 'REVIEW') {
            this.logger.warn('reconcile.provider_review', {
              paymentId: payment.id,
              reason: disposition.reason,
            })
            continue
          }
          this.logger.error('reconcile.item_failed', {
            paymentId: payment.id,
            error: error instanceof Error ? error.message : String(error),
          })
        }
      }
    } catch (error) {
      this.logger.error('reconcile.tick_failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    } finally {
      this.running = false
    }
  }
}
