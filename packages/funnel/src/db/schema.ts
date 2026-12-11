import type { CommerceContact, CommerceOrigin } from '@sistemazero/core/commerce'
import {
  type ComponentFulfillmentReceipt,
  type EarlyExitAcceptanceRecord,
  FAMILY_EARLY_EXIT_STATES,
  FAMILY_ORDER_STATES,
  type FamilyEarlyExitLine,
  type FamilyEarlyExitState,
  type FamilyOrderState,
  type FamilyRiderReviewEndRequest,
  type FamilyRiderReviewRetryRequest,
  FULFILLMENT_OPERATION_STATES,
  type FulfillmentOperationState,
  RECURRING_RIDER_STATES,
  type RecurringRiderState,
} from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_SUBSCRIPTION_RULES,
  type PurchasedOfferSnapshotV2,
} from '@sistemazero/core/family-commerce'
import {
  OLD_PLAN_CANCEL_STATES,
  PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS,
  PLAN_CHANGE_OPEN_STATUSES,
  PLAN_CHANGE_STATUSES,
  PLAN_TARGET_REASONS,
} from '@sistemazero/core/family-plan'
import { FAMILY_PLAN_PRODUCT_SKUS } from '@sistemazero/core/family-tier'
import { type SQL, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type { AnalyticsEnvironment, QuizDefinition } from '../analytics/types'
import type { AddressFormInput } from '../lib/checkout-schema'
import type { LeadAttributionV1 } from '../lib/lead-attribution'
import type { LeadOriginV1 } from '../lib/lead-origin'
import type { QuizAnswers } from '../lib/quiz-types'
import type { CheckoutPlan } from '../server/checkout-plan'
import {
  WORKSHOP_CANCELLATION_STATES,
  WORKSHOP_WITHDRAWAL_STATES,
  type WorkshopCancellationState,
  type WorkshopWithdrawalLine,
  type WorkshopWithdrawalState,
} from '../server/family-order/workshop-withdrawal-types'
import type { MemberCheckoutPresentation, PreparedMemberCharge } from './member-commerce-types'

export interface MemberCheckoutContext {
  accountId: string
  audience: 'kids' | 'adult'
  origin: CommerceOrigin
  termsVersion: string
}

// Este package compartilha o MESMO Postgres do payments, mas é dono do schema
// `funil` (isolamento por `pgSchema`). O DDL gerado fica todo em `funil.*`.
export const funil = pgSchema('funil')

/**
 * Lead do funil. Criado já na entrada da landing e enriquecido a cada resposta do
 * quiz (salvamento parcial). Valores monetários em CENTAVOS (igual `amountInCents`
 * do payments).
 */
export const leads = funil.table(
  'leads',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    // Contato (preenchido no pré-checkout; CPF nos dados pessoais do checkout).
    nome: text('nome'),
    email: text('email'),
    telefone: text('telefone'),
    document: text('document'), // CPF sem máscara (devedor do Pix / titular do cartão)

    // Respostas do quiz em JSON (chave snake_case → valor): GENÉRICO p/ cada funil ter
    // o seu próprio quiz (perguntas diferentes). A validação por chave e o cálculo de
    // derivados (ex.: custo_mensal) + o perfil vivem no módulo do funil (src/funnels).
    quizAnswers: jsonb('quiz_answers').$type<QuizAnswers>(),
    // Hash da definição realmente apresentada. Não reinterpreta perguntas antigas.
    quizDefinitionId: text('quiz_definition_id'),
    // Perfil/diagnóstico vencedor (string por funil), calculado ao concluir o quiz.
    // Mantido como coluna: a aba Perfis do /admin agrega por ele.
    perfilResultado: text('perfil_resultado'),

    // Funil de origem do lead (`${audience}/${produto}`, ex.: `pro/comunidade-dos-criadores`),
    // gravado na CRIAÇÃO. Resolve a oferta/conteúdo certos quando há mais de um produto;
    // nullable → leads legados (pré-multifunil) caem no funil default (ver src/funnels).
    funnel: text('funnel'),
    memberContext: jsonb('member_context').$type<MemberCheckoutContext>(),

    // First-touch versionado. Só aceita identificadores técnicos curtos e nunca
    // é sobrescrito depois de preenchido (QR/evento continuam atribuíveis).
    attribution: jsonb('attribution').$type<LeadAttributionV1>(),
    // De onde veio ESTA compra (link de indicação ou botão da plataforma), trocada a cada link:
    // vai ao metadata do pagamento (`origemCodigo`/`origemLugar`) e o referrals grava a origem.
    origin: jsonb('origin').$type<LeadOriginV1>(),

    // Progresso / pagamento.
    lastStep: text('last_step').notNull().default('entrou_landing'),
    paymentId: uuid('payment_id'),
    // A cobrança inicial confirmada pode ser mais antiga que a última tentativa.
    paidPaymentId: uuid('paid_payment_id'),
    // Cupom aplicado no checkout (catálogo). Persistido p/ registrar o uso (redeem)
    // na confirmação do pagamento (pix/boleto confirmam fora da tela).
    couponCode: text('coupon_code'),
    // Oferta efetivamente comprada (slug do catálogo), gravada no checkout. A
    // concessão de acesso usa ela (com fallback no env) em vez de assumir oferta
    // única → fundação p/ vender mais de um produto (ex.: upsell de assinatura).
    offerRef: text('offer_ref'),
    paidAt: timestamp('paid_at', { withTimezone: true }),

    // ASSINATURA de cartão (recorrência gerida pela Efí via payments): id + intervalo
    // (mensal=1, anual=12) gravados na criação. O webhook de um CICLO de renovação
    // resolve o lead por aqui (o pagamento do ciclo nasce no payments, não no funil)
    // e o grant estende a matrícula no members.
    subscriptionId: text('subscription_id'),
    subscriptionIntervalMonths: integer('subscription_interval_months'),

    // Comprador registrado no IdP (@sistemazero/auth) após o pagamento confirmado.
    // Desacoplado de `paidAt` → registro é retryável (elegível: paidAt set & registered null).
    // `ensure-buyer` SEMPRE devolve um `buyer_user_id` (novo OU recorrente).
    buyerUserId: text('buyer_user_id'),
    // True só p/ comprador NOVO (recém-criado no IdP) → recebe o e-mail de boas-vindas
    // com o magic-link de 1º acesso. Recorrente (false) já tem credenciais.
    buyerIsNew: boolean('buyer_is_new'),
    buyerRegisteredAt: timestamp('buyer_registered_at', { withTimezone: true }),
    // One-shot ATÔMICO do welcome (claim via UPDATE … WHERE IS NULL): o welcome
    // NÃO pode rodar 2× — o auth CONSOME os tokens pendentes ao emitir um novo
    // (1 vivo/usuário) e o messaging deduplica o reenvio; uma 2ª execução
    // (webhook × polling) invalidaria o token do e-mail JÁ entregue (link morto).
    welcomeSentAt: timestamp('welcome_sent_at', { withTimezone: true }),
    // Concessão na área de membros CONCLUÍDA (one-shot): poll repetido após pago
    // não re-chama o members (a concessão lá é idempotente, mas cada re-chamada
    // era um S2S real por poll).
    membersGrantedAt: timestamp('members_granted_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('leads_email_idx').on(t.email),
    // Segmentação por funil (filtro do /admin por produto/público).
    index('leads_funnel_idx').on(t.funnel),
    // Aba PERFIS do /admin agrega `count(*) group by perfil_resultado`.
    index('leads_perfil_idx').on(t.perfilResultado),
    index('leads_created_idx').on(t.createdAt),
    // Webhook `payment.paid` resolve o lead pela cobrança (findLeadByPayment).
    index('leads_payment_idx').on(t.paymentId),
    // Ciclo de RENOVAÇÃO resolve o lead pela assinatura (findLeadBySubscription).
    index('leads_subscription_idx').on(t.subscriptionId),
  ],
)

/**
 * HISTÓRICO de cobranças por lead (payment_id → lead_id). O `leads.payment_id`
 * guarda só a cobrança MAIS RECENTE (sobrescrito a cada checkout); sem este
 * histórico, o webhook de uma cobrança antiga ainda pagável (boleto vale 3 dias,
 * Pix re-gerado após corrigir dados) não encontraria o lead e a compra se
 * perderia em silêncio. Alimentado pelo `setPayment`; consultado como fallback
 * pelo `findLeadByPayment`.
 */
export const leadPayments = funil.table(
  'lead_payments',
  {
    paymentId: uuid('payment_id').primaryKey(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    // Oferta e comprador congelados no momento em que a cobrança foi criada. O lead
    // segue mutável enquanto o visitante navega/re-tenta, mas a entrega pós-pagamento
    // precisa usar os dados da cobrança que DE FATO foi paga.
    offerRef: text('offer_ref'),
    customerName: text('customer_name'),
    customerEmail: text('customer_email'),
    customerPhone: text('customer_phone'),
    customerDocument: text('customer_document'),
    // Cupom aplicado NESTA cobrança (null = sem cupom). O redeem da confirmação lê
    // daqui (cobrança efetivamente paga) — `leads.coupon_code` é só o contexto do
    // ÚLTIMO checkout e ficava obsoleto (re-cotação sem cupom redimia cupom não
    // aplicado; boleto antigo com cupom pago depois não redimia o certo).
    couponCode: text('coupon_code'),
    // Meses de ACESSO desta cobrança quando é uma compra por período (anual à vista
    // via Pix/boleto = 12). Null = vitalícia (padrão) ou ciclo de assinatura. O
    // grant lê daqui p/ conceder com validade em vez de para sempre.
    accessPeriodMonths: integer('access_period_months'),
    // Contrato comercial imutável aceito nesta cobrança (versão, preço, cupom,
    // garantia e política de acesso). Null apenas em cobranças legadas/ciclos.
    offerSnapshot: jsonb('offer_snapshot'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('lead_payments_lead_idx').on(t.leadId)],
)

/** Eventos do funil (analytics). Um lead gera N eventos ao longo do percurso. */
export const funnelEvents = funil.table(
  'funnel_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    eventName: text('event_name').notNull(),
    step: text('step'),
    // Contexto opcional do evento (ex.: { perfil_resultado } no viu_pagina_vendas).
    metadata: jsonb('metadata'),
    // Idempotência de marcos server-side/cross-service. Null mantém os eventos
    // navegacionais repetíveis; valores não-nulos são únicos por jornada.
    eventKey: text('event_key').unique(),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('funnel_events_lead_idx').on(t.leadId),
    // Composto (substitui o índice só de event_name, prefixo redundante): o
    // dashboard agrega `count(distinct lead_id) group by event_name` sobre uma
    // tabela que NUNCA é podada — com o composto vira index-only scan.
    index('funnel_events_name_lead_idx').on(t.eventName, t.leadId),
  ],
)

/** Dedupe dos webhooks recebidos (at-least-once → idempotência por delivery id). */
export const processedWebhooks = funil.table('processed_webhooks', {
  deliveryId: text('delivery_id').primaryKey(),
  paymentId: uuid('payment_id'),
  processedAt: timestamp('processed_at', { withTimezone: true }).notNull().defaultNow(),
})

export const analyticsQuizDefinitions = funil.table(
  'analytics_quiz_definitions',
  {
    id: text('id').primaryKey(),
    funnel: text('funnel').notNull(),
    definition: jsonb('definition').$type<QuizDefinition>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('analytics_quiz_funnel_idx').on(t.funnel, t.createdAt)],
)

export const analyticsVisitors = funil.table(
  'analytics_visitors',
  {
    id: uuid('id').primaryKey(),
    firstAttribution: jsonb('first_attribution').$type<LeadAttributionV1>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('analytics_visitor_retention_idx').on(t.lastSeenAt)],
)

export const analyticsSessions = funil.table(
  'analytics_sessions',
  {
    id: uuid('id').primaryKey(),
    visitorId: uuid('visitor_id')
      .notNull()
      .references(() => analyticsVisitors.id, { onDelete: 'cascade' }),
    environment: text('environment').$type<AnalyticsEnvironment>().notNull(),
    entryPath: text('entry_path').notNull(),
    attribution: jsonb('attribution').$type<LeadAttributionV1>(),
    device: text('device').notNull(),
    referrerHost: text('referrer_host'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('analytics_session_visitor_idx').on(t.visitorId, t.lastSeenAt),
    index('analytics_session_period_idx').on(t.environment, t.startedAt),
  ],
)

export const analyticsEvents = funil.table(
  'analytics_events',
  {
    id: uuid('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => analyticsSessions.id, { onDelete: 'cascade' }),
    pageViewId: uuid('page_view_id').notNull(),
    page: text('page').notNull(),
    funnel: text('funnel'),
    revision: text('revision').notNull(),
    name: text('name').notNull(),
    elementId: text('element_id'),
    label: text('label'),
    sectionId: text('section_id'),
    destination: text('destination'),
    quizDefinitionId: text('quiz_definition_id'),
    questionId: text('question_id'),
    quizAttemptId: uuid('quiz_attempt_id').references(() => leads.id, { onDelete: 'set null' }),
    position: integer('position'),
    progress: integer('progress'),
    errorCode: text('error_code'),
    viewport: integer('viewport'),
    x: integer('x'),
    y: integer('y'),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('analytics_events_session_idx').on(t.sessionId, t.occurredAt),
    index('analytics_events_page_idx').on(t.page, t.revision, t.name),
    index('analytics_events_quiz_idx').on(t.quizDefinitionId, t.questionId),
    index('analytics_events_received_idx').on(t.receivedAt),
  ],
)

// Um lead tem uma sessão de origem analítica. Retornos não multiplicam a compra.
export const analyticsLeadLinks = funil.table(
  'analytics_lead_links',
  {
    leadId: uuid('lead_id')
      .primaryKey()
      .references(() => leads.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => analyticsSessions.id, { onDelete: 'cascade' }),
    linkedAt: timestamp('linked_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('analytics_lead_links_session_idx').on(t.sessionId)],
)

export const analyticsSnapshots = funil.table(
  'analytics_snapshots',
  {
    id: text('id').primaryKey(),
    page: text('page').notNull(),
    revision: text('revision').notNull(),
    viewport: integer('viewport').notNull(),
    height: integer('height').notNull(),
    image: text('image').notNull(),
    elements: jsonb('elements')
      .$type<Record<string, { x: number; y: number; width: number; height: number }>>()
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('analytics_snapshot_page_idx').on(t.page, t.revision, t.viewport)],
)

export const memberCustomers = funil.table('member_customers', {
  accountId: uuid('account_id').primaryKey(),
  contact: jsonb('contact').$type<CommerceContact>().notNull(),
  birth: text('birth'),
  address: jsonb('address').$type<AddressFormInput>(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const memberCheckouts = funil.table(
  'member_checkouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id').notNull(),
    offerId: uuid('offer_id').notNull(),
    offerRef: text('offer_ref').notNull(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id),
    origin: jsonb('origin').$type<CommerceOrigin>().notNull(),
    originKeys: text('origin_keys').array().notNull().default([]),
    presentation: jsonb('presentation').$type<MemberCheckoutPresentation>().notNull(),
    pendingRequest: jsonb('pending_request').$type<PreparedMemberCharge>(),
    dispatchPlan: jsonb('dispatch_plan').$type<CheckoutPlan>(),
    attemptPhase: text('attempt_phase')
      .$type<'ready' | 'dispatched' | 'rejected' | 'recorded'>()
      .notNull()
      .default('ready'),
    cardAttemptId: uuid('card_attempt_id').notNull().defaultRandom(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('member_checkout_account_offer_uq').on(t.accountId, t.offerId)],
)

/** Uma intenção financeira de cada produto por conta, inclusive durante respostas incertas. */
export const memberProductClaims = funil.table(
  'member_product_claims',
  {
    accountId: uuid('account_id').notNull(),
    productId: uuid('product_id').notNull(),
    checkoutId: uuid('checkout_id').notNull(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.productId] })],
)

/** `'a', 'b'` para um CHECK `in (...)` a partir de uma lista fixa do core (sem entrada do usuário). */
function sqlList(values: readonly string[]): SQL {
  return sql.raw(values.map((value) => `'${value.replace(/'/g, "''")}'`).join(', '))
}

/**
 * A troca de plano da família (29/11/2026, Famílias e Escolas, lote 15; contrato
 * `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 4 e 8.3). Uma linha por pedido:
 * a troca na hora (`mode = 'now'`, a nova cobrada primeiro e a antiga cancelada depois) ou o pedido
 * guardado (`mode = 'scheduled'`, a antiga deixa de renovar na hora e a compra nova abre no
 * `available_on`). No máximo UM pedido aberto por conta (o índice único parcial). O vocabulário é
 * texto com CHECK, das listas do `@sistemazero/core/family-plan`: valor novo exige migration aqui.
 */
export const planChanges = funil.table(
  'plan_changes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id').notNull(),
    status: text('status').$type<(typeof PLAN_CHANGE_STATUSES)[number]>().notNull(),
    mode: text('mode').$type<'now' | 'scheduled'>().notNull(),
    reason: text('reason').$type<(typeof PLAN_TARGET_REASONS)[number]>().notNull(),
    fromSku: text('from_sku').$type<(typeof FAMILY_PLAN_PRODUCT_SKUS)[number]>().notNull(),
    toSku: text('to_sku').$type<(typeof FAMILY_PLAN_PRODUCT_SKUS)[number]>().notNull(),
    fromOfferSlug: varchar('from_offer_slug', { length: 140 }).notNull(),
    toOfferSlug: varchar('to_offer_slug', { length: 140 }).notNull(),
    toOfferId: uuid('to_offer_id').notNull(),
    fromKind: text('from_kind').$type<'subscription' | 'one-time'>().notNull(),
    fromSubscriptionId: uuid('from_subscription_id'),
    /** O lead da compra do plano atual (`findLeadBySubscription`); nulo no plano avulso. */
    fromLeadId: uuid('from_lead_id'),
    /** A cobrança paga do ciclo em curso, usada no crédito (a troca na hora). */
    fromPaidPaymentId: uuid('from_paid_payment_id'),
    fromPaidUntil: timestamp('from_paid_until', { withTimezone: true }).notNull(),
    toPriceCents: integer('to_price_cents').notNull(),
    creditCents: integer('credit_cents').notNull().default(0),
    firstChargeCents: integer('first_charge_cents'),
    /** O dia (São Paulo) em que o pedido guardado fica pronto. */
    availableOn: date('available_on', { mode: 'string' }),
    oldCancel: text('old_cancel')
      .$type<(typeof OLD_PLAN_CANCEL_STATES)[number]>()
      .notNull()
      .default('not-needed'),
    cancelAttempts: integer('cancel_attempts').notNull().default(0),
    /** O lead da compra do plano novo (o mini checkout), achado no `afterGrant`. */
    newLeadId: uuid('new_lead_id'),
    contactName: varchar('contact_name', { length: 200 }).notNull(),
    contactEmail: varchar('contact_email', { length: 254 }).notNull(),
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    remindedAt: timestamp('reminded_at', { withTimezone: true }),
    /** A reivindicação do ciclo (`FOR UPDATE SKIP LOCKED`) e a espera até a próxima tentativa. */
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('plan_changes_open_uq')
      .on(t.accountId)
      .where(sql`${t.status} in (${sqlList(PLAN_CHANGE_OPEN_STATUSES)})`),
    index('plan_changes_cycle_idx').on(t.status, t.availableOn),
    index('plan_changes_new_lead_idx').on(t.newLeadId),
    check('plan_changes_status_check', sql`${t.status} in (${sqlList(PLAN_CHANGE_STATUSES)})`),
    check('plan_changes_mode_check', sql`${t.mode} in ('now', 'scheduled')`),
    check('plan_changes_reason_check', sql`${t.reason} in (${sqlList(PLAN_TARGET_REASONS)})`),
    check(
      'plan_changes_from_sku_check',
      sql`${t.fromSku} in (${sqlList(FAMILY_PLAN_PRODUCT_SKUS)})`,
    ),
    check('plan_changes_to_sku_check', sql`${t.toSku} in (${sqlList(FAMILY_PLAN_PRODUCT_SKUS)})`),
    check('plan_changes_from_kind_check', sql`${t.fromKind} in ('subscription', 'one-time')`),
    check(
      'plan_changes_old_cancel_check',
      sql`${t.oldCancel} in (${sqlList(OLD_PLAN_CANCEL_STATES)})`,
    ),
    check('plan_changes_credit_check', sql`${t.creditCents} >= 0`),
    check('plan_changes_to_price_check', sql`${t.toPriceCents} > 0`),
    check(
      'plan_changes_first_charge_check',
      sql`((${t.mode} = 'now') = (${t.firstChargeCents} is not null)) and (${t.creditCents} = 0 or (${t.mode} = 'now' and ${t.firstChargeCents} >= ${sql.raw(String(PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS))} and ${t.firstChargeCents} < ${t.toPriceCents}))`,
    ),
    check(
      'plan_changes_available_on_check',
      sql`(${t.mode} = 'scheduled') = (${t.availableOn} is not null)`,
    ),
  ],
)

/**
 * P1-05: pedido familiar com componentes independentes. O snapshot V2 é gravado uma vez
 * (append-only, sem caminho de atualização no repositório) e é a única fonte do que foi vendido.
 */
/**
 * Autorização do titular de um curso avulso para o outro adulto da família usar o crédito dele
 * (proposta Família: "Se quem contrata for o outro adulto, o titular autoriza o uso do
 * benefício"). Uma viva por família e curso; revogar marca `revoked_at` (o histórico fica). Só
 * vale enquanto os dois forem adultos atuais da família no pedido (conferido no Auth ali).
 */
export const courseCreditAuthorizations = funil.table(
  'course_credit_authorizations',
  {
    id: uuid('id').primaryKey(),
    familyId: uuid('family_id').notNull(),
    sourcePaymentId: uuid('source_payment_id').notNull(),
    ownerAccountId: uuid('owner_account_id').notNull(),
    granteeAccountId: uuid('grantee_account_id').notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('course_credit_authorizations_live_uq')
      .on(t.familyId, t.sourcePaymentId)
      .where(sql`${t.revokedAt} is null`),
    index('course_credit_authorizations_owner_idx').on(t.ownerAccountId),
    check(
      'course_credit_authorizations_accounts_check',
      sql`${t.ownerAccountId} <> ${t.granteeAccountId}`,
    ),
    check(
      'course_credit_authorizations_revoked_check',
      sql`${t.revokedAt} is null or ${t.revokedAt} >= ${t.grantedAt}`,
    ),
  ],
)

export const familyOrders = funil.table(
  'family_orders',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    familyId: uuid('family_id').notNull(),
    idempotencyKey: uuid('idempotency_key').notNull(),
    requestHash: text('request_hash').notNull(),
    state: text('state').$type<FamilyOrderState>().notNull(),
    snapshot: jsonb('snapshot').$type<PurchasedOfferSnapshotV2>().notNull(),
    snapshotSha256: text('snapshot_sha256').notNull(),
    snapshotInvalidAt: timestamp('snapshot_invalid_at', { withTimezone: true }),
    quoteId: uuid('quote_id').notNull(),
    saleTotalCents: integer('sale_total_cents').notNull(),
    appliedCreditCents: integer('applied_credit_cents').notNull(),
    newMoneyCents: integer('new_money_cents').notNull(),
    /** Id da reserva do crédito do curso no Payments (nome da coluna é do crédito anterior). */
    creditApplicationId: uuid('credit_application_id'),
    creditState: text('credit_state')
      .$type<'none' | 'pending' | 'reserved' | 'applied' | 'released'>()
      .notNull(),
    /** Pagamento do curso avulso que financia o crédito (proposta Família). */
    creditSourcePaymentId: uuid('credit_source_payment_id'),
    reviewReason: text('review_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('family_orders_idempotency_uq').on(t.accountId, t.idempotencyKey),
    index('family_orders_family_idx').on(t.familyId, t.state),
    index('family_orders_renewal_page_idx').on(t.familyId, t.createdAt, t.id),
    index('family_orders_purchaser_page_idx').on(t.accountId, t.createdAt, t.id),
    index('family_orders_state_idx').on(t.state, t.updatedAt),
    index('family_orders_attention_page_idx').on(t.createdAt, t.id),
    check('family_orders_state_check', sql`${t.state} in (${sqlList(FAMILY_ORDER_STATES)})`),
    check(
      'family_orders_credit_state_check',
      sql`${t.creditState} in ('none', 'pending', 'reserved', 'applied', 'released')`,
    ),
    check(
      'family_orders_money_check',
      sql`${t.saleTotalCents} >= 0 and ${t.appliedCreditCents} >= 0 and ${t.newMoneyCents} >= 0 and ${t.appliedCreditCents} + ${t.newMoneyCents} = ${t.saleTotalCents}`,
    ),
    check(
      'family_orders_credit_check',
      sql`(${t.appliedCreditCents} = 0) = (${t.creditState} = 'none')`,
    ),
    // Pedidos anteriores ao crédito do curso têm crédito sem origem; o código os segura em revisão.
    check(
      'family_orders_credit_source_check',
      sql`${t.creditSourcePaymentId} is null or ${t.appliedCreditCents} > 0`,
    ),
  ],
)

/** Cada componente com oferta, termos, vigência e estados próprios (`purchased_components`). */
export const purchasedComponents = funil.table(
  'purchased_components',
  {
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    position: integer('position').notNull(),
    fundingKind: text('funding_kind').$type<'recurring' | 'one_time'>().notNull(),
    netCents: integer('net_cents').notNull(),
    creditCents: integer('credit_cents').notNull(),
    offerId: uuid('offer_id').notNull(),
    offerRevision: integer('offer_revision').notNull(),
    termsVersion: text('terms_version').notNull(),
    termsSha256: text('terms_sha256').notNull(),
    fundingState: text('funding_state').$type<'pending' | 'funded'>().notNull(),
    fundedAt: timestamp('funded_at', { withTimezone: true }),
    deliveryState: text('delivery_state').$type<FulfillmentOperationState>().notNull(),
    /** Retido para conferência humana: nenhuma operação nova é criada para este componente. */
    reviewReason: text('review_reason'),
  },
  (t) => [
    primaryKey({ columns: [t.orderId, t.componentId], name: 'purchased_components_pk' }),
    check('purchased_components_kind_check', sql`${t.fundingKind} in ('recurring', 'one_time')`),
    check(
      'purchased_components_money_check',
      sql`${t.netCents} >= 0 and ${t.creditCents} >= 0 and ${t.creditCents} <= ${t.netCents}`,
    ),
    check(
      'purchased_components_funding_check',
      sql`(${t.fundingState} = 'funded') = (${t.fundedAt} is not null)`,
    ),
    check(
      'purchased_components_delivery_check',
      sql`${t.deliveryState} in (${sqlList(FULFILLMENT_OPERATION_STATES)})`,
    ),
  ],
)

/** Aceite dos termos de cada componente (registro próprio, nunca o aceite do pedido inteiro). */
export const componentAcceptances = funil.table(
  'component_acceptances',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    accountId: uuid('account_id').notNull(),
    termsVersion: text('terms_version').notNull(),
    termsSha256: text('terms_sha256').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('component_acceptances_component_uq').on(t.orderId, t.componentId)],
)

/** Cobrança por grupo de financiamento: uma assinatura por acordo, uma cobrança dos avulsos. */
export const orderCharges = funil.table(
  'order_charges',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    kind: text('kind').$type<'subscription' | 'one_time'>().notNull(),
    agreementRef: uuid('agreement_ref'),
    componentIds: jsonb('component_ids').$type<string[]>().notNull(),
    amountCents: integer('amount_cents').notNull(),
    /**
     * Assinatura com o crédito do curso (proposta Família, mensal): a primeira cobrança, reduzida
     * pelo crédito; `amount_cents` segue o preço de cada ciclo. Nulo = primeira cobrança cheia.
     */
    firstChargeCents: integer('first_charge_cents'),
    idempotencyKey: text('idempotency_key').notNull(),
    paymentId: uuid('payment_id'),
    subscriptionId: uuid('subscription_id'),
    state: text('state').$type<'pending' | 'dispatched' | 'paid' | 'failed'>().notNull(),
    /** Primeira chamada ao Payments. `pending` com valor = resposta perdida, nunca "não cobrada". */
    attemptedAt: timestamp('attempted_at', { withTimezone: true }),
    initialOutcome: text('initial_outcome').$type<'open' | 'refused' | 'closed'>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('order_charges_idempotency_uq').on(t.idempotencyKey),
    uniqueIndex('order_charges_payment_uq').on(t.paymentId).where(sql`${t.paymentId} is not null`),
    index('order_charges_subscription_idx').on(t.subscriptionId),
    index('order_charges_order_idx').on(t.orderId),
    index('order_charges_lookup_due_idx')
      .on(t.updatedAt, t.id)
      .where(
        sql`${t.kind} = 'one_time' and ${t.state} in ('pending', 'dispatched', 'failed') and ${t.attemptedAt} is not null`,
      ),
    check('order_charges_kind_check', sql`${t.kind} in ('subscription', 'one_time')`),
    check(
      'order_charges_initial_outcome_check',
      sql`${t.initialOutcome} is null or ${t.initialOutcome} in ('open', 'refused', 'closed')`,
    ),
    check(
      'order_charges_state_check',
      sql`${t.state} in ('pending', 'dispatched', 'paid', 'failed')`,
    ),
    check('order_charges_amount_check', sql`${t.amountCents} > 0`),
    check(
      'order_charges_first_charge_check',
      sql`${t.firstChargeCents} is null or (${t.kind} = 'subscription' and ${t.firstChargeCents} >= 300 and ${t.firstChargeCents} < ${t.amountCents})`,
    ),
    check(
      'order_charges_agreement_check',
      sql`(${t.kind} = 'subscription') = (${t.agreementRef} is not null)`,
    ),
  ],
)

/** `FundingAllocation`: quanto cada fonte (pagamento ou crédito) financia de cada componente. */
export const orderFundings = funil.table(
  'order_fundings',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    sourceKind: text('source_kind').$type<'payment' | 'credit'>().notNull(),
    chargeId: uuid('charge_id'),
    paymentId: uuid('payment_id'),
    creditApplicationId: uuid('credit_application_id'),
    amountCents: integer('amount_cents').notNull(),
    state: text('state').$type<'pending' | 'confirmed' | 'failed'>().notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('order_fundings_charge_uq')
      .on(t.orderId, t.componentId, t.chargeId)
      .where(sql`${t.sourceKind} = 'payment'`),
    uniqueIndex('order_fundings_credit_uq')
      .on(t.orderId, t.componentId)
      .where(sql`${t.sourceKind} = 'credit'`),
    index('order_fundings_order_idx').on(t.orderId),
    check('order_fundings_kind_check', sql`${t.sourceKind} in ('payment', 'credit')`),
    check(
      'order_fundings_source_check',
      sql`(${t.sourceKind} = 'payment' and ${t.chargeId} is not null) or (${t.sourceKind} = 'credit' and ${t.chargeId} is null and (${t.state} <> 'confirmed' or ${t.creditApplicationId} is not null))`,
    ),
    check('order_fundings_state_check', sql`${t.state} in ('pending', 'confirmed', 'failed')`),
    check(
      'order_fundings_confirmed_check',
      sql`(${t.state} = 'confirmed') = (${t.confirmedAt} is not null)`,
    ),
    check('order_fundings_amount_check', sql`${t.amountCents} > 0`),
  ],
)

/**
 * Cobrança paga de uma assinatura do pedido, uma linha por pagamento (reentrega não duplica).
 * `awaiting_period` = dinheiro confirmado, mas o Payments ainda não conferiu o período.
 */
export const orderCycles = funil.table(
  'order_cycles',
  {
    paymentId: uuid('payment_id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    chargeId: uuid('charge_id').notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }).notNull(),
    state: text('state').$type<'verified' | 'awaiting_period'>().notNull(),
    period: jsonb('period').$type<{ startsAt: string; endsAt: string } | null>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('order_cycles_order_idx').on(t.orderId),
    index('order_cycles_state_idx').on(t.state, t.createdAt),
    check('order_cycles_state_check', sql`${t.state} in ('verified', 'awaiting_period')`),
    check(
      'order_cycles_period_check',
      sql`(${t.state} = 'verified') = (${t.period} is not null and jsonb_typeof(${t.period}) = 'object')`,
    ),
  ],
)

/** Uma operação de entrega por pedido, componente e geração (renovação = geração seguinte). */
export const fulfillmentOperations = funil.table(
  'fulfillment_operations',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    generation: integer('generation').notNull(),
    /** Ciclo da assinatura que esta geração entrega (nulo nos componentes avulsos). */
    cyclePaymentId: uuid('cycle_payment_id'),
    state: text('state').$type<FulfillmentOperationState>().notNull(),
    fundedAt: timestamp('funded_at', { withTimezone: true }).notNull(),
    period: jsonb('period').$type<{ startsAt: string; endsAt: string | null } | null>(),
    attempts: integer('attempts').notNull().default(0),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    lastError: text('last_error'),
    receipt: jsonb('receipt').$type<ComponentFulfillmentReceipt>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('fulfillment_operations_generation_uq').on(t.orderId, t.componentId, t.generation),
    uniqueIndex('fulfillment_operations_payment_uq')
      .on(t.orderId, t.componentId, t.cyclePaymentId)
      .where(sql`${t.cyclePaymentId} is not null`),
    index('fulfillment_operations_cycle_idx').on(t.state, t.leaseUntil),
    check(
      'fulfillment_operations_state_check',
      sql`${t.state} in (${sqlList(FULFILLMENT_OPERATION_STATES)})`,
    ),
    check('fulfillment_operations_generation_check', sql`${t.generation} >= 1`),
    check('fulfillment_operations_attempts_check', sql`${t.attempts} >= 0`),
  ],
)

/**
 * Avisos do fim do plano de 12 meses já enviados (proposta Família: 30 e 7 dias antes do fim, com
 * novo aceite para renovar). Uma linha por base entregue e prazo; o Messaging deduplica o envio
 * pela mesma chave, e esta tabela evita pedir de novo.
 */
export const annualRenewalNotices = funil.table(
  'annual_renewal_notices',
  {
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    noticeDays: integer('notice_days').notNull(),
    periodEndsAt: timestamp('period_ends_at', { withTimezone: true }).notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.orderId, t.componentId, t.noticeDays],
      name: 'annual_renewal_notices_pk',
    }),
    check(
      'annual_renewal_notices_days_check',
      sql`${t.noticeDays} in (${sql.raw(FAMILY_SUBSCRIPTION_RULES.annualNoticeDays.join(', '))})`,
    ),
  ],
)

