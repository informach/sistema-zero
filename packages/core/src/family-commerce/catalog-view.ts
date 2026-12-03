import { z } from 'zod'
import { ActivityLibraryCommercialIdentitySchema } from '../activity-library/commercial-directory'
import { CentsSchema, InstantSchema, PolicyVersionSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { FamilyOfferBenefitsSchema } from './benefits'
import { PriceScheduleSchema } from './pricing'

export const FamilyCatalogSourceViewSchema = z
  .strictObject({
    sourceSha256: Sha256Schema,
    sourceVersion: PolicyVersionSchema,
    approvalState: z.literal('hypothesis'),
    /** Presente somente na seleção explícita de uma biblioteca, não um inventário global. */
    library: ActivityLibraryCommercialIdentitySchema.optional(),
    offers: z
      .array(
        z
          .strictObject({
            code: z.string().min(1).max(80),
            name: z.string().min(1).max(200),
            productKey: z.string().min(1).max(80),
            productName: z.string().min(1).max(200),
            priceCents: CentsSchema,
            unit: PriceScheduleSchema.shape.unit,
            months: z.union([z.literal(1), z.literal(6), z.literal(12)]),
            pricingMode: z.enum(['subscription', 'one_time']),
            benefits: FamilyOfferBenefitsSchema,
          })
          .readonly(),
      )
      .min(1)
      .max(100)
      .readonly(),
  })
  .superRefine((view, ctx) => {
    if (
      view.library &&
      (view.offers.length !== 2 ||
        view.offers.some(
          (offer) =>
            offer.benefits.library !== view.library?.slug ||
            offer.productKey !== `biblioteca-${view.library?.libraryId}` ||
            offer.unit !== 'library_family_license',
        ))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A fonte selecionada deve conter as duas condições da mesma biblioteca.',
      })
  })
  .readonly()
export type FamilyCatalogSourceView = z.infer<typeof FamilyCatalogSourceViewSchema>

export const PrepareFamilyCatalogCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  expectedSourceSha256: Sha256Schema,
  actorUserId: IdentityUuidSchema,
  librarySelection: z
    .strictObject({ libraryId: IdentityUuidSchema, expectedFingerprint: Sha256Schema })
    .readonly()
    .optional(),
})
export type PrepareFamilyCatalogCommand = z.infer<typeof PrepareFamilyCatalogCommandSchema>

export const FamilyCatalogPreparationSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    sourceSha256: Sha256Schema,
    preparedAt: InstantSchema,
    /** Ausente em recibos históricos e na preparação base. Nunca é inferido de nome/código. */
    library: ActivityLibraryCommercialIdentitySchema.optional(),
    products: z
      .array(
        z
          .strictObject({ id: IdentityUuidSchema, key: z.string(), created: z.boolean() })
          .readonly(),
      )
      .min(1)
      .max(100)
      .readonly(),
    offers: z
      .array(
        z
          .strictObject({
            id: IdentityUuidSchema,
            productId: IdentityUuidSchema,
            code: z.string(),
            created: z.boolean(),
          })
          .readonly(),
      )
      .min(1)
      .max(100)
      .readonly(),
  })
  .superRefine((receipt, ctx) => {
    if (!receipt.library) return
    const product = receipt.products[0]
    if (
      receipt.products.length !== 1 ||
      receipt.offers.length !== 2 ||
      !product ||
      product.key !== `biblioteca-${receipt.library.libraryId}` ||
      receipt.offers.some((offer) => offer.productId !== product.id) ||
      new Set(receipt.offers.map((offer) => offer.code)).size !== 2
    )
      ctx.addIssue({ code: 'custom', message: 'Recibo diferente da biblioteca selecionada.' })
  })
  .readonly()
export type FamilyCatalogPreparation = z.infer<typeof FamilyCatalogPreparationSchema>
