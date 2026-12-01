import {
  InvalidPurchasedOfferSnapshotError,
  type PurchasedOfferSnapshotV1,
  type PurchasedOfferSnapshotV2,
  PurchaseFulfillmentSnapshotSchema,
  parsePurchasedOfferSnapshot,
} from '@sistemazero/core/commerce'
import { DEFAULT_FUNNEL, getFunnelByKey } from '../funnels/registry'
import type { ResolvedCharge } from './catalog'

export {
  InvalidPurchasedOfferSnapshotError,
  type PurchasedOfferSnapshot,
  type PurchasedOfferSnapshotV1,
  type PurchasedOfferSnapshotV2,
  parsePurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from '@sistemazero/core/commerce'

/** A versão do Termo da oferta do funil; sem funil usa o default ativo; compras guardam a versão no snapshot. */
export function termsVersionForFunnel(funnel: string | null): string {
  return (getFunnelByKey(funnel) ?? DEFAULT_FUNNEL).legal.termsVersion
}

/**
 * Congela a cotação aceita. `annualUpfront` representa a exceção comercial já
 * existente: a oferta anual de assinatura também pode ser quitada uma vez por
 * Pix/boleto, resultando em 12 meses fixos, sem renovação automática.
 */
export function createPurchasedOfferSnapshot(
  charge: ResolvedCharge,
  input: {
    termsVersion: string
    annualUpfront?: boolean
    /** Lote 15: o crédito da troca na hora (só na assinatura, sem cupom). */
    planChangeCreditCents?: number
    /** Lote 15: a renovação antecipada (o período novo começa no fim do atual). */
    stackOnActiveSameOffer?: boolean
  },
): PurchasedOfferSnapshotV2 {
  const credit = input.planChangeCreditCents ?? 0
  const snapshot: PurchasedOfferSnapshotV1 = input.annualUpfront
    ? {
        version: 1,
        offerId: charge.offerId,
        offerSlug: charge.offerSlug,
        pricingMode: 'one_time',
        billingIntervalMonths: null,
        accessMode: 'fixed',
        accessDurationValue: 12,
        accessDurationUnit: 'months',
        listPriceCents: charge.listPriceCents,
        couponCode: charge.couponCode,
        discountCents: charge.discountCents,
        chargedPriceCents: charge.amountInCents,
        currency: charge.currency,
        guaranteeDays: charge.guaranteeDays,
        termsVersion: input.termsVersion,
      }
    : {
        version: 1,
        offerId: charge.offerId,
        offerSlug: charge.offerSlug,
        pricingMode: charge.pricingMode,
        billingIntervalMonths: charge.billingIntervalMonths,
        accessMode: charge.accessMode,
        accessDurationValue: charge.accessDurationValue,
        accessDurationUnit: charge.accessDurationUnit,
        listPriceCents: charge.listPriceCents,
        couponCode: charge.couponCode,
        discountCents: charge.discountCents,
        chargedPriceCents: charge.amountInCents,
        currency: charge.currency,
        guaranteeDays: charge.guaranteeDays,
        termsVersion: input.termsVersion,
      }
  if (credit > 0) {
    snapshot.planChangeCreditCents = credit
    snapshot.chargedPriceCents = charge.amountInCents - credit
  }
  if (input.stackOnActiveSameOffer) snapshot.stackOnActiveSameOffer = true

  const fulfillment = PurchaseFulfillmentSnapshotSchema.safeParse({
    ...charge.purchaseFulfillment,
    ...(input.stackOnActiveSameOffer ? { stackOnActiveSameOffer: true } : {}),
  })
  if (!fulfillment.success) throw new InvalidPurchasedOfferSnapshotError()
  const parsed = parsePurchasedOfferSnapshot({
    ...snapshot,
    version: 2,
    purchaseFulfillment: fulfillment.data,
  })
  if (parsed?.version !== 2) throw new InvalidPurchasedOfferSnapshotError()
  return parsed
}
