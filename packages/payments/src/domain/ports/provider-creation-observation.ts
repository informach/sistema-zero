import type { ProviderFinancialReviewReason } from '@sistemazero/core/commerce'
import type { BoletoDetails, PixQrCode } from '../payment/payment.aggregate'
import type { NativeFullRefundEvidence } from '../payment/provider-full-refund-evidence'

export type { ProviderFinancialReviewReason } from '@sistemazero/core/commerce'

import { DomainError } from '../shared/errors'
import type { ProviderChargeStatus, ProviderSubscriptionStatus } from './payment-gateway.port'

/** A response was received but cannot prove creation; distinct from an unavailable provider. */
export class ProviderCreationEvidenceError extends DomainError {
  readonly code = 'PROVIDER_CREATION_EVIDENCE_INVALID'
  constructor() {
    super('Observação de criação no provedor inválida ou sem prova suficiente')
  }
}

export class ProviderObservationExpiredError extends DomainError {
  readonly code = 'PROVIDER_OBSERVATION_EXPIRED'
  constructor() {
    super('A conferência na operadora venceu. É necessário consultar novamente.')
  }
}

export class ProviderSettlementAmountMismatchError extends DomainError {
  readonly code = 'PROVIDER_SETTLEMENT_AMOUNT_MISMATCH'
  constructor() {
    super('O valor confirmado pela operadora precisa de conferência.')
  }
}

/** A qualified identity can carry a warning without proving a refund amount or effective date. */
export class ProviderFinancialReviewRequiredError extends DomainError {
  readonly code = 'PROVIDER_FINANCIAL_REVIEW_REQUIRED'
  constructor(readonly reason: ProviderFinancialReviewReason) {
    super('A situação financeira desta cobrança exige conferência.')
  }
}

export interface ProviderCreationReader {
  readonly provider: string
  pixCreationReference(paymentId: string): string
  observeCreatedCharge(input: {
    method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'
    id: string
  }): Promise<CreatedChargeObservation>
  observeCreatedSubscription(id: string): Promise<CreatedSubscriptionObservation>
  /** Boleto/card invoice details when the local source and its method are not known yet. */
  observeInvoiceCharge(id: string): Promise<CreatedChargeObservation>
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
  reviewReason?: ProviderFinancialReviewReason
  /** Independently qualified native cash. Absence never removes a qualified warning. */
  fullRefundEvidence?: NativeFullRefundEvidence
  failureReason?: string
  pixQrCode?: PixQrCode
  boleto?: BoletoDetails
  expiresAt?: Date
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
