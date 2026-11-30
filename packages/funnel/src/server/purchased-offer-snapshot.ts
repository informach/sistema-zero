import {
  type PurchaseFulfillmentSnapshot,
  PurchaseFulfillmentSnapshotSchema,
} from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { DEFAULT_FUNNEL, getFunnelByKey } from '../funnels/registry'
import type {
  CatalogAccessDurationUnit,
  CatalogAccessMode,
  CatalogPricingMode,
  ResolvedCharge,
} from './catalog'

export interface PurchasedOfferSnapshotV1 {
  version: 1
  offerId: string
  offerSlug: string
  pricingMode: CatalogPricingMode
  billingIntervalMonths: number | null
  accessMode: CatalogAccessMode
  accessDurationValue: number | null
  accessDurationUnit: CatalogAccessDurationUnit | null
  listPriceCents: number
  couponCode: string | null
  discountCents: number
  chargedPriceCents: number
  currency: 'BRL'
  guaranteeDays: number | null
  termsVersion: string
  /**
   * Lote 15 (troca na hora): o crédito do período já pago do plano trocado, descontado só da
   * PRIMEIRA cobrança da assinatura nova (`chargedPriceCents = listPriceCents − discountCents −
   * planChangeCreditCents`; a recorrência vem cheia). Ausente nas compras sem troca.
   */
  planChangeCreditCents?: number
  /**
   * Lote 15 (renovação antecipada dos 6 meses): o members ancora o período novo no fim do atual
   * da MESMA oferta (`stackOnActiveSameOffer` no grant). Ausente = como sempre.
   */
  stackOnActiveSameOffer?: true
}

export interface PurchasedOfferSnapshotV2 extends Omit<PurchasedOfferSnapshotV1, 'version'> {
  version: 2
  purchaseFulfillment: PurchaseFulfillmentSnapshot
}
export type PurchasedOfferSnapshot = PurchasedOfferSnapshotV1 | PurchasedOfferSnapshotV2

export class InvalidPurchasedOfferSnapshotError extends Error {
  constructor(message = 'Snapshot da oferta comprada é inválido.') {
    super(message)
    this.name = 'InvalidPurchasedOfferSnapshotError'
  }
}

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

export function parsePurchasedOfferSnapshot(value: unknown): PurchasedOfferSnapshot | null {
  if (!value || typeof value !== 'object') return null
  const s = value as Record<string, unknown>
  if (s.version !== 1 && s.version !== 2) return null
  if (s.version === 1 && s.purchaseFulfillment !== undefined) return null
  if (
    s.version === 2 &&
    Object.keys(s).some(
      (key) =>
        ![
          'version',
          'offerId',
          'offerSlug',
          'pricingMode',
          'billingIntervalMonths',
          'accessMode',
          'accessDurationValue',
          'accessDurationUnit',
          'listPriceCents',
          'couponCode',
          'discountCents',
          'chargedPriceCents',
          'currency',
          'guaranteeDays',
          'termsVersion',
          'planChangeCreditCents',
          'stackOnActiveSameOffer',
          'purchaseFulfillment',
        ].includes(key),
    )
  )
    return null
  if (typeof s.offerId !== 'string' || !s.offerId) return null
  if (typeof s.offerSlug !== 'string' || !s.offerSlug) return null
  if (s.pricingMode !== 'one_time' && s.pricingMode !== 'subscription') return null
  if (s.currency !== 'BRL') return null
  if (typeof s.termsVersion !== 'string' || !s.termsVersion) return null
  if (!positiveInteger(s.listPriceCents) || !positiveInteger(s.chargedPriceCents)) return null
  if (!nonNegativeInteger(s.discountCents)) return null
  // Lote 15: o crédito da troca na hora só existe na assinatura, e é positivo quando presente.
  const credit = s.planChangeCreditCents
  if (credit !== undefined && (!positiveInteger(credit) || s.pricingMode !== 'subscription'))
    return null
  if (s.stackOnActiveSameOffer !== undefined && s.stackOnActiveSameOffer !== true) return null
  const creditCents = typeof credit === 'number' ? credit : 0
  if (
    (s.listPriceCents as number) - (s.discountCents as number) - creditCents !==
    s.chargedPriceCents
  ) {
    return null
  }
  if (s.couponCode !== null && (typeof s.couponCode !== 'string' || !s.couponCode)) return null
  if ((s.discountCents as number) > 0 && s.couponCode === null) return null
  if (s.guaranteeDays !== null && !positiveInteger(s.guaranteeDays)) return null

  const billingIntervalMonths = s.billingIntervalMonths
  if (s.pricingMode === 'subscription') {
    if (!positiveInteger(billingIntervalMonths)) return null
    if (
      s.accessMode !== 'billing_cycle' ||
      s.accessDurationValue !== null ||
      s.accessDurationUnit !== null
    ) {
      return null
    }
  } else {
    if (billingIntervalMonths !== null || s.accessMode === 'billing_cycle') return null
    if (s.accessMode === 'lifetime') {
      if (s.accessDurationValue !== null || s.accessDurationUnit !== null) return null
    } else if (s.accessMode === 'fixed') {
      if (!positiveInteger(s.accessDurationValue)) return null
      if (s.accessDurationUnit !== 'days' && s.accessDurationUnit !== 'months') return null
    } else {
      return null
    }
  }

  if (s.version === 2) {
    const fulfillment = PurchaseFulfillmentSnapshotSchema.safeParse(s.purchaseFulfillment)
    if (
      !fulfillment.success ||
      fulfillment.data.offerId !== s.offerId ||
      fulfillment.data.offerSlug !== s.offerSlug ||
      typeof s.termsVersion !== 'string' ||
      s.termsVersion.length > 200 ||
      (s.stackOnActiveSameOffer === true) !== (fulfillment.data.stackOnActiveSameOffer === true) ||
      (s.stackOnActiveSameOffer === true &&
        (s.pricingMode !== 'one_time' || s.accessMode !== 'fixed'))
    )
      return null
    // Isolate the frozen delivery graph from callers and raw JSONB objects.
    return { ...s, purchaseFulfillment: fulfillment.data } as unknown as PurchasedOfferSnapshotV2
  }
  return s as unknown as PurchasedOfferSnapshotV1
}

function positiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0
}

function nonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0
}

/** Bind the complete accepted commercial contract to the payments idempotency payload. */
export async function purchasedOfferFingerprint(
  snapshot: PurchasedOfferSnapshotV2,
): Promise<string> {
  const parsed = parsePurchasedOfferSnapshot(snapshot)
  if (parsed?.version !== 2) throw new InvalidPurchasedOfferSnapshotError()
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(canonicalJson(parsed)),
  )
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
