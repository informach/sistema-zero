import type {
  FamilyCatalogPreparation,
  FamilyPricingQuote,
  FamilyQuoteCoverage,
} from '@sistemazero/core/family-commerce'
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import type { OfferContent } from '../../../domain/offer/offer.aggregate'
import type { FamilyPriceRevision } from '../../../domain/pricing/family-price-revision'
import type { FulfillmentSpec } from '../../../domain/product/fulfillment'

// Este package compartilha o MESMO Postgres do payments/auth/funnel, mas é dono do
// schema `catalog` (isolamento por `pgSchema`). Todo o DDL gerado fica em `catalog.*`.
export const catalog = pgSchema('catalog')
export const catalogAudienceEnum = catalog.enum('catalog_audience', ['kids', 'adult'])

export const productKindEnum = catalog.enum('product_kind', [
  'ebook',
  'course',
  'template_kit',
  'community',
  'service',
  'bundle',
  'tool',
  'other',
])
export const productStatusEnum = catalog.enum('product_status', ['draft', 'active', 'archived'])
export const offerStatusEnum = catalog.enum('offer_status', [
  'draft',
  'active',
  'paused',
  'archived',
])
export const pricingModeEnum = catalog.enum('pricing_mode', ['one_time', 'subscription'])
export const accessModeEnum = catalog.enum('access_mode', ['lifetime', 'fixed', 'billing_cycle'])
export const accessDurationUnitEnum = catalog.enum('access_duration_unit', ['days', 'months'])
export const couponTypeEnum = catalog.enum('coupon_type', ['percent', 'fixed'])
export const couponStatusEnum = catalog.enum('coupon_status', ['active', 'inactive', 'archived'])

