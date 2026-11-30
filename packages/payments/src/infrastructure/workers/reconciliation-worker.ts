import type { RecoverProviderCreationService } from '../../application/recover-provider-creation/recover-provider-creation.service'
import { readSettlementCharge } from '../../application/settlement/read-settlement-charge'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PaymentGateway, ProviderCharge } from '../../domain/ports/payment-gateway.port'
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
            if (this.options.reconcileSubscriptionPayment)
              await this.options.reconcileSubscriptionPayment(payment)
            else
              this.logger.warn('reconcile.subscription_handler_unavailable', {
                paymentId: payment.id,
              })
            continue
          }
          const charge = await this.consult(payment)
          if (!charge) continue
          if (charge.status === 'PAID') {
            // Defesa em profundidade: o valor pago tem que bater com o cobrado.
            if (charge.amountInCents !== payment.amount.amountInCents) {
              this.logger.error('reconcile.amount_mismatch', {
                paymentId: payment.id,
                expected: payment.amount.amountInCents.toString(),
                got: charge.amountInCents.toString(),
              })
              // Flag durável (contador no /metrics + revisão no admin); o no-op
              // do já-flagado evita re-salvar a cada varredura da reconciliação.
              if (
                payment.flagAmountMismatch({
                  expectedInCents: payment.amount.amountInCents,
                  paidInCents: charge.amountInCents,
                })
              ) {
                await this.payments.save(payment)
              }
              continue
            }
            payment.markPaid(charge.paidAt)
            await this.payments.save(payment)
            this.logger.info('reconcile.paid', { paymentId: payment.id })
          } else if (charge.status === 'EXPIRED') {
            payment.markExpired()
            await this.payments.save(payment)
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

  /** Re-consulta a cobrança na Efí conforme o método (Pix por txid; boleto/cartão por charge_id). */
  private consult(payment: PaymentAggregate): Promise<ProviderCharge | null> {
    if (payment.providerCreation) {
      const id = payment.method.type === 'PIX' ? payment.txid : payment.providerPaymentId
      return id
        ? readSettlementCharge(this.gateway, { method: payment.method.type, id })
        : Promise.resolve(null)
    }
    if (payment.method.type === 'PIX') {
      return payment.txid ? this.gateway.getPixCharge(payment.txid) : Promise.resolve(null)
    }
    if (payment.method.type === 'BOLETO') {
      return payment.providerPaymentId
        ? this.gateway.getBoletoCharge(payment.providerPaymentId)
        : Promise.resolve(null)
    }
    if (payment.method.type === 'CREDIT_CARD') {
      // Cartão-aware (`approved` → PAID): usa getCardCharge, não getBoletoCharge.
      return payment.providerPaymentId
        ? this.gateway.getCardCharge(payment.providerPaymentId)
        : Promise.resolve(null)
    }
    return Promise.resolve(null)
  }
}
