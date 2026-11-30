import type { ProviderChargeStatus, ProviderSubscriptionStatus } from './payment-gateway.port'

export interface ProviderCreationReader {
  readonly provider: string
  pixCreationReference(paymentId: string): string
  observeCreatedCharge(input: {
    method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'
    id: string
  }): Promise<CreatedChargeObservation>
  observeCreatedSubscription(id: string): Promise<CreatedSubscriptionObservation>
}

/** Sanitized source observations. Missing reference/date is never synthesized by the reader. */
export interface CreatedChargeObservation {
  providerPaymentId: string
  localReference: string | null
  method: 'PIX' | 'BOLETO' | 'CREDIT_CARD' | null
  currency: 'BRL'
  amountInCents: bigint
  status: ProviderChargeStatus
  paidAt: Date | null
}

export interface CreatedSubscriptionObservation {
  providerSubscriptionId: string
  localReference: string | null
  currency: 'BRL'
  amountInCents: bigint
  status: ProviderSubscriptionStatus
  method: 'CREDIT_CARD' | null
  planId: string
  intervalMonths: number
  repeats: number | null
}