/** Produtos: o entregável / fonte da verdade do conteúdo. SEM preço (vive na oferta). */
export const products = catalog.table(
  'products',
  {
    id: uuid('id').primaryKey(),
    audience: catalogAudienceEnum('audience').notNull(),
    version: integer('version').notNull().default(0),
    sku: text('sku').notNull(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    kind: productKindEnum('kind').notNull().default('other'),
    description: text('description'),
    status: productStatusEnum('status').notNull().default('draft'),
    // false = material entregue só dentro de combo/oferta (nunca vendido sozinho).
    sellable: boolean('sellable').notNull().default(true),
    currency: text('currency').notNull().default('BRL'),
    // O que a área de membros precisa para liberar (estruturado em JSON).
    fulfillment: jsonb('fulfillment').$type<FulfillmentSpec>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    // Oferta principal da PÁGINA DE VENDA do produto (25/11/2026): o funil abre a página com ela
    // e aceita `?oferta=` só de outra oferta do mesmo produto. Sem FK (circular com offers); o
    // serviço confere que a oferta é do produto.
    primaryOfferId: uuid('primary_offer_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('products_sku_uq').on(t.sku),
    uniqueIndex('products_slug_uq').on(t.slug),
    index('products_audience_created_idx').on(t.audience, t.createdAt),
  ],
)

/**
 * Composição de combos (auto-referencial): `product_id` (o combo) inclui
 * `component_product_id`. `is_primary` marca o "principal" (destacado na venda).
 */
export const productComponents = catalog.table(
  'product_components',
  {
    id: uuid('id').primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    // FK auto-referencial para a MESMA tabela (precisa do tipo de retorno explícito).
    componentProductId: uuid('component_product_id')
      .notNull()
      .references((): AnyPgColumn => products.id),
    sortOrder: integer('sort_order').notNull().default(0),
    isPrimary: boolean('is_primary').notNull().default(false),
  },
  (t) => [
    uniqueIndex('product_components_uq').on(t.productId, t.componentProductId),
    index('product_components_product_idx').on(t.productId),
  ],
)

/** Ofertas: a unidade de venda. Carrega o PREÇO. 1 produto → N ofertas. */
export const offers = catalog.table(
  'offers',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    code: text('code').notNull(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    status: offerStatusEnum('status').notNull().default('draft'),
    priceCents: integer('price_cents').notNull(),
    compareAtPriceCents: integer('compare_at_price_cents'),
    currency: text('currency').notNull().default('BRL'),
    pricingMode: pricingModeEnum('pricing_mode').notNull().default('one_time'),
    // As migrations 0005→0007 fazem expand/backfill/contract: as colunas entram
    // anuláveis, ofertas antigas são classificadas e só então o modo vira NOT NULL.
    accessMode: accessModeEnum('access_mode').notNull(),
    accessDurationValue: integer('access_duration_value'),
    accessDurationUnit: accessDurationUnitEnum('access_duration_unit'),
    // Periodicidade da ASSINATURA em meses (mensal=1, anual=12). Null em one_time;
    // oferta subscription ATIVA exige o valor (invariante no agregado). É o
    // `intervalMonths` do plano Efí que o funil manda ao payments.
    billingIntervalMonths: integer('billing_interval_months'),
    installmentsMax: integer('installments_max'),
    trialDays: integer('trial_days'),
    guaranteeDays: integer('guarantee_days'),
    availableFrom: timestamp('available_from', { withTimezone: true }),
    availableUntil: timestamp('available_until', { withTimezone: true }),
    // Núcleo comercial de apresentação (a copy longa fica no funil).
    content: jsonb('content').$type<OfferContent>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('offers_code_uq').on(t.code),
    uniqueIndex('offers_slug_uq').on(t.slug),
    index('offers_product_idx').on(t.productId),
    check(
      'offers_access_pricing_mode_ck',
      sql`(
        (${t.pricingMode} = 'one_time' AND ${t.accessMode} IN ('lifetime', 'fixed'))
        OR (${t.pricingMode} = 'subscription' AND ${t.accessMode} = 'billing_cycle')
      )`,
    ),
    check(
      'offers_access_duration_ck',
      sql`(
        ${t.accessMode} = 'fixed'
        AND (
          (${t.accessDurationValue} IS NULL AND ${t.accessDurationUnit} IS NULL AND ${t.status} <> 'active')
          OR (${t.accessDurationValue} > 0 AND ${t.accessDurationUnit} IS NOT NULL)
        )
      ) OR (
        ${t.accessMode} <> 'fixed'
        AND ${t.accessDurationValue} IS NULL
        AND ${t.accessDurationUnit} IS NULL
      )`,
    ),
  ],
)

/** Produtos adicionais que a OFERTA concede além do principal (variação por oferta). */
export const offerItems = catalog.table(
  'offer_items',
  {
    id: uuid('id').primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    uniqueIndex('offer_items_uq').on(t.offerId, t.productId),
    index('offer_items_offer_idx').on(t.offerId),
  ],
)

/** Cupons: desconto (percentual ou fixo) aplicável ao preço da oferta. */
export const coupons = catalog.table(
  'coupons',
  {
    id: uuid('id').primaryKey(),
    audience: catalogAudienceEnum('audience').notNull(),
    version: integer('version').notNull().default(0),
    code: text('code').notNull(),
    type: couponTypeEnum('type').notNull(),
    percentOff: integer('percent_off'),
    amountOffCents: integer('amount_off_cents'),
    currency: text('currency').notNull().default('BRL'),
    status: couponStatusEnum('status').notNull().default('active'),
    // true = vale para qualquer oferta ativa; false = restrito a `coupon_offers`.
    appliesToAll: boolean('applies_to_all').notNull().default(false),
    minPurchaseCents: integer('min_purchase_cents'),
    maxRedemptions: integer('max_redemptions'),
    timesRedeemed: integer('times_redeemed').notNull().default(0),
    validFrom: timestamp('valid_from', { withTimezone: true }),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('coupons_code_uq').on(t.code),
    index('coupons_audience_created_idx').on(t.audience, t.createdAt),
  ],
)

/** Escopo do cupom: ofertas específicas (quando não `applies_to_all`). */
export const couponOffers = catalog.table(
  'coupon_offers',
  {
    id: uuid('id').primaryKey(),
    couponId: uuid('coupon_id')
      .notNull()
      .references(() => coupons.id, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
  },
  (t) => [
    uniqueIndex('coupon_offers_uq').on(t.couponId, t.offerId),
    index('coupon_offers_coupon_idx').on(t.couponId),
  ],
)

export const couponRedemptions = catalog.table(
  'coupon_redemptions',
  {
    id: uuid('id').primaryKey(),
    couponId: uuid('coupon_id')
      .notNull()
      .references(() => coupons.id, { onDelete: 'cascade' }),
    idempotencyKey: text('idempotency_key').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('coupon_redemptions_uq').on(t.couponId, t.idempotencyKey),
    index('coupon_redemptions_coupon_idx').on(t.couponId),
  ],
)

export const familyPriceRevisions = catalog.table(
  'family_price_revisions',
  {
    id: uuid('id').primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    revision: integer('revision').notNull(),
    requestHash: text('request_hash').notNull(),
    document: jsonb('document').$type<FamilyPriceRevision>().notNull(),
    state: text('state').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('family_price_revision_offer_uq').on(t.offerId, t.revision),
    unique('family_price_revision_id_offer_uq').on(t.id, t.offerId),
    check('family_price_revision_version_ck', sql`${t.revision} > 0`),
    check('family_price_revision_state_ck', sql`${t.state} in ('draft', 'published', 'withdrawn')`),
  ],
)

export const familyPriceHeads = catalog.table(
  'family_price_heads',
  {
    offerId: uuid('offer_id')
      .primaryKey()
      .references(() => offers.id),
    revisionId: uuid('revision_id').notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.revisionId, t.offerId],
      foreignColumns: [familyPriceRevisions.id, familyPriceRevisions.offerId],
      name: 'family_price_head_revision_offer_fk',
    }),
  ],
)

