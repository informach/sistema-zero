import { OFFER_PAYMENT_METHODS } from '@sistemazero/core/commerce'
import { t } from 'elysia'
import { COUPON_STATUSES } from '../../domain/coupon/coupon.status'
import { COUPON_TYPES } from '../../domain/coupon/coupon.type'
import { ACCESS_DURATION_UNITS, ACCESS_MODES } from '../../domain/offer/access-policy'
import { MAX_EXTRA_PROFILES_PER_OFFER } from '../../domain/offer/offer.aggregate'
import { OFFER_STATUSES } from '../../domain/offer/offer.status'
import { PRICING_MODES } from '../../domain/offer/pricing-mode'
import { PRODUCT_KINDS } from '../../domain/product/product.kind'
import { PRODUCT_STATUSES } from '../../domain/product/product.status'

const literals = <T extends readonly string[]>(values: T) =>
  t.Union(values.map((v) => t.Literal(v)))

const productKindSchema = literals(PRODUCT_KINDS)
const productStatusSchema = literals(PRODUCT_STATUSES)
const offerStatusSchema = literals(OFFER_STATUSES)
const pricingModeSchema = literals(PRICING_MODES)
const accessModeSchema = literals(ACCESS_MODES)
const accessDurationUnitSchema = literals(ACCESS_DURATION_UNITS)
const couponTypeSchema = literals(COUPON_TYPES)
const couponStatusSchema = literals(COUPON_STATUSES)

const ReleaseRuleSchema = t.Object({
  mode: t.Union([
    t.Literal('immediate'),
    t.Literal('days_after_purchase'),
    t.Literal('fixed_date'),
  ]),
  days: t.Optional(t.Integer({ minimum: 0 })),
  date: t.Optional(t.String({ maxLength: 40 })),
})

// Entrega exclusivamente via área de membros: `course` (um curso, courseRef),
// `all_courses` (chave-mestra ADULTA) ou `all_kids_courses` (chave-mestra KIDS) —
// cada chave-mestra cobre todos os cursos da SUA audiência, atuais e futuros.
const StudioHostingSchema = t.Object(
  { version: t.Literal(1), singlePlayer: t.Boolean(), multiplayer: t.Boolean() },
  { additionalProperties: false },
)
const FulfillmentSchema = t.Object({
  studioHosting: t.Optional(StudioHostingSchema),
  accessType: t.Union([
    t.Literal('course'),
    t.Literal('all_courses'),
    t.Literal('all_kids_courses'),
    t.Literal('community'),
  ]),
  courseRef: t.Optional(t.String({ maxLength: 200 })),
  release: t.Optional(ReleaseRuleSchema),
  // ⚠️ `maxProfiles` (teto de perfis kids) NÃO é mais do produto — vive na OFERTA
  // (OfferContent.maxProfiles) e é injetado no fulfillment resolvido em /entitlements.
})

const MetadataSchema = t.Record(t.String(), t.Unknown())

// Ids que referenciam outras entidades validam o FORMATO uuid na borda (400) —
// um id lixo chegaria à coluna `uuid` do Postgres como 22P02 e viraria 500.
const UUID_PATTERN = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
const UUID = t.String({ pattern: UUID_PATTERN })

const ComponentSchema = t.Object({
  componentProductId: UUID,
  sortOrder: t.Optional(t.Integer({ minimum: 0 })),
  isPrimary: t.Optional(t.Boolean()),
})

