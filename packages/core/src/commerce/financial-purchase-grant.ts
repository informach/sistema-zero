import { z } from 'zod'
import { canonicalJson } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { MULTIPLAYER_LIMITS_V1 } from '../multiplayer/limits'
import {
  FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES,
  FinancialPurchaseDeliverySchema,
} from './financial-purchase-delivery'
import { PurchaseFulfillmentSnapshotSchema } from './fulfillment-snapshot'
import { PurchasedAccessPolicySchema } from './purchase-access-policy'

/** Includes the original receipt plus the duplicated compatibility fields, counted as UTF-8. */
export const FINANCIAL_PURCHASE_GRANT_MAX_BYTES =
  2 * FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES + 4 * 1024
/** Auth <=5s, source refresh <=12s, then the original financial lease, plus 3s transport margin. */
export const FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS = MULTIPLAYER_LIMITS_V1.rightsLeaseMs + 20_000

const instant = z.iso
  .datetime({ offset: true })
  .max(40)
  .refine((value) => {
    const date = new Date(value)
    return Number.isFinite(date.getTime()) && date.getUTCFullYear() >= 100
  })
const billingPeriod = z
  .strictObject({ startsAt: instant, endsAt: instant })
  .refine((period) => new Date(period.endsAt).getTime() > new Date(period.startsAt).getTime())

/** New financial deliveries never fall back to the catalog-based legacy grant. */
export const FinancialPurchaseGrantSchema = z
  .strictObject({
    financialPurchase: FinancialPurchaseDeliverySchema,
    userId: IdentityUuidSchema,
    offerRef: z.string().min(1).max(200),
    paymentId: IdentityUuidSchema,
    paidAt: instant,
    purchaseFulfillment: PurchaseFulfillmentSnapshotSchema,
    purchaseTermsVersion: z.string().min(1).max(200),
    accessPolicy: PurchasedAccessPolicySchema,
    accessPeriodMonths: z.number().int().positive().max(120).optional(),
    stackOnActiveSameOffer: z.boolean().optional(),
    subscription: z
      .strictObject({
        subscriptionId: IdentityUuidSchema,
        intervalMonths: z.number().int().positive().max(120),
        billingPeriod,
      })
      .optional(),
  })
  .superRefine((grant, ctx) => {
    const { commercial, reference, initialPaymentId } = grant.financialPurchase
    if (
      grant.offerRef !== commercial.offerSlug ||
      grant.purchaseTermsVersion !== commercial.termsVersion ||
      canonicalJson(grant.purchaseFulfillment) !== canonicalJson(commercial.purchaseFulfillment) ||
      grant.accessPolicy.mode !== commercial.accessMode ||
      grant.accessPolicy.durationValue !== commercial.accessDurationValue ||
      grant.accessPolicy.durationUnit !== commercial.accessDurationUnit ||
      (grant.stackOnActiveSameOffer === true) !== (commercial.stackOnActiveSameOffer === true) ||
      (grant.accessPeriodMonths !== undefined &&
        (commercial.accessMode !== 'fixed' ||
          commercial.accessDurationUnit !== 'months' ||
          grant.accessPeriodMonths !== commercial.accessDurationValue)) ||
      (reference.source.kind === 'subscription'
        ? !grant.subscription ||
          grant.subscription.subscriptionId !== reference.source.id ||
          grant.subscription.intervalMonths !== commercial.billingIntervalMonths
        : grant.subscription !== undefined || grant.paymentId !== initialPaymentId)
    )
      ctx.addIssue({ code: 'custom', message: 'A entrega diverge da oferta comercial original.' })
    if (
      new TextEncoder().encode(JSON.stringify(grant)).byteLength >
      FINANCIAL_PURCHASE_GRANT_MAX_BYTES
    )
      ctx.addIssue({ code: 'custom', message: 'O corpo da entrega financeira excede o limite.' })
  })

export type FinancialPurchaseGrant = z.infer<typeof FinancialPurchaseGrantSchema>
