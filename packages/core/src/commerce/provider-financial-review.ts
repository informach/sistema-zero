import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

export const PROVIDER_FINANCIAL_REVIEW_REASONS = [
  'MANUAL_SETTLEMENT',
  'CONTESTED',
  'REFUND_OBSERVED',
] as const
export type ProviderFinancialReviewReason = (typeof PROVIDER_FINANCIAL_REVIEW_REASONS)[number]
export const PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT = 64

const instant = z.iso.datetime({ precision: 3 }).refine((value) => {
  const date = new Date(value)
  return (
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() >= 100 &&
    date.getUTCFullYear() <= 9999 &&
    date.toISOString() === value
  )
})
const nativeId = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-zA-Z0-9]+$/)
const resolution = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('ACTUAL_PAYMENT'), observedAt: instant, paidAt: instant }),
  z.strictObject({
    kind: z.literal('FULL_REFUND'),
    observedAt: instant,
    refundedAt: instant,
    providerRefundId: nativeId,
  }),
])
const occurrence = z
  .strictObject({
    id: IdentityUuidSchema,
    reason: z.enum(PROVIDER_FINANCIAL_REVIEW_REASONS),
    /** The server observed a warning at this instant. This is not a monetary effective date. */
    observedAt: instant,
    resolution: resolution.nullable(),
  })
  .superRefine((value, ctx) => {
    if (!value.resolution) return
    if (
      value.resolution.observedAt < value.observedAt ||
      (value.resolution.kind === 'ACTUAL_PAYMENT' &&
        (value.reason !== 'MANUAL_SETTLEMENT' ||
          value.resolution.paidAt > value.resolution.observedAt)) ||
      (value.resolution.kind === 'FULL_REFUND' &&
        value.resolution.refundedAt > value.resolution.observedAt)
    )
      ctx.addIssue({ code: 'custom', message: 'Resolução da revisão financeira incoerente.' })
  })

/** Sanitized provenance owned by Payments. Never accept this record as checkout/customer metadata. */
export const ProviderFinancialReviewSchema = z
  .strictObject({
    version: z.literal(1),
    origin: z.literal('AUTHENTICATED_PROVIDER_DETAIL'),
    paymentId: IdentityUuidSchema,
    consumerId: z.string().min(1).max(1024),
    provider: z.literal('EFI'),
    method: z.enum(['PIX', 'BOLETO', 'CREDIT_CARD']),
    providerPaymentId: nativeId,
    txid: z
      .string()
      .regex(/^[a-zA-Z0-9]{26,35}$/)
      .nullable(),
    amountInCents: z.string().regex(/^[1-9][0-9]{0,19}$/),
    currency: z.literal('BRL'),
    occurrences: z.array(occurrence).min(1).max(PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT),
  })
  .superRefine((value, ctx) => {
    if (
      value.method === 'PIX'
        ? value.txid === null || value.providerPaymentId !== value.txid
        : value.txid !== null || !/^[1-9][0-9]{0,63}$/.test(value.providerPaymentId)
    )
      ctx.addIssue({ code: 'custom', message: 'Identidade nativa da revisão financeira inválida.' })
    const ids = new Set<string>()
    const previous = new Map<ProviderFinancialReviewReason, (typeof value.occurrences)[number]>()
    let latest = ''
    for (const [index, item] of value.occurrences.entries()) {
      const prior = previous.get(item.reason)
      if (
        ids.has(item.id) ||
        item.observedAt < latest ||
        (prior && (!prior.resolution || item.observedAt < prior.resolution.observedAt))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['occurrences', index],
          message: 'Histórico da revisão financeira inválido.',
        })
      ids.add(item.id)
      previous.set(item.reason, item)
      latest = item.observedAt
    }
  })
export type ProviderFinancialReview = z.infer<typeof ProviderFinancialReviewSchema>