const MemberPromotionFields = {
  enabled: t.Boolean(),
  location: t.Union([t.Literal('parent_home'), t.Literal('manual')]),
  title: t.String({ minLength: 1, maxLength: 160 }),
  description: t.String({ maxLength: 600 }),
  buttonLabel: t.Optional(t.String({ minLength: 1, maxLength: 80 })),
  imageUrl: t.Optional(t.String({ maxLength: 2000, pattern: '^https?://' })),
}
const OfferContentSchema = t.Object({
  studioHosting: t.Optional(StudioHostingSchema),
  commerceModel: t.Optional(t.Literal('family_v2')),
  checkoutTerms: t.Optional(
    t.Object({
      url: t.String({ maxLength: 2000, pattern: '^https?://' }),
      version: t.String({ minLength: 1, maxLength: 100 }),
    }),
  ),
  memberPromotion: t.Optional(
    t.Union([
      t.Object({
        ...MemberPromotionFields,
        mode: t.Literal('gift'),
        campaignCode: t.String({ pattern: '^[a-z0-9-]{4,32}$' }),
      }),
      t.Object({
        ...MemberPromotionFields,
        mode: t.Literal('purchase'),
        campaignCode: t.Optional(t.String({ pattern: '^[a-z0-9-]{4,32}$' })),
      }),
    ]),
  ),
  badge: t.Optional(t.String({ maxLength: 80 })),
  ctaLabel: t.Optional(t.String({ maxLength: 80 })),
  highlight: t.Optional(t.String({ maxLength: 200 })),
  // Opt-in: exibe o campo de cupom no checkout do funil. Ausente/false → escondido.
  allowsCoupon: t.Optional(t.Boolean()),
  // Teto de PERFIS (kids — planos "N perfis") DESTA oferta. Inteiro ≥ 1; injetado no
  // fulfillment resolvido (/entitlements) → o members congela no snapshot da matrícula.
  maxProfiles: t.Optional(t.Integer({ minimum: 1, maximum: 50 })),
  // Prazo DIVULGADO em dias (menor que o real; a diferença chega de surpresa). O agregado confere.
  advertisedAccessDays: t.Optional(t.Integer({ minimum: 1, maximum: 3650 })),
  // Opt-in: pode ser vendida na página do produto pelo `?oferta=` (além da principal e da irmã).
  pageSellable: t.Optional(t.Boolean()),
  // Oferta IRMÃ do alternador do checkout (mensal ↔ anual). O funil valida o slug
  // escolhido contra este link (anti-forja); `label` = texto do alternador.
  altOffer: t.Optional(
    t.Object({
      slug: t.String({ minLength: 1, maxLength: 140, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' }),
      label: t.Optional(t.String({ maxLength: 80 })),
    }),
  ),
  // Lote 13 (Famílias e Escolas): só estes meios de pagamento (ausente = todos). O funil confere
  // no servidor; o agregado confere a coerência com a assinatura.
  paymentMethods: t.Optional(
    t.Array(t.UnionEnum(OFFER_PAYMENT_METHODS), {
      minItems: 1,
      maxItems: OFFER_PAYMENT_METHODS.length,
      uniqueItems: true,
    }),
  ),
  // Lote 13: crianças que a oferta SOMA ao teto da conta (o perfil extra). Nunca com maxProfiles.
  extraProfiles: t.Optional(t.Integer({ minimum: 1, maximum: MAX_EXTRA_PROFILES_PER_OFFER })),
})

const OfferItemSchema = t.Object({
  productId: UUID,
  sortOrder: t.Optional(t.Integer({ minimum: 0 })),
})

const SKU = t.String({ minLength: 1, maxLength: 80 })
const SLUG = t.String({ minLength: 1, maxLength: 140 })
const NAME = t.String({ minLength: 1, maxLength: 200 })

// ── Query de listagem admin (paginação + filtros). `t.Numeric` coage a string da
// query para número; o handler ainda capa o `limit` (defesa). ──
const LIST_Q = t.Optional(t.String({ minLength: 1, maxLength: 120 }))
const LIST_LIMIT = t.Optional(t.Numeric({ minimum: 1, maximum: 100 }))
const LIST_OFFSET = t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 }))
const AUDIENCE = t.Union([t.Literal('kids'), t.Literal('adult')])

/** Query de `GET /catalog/admin/products`. */
export const ListProductsQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  q: LIST_Q,
  status: t.Optional(productStatusSchema),
  limit: LIST_LIMIT,
  offset: LIST_OFFSET,
})

/** Query de `GET /catalog/admin/offers`. */
export const ListOffersQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  q: LIST_Q,
  status: t.Optional(offerStatusSchema),
  productId: t.Optional(UUID),
  limit: LIST_LIMIT,
  offset: LIST_OFFSET,
})

/** Query de `GET /catalog/admin/coupons`. */
export const ListCouponsQuery = t.Object({
  audience: t.Optional(AUDIENCE),
  q: LIST_Q,
  status: t.Optional(couponStatusSchema),
  limit: LIST_LIMIT,
  offset: LIST_OFFSET,
})

/** Corpo de `POST /catalog/products`. */
export const CreateProductBody = t.Object({
  audience: AUDIENCE,
  sku: SKU,
  slug: SLUG,
  name: NAME,
  kind: t.Optional(productKindSchema),
  description: t.Optional(t.String({ maxLength: 5000 })),
  status: t.Optional(productStatusSchema),
  sellable: t.Optional(t.Boolean()),
  fulfillment: t.Optional(FulfillmentSchema),
  metadata: t.Optional(MetadataSchema),
  components: t.Optional(t.Array(ComponentSchema)),
})

/** Corpo de `PATCH /catalog/products/:id`. Todos os campos opcionais. */
export const UpdateProductBody = t.Object({
  name: t.Optional(NAME),
  kind: t.Optional(productKindSchema),
  description: t.Optional(t.Union([t.String({ maxLength: 5000 }), t.Null()])),
  sellable: t.Optional(t.Boolean()),
  status: t.Optional(productStatusSchema),
  fulfillment: t.Optional(t.Union([FulfillmentSchema, t.Null()])),
  metadata: t.Optional(t.Union([MetadataSchema, t.Null()])),
  components: t.Optional(t.Array(ComponentSchema)),
  /** Oferta principal da página de venda (uma oferta deste produto); null limpa. */
  primaryOfferId: t.Optional(t.Union([UUID, t.Null()])),
})

