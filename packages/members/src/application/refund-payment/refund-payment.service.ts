import type { Logger } from '@sistemazero/core/logging'
import type { PaymentRefundInput, PaymentRefundPlan } from '../../domain/entitlement/payment-refund'
import type { PaymentRefundRepository } from '../../domain/ports/payment-refund.port'
import { invalidateToolOwnership } from '../creations/tool-ownership-cache'

/**
 * Decisão 5 (24/12/2026), fluxo antigo: o estorno total revoga só o que o pagamento concedeu
 * (`paymentRefundPlan`). A posse mudou: o cache das criações esquece as contas e o Multiplayer
 * reconfere as salas delas na hora (`onToolOwnershipInvalidated` → aviso `access_ended`).
 */
export class RefundPaymentService {
  constructor(
    private readonly deps: {
      refunds: PaymentRefundRepository
      graceDays: number
      clock: () => Date
      logger?: Logger
    },
  ) {}

  async execute(input: PaymentRefundInput): Promise<PaymentRefundPlan> {
    const plan = await this.deps.refunds.refund(input, this.deps.clock(), this.deps.graceDays)
    if (plan.userIds.length) invalidateToolOwnership(plan.userIds)
    this.deps.logger?.info('payment.refund', {
      paymentId: input.paymentId,
      outcome: plan.outcome,
      revoked: plan.revoke.length,
      cut: plan.cutTo.length,
    })
    return plan
  }

  /**
   * Para a concessão que correu junto com o estorno (ou chegou depois dele): se o pagamento tem a
   * marca, a regra do estorno é aplicada de novo sobre o que acabou de ser gravado. `true` = foi
   * estornado (a concessão não vale).
   */
  async reapplyIfRefunded(paymentId: string): Promise<boolean> {
    const refund = await this.deps.refunds.findRefund(paymentId)
    if (!refund) return false
    await this.execute(refund)
    return true
  }
}
