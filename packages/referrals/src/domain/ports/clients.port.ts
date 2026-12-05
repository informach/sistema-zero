/**
 * Clients S2S do consumer de conversões (rede privada DIRETA, sem gateway —
 * mesmo desenho do fiscal): o payload do `payment.paid` tem só 6 campos, então
 * o consumer ENRIQUECE no payments e classifica a oferta no catalog.
 */
export interface PaymentSnapshot {
  id: string
  status: string
  /** bigint: `amountInCents` chega como STRING na view interna (não é JSON-safe). */
  amountInCents: bigint
  /** Soma das devoluções PARCIAIS liquidadas do pagamento (0 sem nenhuma). */
  partialRefundedInCents: bigint
  paidAt: Date | null
  customer: { name?: string; email?: string; document?: string } | null
  metadata: Record<string, unknown>
  subscriptionId: string | null
}

export interface PaymentsClient {
  /** `GET /payments/internal/payments/:id` (x-internal-token). 404 → null. */
  getPayment(paymentId: string): Promise<PaymentSnapshot | null>
  /** Data da assinatura original; renovação de compra anterior não é aquisição. */
  getSubscriptionCreatedAt(subscriptionId: string): Promise<Date | null>
  /**
   * `GET /payments/internal/customers/paid-offers` (25/11/2026): as ofertas que o e-mail já
   * PAGOU antes de `before` (fora `excludePaymentId`). O bônus é só da primeira assinatura, e o
   * histórico de antes da 0013 só existe no payments.
   */
  readPaidHistory(input: {
    email: string
    before: Date
    excludePaymentId: string
  }): Promise<{ offerIds: string[]; hasFamilyBase: boolean }>
}

export interface OfferSnapshot {
  id: string
  slug: string
  name: string
  billingIntervalMonths?: number | null
  /** Público do produto principal (`product.audience`); null quando a view não traz. */
  audience?: 'kids' | 'adult' | null
}

export interface CatalogClient {
  /** `GET /catalog/offers/:id` (público; aceita UUID). 404 → null. */
  getOfferById(offerId: string): Promise<OfferSnapshot | null>
}
