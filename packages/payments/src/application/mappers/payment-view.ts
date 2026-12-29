import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PaymentStatus } from '../../domain/payment/payment.status'
import type { PaymentKind } from '../../domain/payment/payment-kind'
import type { PaymentMethodType } from '../../domain/value-objects/payment-method'

/** Representação de leitura de um pagamento, exposta na API (sem dados sensíveis). */
export interface PaymentView {
  subscriptionId?: string | null
  cycleAccess?: SubscriptionCycleAccess
  id: string
  consumerId: string
  status: PaymentStatus
  method: PaymentMethodType
  amountInCents: string
  currency: string
  description: string | null
  pix?: {
    txid: string
    copiaECola: string
    imagemQrcodeBase64?: string
    expiresAt: string | null
  }
  boleto?: {
    barcode: string
    digitableLine: string
    pdfUrl: string
    expiresAt: string | null
  }
  /** Dados seguros do cartão (NUNCA o token/PAN — só bandeira/últimos dígitos/parcelas). */
  card?: {
    brand: string
    last4: string
    installments: number
  }
  metadata: Record<string, unknown>
  createdAt: string
  paidAt: string | null
  /** Só no histórico (`GET /payments/my`): o tipo do pagamento (`paymentKindOf`, lote 6). */
  kind?: PaymentKind
  /** Só no histórico da família (`scope=family`): o primeiro nome de quem pagou. */
  payerFirstName?: string | null
}

export function toPaymentView(payment: PaymentAggregate): PaymentView {
  const view: PaymentView = {
    id: payment.id,
    consumerId: payment.consumerId,
    status: payment.status,
    method: payment.method.type,
    amountInCents: payment.amount.amountInCents.toString(),
    currency: payment.amount.currency,
    description: payment.description,
    // A operação financeira reservada é um DTO explícito somente no painel admin.
    metadata: Object.fromEntries(
      Object.entries(payment.metadata).filter(
        ([key]) =>
          ![
            'refundOperation',
            'refundOperationHistory',
            'planChangeCredit',
            'planChangeCreditHistory',
            'planChangeCreditSource',
            'courseCredit',
            'courseCreditHistory',
            'courseCreditRefundAcknowledgment',
            'partialRefunds',
            'chargeback',
            'chargebackReview',
            'familyCashAllocationV1',
          ].includes(key),
      ),
    ),
    createdAt: payment.createdAt.toISOString(),
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
  }

  const qr = payment.pixQrCode
  if (payment.subscriptionId) view.subscriptionId = payment.subscriptionId
  if (payment.cycleAccess) view.cycleAccess = payment.cycleAccess
  if (payment.method.type === 'PIX' && payment.txid && qr) {
    view.pix = {
      txid: payment.txid,
      copiaECola: qr.copiaECola,
      imagemQrcodeBase64: qr.imagemQrcodeBase64,
      expiresAt: payment.expiresAt ? payment.expiresAt.toISOString() : null,
    }
  }

  const boleto = payment.boleto
  if (payment.method.type === 'BOLETO' && payment.providerPaymentId && boleto) {
    view.boleto = {
      barcode: boleto.barcode,
      digitableLine: boleto.digitableLine,
      pdfUrl: boleto.pdfUrl,
      expiresAt: payment.expiresAt ? payment.expiresAt.toISOString() : null,
    }
  }

  const card = payment.card
  if (payment.method.type === 'CREDIT_CARD' && payment.providerPaymentId && card) {
    // Nunca expõe o token — só dados não sensíveis para a UI/recibo.
    view.card = {
      brand: card.brand,
      last4: card.last4,
      installments: card.installments,
    }
  }

  return view
}
