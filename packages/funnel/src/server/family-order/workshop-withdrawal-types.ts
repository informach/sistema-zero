/**
 * Os tipos gravados da desistência da turma exclusiva (`workshop_withdrawals`). Ficam à parte do
 * serviço para o schema do banco importar sem puxar o resto.
 */
export const WORKSHOP_WITHDRAWAL_STATES = ['requested', 'refunding', 'refunded', 'review'] as const
export type WorkshopWithdrawalState = (typeof WORKSHOP_WITHDRAWAL_STATES)[number]

/** Uma devolução no Payments: um pagamento confirmado do componente, com a chave da operação. */
export type WorkshopWithdrawalLine = {
  /** `null`: financiamento confirmado sem o pagamento identificado (vai para a equipe). */
  paymentId: string | null
  amountCents: number
  key: string
  refundId: string | null
  state: 'waiting' | 'executing' | 'unknown' | 'pending' | 'succeeded' | 'rejected'
}

/** A devolução da turma cancelada por não formar (`workshop_cancellation_refunds`). */
export const WORKSHOP_CANCELLATION_STATES = ['refunding', 'refunded', 'review'] as const
export type WorkshopCancellationState = (typeof WORKSHOP_CANCELLATION_STATES)[number]
