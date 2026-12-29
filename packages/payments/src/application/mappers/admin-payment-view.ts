import type { Chargeback, ChargebackReview } from '../../domain/payment/chargeback'
import type {
  CourseCreditClaim,
  CourseCreditRefundAcknowledgment,
} from '../../domain/payment/course-credit-claim'
import { partialRefundSettledCents } from '../../domain/payment/partial-refund'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PeriodConfirmationAudit } from '../../domain/payment/period-confirmation'
import type { RefundOperation } from '../../domain/payment/refund-operation'
import { type PaymentView, toPaymentView } from './payment-view'

/**
 * View de leitura admin de um pagamento: a `PaymentView` pública + campos que só
 * o painel precisa (cliente, identificadores do provedor, motivo de falha, datas
 * de atualização/expiração e dados do estorno). Continua SEM dados sensíveis de
 * cartão (herda a omissão da `PaymentView`).
 */
export interface AdminPaymentView extends PaymentView {
  version: number
  provider: string
  providerPaymentId: string | null
  txid: string | null
  failureReason: string | null
  priorFailureReason: string | null
  priorFailedAt: string | null
  periodConfirmation: PeriodConfirmationAudit | null
  /** Assinatura-pai quando é um ciclo recorrente. */
  subscriptionId: string | null
  expiresAt: string | null
  updatedAt: string
  customer: { name: string; email: string; document: string; phone: string | null } | null
  /** Estorno (guardado em `metadata` — sem migração de schema). */
  refundedAt: string | null
  providerRefundId: string | null
  refundOperation: RefundOperation | null
  /** MP-13: contestação no cartão que liquidou o pagamento (REFUNDED sem operação nossa). */
  chargeback: Chargeback | null
  /** MP-13: contestação que ficou para a conferência da equipe (o status não mudou). */
  chargebackReview: ChargebackReview | null
  /** Soma das devoluções PARCIAIS liquidadas (prova do provedor), em centavos; "0" sem nenhuma. */
  partialRefundedAmountInCents: string
  planChangeCredit: {
    changeId: string
    targetSubscriptionId: string
    amountInCents: string
    state: 'RESERVED' | 'EXECUTING' | 'UNKNOWN' | 'APPLIED' | 'RELEASED'
  } | null
  /**
   * Crédito deste curso avulso num pedido da família (proposta Família). APPLIED = já abateu a
   * assinatura: o estorno pede a conferência do pedido ligado (`refundAcknowledgment` depois).
   */
  courseCredit: {
    id: string
    orderId: string
    familyId: string
    buyerAccountId: string
    amountInCents: string
    state: CourseCreditClaim['state']
    refundAcknowledgment: CourseCreditRefundAcknowledgment | null
  } | null
}

export function toAdminPaymentView(payment: PaymentAggregate): AdminPaymentView {
  const snap = payment.toSnapshot()
  const meta = snap.metadata
  return {
    ...toPaymentView(payment),
    version: snap.version,
    provider: snap.provider,
    providerPaymentId: snap.providerPaymentId,
    txid: snap.txid,
    failureReason: snap.failureReason,
    priorFailureReason: snap.priorFailureReason,
    priorFailedAt: snap.priorFailedAt?.toISOString() ?? null,
    periodConfirmation: snap.periodConfirmation,
    subscriptionId: snap.subscriptionId,
    expiresAt: snap.expiresAt ? snap.expiresAt.toISOString() : null,
    updatedAt: snap.updatedAt.toISOString(),
    customer: snap.customer
      ? {
          name: snap.customer.name,
          email: snap.customer.email,
          document: snap.customer.document,
          phone: snap.customer.phone ?? null,
        }
      : null,
    refundedAt: typeof meta.refundedAt === 'string' ? meta.refundedAt : null,
    providerRefundId: typeof meta.providerRefundId === 'string' ? meta.providerRefundId : null,
    refundOperation: payment.refundOperation,
    chargeback: payment.chargeback,
    chargebackReview: payment.chargebackReview,
    partialRefundedAmountInCents: partialRefundSettledCents(payment.partialRefunds).toString(),
    planChangeCredit: payment.planChangeCredit
      ? {
          changeId: payment.planChangeCredit.changeId,
          targetSubscriptionId: payment.planChangeCredit.targetSubscriptionId,
          amountInCents: payment.planChangeCredit.amountInCents,
          state: payment.planChangeCredit.state,
        }
      : null,
    courseCredit: courseCreditView(payment),
  }
}

function courseCreditView(payment: PaymentAggregate): AdminPaymentView['courseCredit'] {
  const claim = payment.courseCredit
  if (!claim) return null
  const acknowledgment = payment.courseCreditRefundAcknowledgment
  return {
    id: claim.id,
    orderId: claim.orderId,
    familyId: claim.familyId,
    buyerAccountId: claim.buyerAccountId,
    amountInCents: claim.amountInCents,
    state: claim.state,
    refundAcknowledgment: acknowledgment?.claimId === claim.id ? acknowledgment : null,
  }
}
