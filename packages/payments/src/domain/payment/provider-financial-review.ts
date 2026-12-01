import {
  type ProviderFinancialReview,
  ProviderFinancialReviewSchema,
} from '@sistemazero/core/commerce'
import type { CreatedChargeObservation } from '../ports/provider-creation-observation'
import { ValidationError } from '../shared/errors'
import type { PaymentSnapshot } from './payment.aggregate'

export type ProviderFinancialReviewOwner = Pick<
  PaymentSnapshot,
  | 'id'
  | 'consumerId'
  | 'provider'
  | 'methodType'
  | 'providerPaymentId'
  | 'txid'
  | 'amountInCents'
  | 'currency'
>

/** A present malformed or foreign record is never reinterpreted as legacy absence. */
export function readPaymentProviderFinancialReview(
  value: unknown,
  source: ProviderFinancialReviewOwner,
): ProviderFinancialReview | null {
  if (value === undefined) return null
  const parsed = ProviderFinancialReviewSchema.safeParse(value)
  if (!parsed.success) throw new ValidationError('Revisão financeira persistida inválida')
  const review = parsed.data
  if (
    review.paymentId !== source.id ||
    review.consumerId !== source.consumerId ||
    review.provider !== source.provider ||
    review.method !== source.methodType ||
    review.providerPaymentId !== source.providerPaymentId ||
    review.txid !== source.txid ||
    review.amountInCents !== source.amountInCents.toString() ||
    review.currency !== source.currency
  )
    throw new ValidationError('Revisão financeira não corresponde à fonte original')
  return review
}

export function providerReviewInstant(value: Date): string {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime()))
    throw new ValidationError('Instante de observação financeira inválido')
  return value.toISOString()
}

export function assertProviderReviewObservation(
  source: ProviderFinancialReviewOwner,
  observation: CreatedChargeObservation,
): void {
  if (
    source.provider !== 'EFI' ||
    source.providerPaymentId === null ||
    observation.providerPaymentId !== source.providerPaymentId ||
    observation.method !== source.methodType ||
    observation.currency !== source.currency ||
    observation.amountInCents !== source.amountInCents ||
    (source.methodType === 'PIX' && source.txid !== observation.providerPaymentId)
  )
    throw new ValidationError('Observação financeira não corresponde à cobrança original')
}

/** Preserve reserved nested state across all public reads, snapshots and restore callers. */
export function copyProviderFinancialMetadata(
  metadata: Record<string, unknown>,
): Record<string, unknown> {
  return {
    ...metadata,
    ...(Object.hasOwn(metadata, 'providerFinancialReview')
      ? { providerFinancialReview: structuredClone(metadata.providerFinancialReview) }
      : {}),
    ...(Object.hasOwn(metadata, 'providerFullRefundEvidence')
      ? { providerFullRefundEvidence: structuredClone(metadata.providerFullRefundEvidence) }
      : {}),
    ...(Object.hasOwn(metadata, 'providerFinancialReviewLimit')
      ? { providerFinancialReviewLimit: structuredClone(metadata.providerFinancialReviewLimit) }
      : {}),
  }
}