export const familyPricePublications = catalog.table(
  'family_price_publications',
  {
    operationId: uuid('operation_id').primaryKey(),
    revisionId: uuid('revision_id')
      .notNull()
      .references(() => familyPriceRevisions.id),
    kind: text('kind').notNull(),
    actorUserId: uuid('actor_user_id').notNull(),
    requestHash: text('request_hash').notNull(),
    details: jsonb('details').$type<Record<string, unknown>>().notNull(),
    happenedAt: timestamp('happened_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('family_price_publication_kind_ck', sql`${t.kind} in ('publish', 'withdraw')`),
    index('family_price_publication_revision_idx').on(t.revisionId, t.happenedAt),
  ],
)

export const familyPricingQuotes = catalog.table(
  'family_pricing_quotes',
  {
    id: uuid('id').primaryKey(),
    checkoutContextId: uuid('checkout_context_id').notNull(),
    requestHash: text('request_hash').notNull(),
    document: jsonb('document').$type<FamilyPricingQuote>().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    claimedOrderId: uuid('claimed_order_id'),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    /** Cobertura medida pelo checkout no momento da reserva (prova da reconferência). */
    claimCoverage: jsonb('claim_coverage').$type<FamilyQuoteCoverage>(),
  },
  (t) => [
    check(
      'family_pricing_quote_claim_ck',
      sql`(${t.claimedOrderId} is null and ${t.claimedAt} is null) or (${t.claimedOrderId} is not null and ${t.claimedAt} is not null)`,
    ),
    index('family_pricing_quote_context_idx').on(t.checkoutContextId),
    index('family_pricing_quote_expiry_idx').on(t.expiresAt),
    uniqueIndex('family_pricing_quote_order_uq')
      .on(t.claimedOrderId)
      .where(sql`${t.claimedOrderId} is not null`),
  ],
)

/** Recibo auditável da preparação: sobrevive a retries sem reeditar produtos/ofertas. */
export const familyCatalogPreparations = catalog.table('family_catalog_preparations', {
  operationId: uuid('operation_id').primaryKey(),
  actorUserId: uuid('actor_user_id').notNull(),
  requestHash: text('request_hash').notNull(),
  sourceSha256: text('source_sha256').notNull(),
  document: jsonb('document').$type<FamilyCatalogPreparation>().notNull(),
  preparedAt: timestamp('prepared_at', { withTimezone: true }).notNull(),
})

/**
 * Aceite auditável que autoriza publicar uma revisão: preço (produto/financeiro) e qualificação
 * da entrega. Escopo `homologation` publica na staging; `sale` é exigido na ativação (P1-21).
 * Revogar não desfaz publicação já feita; para parar a venda, retire a revisão.
 */
export const familyPriceApprovals = catalog.table(
  'family_price_approvals',
  {
    id: uuid('id').primaryKey(),
    kind: text('kind').notNull(),
    scope: text('scope').notNull(),
    sourceSha256: text('source_sha256').notNull(),
    // Registros anteriores a esta coluna ficam com lista vazia e não autorizam nenhuma revisão.
    revisionIds: jsonb('revision_ids').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    offerIds: jsonb('offer_ids').$type<string[]>().notNull(),
    documentUrl: text('document_url').notNull(),
    documentSha256: text('document_sha256').notNull(),
    actorUserId: uuid('actor_user_id').notNull(),
    requestHash: text('request_hash').notNull(),
    state: text('state').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: uuid('revoked_by'),
    revokeReason: text('revoke_reason'),
  },
  (t) => [
    check('family_price_approval_kind_ck', sql`${t.kind} in ('pricing', 'delivery_qualification')`),
    check('family_price_approval_scope_ck', sql`${t.scope} in ('homologation', 'sale')`),
    check('family_price_approval_state_ck', sql`${t.state} in ('active', 'revoked')`),
    check(
      'family_price_approval_revocation_ck',
      sql`(${t.state} = 'active' and ${t.revokedAt} is null and ${t.revokedBy} is null and ${t.revokeReason} is null) or (${t.state} = 'revoked' and ${t.revokedAt} is not null and ${t.revokedBy} is not null and ${t.revokeReason} is not null)`,
    ),
    index('family_price_approval_source_idx').on(t.sourceSha256, t.state),
  ],
)

export const schema = {
  familyCatalogPreparations,
  familyPriceApprovals,
  familyPriceRevisions,
  familyPriceHeads,
  familyPricePublications,
  familyPricingQuotes,
  products,
  productComponents,
  offers,
  offerItems,
  coupons,
  couponOffers,
  couponRedemptions,
}