/** Tentativas operacionais por aviso; nenhum contato ou conteúdo da mensagem é persistido. */
export const annualRenewalNoticeAttempts = funil.table(
  'annual_renewal_notice_attempts',
  {
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    noticeDays: integer('notice_days').notNull(),
    periodEndsAt: timestamp('period_ends_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull(),
    lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }).notNull(),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    leaseToken: uuid('lease_token').notNull(),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    lastOutcome: text('last_outcome', {
      enum: ['sent', 'recipient_missing', 'contacts_unavailable', 'delivery_failed', 'stale_due'],
    }),
  },
  (t) => [
    primaryKey({
      columns: [t.orderId, t.componentId, t.noticeDays],
      name: 'annual_notice_attempts_pk',
    }),
    foreignKey({
      name: 'annual_notice_attempts_component_fk',
      columns: [t.orderId, t.componentId],
      foreignColumns: [purchasedComponents.orderId, purchasedComponents.componentId],
    }).onDelete('restrict'),
    index('annual_notice_attempts_retry_idx').on(t.nextAttemptAt, t.lastAttemptAt),
    check(
      'annual_notice_attempts_days_ck',
      sql`${t.noticeDays} in (${sql.raw(FAMILY_SUBSCRIPTION_RULES.annualNoticeDays.join(', '))})`,
    ),
    check('annual_notice_attempts_count_ck', sql`${t.attempts}>0`),
    check(
      'annual_notice_attempts_outcome_ck',
      sql`${t.lastOutcome} is null or ${t.lastOutcome} in ('sent','recipient_missing','contacts_unavailable','delivery_failed','stale_due')`,
    ),
    check(
      'annual_notice_attempts_dates_ck',
      sql`isfinite(${t.periodEndsAt}) and isfinite(${t.lastAttemptAt}) and isfinite(${t.nextAttemptAt}) and ${t.nextAttemptAt}>=${t.lastAttemptAt} and (${t.leaseUntil} is null or (isfinite(${t.leaseUntil}) and ${t.leaseUntil}>${t.lastAttemptAt}))`,
    ),
  ],
)

