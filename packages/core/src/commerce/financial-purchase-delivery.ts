import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { FinancialSourceReferenceSchema } from './financial-source-snapshot'
import { parsePurchasedOfferSnapshot } from './purchased-offer-snapshot'

export const FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES = 72 * 1024

/** Small original commercial receipt and current reference, never a 2 MiB observation or grant. */
export const FinancialPurchaseDeliverySchema = z
  .strictObject({
    version: z.literal(1),
    contractId: IdentityUuidSchema,
    initialPaymentId: IdentityUuidSchema,
    reference: FinancialSourceReferenceSchema,
    commercial: z.unknown().transform((value, ctx) => {
      const receipt = parsePurchasedOfferSnapshot(value)
      if (receipt?.version !== 2) {
        ctx.addIssue({
          code: 'custom',
          message: 'A entrega financeira exige a oferta comercial original completa.',
        })
        return z.NEVER
      }
      return receipt
    }),
  })
  .superRefine((value, ctx) => {
    if (
      (value.reference.source.kind === 'subscription') !==
        (value.commercial.pricingMode === 'subscription') ||
      (value.reference.source.kind === 'payment' &&
        value.reference.source.id !== value.initialPaymentId)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A origem da entrega não corresponde à compra original.',
      })
    if (
      new TextEncoder().encode(JSON.stringify(value)).byteLength >
      FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES
    )
      ctx.addIssue({ code: 'custom', message: 'O recibo da entrega financeira excede o limite.' })
  })
export type FinancialPurchaseDelivery = z.infer<typeof FinancialPurchaseDeliverySchema>
