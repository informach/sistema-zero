import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { Logger } from '../../infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'

export type ChargebackOutcome = 'settled' | 'review' | 'unchanged' | 'not_confirmed'

/**
 * MP-13: a contestação no cartão (chargeback) vira o mesmo `payment.refunded` do estorno. Chamado
 * pelas notificações da Efí (cobrança avulsa e ciclo de assinatura) quando a cobrança de um
 * pagamento já pago aparece `contested`.
 *
 * A notificação só aponta; a prova é a observação ESTRITA da cobrança (`getCardRefund`: o mesmo
 * `charge_id`, o total inteiro igual ao pago e o status `CONTESTED`), lida de novo aqui. Sem ela,
 * nada muda (`not_confirmed`). O agregado decide no mesmo CAS e outbox: liquida (`settled`), manda
 * para a conferência (`review`) ou não muda (`unchanged`, a contestação já registrada). Corrida com
 * outro escritor do mesmo pagamento: relê e decide de novo, uma vez.
 */
export class RecordChargebackService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(paymentId: string): Promise<ChargebackOutcome> {
    for (let attempt = 0; ; attempt++) {
      const payment = await this.payments.findById(paymentId)
      if (!payment) throw new Error(`Pagamento ${paymentId} não encontrado para a contestação`)
      if (payment.method.type !== 'CREDIT_CARD' || !payment.providerPaymentId) {
        this.logger.error('payment.chargeback.unsupported_method', {
          paymentId,
          method: payment.method.type,
        })
        return 'not_confirmed'
      }
      const observation = await this.gateway.getCardRefund(payment.providerPaymentId)
      if (
        observation.providerRefundId !== payment.providerPaymentId ||
        observation.amountInCents !== payment.amount.amountInCents
      ) {
        this.logger.error('payment.chargeback.source_mismatch', { paymentId })
        return 'not_confirmed'
      }
      if (observation.status !== 'CONTESTED') {
        this.logger.warn('payment.chargeback.not_confirmed', {
          paymentId,
          providerStatus: observation.status,
        })
        return 'not_confirmed'
      }
      const outcome = payment.recordChargeback(observation, this.clock())
      if (outcome === 'unchanged') return outcome
      try {
        await this.payments.save(payment)
      } catch (error) {
        if (error instanceof ConcurrencyConflictError && attempt === 0) continue
        throw error
      }
      if (outcome === 'review')
        this.logger.error('payment.chargeback.review', {
          paymentId,
          reason: payment.chargebackReview?.reason,
        })
      else this.logger.warn('payment.chargeback.settled', { paymentId })
      return outcome
    }
  }
}
