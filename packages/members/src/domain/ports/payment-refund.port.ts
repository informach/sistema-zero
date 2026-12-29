import type { PaymentRefundInput, PaymentRefundPlan } from '../entitlement/payment-refund'

/** Decisão 5: o estorno total de um pagamento do fluxo antigo (matrícula pela compra do lead). */
export interface PaymentRefundRepository {
  /**
   * Grava a marca do estorno (a primeira fica) e, na mesma transação, com as matrículas do
   * pagamento e da assinatura travadas, aplica `paymentRefundPlan`. Idempotente.
   */
  refund(input: PaymentRefundInput, now: Date, graceDays: number): Promise<PaymentRefundPlan>
  /** A marca gravada do estorno deste pagamento, ou `null`. */
  findRefund(paymentId: string): Promise<PaymentRefundInput | null>
}
