import { z } from 'zod'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { FamilyOfferBenefitsSchema } from './benefits'
import { PricingQuoteSnapshotSchema } from './pricing'

export const CommercialTermsSchema = z
  .strictObject({
    version: PolicyVersionSchema,
    sha256: Sha256Schema,
    documentUrl: z
      .url()
      .refine((url) => new URL(url).protocol === 'https:', 'Termos exigem HTTPS.'),
  })
  .readonly()

/** Catálogo congela as referências; o aceite do comprador é registrado pelo checkout. */
export const FamilyPricingQuoteSchema = z
  .strictObject({
    checkoutContextId: IdentityUuidSchema,
    snapshot: PricingQuoteSnapshotSchema,
    components: z
      .array(
        z
          .strictObject({
            componentId: IdentityUuidSchema,
            priceRevisionId: IdentityUuidSchema,
            productId: IdentityUuidSchema,
            offerId: IdentityUuidSchema,
            offerRevision: VersionSchema,
            description: z.string().trim().min(1).max(500),
            benefits: FamilyOfferBenefitsSchema,
            quantity: z.number().int().min(1).max(100_000),
            pricingMode: z.enum(['one_time', 'subscription']),
            billingIntervalMonths: z.literal(1).nullable(),
            accessPolicy: z
              .discriminatedUnion('mode', [
                z.strictObject({ mode: z.literal('billing_cycle') }),
                z.strictObject({
                  mode: z.literal('fixed'),
                  months: z.union([z.literal(6), z.literal(12)]),
                }),
              ])
              .readonly(),
            terms: CommercialTermsSchema,
            guaranteeDays: z.number().int().min(0).max(365),
            paymentMethods: z
              .array(z.enum(['pix', 'card']))
              .min(1)
              .max(2)
              .readonly(),
            installmentsMax: z.literal(1),
          })
          .readonly(),
      )
      .min(1)
      .max(100)
      .readonly(),
  })
  .superRefine((quote, ctx) => {
    const lines = new Map(quote.snapshot.lines.map((line) => [line.componentId, line]))
    if (
      quote.components.length !== lines.size ||
      new Set(quote.components.map((component) => component.componentId)).size !==
        quote.components.length
    )
      ctx.addIssue({ code: 'custom', message: 'Componentes não correspondem às linhas cotadas.' })
    for (const component of quote.components) {
      if (
        new Set(component.paymentMethods).size !== component.paymentMethods.length ||
        (component.pricingMode === 'subscription' &&
          (component.paymentMethods.length !== 1 || component.paymentMethods[0] !== 'card'))
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Meios de pagamento incompatíveis com a recorrência.',
        })
      if (lines.get(component.componentId)?.billableQuantity !== component.quantity)
        ctx.addIssue({ code: 'custom', message: 'Quantidade não corresponde à linha cotada.' })
      if (
        (component.pricingMode === 'subscription') !==
          (component.accessPolicy.mode === 'billing_cycle' &&
            component.billingIntervalMonths === 1) ||
        (component.pricingMode === 'one_time' &&
          (component.billingIntervalMonths !== null || component.accessPolicy.mode !== 'fixed'))
      )
        ctx.addIssue({ code: 'custom', message: 'Recorrência e vigência incompatíveis.' })
    }
  })
  .readonly()
export type FamilyPricingQuote = z.infer<typeof FamilyPricingQuoteSchema>

export const FamilyQuoteClaimSchema = z
  .strictObject({
    quoteId: IdentityUuidSchema,
    checkoutContextId: IdentityUuidSchema,
    orderId: IdentityUuidSchema,
    // Reserva do catálogo; o aceite dos termos pela família é um registro próprio do checkout.
    claimedAt: InstantSchema,
  })
  .readonly()
export type FamilyQuoteClaim = z.infer<typeof FamilyQuoteClaimSchema>
