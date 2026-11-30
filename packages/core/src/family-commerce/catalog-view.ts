import { z } from 'zod'
import { CentsSchema, InstantSchema, PolicyVersionSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { FamilyOfferBenefitsSchema } from './benefits'
import { PriceScheduleSchema } from './pricing'

export const FamilyCatalogSourceViewSchema = z
  .strictObject({
    sourceSha256: Sha256Schema,
    sourceVersion: PolicyVersionSchema,
    approvalState: z.literal('hypothesis'),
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
  .readonly()
export type FamilyCatalogSourceView = z.infer<typeof FamilyCatalogSourceViewSchema>

export const PrepareFamilyCatalogCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  expectedSourceSha256: Sha256Schema,
  actorUserId: IdentityUuidSchema,
})
export type PrepareFamilyCatalogCommand = z.infer<typeof PrepareFamilyCatalogCommandSchema>

export const FamilyCatalogPreparationSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    sourceSha256: Sha256Schema,
    preparedAt: InstantSchema,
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
  .readonly()
export type FamilyCatalogPreparation = z.infer<typeof FamilyCatalogPreparationSchema>
