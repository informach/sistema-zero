import { z } from 'zod'
import { MAX_EXTRA_PROFILES_PER_ACCOUNT } from '../family-plan'
import { OFFER_MAX_EXTRA_PROFILES } from './limits'

export type { FinancialPurchaseDelivery } from './financial-purchase-delivery'
export {
  FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES,
  FinancialPurchaseDeliverySchema,
} from './financial-purchase-delivery'
export type { FinancialPurchaseGrant } from './financial-purchase-grant'
export {
  FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
  FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
  FinancialPurchaseGrantSchema,
} from './financial-purchase-grant'
export type {
  FinancialSourceRecoveryRequest,
  FinancialSourceRecoveryResult,
} from './financial-source-recovery'
export {
  FINANCIAL_SOURCE_RECOVERY_MAX_BYTES,
  FinancialSourceRecoveryRequestSchema,
  FinancialSourceRecoveryResultSchema,
  readFinancialSourceRecoveryResult,
} from './financial-source-recovery'

export type {
  FinancialSourceFacts,
  FinancialSourceLookupRequest,
  FinancialSourceObservation,
  FinancialSourceReference,
  FinancialSourceRefreshRequest,
  FinancialSourceSnapshot,
  FinancialSourceUnavailableReason,
} from './financial-source-snapshot'
export {
  captureFinancialSourceSnapshot,
  FINANCIAL_SOURCE_CAPTURE_LIMIT,
  FINANCIAL_SOURCE_CHANGED_EVENT,
  FINANCIAL_SOURCE_MAX_BYTES,
  FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
  FINANCIAL_SOURCE_NOTIFICATION_TIMEOUT_MS,
  FINANCIAL_SOURCE_UNAVAILABLE_REASONS,
  FinancialSourceFactsSchema,
  FinancialSourceLookupRequestSchema,
  FinancialSourceObservationSchema,
  FinancialSourceReferenceSchema,
  FinancialSourceRefreshRequestSchema,
  FinancialSourceSnapshotSchema,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
  verifyCurrentFinancialSourceObservation,
  verifyFinancialSourceObservation,
} from './financial-source-snapshot'
export type { PurchaseFulfillmentSnapshot } from './fulfillment-snapshot'
export {
  PURCHASE_FULFILLMENT_MAX_BYTES,
  PurchasedFulfillmentSpecSchema,
  PurchaseFulfillmentSnapshotSchema,
} from './fulfillment-snapshot'
export { OFFER_MAX_EXTRA_PROFILES } from './limits'
export type {
  ProviderFinancialReview,
  ProviderFinancialReviewReason,
} from './provider-financial-review'
export {
  PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT,
  PROVIDER_FINANCIAL_REVIEW_REASONS,
  ProviderFinancialReviewSchema,
} from './provider-financial-review'
export type { PurchasedAccessPolicy } from './purchase-access-policy'
export { PurchasedAccessPolicySchema } from './purchase-access-policy'
export type { PurchaseContractReference } from './purchase-contract-reference'
export { PurchaseContractReferenceSchema } from './purchase-contract-reference'
export type {
  PurchasedFinancialCaptureAssessment,
  PurchasedFinancialReviewReason,
} from './purchased-financial-capture'
export {
  PurchasedFinancialCaptureConflictError,
  verifyPurchasedFinancialCapture,
  verifyRecoverablePurchasedCapture,
} from './purchased-financial-capture'
export type {
  PurchasedOfferSnapshot,
  PurchasedOfferSnapshotV1,
  PurchasedOfferSnapshotV2,
} from './purchased-offer-snapshot'
export {
  InvalidPurchasedOfferSnapshotError,
  parsePurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from './purchased-offer-snapshot'

/**
 * Perfis extras por conta pela tela Planos (lote 15, regra adotada 32), o teto da vaga da origem
 * `extra-profile`. Nasce em `@sistemazero/core/family-plan` (sem zod, o navegador importa de lá) e é
 * reexportado aqui: os dois subpaths dão o MESMO valor.
 */
export { MAX_EXTRA_PROFILES_PER_ACCOUNT }

export const COMMERCE_REF_PATTERN = '^[a-zA-Z0-9][a-zA-Z0-9-]{0,139}$'
export const CAMPAIGN_CODE_PATTERN = '^[a-z0-9-]{4,32}$'
const offerRef = z.string().regex(new RegExp(COMMERCE_REF_PATTERN))
const campaignCode = z.string().regex(new RegExp(CAMPAIGN_CODE_PATTERN))
const presentation = {
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(600).optional(),
  buttonLabel: z.string().trim().min(1).max(80).optional(),
}
export const CommerceBlockSchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.literal('gift'),
      campaignCode: campaignCode.optional(),
      benefitCode: campaignCode.optional(),
      ...presentation,
    })
    .refine((value) => Boolean(value.campaignCode) !== Boolean(value.benefitCode), {
      message: 'Escolha uma campanha ou um benefício do curso.',
    }),
  z.strictObject({ kind: z.literal('purchase'), offerRef, ...presentation }),
])
export type CommerceBlock = z.infer<typeof CommerceBlockSchema>
export type GiftBlock = Extract<CommerceBlock, { kind: 'gift' }>
export type PurchaseBlock = Extract<CommerceBlock, { kind: 'purchase' }>

