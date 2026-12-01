import {
  PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT,
  PROVIDER_FINANCIAL_REVIEW_REASONS,
} from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ValidationError } from '../shared/errors'
import type { PaymentSnapshot } from './payment.aggregate'
import {
  type ProviderFinancialReviewOwner,
  readPaymentProviderFinancialReview,
} from './provider-financial-review'

const instant = z.iso.datetime({ precision: 3 }).refine((value) => {
  const date = new Date(value)
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 100 &&
    date.getUTCFullYear() <= 9999 &&
    date.toISOString() === value
  )
})

/** First negative beyond the retained history. Permanent capacity evidence, not money. */
export const ProviderFinancialReviewLimitSchema = z
  .strictObject({
    version: z.literal(1),
    id: IdentityUuidSchema,
    origin: z.literal('AUTHENTICATED_PROVIDER_DETAIL'),
    paymentId: IdentityUuidSchema,
    paymentVersion: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    consumerId: z.string().min(1).max(1024),
    provider: z.literal('EFI'),
    method: z.enum(['PIX', 'BOLETO', 'CREDIT_CARD']),
    providerPaymentId: z
      .string()
      .min(1)
      .max(200)
      .regex(/^[a-zA-Z0-9]+$/),
    txid: z
      .string()
      .regex(/^[a-zA-Z0-9]{26,35}$/)
      .nullable(),
    amountInCents: z.string().regex(/^[1-9][0-9]{0,19}$/),
    currency: z.literal('BRL'),
    reason: z.enum(PROVIDER_FINANCIAL_REVIEW_REASONS),
    observedAt: instant,
    occurrenceLimit: z.literal(PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT),
  })
  .superRefine((value, ctx) => {
    if (
      value.method === 'PIX'
        ? value.txid === null || value.txid !== value.providerPaymentId
        : value.txid !== null || !/^[1-9][0-9]{0,63}$/.test(value.providerPaymentId)
    )
      ctx.addIssue({ code: 'custom', message: 'Identidade nativa do limite financeiro inválida.' })
  })
export type ProviderFinancialReviewLimit = z.infer<typeof ProviderFinancialReviewLimitSchema>

export function readPaymentProviderFinancialReviewLimit(
  value: unknown,
  owner: ProviderFinancialReviewOwner & Pick<PaymentSnapshot, 'version' | 'metadata'>,
): ProviderFinancialReviewLimit | null {
  if (value === undefined) return null
  const parsed = ProviderFinancialReviewLimitSchema.safeParse(value)
  if (!parsed.success) throw new ValidationError('Marcador de capacidade financeira inválido')
  const limit = parsed.data,
    review = readPaymentProviderFinancialReview(owner.metadata.providerFinancialReview, owner)
  if (
    limit.paymentId !== owner.id ||
    limit.paymentVersion > owner.version ||
    limit.consumerId !== owner.consumerId ||
    limit.provider !== owner.provider ||
    limit.method !== owner.methodType ||
    limit.providerPaymentId !== owner.providerPaymentId ||
    limit.txid !== owner.txid ||
    limit.amountInCents !== owner.amountInCents.toString() ||
    limit.currency !== owner.currency ||
    !review ||
    review.occurrences.length !== PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT ||
    review.occurrences.some((item) => item.id === limit.id || item.observedAt > limit.observedAt)
  )
    throw new ValidationError('Limite financeiro não corresponde à fonte e ao histórico conservado')
  return limit
}