/**
 * Saída antecipada de um componente anual (proposta Família, devolução por componente): uma linha
 * por pedido da equipe (`operation_id`). `lines` guarda, por fonte que o Members encerrou, a
 * memória de cálculo e a devolução no Payments (a chave é a operação mais a fonte). Gravada antes
 * de qualquer chamada: o ciclo retoma o que ficou no meio, sem duplicar encerramento ou devolução.
 */
export const componentEarlyExits = funil.table(
  'component_early_exits',
  {
    operationId: uuid('operation_id').primaryKey(),
    familyId: uuid('family_id').notNull(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    actorId: text('actor_id').notNull(),
    acceptanceRecord: jsonb('acceptance_record').$type<EarlyExitAcceptanceRecord>(),
    attemptedAt: timestamp('attempted_at', { withTimezone: true }),
    reason: text('reason').notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    state: text('state').$type<FamilyEarlyExitState>().notNull(),
    note: text('note'),
    lines: jsonb('lines').$type<FamilyEarlyExitLine[]>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('component_early_exits_family_idx').on(t.familyId, t.createdAt),
    index('component_early_exits_component_idx').on(t.orderId, t.componentId),
    index('component_early_exits_due_idx')
      .on(t.updatedAt)
      .where(sql`${t.state} in ('requested', 'refunding')`),
    check(
      'component_early_exits_state_check',
      sql`${t.state} in (${sqlList(FAMILY_EARLY_EXIT_STATES)})`,
    ),
    check(
      'component_early_exits_lines_check',
      sql`jsonb_typeof(${t.lines}) = 'array' and (${t.state} <> 'requested' or jsonb_array_length(${t.lines}) = 0)`,
    ),
  ],
)

/**
 * Desistência da turma exclusiva no prazo (CDC, art. 49; proposta Família, Etapa 4): a conta que
 * comprou desiste em até 7 dias do pagamento e antes do primeiro encontro. Uma operação por
 * componente comprado. `requested`: o Members ainda não liberou a turma; `refunding`: liberada,
 * as devoluções no Payments seguem por `lines` (uma por pagamento, com a chave reaproveitada até
 * o desfecho); `refunded`: o provedor confirmou tudo; `review`: a equipe confere (devolução
 * recusada ou pagamento sem id).
 */
export const workshopWithdrawals = funil.table(
  'workshop_withdrawals',
  {
    operationId: uuid('operation_id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    familyId: uuid('family_id').notNull(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    cohortId: uuid('cohort_id').notNull(),
    groupBookingId: uuid('group_booking_id').notNull(),
    state: text('state').$type<WorkshopWithdrawalState>().notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    lines: jsonb('lines').$type<WorkshopWithdrawalLine[]>().notNull(),
    note: text('note'),
    attempts: integer('attempts').notNull().default(0),
    retryAt: timestamp('retry_at', { withTimezone: true }),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('workshop_withdrawals_component_uq').on(t.orderId, t.componentId),
    index('workshop_withdrawals_account_idx').on(t.accountId, t.createdAt),
    index('workshop_withdrawals_due_idx')
      .on(t.retryAt)
      .where(sql`${t.state} in ('requested', 'refunding')`),
    check(
      'workshop_withdrawals_state_check',
      sql`${t.state} in (${sqlList(WORKSHOP_WITHDRAWAL_STATES)})`,
    ),
    check(
      'workshop_withdrawals_lines_check',
      sql`jsonb_typeof(${t.lines}) = 'array' and (${t.state} <> 'requested' or jsonb_array_length(${t.lines}) = 0)`,
    ),
    check(
      'workshop_withdrawals_released_check',
      sql`(${t.state} = 'requested') = (${t.withdrawnAt} is null)`,
    ),
    check('workshop_withdrawals_attempts_check', sql`${t.attempts} >= 0`),
  ],
)

/**
 * A devolução das compras da turma cancelada por não formar (técnica 08, seção 11): uma operação
 * por componente pago, com as devoluções de cada pagamento (`workshop-cancellation.ts`).
 */
export const workshopCancellationRefunds = funil.table(
  'workshop_cancellation_refunds',
  {
    operationId: uuid('operation_id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    cohortId: uuid('cohort_id').notNull(),
    canceledAt: timestamp('canceled_at', { withTimezone: true }).notNull(),
    state: text('state').$type<WorkshopCancellationState>().notNull(),
    lines: jsonb('lines').$type<WorkshopWithdrawalLine[]>().notNull(),
    note: text('note'),
    attempts: integer('attempts').notNull().default(0),
    retryAt: timestamp('retry_at', { withTimezone: true }),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('workshop_cancellation_refunds_component_uq').on(t.orderId, t.componentId),
    index('workshop_cancellation_refunds_due_idx')
      .on(t.retryAt)
      .where(sql`${t.state} = 'refunding'`),
    check(
      'workshop_cancellation_refunds_state_check',
      sql`${t.state} in (${sqlList(WORKSHOP_CANCELLATION_STATES)})`,
    ),
    check(
      'workshop_cancellation_refunds_lines_check',
      sql`jsonb_typeof(${t.lines}) = 'array' and jsonb_array_length(${t.lines}) > 0`,
    ),
    check('workshop_cancellation_refunds_attempts_check', sql`${t.attempts} >= 0`),
  ],
)

/**
 * Criança extra comprada numa base MENSAL vigente que acompanha a mensalidade (proposta Família:
 * "No mensal, o próximo período cobra R$ 297 e os extras ativos pelo preço previamente aceito").
 * Uma linha por componente coterminal entregue (pedido da extra), ligada à assinatura da base
 * (`base_charge_id`). `pending_change` é a mudança de valor pedida ao Payments, gravada ANTES da
 * chamada (a chave é reaproveitada até o desfecho). `joined_at`/`left_at` são os instantes em que
 * o Payments confirmou a mudança: os ciclos da base pagos entre os dois renovam a extra.
 */
export const recurringRiders = funil.table(
  'recurring_riders',
  {
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    familyId: uuid('family_id').notNull(),
    baseOrderId: uuid('base_order_id').notNull(),
    baseComponentId: uuid('base_component_id').notNull(),
    baseChargeId: uuid('base_charge_id').notNull(),
    monthlyCents: integer('monthly_cents').notNull(),
    state: text('state').$type<RecurringRiderState>().notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true }),
    leftAt: timestamp('left_at', { withTimezone: true }),
    leaveRequestedAt: timestamp('leave_requested_at', { withTimezone: true }),
    pendingChange: jsonb('pending_change').$type<{
      key: string
      direction: 'join' | 'leave'
      amountCents: number
      previousCents: number
      itemName: string
    } | null>(),
    changeSeq: integer('change_seq').notNull().default(0),
    note: text('note'),
    attempts: integer('attempts').notNull().default(0),
    retryAt: timestamp('retry_at', { withTimezone: true }),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.orderId, t.componentId], name: 'recurring_riders_pk' }),
    index('recurring_riders_family_idx').on(t.familyId),
    index('recurring_riders_base_order_idx').on(t.baseOrderId),
    index('recurring_riders_base_charge_idx').on(t.baseChargeId),
    index('recurring_riders_due_idx')
      .on(t.retryAt)
      .where(sql`${t.state} in ('joining', 'leaving')`),
    check('recurring_riders_state_check', sql`${t.state} in (${sqlList(RECURRING_RIDER_STATES)})`),
    check('recurring_riders_monthly_check', sql`${t.monthlyCents} > 0`),
    check('recurring_riders_seq_check', sql`${t.changeSeq} >= 0 and ${t.attempts} >= 0`),
    check(
      'recurring_riders_joined_check',
      sql`${t.state} not in ('active', 'leaving') or ${t.joinedAt} is not null`,
    ),
    check('recurring_riders_ended_check', sql`(${t.state} = 'ended') = (${t.leftAt} is not null)`),
    check(
      'recurring_riders_pending_check',
      sql`${t.pendingChange} is null or (${t.state} in ('joining', 'leaving', 'review') and jsonb_typeof(${t.pendingChange}) = 'object')`,
    ),
  ],
)