/** Matrícula real que autorizou a aula; a prévia da equipe não cria esta referência. */
export const CommerceAccessSourceSchema = z.strictObject({
  entitlementId: z.uuid(),
  sourceKind: z.enum(['payment', 'subscription', 'manual']),
  sourceId: z.string().min(1).max(200),
  subscriptionId: z.string().max(200).nullable(),
})
export type CommerceAccessSource = z.infer<typeof CommerceAccessSourceSchema>

export const memberPromotionSchema = z
  .strictObject({
    enabled: z.boolean(),
    mode: z.enum(['gift', 'purchase']),
    campaignCode: campaignCode.optional(),
    location: z.enum(['parent_home', 'manual']).default('parent_home'),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(600).default(''),
    buttonLabel: z.string().trim().min(1).max(80).optional(),
    imageUrl: z
      .url()
      .refine((url) => /^https?:\/\//.test(url))
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.mode === 'gift' && !value.campaignCode)
      ctx.addIssue({
        code: 'custom',
        path: ['campaignCode'],
        message: 'Escolha a campanha do presente.',
      })
  })
export type MemberPromotion = z.infer<typeof memberPromotionSchema>
export const CheckoutTermsSchema = z.strictObject({
  url: z.url().refine((url) => /^https?:\/\//.test(url)),
  version: z.string().trim().min(1).max(100),
})
export type CheckoutTerms = z.infer<typeof CheckoutTermsSchema>

export const CommerceOriginSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('community') }),
  z.strictObject({
    kind: z.literal('lesson'),
    courseSlug: offerRef,
    lessonId: z.uuid(),
    blockId: z.uuid(),
  }),
  z.strictObject({ kind: z.literal('promotion'), offerRef }),
  // A página de um curso na área dos pais (25/11/2026): a oferta é a principal do produto ou uma
  // marcada "Pode ser vendida na página do produto". O lugar do botão (`place`) viaja AO LADO da
  // origem, nunca dentro dela: a origem identifica a compra, o lugar só alimenta a Origem das vendas.
  z.strictObject({ kind: z.literal('offer'), offerRef }),
  // A inscrição pelo código de uma instituição (29/11/2026, Famílias e Escolas, lote 14): a oferta
  // é a do plano pelo código (`CODE_PLAN_DEFAULT_OFFER_SLUG`, com a irmã de 6 meses), e o funil
  // confere a inscrição no `institutions` antes de cobrar. Chave no funil:
  // `institution-enrollment:<enrollmentId>`.
  z.strictObject({ kind: z.literal('institution-enrollment'), enrollmentId: z.uuid() }),
  // A tela Planos (29/11/2026, Famílias e Escolas, lote 15): comprar, trocar, voltar a assinar ou
  // renovar um plano do grupo. Sem `changeId`, a troca na hora, a compra comum ou a renovação dos 6
  // meses; com ele, a compra do pedido guardado (`funil.plan_changes`). O funil decide pela cotação
  // (`planTargetQuote` de `@sistemazero/core/family-plan`). Chaves no funil: `family-plan:<offerRef>`
  // e `family-plan:<offerRef>:<changeId>`.
  z.strictObject({
    kind: z.literal('family-plan'),
    offerRef,
    changeId: z.uuid().optional(),
  }),
  // O perfil extra (lote 15): a VAGA livre durável, resolvida pela fonte financeira no `plan-options`. Duas
  // abas na mesma vaga dividem a reivindicação e o checkout; aba velha recebe
  // `EXTRA_PROFILE_SLOT_TAKEN`. A oferta é sempre `perfil-extra-mensal`. Chave no funil:
  // `extra-profile:<slot>`.
  z.strictObject({
    kind: z.literal('extra-profile'),
    slot: z.number().int().min(1).max(MAX_EXTRA_PROFILES_PER_ACCOUNT),
  }),
])
export type CommerceOrigin = z.infer<typeof CommerceOriginSchema>
export interface CommerceContact {
  nome: string
  email: string
  cpf: string
  telefone: string
}
export interface CommerceOffer {
  id: string
  slug: string
  name: string
  priceCents: number
  pricingMode: 'one_time' | 'subscription'
  billingIntervalMonths: number | null
  installmentsMax: number | null
  accessMode: string
  accessDurationValue: number | null
  accessDurationUnit: string | null
  maxProfiles: number | null
}