/** Corpo de `POST /catalog/offers`. */
export const CreateOfferBody = t.Object({
  productId: UUID,
  code: SKU,
  slug: SLUG,
  name: NAME,
  priceCents: t.Integer({ minimum: 1, maximum: 2_000_000_000 }),
  compareAtPriceCents: t.Optional(t.Integer({ minimum: 0, maximum: 2_000_000_000 })),
  currency: t.Optional(t.Literal('BRL')),
  pricingMode: t.Optional(pricingModeSchema),
  accessMode: t.Optional(accessModeSchema),
  accessDurationValue: t.Optional(
    t.Union([t.Integer({ minimum: 1, maximum: 2_000_000_000 }), t.Null()]),
  ),
  accessDurationUnit: t.Optional(t.Union([accessDurationUnitSchema, t.Null()])),
  // Periodicidade da assinatura em meses (mensal=1, anual=12) — só com
  // pricingMode 'subscription' (one_time normaliza p/ null no domínio).
  billingIntervalMonths: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 24 }), t.Null()])),
  installmentsMax: t.Optional(t.Integer({ minimum: 1, maximum: 36 })),
  trialDays: t.Optional(t.Integer({ minimum: 1, maximum: 365 })),
  guaranteeDays: t.Optional(t.Integer({ minimum: 1, maximum: 365 })),
  availableFrom: t.Optional(t.String({ maxLength: 40 })),
  availableUntil: t.Optional(t.String({ maxLength: 40 })),
  content: t.Optional(OfferContentSchema),
  metadata: t.Optional(MetadataSchema),
  status: t.Optional(offerStatusSchema),
  items: t.Optional(t.Array(OfferItemSchema)),
})

const OFFER_ID = UUID
const CENTS = t.Integer({ minimum: 0, maximum: 2_000_000_000 })

/** Corpo de `POST /catalog/offers/:slug/quote` — aplica um cupom (opcional). */
export const QuoteOfferBody = t.Object({
  couponCode: t.Optional(t.String({ minLength: 1, maxLength: 60 })),
})

/** Corpo de `POST /catalog/coupons`. */
export const CreateCouponBody = t.Object({
  audience: AUDIENCE,
  code: t.String({ minLength: 1, maxLength: 60 }),
  type: couponTypeSchema,
  percentOff: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  amountOffCents: t.Optional(t.Integer({ minimum: 1, maximum: 2_000_000_000 })),
  currency: t.Optional(t.Literal('BRL')),
  status: t.Optional(couponStatusSchema),
  appliesToAll: t.Optional(t.Boolean()),
  minPurchaseCents: t.Optional(CENTS),
  maxRedemptions: t.Optional(t.Integer({ minimum: 1, maximum: 1_000_000 })),
  validFrom: t.Optional(t.String({ maxLength: 40 })),
  validUntil: t.Optional(t.String({ maxLength: 40 })),
  metadata: t.Optional(MetadataSchema),
  offerIds: t.Optional(t.Array(OFFER_ID)),
})

/** Corpo de `PATCH /catalog/coupons/:id`. Não altera tipo/valor do desconto. */
export const UpdateCouponBody = t.Object({
  status: t.Optional(couponStatusSchema),
  appliesToAll: t.Optional(t.Boolean()),
  minPurchaseCents: t.Optional(t.Union([CENTS, t.Null()])),
  maxRedemptions: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 1_000_000 }), t.Null()])),
  validFrom: t.Optional(t.Union([t.String({ maxLength: 40 }), t.Null()])),
  validUntil: t.Optional(t.Union([t.String({ maxLength: 40 }), t.Null()])),
  metadata: t.Optional(t.Union([MetadataSchema, t.Null()])),
  offerIds: t.Optional(t.Array(OFFER_ID)),
})

/** Corpo de `PATCH /catalog/offers/:id`. Todos os campos opcionais. */
export const UpdateOfferBody = t.Object({
  name: t.Optional(NAME),
  priceCents: t.Optional(t.Integer({ minimum: 1, maximum: 2_000_000_000 })),
  compareAtPriceCents: t.Optional(
    t.Union([t.Integer({ minimum: 0, maximum: 2_000_000_000 }), t.Null()]),
  ),
  pricingMode: t.Optional(pricingModeSchema),
  accessMode: t.Optional(accessModeSchema),
  accessDurationValue: t.Optional(
    t.Union([t.Integer({ minimum: 1, maximum: 2_000_000_000 }), t.Null()]),
  ),
  accessDurationUnit: t.Optional(t.Union([accessDurationUnitSchema, t.Null()])),
  billingIntervalMonths: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 24 }), t.Null()])),
  installmentsMax: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 36 }), t.Null()])),
  trialDays: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 365 }), t.Null()])),
  guaranteeDays: t.Optional(t.Union([t.Integer({ minimum: 1, maximum: 365 }), t.Null()])),
  availableFrom: t.Optional(t.Union([t.String({ maxLength: 40 }), t.Null()])),
  availableUntil: t.Optional(t.Union([t.String({ maxLength: 40 }), t.Null()])),
  content: t.Optional(t.Union([OfferContentSchema, t.Null()])),
  metadata: t.Optional(t.Union([MetadataSchema, t.Null()])),
  status: t.Optional(offerStatusSchema),
  items: t.Optional(t.Array(OfferItemSchema)),
})