/** Aceites financeiros INSERT-only (0040); retidos com a extra, sem fila ou executor paralelo. */
export const riderReviewAcceptances = funil.table(
  'rider_review_acceptances',
  {
    id: uuid('id').primaryKey(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    changeKey: text('change_key').notNull(),
    action: text('action').$type<'rider-review-retry' | 'rider-review-end'>().notNull(),
    actorAccountId: uuid('actor_account_id').notNull(),
    actorRole: text('actor_role').$type<'admin' | 'superadmin'>().notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
    command: jsonb('command')
      .$type<FamilyRiderReviewRetryRequest | FamilyRiderReviewEndRequest>()
      .notNull(),
    financialCommand: jsonb('financial_command')
      .$type<{
        key: string
        direction: 'join' | 'leave'
        amountCents: number
        previousCents: number
        itemName: string
      }>()
      .notNull(),
  },
  (t) => [
    foreignKey({
      name: 'rider_review_acceptances_rider_fk',
      columns: [t.orderId, t.componentId],
      foreignColumns: [recurringRiders.orderId, recurringRiders.componentId],
    }),
    index('rider_review_acceptances_lookup_idx').on(
      t.orderId,
      t.componentId,
      t.action,
      t.acceptedAt,
      t.id,
    ),
    check('rider_review_acceptances_role_check', sql`${t.actorRole} in ('admin','superadmin')`),
    check(
      'rider_review_acceptances_action_check',
      sql`${t.action} in ('rider-review-retry','rider-review-end')`,
    ),
    check(
      'rider_review_acceptances_command_check',
      sql`jsonb_typeof(${t.command})='object' and (${t.command}->>'orderId') is not distinct from ${t.orderId}::text and (${t.command}->>'componentId') is not distinct from ${t.componentId}::text and (${t.command}->>'key') is not distinct from ${t.changeKey} and (${t.financialCommand}->>'key') is not distinct from ${t.changeKey}`,
    ),
  ],
)

/** Human-confirmed renewal cancellation. The immutable contract and recipients survive retries. */
export const familyRenewalRequests = funil.table(
  'family_renewal_requests',
  {
    id: uuid('id').primaryKey(),
    familyId: uuid('family_id').notNull(),
    actorId: uuid('actor_id').notNull(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => familyOrders.id, { onDelete: 'restrict' }),
    chargeId: uuid('charge_id')
      .notNull()
      .references(() => orderCharges.id, { onDelete: 'restrict' }),
    subscriptionId: uuid('subscription_id').notNull(),
    recipientAccountIds: uuid('recipient_account_ids').array().notNull(),
    requestAuthority: text('request_authority')
      .$type<'financial_adult' | 'original_purchaser'>()
      .notNull()
      .default('financial_adult'),
    reminderDays: integer('reminder_days').$type<30 | 60>(),
    notifiedAccountIds: uuid('notified_account_ids').array().notNull().default(sql`'{}'::uuid[]`),
    state: text('state').$type<'requested' | 'canceled' | 'needs_review'>().notNull(),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    leaseToken: uuid('lease_token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    lastError: text('last_error'),
  },
  (t) => [
    uniqueIndex('family_renewal_requests_subscription_uq').on(t.subscriptionId),
    index('family_renewal_requests_family_idx').on(t.familyId, t.requestedAt, t.id),
    index('family_renewal_requests_due_idx')
      .on(t.nextAttemptAt, t.id)
      .where(sql`${t.nextAttemptAt} is not null`),
    index('family_renewal_requests_review_idx')
      .on(t.requestedAt, t.id)
      .where(sql`${t.state} <> 'canceled'`),
    check(
      'family_renewal_requests_state_ck',
      sql`${t.state} in ('requested','canceled','needs_review')`,
    ),
    check(
      'family_renewal_requests_completion_ck',
      sql`(${t.state}='canceled')=(${t.completedAt} is not null)`,
    ),
    check(
      'family_renewal_requests_recipients_ck',
      sql`cardinality(${t.recipientAccountIds}) between 0 and 2 and array_position(${t.recipientAccountIds},null) is null and (${t.requestAuthority}='original_purchaser' or (cardinality(${t.recipientAccountIds})>=1 and ${t.actorId}=any(${t.recipientAccountIds}))) and (cardinality(${t.recipientAccountIds})<>2 or ${t.recipientAccountIds}[1]<>${t.recipientAccountIds}[2]) and ${t.notifiedAccountIds}<@${t.recipientAccountIds}`,
    ),
    check(
      'family_renewal_requests_authority_ck',
      sql`${t.requestAuthority} in ('financial_adult','original_purchaser')`,
    ),
    check('family_renewal_requests_attempts_ck', sql`${t.attempts}>=0`),
    check('family_renewal_requests_reminder_ck', sql`${t.reminderDays} in (30,60)`),
    check(
      'family_renewal_requests_notified_ck',
      sql`cardinality(${t.notifiedAccountIds})<=2 and array_position(${t.notifiedAccountIds},null) is null and (cardinality(${t.notifiedAccountIds})<>2 or ${t.notifiedAccountIds}[1]<>${t.notifiedAccountIds}[2])`,
    ),
    check(
      'family_renewal_requests_queue_ck',
      sql`(${t.nextAttemptAt} is not null)=(${t.state}='requested' or not (${t.recipientAccountIds}<@${t.notifiedAccountIds}))`,
    ),
    check(
      'family_renewal_requests_lease_ck',
      sql`(${t.leaseToken} is null)=(${t.leaseUntil} is null)`,
    ),
    check(
      'family_renewal_requests_dates_ck',
      sql`isfinite(${t.requestedAt}) and (${t.completedAt} is null or (isfinite(${t.completedAt}) and ${t.completedAt}>=${t.requestedAt})) and (${t.nextAttemptAt} is null or (isfinite(${t.nextAttemptAt}) and ${t.nextAttemptAt}>=${t.requestedAt})) and (${t.leaseUntil} is null or (isfinite(${t.leaseUntil}) and ${t.leaseUntil}>${t.requestedAt}))`,
    ),
  ],
)

/** Inspeção e retomada operacionais; conserva o pedido humano original sem substituí-lo. */
export const familyRenewalInspections = funil.table(
  'family_renewal_inspections',
  {
    id: uuid('id').primaryKey(),
    operationId: uuid('operation_id')
      .notNull()
      .references(() => familyRenewalRequests.id, { onDelete: 'restrict' }),
    actorId: uuid('actor_id').notNull(),
    actorSessionId: uuid('actor_session_id').notNull(),
    actorRole: text('actor_role').$type<import('@sistemazero/core/identity').TeamRole>().notNull(),
    inspectionHash: text('inspection_hash').notNull(),
    sourceHash: text('source_hash').notNull(),
    snapshot: jsonb('snapshot')
      .$type<import('@sistemazero/core/commerce/family-renewal-review').FamilyRenewalInspection>()
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    retryRequestId: uuid('retry_request_id'),
    retriedAt: timestamp('retried_at', { withTimezone: true }),
  },
  (t) => [
    index('family_renewal_inspections_operation_idx').on(t.operationId, t.createdAt, t.id),
    uniqueIndex('family_renewal_inspections_retry_uq').on(t.retryRequestId),
    check(
      'family_renewal_inspections_role_ck',
      sql`${t.actorRole} in ('staff','admin','superadmin')`,
    ),
    check(
      'family_renewal_inspections_hash_ck',
      sql`${t.inspectionHash} ~ '^[0-9a-f]{64}$' and ${t.sourceHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'family_renewal_inspections_retry_ck',
      sql`(${t.retryRequestId} is null)=(${t.retriedAt} is null)`,
    ),
    check(
      'family_renewal_inspections_dates_ck',
      sql`isfinite(${t.createdAt}) and isfinite(${t.expiresAt}) and ${t.expiresAt}>${t.createdAt} and ${t.expiresAt}<=${t.createdAt}+interval '15 minutes' and (${t.retriedAt} is null or (isfinite(${t.retriedAt}) and ${t.retriedAt}>=${t.createdAt} and ${t.retriedAt}<${t.expiresAt}))`,
    ),
  ],
)

/** Avisos de encerramento factual da assinatura; nunca substituem a intenção humana de cancelamento. */
export const familySubscriptionClosures = funil.table(
  'family_subscription_closures',
  {
    id: uuid('id').primaryKey(),
    familyId: uuid('family_id').notNull(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => familyOrders.id, { onDelete: 'restrict' }),
    chargeId: uuid('charge_id')
      .notNull()
      .references(() => orderCharges.id, { onDelete: 'restrict' }),
    subscriptionId: uuid('subscription_id').notNull(),
    sourceStatus: text('source_status').$type<'canceled' | 'expired'>().notNull(),
    cancellationOrigin: text('cancellation_origin'),
    observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
    recipientAccountIds: uuid('recipient_account_ids').array(),
    notifiedAccountIds: uuid('notified_account_ids').array().notNull().default(sql`'{}'::uuid[]`),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    leaseToken: uuid('lease_token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    lastError: text('last_error'),
  },
  (t) => [
    uniqueIndex('family_subscription_closures_subscription_uq').on(t.subscriptionId),
    index('family_subscription_closures_due_idx')
      .on(t.nextAttemptAt, t.id)
      .where(sql`${t.nextAttemptAt} is not null`),
    check(
      'family_subscription_closures_source_ck',
      sql`${t.sourceStatus} in ('canceled','expired') and (${t.cancellationOrigin} is null or length(${t.cancellationOrigin}) between 1 and 100)`,
    ),
    check(
      'family_subscription_closures_recipients_ck',
      sql`(${t.recipientAccountIds} is null or (cardinality(${t.recipientAccountIds}) between 0 and 2 and array_position(${t.recipientAccountIds},null) is null and (cardinality(${t.recipientAccountIds})<>2 or ${t.recipientAccountIds}[1]<>${t.recipientAccountIds}[2]))) and cardinality(${t.notifiedAccountIds}) between 0 and 2 and array_position(${t.notifiedAccountIds},null) is null and (cardinality(${t.notifiedAccountIds})<>2 or ${t.notifiedAccountIds}[1]<>${t.notifiedAccountIds}[2]) and ((${t.recipientAccountIds} is null and cardinality(${t.notifiedAccountIds})=0) or coalesce(${t.notifiedAccountIds}<@${t.recipientAccountIds},false))`,
    ),
    check(
      'family_subscription_closures_queue_ck',
      sql`(${t.completedAt} is not null)=coalesce(${t.recipientAccountIds}<@${t.notifiedAccountIds},false) and (${t.nextAttemptAt} is null)=(${t.completedAt} is not null)`,
    ),
    check(
      'family_subscription_closures_lease_ck',
      sql`(${t.leaseToken} is null)=(${t.leaseUntil} is null)`,
    ),
    check('family_subscription_closures_attempts_ck', sql`${t.attempts}>=0`),
    check(
      'family_subscription_closures_dates_ck',
      sql`isfinite(${t.observedAt}) and (${t.completedAt} is null or (isfinite(${t.completedAt}) and ${t.completedAt}>=${t.observedAt})) and (${t.nextAttemptAt} is null or (isfinite(${t.nextAttemptAt}) and ${t.nextAttemptAt}>=${t.observedAt})) and (${t.leaseUntil} is null or (isfinite(${t.leaseUntil}) and ${t.leaseUntil}>${t.observedAt}))`,
    ),
  ],
)

export const schema = {
  familySubscriptionClosures,
  familyRenewalInspections,
  familyRenewalRequests,
  riderReviewAcceptances,
  familyOrders,
  componentEarlyExits,
  recurringRiders,
  purchasedComponents,
  componentAcceptances,
  orderCharges,
  orderFundings,
  orderCycles,
  fulfillmentOperations,
  annualRenewalNotices,
  annualRenewalNoticeAttempts,
  memberCustomers,
  memberCheckouts,
  memberProductClaims,
  planChanges,
  leads,
  funnelEvents,
  processedWebhooks,
  leadPayments,
  analyticsQuizDefinitions,
  analyticsVisitors,
  analyticsSessions,
  analyticsEvents,
  analyticsLeadLinks,
  analyticsSnapshots,
}