/**
 * Os meios de pagamento que uma oferta pode limitar (lote 13, Famílias e Escolas): `content.
 * paymentMethods` no catálogo. `card` vale para o cartão avulso E para a assinatura recorrente no
 * cartão. Ausente = todos os meios de hoje (a régua de sempre do checkout: assinatura que não é
 * anual só no cartão, boleto só na página do funil). Presente = só os listados, conferido no
 * SERVIDOR do funil antes de qualquer cobrança (página e mini checkout).
 */
export const OFFER_PAYMENT_METHODS = ['pix', 'card', 'boleto'] as const
export type OfferPaymentMethod = (typeof OFFER_PAYMENT_METHODS)[number]

export function isOfferPaymentMethod(value: unknown): value is OfferPaymentMethod {
  return typeof value === 'string' && (OFFER_PAYMENT_METHODS as readonly string[]).includes(value)
}

/** Lista válida do campo: de 1 a 3 meios conhecidos, sem repetir. */
export function isOfferPaymentMethodList(value: unknown): value is OfferPaymentMethod[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= OFFER_PAYMENT_METHODS.length &&
    value.every(isOfferPaymentMethod) &&
    new Set(value).size === value.length
  )
}

/** A oferta aceita o meio? Sem a lista (oferta de hoje), aceita todos. */
export function offerAllowsPaymentMethod(
  methods: readonly OfferPaymentMethod[] | null | undefined,
  method: OfferPaymentMethod,
): boolean {
  return !methods || methods.includes(method)
}

export const CommerceCatalogOfferSchema = z.object({
  id: z.uuid(),
  slug: offerRef,
  name: z.string(),
  status: z.string(),
  isAvailable: z.boolean(),
  priceCents: z.number().int().nonnegative(),
  pricingMode: z.enum(['one_time', 'subscription']),
  billingIntervalMonths: z.number().int().nullable(),
  installmentsMax: z.number().int().nullable(),
  accessMode: z.string(),
  accessDurationValue: z.number().int().nullable(),
  accessDurationUnit: z.string().nullable(),
  guaranteeDays: z.number().int().nonnegative().nullable().optional(),
  product: z.object({
    id: z.uuid(),
    audience: z.enum(['kids', 'adult']),
    sku: z.string(),
    name: z.string(),
    status: z.string(),
    /** O tipo do produto no catálogo (`course`, `bundle`, `tool`...); ausente na resposta antiga. */
    kind: z.string().optional(),
  }),
  content: z
    .object({
      maxProfiles: z.number().int().optional(),
      memberPromotion: memberPromotionSchema.optional(),
      checkoutTerms: CheckoutTermsSchema.optional(),
      altOffer: z.object({ slug: offerRef, label: z.string().optional() }).optional(),
      allowsCoupon: z.boolean().optional(),
      pageSellable: z.boolean().optional(),
      /** Lote 13: só estes meios de pagamento (ausente = todos). */
      paymentMethods: z
        .array(z.enum(OFFER_PAYMENT_METHODS))
        .min(1)
        .max(OFFER_PAYMENT_METHODS.length)
        .refine((list) => isOfferPaymentMethodList(list), 'Meio de pagamento repetido.')
        .optional(),
      /** Lote 13: crianças que a oferta SOMA ao teto da conta (o perfil extra), de 1 a 10. */
      extraProfiles: z.number().int().min(1).max(OFFER_MAX_EXTRA_PROFILES).optional(),
    })
    .nullable(),
  includes: z.array(z.object({ productId: z.uuid(), name: z.string(), isPrimary: z.boolean() })),
})
export type CommerceCatalogOffer = z.infer<typeof CommerceCatalogOfferSchema>
