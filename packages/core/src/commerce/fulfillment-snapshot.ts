import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { StudioHostingBenefitsSchema } from '../multiplayer/hosting-benefits'
import { OFFER_MAX_EXTRA_PROFILES } from './limits'

export const PURCHASE_FULFILLMENT_MAX_BYTES = 48 * 1024
/** New frozen contracts validate the actual Catalog/Postgres UUID references before charging. */
const reference = IdentityUuidSchema
export const PurchasedFulfillmentSpecSchema = z
  .strictObject({
    accessType: z.enum(['course', 'community', 'all_courses', 'all_kids_courses']),
    courseRef: z.string().max(200).optional(),
    release: z
      .strictObject({
        mode: z.enum(['immediate', 'days_after_purchase', 'fixed_date']),
        days: z.number().int().min(0).optional(),
        date: z.string().max(40).optional(),
      })
      .optional(),
    maxProfiles: z.number().int().min(1).max(50).optional(),
    extraProfiles: z.number().int().min(1).max(OFFER_MAX_EXTRA_PROFILES).optional(),
    studioHosting: StudioHostingBenefitsSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.maxProfiles !== undefined && value.extraProfiles !== undefined)
      ctx.addIssue({
        code: 'custom',
        message: 'O contrato define teto ou perfis extras, nunca ambos.',
      })
    if (
      (value.accessType === 'course' || value.accessType === 'community') &&
      !value.courseRef?.trim()
    )
      ctx.addIssue({
        code: 'custom',
        path: ['courseRef'],
        message: 'A entrega exige uma referência de recurso.',
      })
    if (
      (value.accessType === 'all_courses' || value.accessType === 'all_kids_courses') &&
      value.courseRef
    )
      ctx.addIssue({
        code: 'custom',
        path: ['courseRef'],
        message: 'A chave de todos os cursos não usa referência de curso.',
      })
  })
export const PurchaseFulfillmentSnapshotSchema = z
  .strictObject({
    version: z.literal(1),
    offerId: reference,
    offerSlug: z.string().min(1).max(200),
    advertisedAccessDays: z.number().int().positive().max(2000000000).nullable(),
    /** Optional delivery scheduling rule, set only by the authenticated early-renewal flow. */
    stackOnActiveSameOffer: z.literal(true).optional(),
    items: z
      .array(
        z.strictObject({
          productId: reference,
          sku: z.string().min(1).max(200),
          name: z.string().min(1).max(256),
          kind: z.string().min(1).max(80),
          isPrimary: z.boolean(),
          fulfillment: PurchasedFulfillmentSpecSchema,
        }),
      )
      .min(1)
      .max(128),
  })
  .superRefine((snapshot, ctx) => {
    const ids = new Set<string>()
    for (const [index, item] of snapshot.items.entries()) {
      if (ids.has(item.productId))
        ctx.addIssue({
          code: 'custom',
          path: ['items', index, 'productId'],
          message: 'Produto repetido no contrato da compra.',
        })
      ids.add(item.productId)
    }
    if (snapshot.items.filter((item) => item.isPrimary).length > 1)
      ctx.addIssue({
        code: 'custom',
        path: ['items'],
        message: 'Contrato tem mais de um item principal.',
      })
    if (
      new TextEncoder().encode(JSON.stringify(snapshot)).byteLength > PURCHASE_FULFILLMENT_MAX_BYTES
    )
      ctx.addIssue({ code: 'custom', message: 'Contrato da compra excede o limite de tamanho.' })
  })
export type PurchaseFulfillmentSnapshot = z.infer<typeof PurchaseFulfillmentSnapshotSchema>
