import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'
import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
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
} from 'drizzle-orm/pg-core'
import type {
  BoletoDetails,
  BoletoRequest,
  PixQrCode,
} from '../../../domain/payment/payment.aggregate'
import type { PaymentStatus } from '../../../domain/payment/payment.status'
import type { PeriodConfirmationAudit } from '../../../domain/payment/period-confirmation'
import {
  NOTIFICATION_REASONS,
  type NotificationReason,
} from '../../../domain/ports/provider-notification-queue.port'
import type { ProviderCreation } from '../../../domain/shared/provider-creation'
import type { CancellationOrigin } from '../../../domain/subscription/cancellation-record'
import type { CycleHistoryReview } from '../../../domain/subscription/cycle-history-review'
import type { FirstChargePricing } from '../../../domain/subscription/first-charge-pricing'
import type { SubscriptionScheduleObservation } from '../../../domain/subscription/subscription-billing'
import type { RecoveryAdmissionReason } from '../../../domain/subscription-recovery/recovery-admission.port'
import type { RecoveryReason } from '../../../domain/subscription-recovery/recovery-case'
import type {
  RecoveryMessageReceipt,
  RecoveryMessageRequest,
} from '../../../domain/subscription-recovery/recovery-messaging.port'
import type { RecoveryNoticePurpose } from '../../../domain/subscription-recovery/recovery-notice.port'
import type { RecoveryPolicy } from '../../../domain/subscription-recovery/recovery-policy'
import type { Address } from '../../../domain/value-objects/customer'
import type { CardData } from '../../../domain/value-objects/payment-method'
import type { CancellationRecordWire } from './cancellation-record.mapper'

// Este package compartilha o Postgres `sistemazero` do monorepo, mas é dono do
// schema `payments` (isolamento por `pgSchema`). Todo o DDL gerado fica em `payments.*`.
// (`paymentsSchema` p/ não colidir com a tabela `payments` abaixo.)
export const paymentsSchema = pgSchema('payments')

// View de cliente persistida (sem dados sensíveis de cartão).
export interface CustomerJson {
  name: string
  email: string
  document: string
  phone?: string
  address?: Address
}

export const paymentStatusEnum = paymentsSchema.enum('payment_status', [
  'PENDING',
  // ⚠️ LEGADO: nenhum writer emite AUTHORIZED (o one-step da Efí não tem etapa
  // de pré-autorização) e o domínio não conhece mais esse estado. Mantido no
  // enum do Postgres só porque remover valor de enum exige recriar o tipo —
  // sem valor prático. NÃO reutilize.
  'AUTHORIZED',
  'PAID',
  'FAILED',
  'EXPIRED',
  'CANCELED',
  'REFUNDED',
])

/**
 * Narrowing do enum do BANCO (que mantém o `AUTHORIZED` legado) para o status
 * de domínio. Nenhum writer jamais gravou `AUTHORIZED`; encontrá-lo numa linha
 * é corrupção de dados → falha alto em vez de mascarar.
 */
export function toDomainPaymentStatus(
  value: (typeof paymentStatusEnum.enumValues)[number],
): PaymentStatus {
  if (value === 'AUTHORIZED') {
    throw new Error('payment_status legado AUTHORIZED encontrado no banco — não suportado')
  }
  return value
}

export const paymentMethodEnum = paymentsSchema.enum('payment_method', [
  'PIX',
  'BOLETO',
  'CREDIT_CARD',
])
export const subscriptionStatusEnum = paymentsSchema.enum('subscription_status', [
  'PENDING',
  'ACTIVE',
  'CANCELED',
  'EXPIRED',
])
export const subscriptionOperationKindEnum = paymentsSchema.enum('subscription_operation_kind', [
  'CARD_UPDATE',
  'RETRY',
  'CANCEL',
])
export const subscriptionOperationStateEnum = paymentsSchema.enum('subscription_operation_state', [
  'READY',
  'EXECUTING',
  'UNKNOWN',
  'SUCCEEDED',
  'REJECTED',
])
export const subscriptionRecoveryStateEnum = paymentsSchema.enum('subscription_recovery_state', [
  'OPEN',
  'PAYMENT_PENDING',
  'CANCEL_PENDING',
  'RECOVERED',
  'CANCELED',
  'MANUAL_REVIEW',
])
export const outboxStatusEnum = paymentsSchema.enum('outbox_status', [
  'PENDING',
  'PUBLISHED',
  'DEAD',
])
export const idempotencyStateEnum = paymentsSchema.enum('idempotency_state', [
  'IN_FLIGHT',
  'COMPLETED',
])
export const deliveryStatusEnum = paymentsSchema.enum('delivery_status', [
  'PENDING',
  'SUCCEEDED',
  'DEAD',
])

/** Sistemas consumidores autorizados (IP allowlist + segredo HMAC). */
export const consumers = paymentsSchema.table('consumers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  hmacSecret: text('hmac_secret').notNull(),
  allowedCidrs: text('allowed_cidrs').array().notNull().default(sql`ARRAY[]::text[]`),
  // URL para receber os webhooks de saída (notificação de pagamento). Opcional.
  webhookUrl: text('webhook_url'),
  // Eventos aos quais o consumer está inscrito p/ fan-out (além dos próprios).
  subscribedEvents: text('subscribed_events').array().notNull().default(sql`ARRAY[]::text[]`),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const payments = paymentsSchema.table(
  'payments',
  {
    id: uuid('id').primaryKey(),
    // Versão p/ concorrência otimista — `save` faz UPDATE ... WHERE version = ?.
    version: integer('version').notNull().default(0),
    consumerId: text('consumer_id').notNull(),
    status: paymentStatusEnum('status').notNull(),
    method: paymentMethodEnum('method').notNull(),
    amountInCents: bigint('amount_in_cents', { mode: 'bigint' }).notNull(),
    currency: text('currency').notNull(),
    provider: text('provider').notNull(),
    providerPaymentId: text('provider_payment_id'),
    txid: text('txid'),
    idempotencyKey: text('idempotency_key').notNull(),
    providerCreation: jsonb('provider_creation').$type<ProviderCreation>(),
    // Apenas dados seguros de cartão (bandeira, last4 e parcelas). Nunca token ou PAN.
    card: jsonb('card').$type<CardData>(),
    pixQrCode: jsonb('pix_qr_code').$type<PixQrCode>(),
    // Boleto: dados retornados pelo provedor (linha digitável, código de barras, PDF).
    boleto: jsonb('boleto').$type<BoletoDetails>(),
    // Boleto: params da requisição (vencimento, multa/juros) p/ criação assíncrona.
    boletoRequest: jsonb('boleto_request').$type<BoletoRequest>(),
    customer: jsonb('customer').$type<CustomerJson>(),
    description: text('description'),
    // Reporting only: never grants access or admits automatic recovery. Null means unclassified.
    reportingAudience: text('reporting_audience').$type<'kids' | 'adult'>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    failureReason: text('failure_reason'),
    cycleAccess: jsonb('cycle_access').$type<SubscriptionCycleAccess>(),
    periodConfirmation: jsonb('period_confirmation').$type<PeriodConfirmationAudit>(),
    // Operational claim, deliberately excluded from aggregate snapshots and financial dates.
    periodNextAttemptAt: timestamp('period_next_attempt_at', { withTimezone: true }),
    priorFailureReason: text('prior_failure_reason'),
    priorFailedAt: timestamp('prior_failed_at', { withTimezone: true }),
    // Assinatura-pai quando o pagamento é um ciclo recorrente (senão null).
    subscriptionId: uuid('subscription_id'),
    // Modo assíncrono: controle do worker que cria a cobrança no provedor.
    chargeAttempts: integer('charge_attempts').notNull().default(0),
    chargeClaimedAt: timestamp('charge_claimed_at', { withTimezone: true }),
    // Read scheduling only. A failed provider lookup must not starve later pending purchases.
    reconciliationAttemptedAt: timestamp('reconciliation_attempted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  (t) => [
    index('payments_reporting_audience_created_idx').on(t.reportingAudience, t.createdAt),
    check('payments_reporting_audience_check', sql`${t.reportingAudience} in ('kids', 'adult')`),
    uniqueIndex('payments_consumer_idem_uq').on(t.consumerId, t.idempotencyKey),
    index('payments_status_idx').on(t.status),
    index('payments_pending_period_idx')
      .on(t.periodNextAttemptAt.asc().nullsFirst(), t.createdAt, t.id)
      .where(
        sql`${t.status} = 'PAID' and ${t.method} = 'CREDIT_CARD' and ${t.subscriptionId} is not null and ${t.providerPaymentId} is not null and (${t.cycleAccess} is null or ${t.cycleAccess}->>'kind' = 'REVIEW_REQUIRED')`,
      ),
    index('payments_pending_refunds_idx')
      .on(t.updatedAt)
      .where(
        sql`${t.status} = 'PAID' and ${t.metadata}->'refundOperation'->>'state' in ('EXECUTING', 'UNKNOWN', 'PENDING')`,
      ),
    // ÚNICO (parcial): o txid é determinístico (derivado do paymentId) e
    // `findByTxid` assume 1 linha — a unique transforma a invariante "1 txid =
    // 1 pagamento" em garantia do BANCO (defesa em profundidade contra bug de
    // derivação/colisão), não só da lógica de aplicação.
    uniqueIndex('payments_txid_uq').on(t.txid).where(sql`txid IS NOT NULL`),
    uniqueIndex('payments_provider_payment_uq')
      .on(t.provider, t.providerPaymentId)
      .where(sql`${t.providerPaymentId} is not null`),
    // Crédito do curso avulso (proposta Família): a reserva mora no pagamento do curso
    // (`metadata.courseCredit`). O banco garante um id por reserva, uma operação por consumidor
    // e UMA reserva viva por família; os nomes são lidos em `course-credit-lookup.repository.ts`.
    uniqueIndex('payments_course_credit_claim_uq')
      .on(sql`(${t.metadata}->'courseCredit'->>'id')`)
      .where(sql`(${t.metadata}->'courseCredit') is not null`),
    uniqueIndex('payments_course_credit_operation_uq')
      .on(t.consumerId, sql`(${t.metadata}->'courseCredit'->>'operationId')`)
      .where(sql`(${t.metadata}->'courseCredit') is not null`),
    uniqueIndex('payments_course_credit_family_uq')
      .on(sql`(${t.metadata}->'courseCredit'->>'familyId')`)
      .where(sql`${t.metadata}->'courseCredit'->>'state' <> 'RELEASED'`),
    // Índice parcial para o worker de criação de cobrança (fila de "aguardando charge").
    index('payments_pending_charge_idx')
      .on(t.createdAt)
      .where(sql`provider_payment_id IS NULL AND status = 'PENDING'`),
    // Índice parcial para o scan de reconciliação (PENDING com cobrança criada).
    index('payments_reconcile_idx')
      .on(t.updatedAt)
      .where(sql`status = 'PENDING' AND provider_payment_id IS NOT NULL`),
    index('payments_creation_review_idx')
      .on(t.createdAt, t.id)
      .where(sql`${t.providerCreation}->>'state' in ('EXECUTING','UNKNOWN')`),
    index('payments_reconciliation_due_idx')
      .on(
        sql`greatest(${t.updatedAt}, coalesce(${t.reconciliationAttemptedAt}, ${t.updatedAt}))`,
        t.id,
      )
      .where(sql`${t.status} = 'PENDING'`),
    // Listar os ciclos de uma assinatura.
    index('payments_subscription_idx').on(t.subscriptionId),
    // "Minhas compras" (self-service do comprador, app community): filtro por
    // e-mail do `customer` (jsonb). Consulte SEMPRE com lower() p/ casar o índice.
    index('payments_customer_email_idx').on(sql`lower((${t.customer} ->> 'email'))`),
    // Sort default das listas (admin + /my: ORDER BY created_at DESC) e janela
    // das agregações por criação — sem ele a lista vira full sort na tabela toda.
    index('payments_created_at_idx').on(t.createdAt),
    // Janela do "recebido" no stats/daily (agrupa por paid_at). Parcial: só
    // linhas confirmadas têm paid_at.
    index('payments_paid_at_idx').on(t.paidAt).where(sql`paid_at IS NOT NULL`),
    // Busca livre `q` do admin (ILIKE '%…%' em 4 colunas via OR): trigram GIN
    // (pg_trgm — a extensão é criada na migration) torna cada ramo indexável e o
    // OR vira BitmapOr; sem isso cada tecla digitada no painel = seq scan duplo
    // (lista + count). As expressões DEVEM casar EXATAS com as do buildWhere.
    index('payments_txid_trgm_idx').using('gin', t.txid.op('gin_trgm_ops')),
    index('payments_provider_payment_trgm_idx').using(
      'gin',
      t.providerPaymentId.op('gin_trgm_ops'),
    ),
    index('payments_id_text_trgm_idx').using('gin', sql`(${t.id}::text) gin_trgm_ops`),
    index('payments_customer_email_trgm_idx').using(
      'gin',
      sql`(${t.customer} ->> 'email') gin_trgm_ops`,
    ),
  ],
)

/** Durable, bounded recovery of paid periods, including canceled/expired parents. */
export const paidPeriodRecovery = paymentsSchema.table(
  'paid_period_recovery',
  {
    paymentId: uuid('payment_id')
      .primaryKey()
      .references(() => payments.id, { onDelete: 'cascade' }),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    attempts: integer('attempts').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('paid_period_recovery_due_idx').on(t.nextAttemptAt, t.paymentId),
    check('paid_period_recovery_attempts', sql`${t.attempts} between 0 and 2147483647`),
    check(
      'paid_period_recovery_dates',
      sql`isfinite(${t.createdAt}) and isfinite(${t.nextAttemptAt})`,
    ),
  ],
)

/** Immutable financial evidence. Account ownership is resolved by the delivery boundary. */
export const entitlementSourceSnapshots = paymentsSchema.table(
  'entitlement_source_snapshots',
  {
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    consumerId: text('consumer_id').notNull(),
    eventId: uuid('event_id').notNull().unique(),
    contentHash: text('content_hash').notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    body: jsonb('body').$type<FinancialSourceSnapshot>().notNull(),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId, t.sourceVersion] }),
    check('entitlement_source_snapshot_kind', sql`${t.sourceKind} in ('payment','subscription')`),
    check(
      'entitlement_source_snapshot_version',
      sql`${t.sourceVersion} between 1 and 9007199254740991`,
    ),
    check(
      'entitlement_source_snapshot_hashes',
      sql`${t.contentHash} ~ '^[a-f0-9]{64}$' and ${t.snapshotHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'entitlement_source_snapshot_body',
      sql`(jsonb_typeof(${t.body})='object' and ${t.body}->'version'='1'::jsonb and octet_length(${t.body}::text)<=3145728) is true`,
    ),
    check('entitlement_source_snapshot_time', sql`isfinite(${t.capturedAt})`),
  ],
)

export const entitlementSourceHeads = paymentsSchema.table(
  'entitlement_source_heads',
  {
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    consumerId: text('consumer_id').notNull(),
    contentHash: text('content_hash').notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId] }),
    foreignKey({
      columns: [t.sourceKind, t.sourceId, t.sourceVersion],
      foreignColumns: [
        entitlementSourceSnapshots.sourceKind,
        entitlementSourceSnapshots.sourceId,
        entitlementSourceSnapshots.sourceVersion,
      ],
    }),
    check(
      'entitlement_source_head_version',
      sql`${t.sourceVersion} between 1 and 9007199254740991`,
    ),
    check(
      'entitlement_source_head_hashes',
      sql`${t.contentHash} ~ '^[a-f0-9]{64}$' and ${t.snapshotHash} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

/** Assinaturas (recorrência via cartão, gerenciada pela Efí). */
export const subscriptions = paymentsSchema.table(
  'subscriptions',
  {
    id: uuid('id').primaryKey(),
    firstChargePricing: jsonb('first_charge_pricing').$type<FirstChargePricing>(),
    initialPaymentId: uuid('initial_payment_id').references(() => payments.id),
    initialProviderPaymentId: text('initial_provider_payment_id'),
    billingOrigin:
      jsonb('billing_origin').$type<
        import('../../../domain/subscription/billing-origin').BillingOrigin
      >(),

    firstChargeNextAttemptAt: timestamp('first_charge_next_attempt_at', { withTimezone: true }),
    version: integer('version').notNull().default(0),
    providerCreation: jsonb('provider_creation').$type<ProviderCreation>(),
    consumerId: text('consumer_id').notNull(),
    status: subscriptionStatusEnum('status').notNull(),
    provider: text('provider').notNull(),
    providerSubscriptionId: text('provider_subscription_id'),
    // plan_id da Efí (reutilizável; mapeado em subscription_plans).
    providerPlanId: text('provider_plan_id').notNull(),
    intervalMonths: integer('interval_months').notNull(),
    // null = ilimitado.
    repeats: integer('repeats'),
    amountInCents: bigint('amount_in_cents', { mode: 'bigint' }).notNull(),
    currency: text('currency').notNull(),
    // Apenas dados seguros do cartão (bandeira + last4). NUNCA token/PAN.
    card: jsonb('card').$type<{ brand: string; last4: string }>().notNull(),
    customer: jsonb('customer').$type<CustomerJson>(),
    idempotencyKey: text('idempotency_key').notNull(),
    cyclesCompleted: integer('cycles_completed').notNull().default(0),
    // Último charge_id contabilizado (torna recordCharge idempotente).
    lastChargeId: text('last_charge_id'),
    lastChargeAt: timestamp('last_charge_at', { withTimezone: true }),
    // Cursor operacional do backstop de renovação. Não pertence ao agregado:
    // reivindicar um scan não é uma mudança no contrato da assinatura.
    lastReconciledAt: timestamp('last_reconciled_at', { withTimezone: true }),
    // Advisory provider calendar; deliberately outside aggregate saves and access authority.
    billingSchedule: jsonb('billing_schedule').$type<SubscriptionScheduleObservation>(),
    // Written once by the reviewed legacy repair, never by normal aggregate saves.
    cycleHistoryReview: jsonb('cycle_history_review').$type<CycleHistoryReview>(),
    description: text('description'),
    // Reporting only: never grants access or admits automatic recovery. Null means unclassified.
    reportingAudience: text('reporting_audience').$type<'kids' | 'adult'>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    cancelRequestedAt: timestamp('cancel_requested_at', { withTimezone: true }),
    cancellationRecord: jsonb('cancellation_record').$type<CancellationRecordWire>(),
    cancellationNextAttemptAt: timestamp('cancellation_next_attempt_at', { withTimezone: true }),
    canceledAt: timestamp('canceled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('subscriptions_reporting_audience_created_idx').on(t.reportingAudience, t.createdAt),
    check(
      'subscriptions_reporting_audience_check',
      sql`${t.reportingAudience} in ('kids', 'adult')`,
    ),
    uniqueIndex('subscriptions_consumer_idem_uq').on(t.consumerId, t.idempotencyKey),
    uniqueIndex('subscriptions_initial_payment_uq')
      .on(t.initialPaymentId)
      .where(sql`${t.initialPaymentId} is not null`),
    uniqueIndex('subscriptions_initial_provider_payment_uq')
      .on(t.provider, t.initialProviderPaymentId)
      .where(sql`${t.initialProviderPaymentId} is not null`),
    uniqueIndex('subscriptions_provider_sub_uq')
      .on(t.provider, t.providerSubscriptionId)
      .where(sql`${t.providerSubscriptionId} is not null`),
    index('subscriptions_status_idx').on(t.status),
    index('subscriptions_creation_review_idx')
      .on(t.createdAt, t.id)
      .where(sql`${t.providerCreation}->>'state' in ('EXECUTING','UNKNOWN')`),
    index('subscriptions_first_charge_setup_idx')
      .on(t.firstChargeNextAttemptAt, t.createdAt)
      .where(
        sql`${t.firstChargePricing}->>'renewalPriceConfirmed' = 'false' and ${t.status} in ('ACTIVE', 'PENDING')`,
      ),
    index('subscriptions_cancellation_requests_idx')
      .on(t.cancellationNextAttemptAt, t.cancelRequestedAt)
      .where(sql`${t.cancelRequestedAt} is not null and ${t.status} in ('ACTIVE', 'PENDING')`),
    index('subscriptions_reconcile_idx')
      .on(t.lastReconciledAt.asc().nullsFirst(), t.lastChargeAt.asc().nullsFirst(), t.id.asc())
      .where(sql`status = 'ACTIVE' AND provider_subscription_id IS NOT NULL`),
    // Sort default da lista admin (ORDER BY created_at DESC).
    index('subscriptions_created_at_idx').on(t.createdAt),
    // Busca livre `q` do admin (ver payments_*_trgm_idx).
    index('subscriptions_provider_sub_trgm_idx').using(
      'gin',
      t.providerSubscriptionId.op('gin_trgm_ops'),
    ),
    index('subscriptions_id_text_trgm_idx').using('gin', sql`(${t.id}::text) gin_trgm_ops`),
    index('subscriptions_customer_email_trgm_idx').using(
      'gin',
      sql`(${t.customer} ->> 'email') gin_trgm_ops`,
    ),
    // "Minhas assinaturas" (self-service do comprador): escopo por e-mail do
    // `customer` (jsonb). Consulte SEMPRE com lower() p/ casar o índice.
    index('subscriptions_customer_email_idx').on(sql`lower((${t.customer} ->> 'email'))`),
  ],
)

/**
 * Mapeamento de planos de recorrência reutilizáveis na Efí, chaveado por
 * (provider, intervalMonths, repeats). `repeatsKey` materializa `repeats ?? -1`
 * para um índice único determinístico (NULLs são distintos em UNIQUE no Postgres,
 * o que furaria a deduplicação de "ilimitado").
 */
export const subscriptionPlans = paymentsSchema.table(
  'subscription_plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    intervalMonths: integer('interval_months').notNull(),
    repeats: integer('repeats'),
    /** repeats ?? -1 — normaliza "ilimitado" para uma única linha reutilizável. */
    repeatsKey: integer('repeats_key').notNull(),
    providerPlanId: text('provider_plan_id').notNull(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('subscription_plans_key_uq').on(t.provider, t.intervalMonths, t.repeatsKey)],
)

/**
 * Idempotência de operações de escrita (POST /payments). A chave é **escopada por
 * consumidor** (PK composta) — `Idempotency-Key` é escolhida pelo cliente, então
 * dois consumidores podem usar o mesmo valor sem colidir nem vazar respostas.
 */
export const idempotencyKeys = paymentsSchema.table(
  'idempotency_keys',
  {
    consumerId: text('consumer_id').notNull(),
    key: text('key').notNull(),
    requestHash: text('request_hash').notNull(),
    // Token do dono da reserva (fencing): complete/release só afetam a reserva que
    // os criou → uma request zumbi (cuja reserva IN_FLIGHT expirou e foi reciclada
    // por outra) não sobrescreve/apaga a reserva viva do novo dono. Nulo apenas em
    // linhas anteriores à migração que adicionou a coluna.
    reservationId: text('reservation_id'),
    /** NULL is legacy/unclassified, never evidence that execution did not start. */
    executionPhase: text('execution_phase').$type<'unstarted' | 'started'>(),
    state: idempotencyStateEnum('state').notNull(),
    responseStatus: integer('response_status'),
    responseBody: jsonb('response_body'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.consumerId, t.key] }),
    index('idempotency_expires_idx').on(t.expiresAt),
    check(
      'idempotency_execution_phase_check',
      sql`${t.executionPhase} is null or ${t.executionPhase} in ('unstarted', 'started')`,
    ),
  ],
)

/** Outbox transacional: eventos de domínio gravados junto do agregado. */
export const outbox = paymentsSchema.table(
  'outbox',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    aggregateId: text('aggregate_id').notNull(),
    eventName: text('event_name').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: outboxStatusEnum('status').notNull().default('PENDING'),
    attemptCount: integer('attempt_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t) => [index('outbox_status_created_idx').on(t.status, t.createdAt)],
)

/** Webhooks recebidos (dedupe + auditoria). */
export const webhookEvents = paymentsSchema.table(
  'webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    providerEventId: text('provider_event_id').notNull(),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (t) => [uniqueIndex('webhook_provider_event_uq').on(t.provider, t.providerEventId)],
)

/** Fila de entrega de webhooks de saída para os consumidores (at-least-once + retry). */
export const webhookDeliveries = paymentsSchema.table(
  'webhook_deliveries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    consumerId: text('consumer_id').notNull(),
    eventName: text('event_name').notNull(),
    // Chave de dedupe (normalmente o paymentId): torna o enqueue idempotente,
    // então republicações do outbox não geram entregas duplicadas.
    dedupKey: text('dedup_key').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: deliveryStatusEnum('status').notNull().default('PENDING'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    lastStatusCode: integer('last_status_code'),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('webhook_deliveries_due_idx').on(t.status, t.nextAttemptAt),
    uniqueIndex('webhook_deliveries_dedup_uq').on(t.consumerId, t.eventName, t.dedupKey),
  ],
)

/** Intenções financeiras: persiste autoridade e resultado, nunca o token do cartão. */
export const subscriptionOperations = paymentsSchema.table(
  'subscription_operations',
  {
    id: uuid('id').primaryKey(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id),
    consumerId: text('consumer_id').notNull(),
    providerSubscriptionId: text('provider_subscription_id').notNull(),
    kind: subscriptionOperationKindEnum('kind').notNull(),
    state: subscriptionOperationStateEnum('state').notNull(),
    providerPaymentId: text('provider_payment_id'),
    amountInCents: bigint('amount_in_cents', { mode: 'bigint' }),
    retryTerms:
      jsonb('retry_terms').$type<
        import('../../../domain/subscription/subscription-operation').SubscriptionRetryTerms
      >(),
    currency: text('currency').notNull().default('BRL'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    executionId: uuid('execution_id'),
    executionAttempts: integer('execution_attempts').notNull().default(0),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    result: text('result'),
    confirmation:
      jsonb('confirmation').$type<
        import('../../../domain/subscription/subscription-operation').SubscriptionOperationConfirmation
      >(),
  },
  (table) => [
    uniqueIndex('subscription_operations_active_uq')
      .on(table.subscriptionId)
      .where(sql`${table.state} in ('READY', 'EXECUTING', 'UNKNOWN')`),
    index('subscription_operations_subscription_idx').on(table.subscriptionId, table.createdAt),
    index('subscription_operations_pending_idx').on(table.state, table.startedAt),
    check(
      'subscription_operations_amount_check',
      sql`(
      (${table.kind} = 'RETRY' and ${table.providerPaymentId} is not null and ${table.amountInCents} is not null and ${table.amountInCents} > 0)
    or (${table.kind} <> 'RETRY' and ${table.providerPaymentId} is null and ${table.amountInCents} is null)
  )`,
    ),
    check('subscription_operations_currency_check', sql`${table.currency} = 'BRL'`),
    check(
      'subscription_operations_confirmation_check',
      sql`${table.confirmation} is null or (${table.kind} = 'RETRY' and ${table.state} = 'SUCCEEDED' and jsonb_typeof(${table.confirmation}) = 'object')`,
    ),
    check(
      'subscription_operations_retry_terms_check',
      sql`(${table.kind} = 'RETRY' and ${table.retryTerms} is not null and jsonb_typeof(${table.retryTerms}) = 'object') or (${table.kind} <> 'RETRY' and ${table.retryTerms} is null)`,
    ),
    check('subscription_operations_deadline_check', sql`${table.expiresAt} > ${table.createdAt}`),
    check(
      'subscription_operations_execution_check',
      sql`(${table.executionAttempts} = 0 and ${table.executionId} is null) or (${table.executionAttempts} > 0 and ${table.executionId} is not null and ${table.startedAt} is not null)`,
    ),
  ],
)

/** Caso durável: política congelada, relógio independente e lease com fencing. */
/** Financial identity survives inbox/outbox retention; initial capture may precede the local payment row. */
export const subscriptionPaidCycles = paymentsSchema.table(
  'subscription_paid_cycles',
  {
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    providerPaymentId: text('provider_payment_id').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.subscriptionId, table.providerPaymentId] }),
    check(
      'subscription_paid_cycle_charge_check',
      sql`length(${table.providerPaymentId}) between 1 and 200`,
    ),
  ],
)

export const subscriptionRecoveryCases = paymentsSchema.table(
  'subscription_recovery_cases',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id),
    consumerId: text('consumer_id').notNull(),
    providerSubscriptionId: text('provider_subscription_id').notNull(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id),
    providerPaymentId: text('provider_payment_id').notNull(),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    amountInCents: bigint('amount_in_cents', { mode: 'bigint' }).notNull(),
    policy: jsonb('policy').$type<RecoveryPolicy>().notNull(),
    state: subscriptionRecoveryStateEnum('state').notNull(),
    reason: text('reason').$type<RecoveryReason>(),
    firstFailureAt: timestamp('first_failure_at', { withTimezone: true }).notNull(),
    openedAt: timestamp('opened_at', { withTimezone: true }).notNull(),
    initialNoticeId: text('initial_notice_id'),
    initialNoticeAcceptedAt: timestamp('initial_notice_accepted_at', { withTimezone: true }),
    deadlineAt: timestamp('deadline_at', { withTimezone: true }),
    lastReminderDay: integer('last_reminder_day').notNull().default(0),
    lastProviderCheckAt: timestamp('last_provider_check_at', { withTimezone: true }),
    nextActionAt: timestamp('next_action_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    leaseId: uuid('lease_id'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('subscription_recovery_origin_uq').on(table.paymentId),
    uniqueIndex('subscription_recovery_active_uq')
      .on(table.subscriptionId)
      .where(sql`${table.state} in ('OPEN', 'PAYMENT_PENDING', 'CANCEL_PENDING', 'MANUAL_REVIEW')`),
    index('subscription_recovery_due_idx')
      .on(table.nextActionAt)
      .where(sql`${table.nextActionAt} is not null`),
    index('subscription_recovery_audience_idx').on(table.audience, table.state, table.openedAt),
    check('subscription_recovery_amount_check', sql`${table.amountInCents} > 0`),
    check('subscription_recovery_version_check', sql`${table.version} >= 0`),
    check('subscription_recovery_audience_check', sql`${table.audience} in ('kids', 'adult')`),
    check('subscription_recovery_failure_check', sql`${table.firstFailureAt} <= ${table.openedAt}`),
    check(
      'subscription_recovery_policy_check',
      sql`${table.policy} ? 'version' and ${table.policy} ? 'windowDays' and ${table.policy} ? 'reminderDays' and jsonb_typeof(${table.policy}->'version') = 'number' and jsonb_typeof(${table.policy}->'windowDays') = 'number' and (${table.policy}->>'version')::integer > 0 and (${table.policy}->>'windowDays')::integer between 1 and 30 and jsonb_typeof(${table.policy}->'reminderDays') = 'array'`,
    ),
    check(
      'subscription_recovery_notice_check',
      sql`(
    (${table.initialNoticeId} is null and ${table.initialNoticeAcceptedAt} is null and ${table.deadlineAt} is null)
    or (${table.initialNoticeId} is not null and ${table.initialNoticeAcceptedAt} is not null and ${table.deadlineAt} is not null
      and ${table.initialNoticeAcceptedAt} >= ${table.openedAt}
      and ${table.deadlineAt} = ${table.initialNoticeAcceptedAt} + ((${table.policy}->>'windowDays')::integer * interval '86400 seconds'))
  )`,
    ),
    check(
      'subscription_recovery_terminal_check',
      sql`(${table.state} in ('RECOVERED', 'CANCELED')) = (${table.closedAt} is not null)`,
    ),
    check(
      'subscription_recovery_due_check',
      sql`(${table.state} in ('RECOVERED', 'CANCELED', 'MANUAL_REVIEW')) = (${table.nextActionAt} is null)`,
    ),
    check(
      'subscription_recovery_closed_check',
      sql`${table.closedAt} is null or ${table.closedAt} >= ${table.openedAt}`,
    ),
    check(
      'subscription_recovery_reason_check',
      sql`${table.reason} is null or ${table.reason} in ('PAID', 'SUBSEQUENT_CYCLE_PAID', 'EXTERNAL_CANCELLATION', 'UNPAID_AFTER_NOTICE', 'PAYMENT_UNCERTAIN', 'CONTACT_FAILED', 'PROVIDER_DIVERGENCE')`,
    ),
    check(
      'subscription_recovery_cancel_notice_check',
      sql`${table.state} <> 'CANCEL_PENDING' or ${table.initialNoticeId} is not null`,
    ),
    check(
      'subscription_recovery_lease_check',
      sql`(${table.leaseId} is null) = (${table.leaseUntil} is null)`,
    ),
  ],
)

/** Permanent closeout audit; no synthetic payment, period grant or provider mutation. */
export const subscriptionRecoveryResolutions = paymentsSchema.table(
  'subscription_recovery_resolutions',
  {
    caseId: uuid('case_id')
      .primaryKey()
      .references(() => subscriptionRecoveryCases.id),
    actorId: text('actor_id').notNull(),
    requestId: uuid('request_id').notNull(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id),
    paymentVersion: integer('payment_version').notNull(),
    subscriptionVersion: integer('subscription_version').notNull(),
    originalPaymentVersion: integer('original_payment_version').notNull(),
    providerPaymentId: text('provider_payment_id').notNull(),
    originalChargeCreatedAt: timestamp('original_charge_created_at', {
      withTimezone: true,
    }).notNull(),
    chargeCreatedAt: timestamp('charge_created_at', { withTimezone: true }).notNull(),
    periodStartsAt: timestamp('period_starts_at', { withTimezone: true }).notNull(),
    periodEndsAt: timestamp('period_ends_at', { withTimezone: true }).notNull(),
    observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex('recovery_resolution_request_uq').on(table.requestId),
    check(
      'recovery_resolution_version_check',
      sql`${table.paymentVersion} >= 0 and ${table.subscriptionVersion} >= 0 and ${table.originalPaymentVersion} >= 0`,
    ),
    check('recovery_resolution_actor_check', sql`length(trim(${table.actorId})) between 1 and 200`),
    check(
      'recovery_resolution_dates_check',
      sql`${table.originalChargeCreatedAt} < ${table.chargeCreatedAt} and ${table.chargeCreatedAt} <= ${table.observedAt} and ${table.periodStartsAt} <= ${table.observedAt} and ${table.periodStartsAt} < ${table.periodEndsAt} and ${table.observedAt} <= ${table.resolvedAt} and ${table.resolvedAt} <= ${table.observedAt} + interval '60 seconds'`,
    ),
  ],
)

/** Exact outbound envelope and receipt; no card data or raw provider response. */
export const subscriptionRecoveryNotices = paymentsSchema.table(
  'subscription_recovery_notices',
  {
    id: uuid('id').primaryKey(),
    caseId: uuid('case_id')
      .notNull()
      .references(() => subscriptionRecoveryCases.id),
    purpose: text('purpose').$type<RecoveryNoticePurpose>().notNull(),
    day: integer('day').notNull(),
    request: jsonb('request').$type<RecoveryMessageRequest>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    attemptCount: integer('attempt_count').notNull().default(0),
    lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }),
    messageId: uuid('message_id'),
    messageStatus: text('message_status').$type<RecoveryMessageReceipt['status']>(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    observedAt: timestamp('observed_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('subscription_recovery_notices_purpose_uq').on(t.caseId, t.purpose, t.day),
    uniqueIndex('subscription_recovery_notices_message_uq').on(t.messageId),
    check(
      'subscription_recovery_notices_purpose_check',
      sql`${t.purpose} in ('INITIAL', 'REMINDER', 'RECOVERED', 'CANCELED')`,
    ),
    check(
      'subscription_recovery_notices_day_check',
      sql`(${t.purpose} = 'REMINDER' and ${t.day} between 1 and 29) or (${t.purpose} <> 'REMINDER' and ${t.day} = 0)`,
    ),
    check(
      'subscription_recovery_notices_attempt_check',
      sql`${t.attemptCount} >= 0 and ((${t.attemptCount} = 0 and ${t.lastAttemptAt} is null) or (${t.attemptCount} > 0 and ${t.lastAttemptAt} is not null and ${t.lastAttemptAt} >= ${t.createdAt}))`,
    ),
    check(
      'subscription_recovery_notices_receipt_check',
      sql`(${t.messageId} is null and ${t.messageStatus} is null and ${t.acceptedAt} is null and ${t.deliveredAt} is null and ${t.observedAt} is null) or (${t.messageId} is not null and ${t.messageStatus} is not null and ${t.acceptedAt} is not null and ${t.observedAt} is not null and ${t.acceptedAt} >= ${t.createdAt} and ${t.observedAt} >= ${t.acceptedAt} and (${t.deliveredAt} is null or ${t.deliveredAt} between ${t.acceptedAt} and ${t.observedAt}))`,
    ),
    check(
      'subscription_recovery_notices_status_check',
      sql`${t.messageStatus} is null or ${t.messageStatus} in ('QUEUED', 'SCHEDULED', 'SENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'SUPPRESSED')`,
    ),
    check(
      'subscription_recovery_notices_delivery_check',
      sql`${t.messageStatus} is null or ${t.messageStatus} not in ('DELIVERED', 'READ') or ${t.deliveredAt} is not null`,
    ),
  ],
)

/** Permanent human decision for one historical/reviewed admission, never a backdated notice. */
export const subscriptionRecoveryAdmissionReviews = paymentsSchema.table(
  'subscription_recovery_admission_reviews',
  {
    caseId: uuid('case_id')
      .primaryKey()
      .references(() => subscriptionRecoveryCases.id),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id),
    actorId: text('actor_id').notNull(),
    requestId: uuid('request_id').notNull(),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    policyVersion: integer('policy_version').notNull(),
    paymentVersion: integer('payment_version').notNull(),
    sourceObservedAt: timestamp('source_observed_at', { withTimezone: true }).notNull(),
    sourceChargeCreatedAt: timestamp('source_charge_created_at', { withTimezone: true }).notNull(),
    approvedAt: timestamp('approved_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('subscription_recovery_admission_reviews_request_uq').on(t.requestId),
    uniqueIndex('subscription_recovery_admission_reviews_payment_uq').on(t.paymentId),
    check(
      'subscription_recovery_admission_reviews_actor_check',
      sql`length(btrim(${t.actorId})) between 1 and 200`,
    ),
    check(
      'subscription_recovery_admission_reviews_audience_check',
      sql`${t.audience} in ('kids', 'adult')`,
    ),
    check(
      'subscription_recovery_admission_reviews_version_check',
      sql`${t.policyVersion} >= 0 and ${t.paymentVersion} >= 0`,
    ),
    check(
      'subscription_recovery_admission_reviews_source_check',
      sql`${t.sourceChargeCreatedAt} <= ${t.sourceObservedAt} and ${t.sourceObservedAt} <= ${t.approvedAt} and ${t.approvedAt} - ${t.sourceObservedAt} <= interval '60 seconds'`,
    ),
  ],
)

/** Permanent cancellation evidence; outbox retention never removes this history. */
export const subscriptionCancellationAudit = paymentsSchema.table(
  'subscription_cancellation_audit',
  {
    id: uuid('id').primaryKey(),
    subscriptionId: uuid('subscription_id')
      .notNull()
      .references(() => subscriptions.id),
    consumerId: text('consumer_id').notNull(),
    origin: text('origin').$type<CancellationOrigin>().notNull(),
    actorId: text('actor_id'),
    recoveryCaseId: uuid('recovery_case_id').references(() => subscriptionRecoveryCases.id),
    requestedAt: timestamp('requested_at', { withTimezone: true }),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    endedStatus: text('ended_status').$type<'CANCELED' | 'EXPIRED'>(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    withdrawalReason: text('withdrawal_reason').$type<'RECOVERED' | 'OPERATOR_REVIEW'>(),
    supersedesId: uuid('supersedes_id'),
    supersededBy: uuid('superseded_by'),
    supersededAt: timestamp('superseded_at', { withTimezone: true }),
  },
  (t) => [
    index('subscription_cancellation_audit_history_idx').on(t.subscriptionId, t.recordedAt),
    index('subscription_cancellation_audit_case_idx').on(t.recoveryCaseId),
    check(
      'subscription_cancellation_audit_origin_check',
      sql`${t.origin} in ('CUSTOMER','ADMIN','CONSUMER','NONPAYMENT','EXTERNAL','SCHEDULE_COMPLETED','PLAN_CHANGE')`,
    ),
    check(
      'subscription_cancellation_audit_actor_check',
      sql`(${t.origin} = 'EXTERNAL' and ${t.actorId} is null) or (${t.origin} <> 'EXTERNAL' and ${t.actorId} is not null and length(${t.actorId}) between 1 and 128)`,
    ),
    check(
      'subscription_cancellation_audit_case_check',
      sql`(${t.origin} = 'NONPAYMENT' and ${t.recoveryCaseId} is not null and ${t.actorId} = 'system:subscription-recovery') or (${t.origin} <> 'NONPAYMENT' and ${t.recoveryCaseId} is null)`,
    ),
    check(
      'subscription_cancellation_audit_request_check',
      sql`(${t.origin} in ('EXTERNAL','SCHEDULE_COMPLETED') and ${t.requestedAt} is null) or (${t.origin} not in ('EXTERNAL','SCHEDULE_COMPLETED') and ${t.requestedAt} is not null and ${t.requestedAt} <= ${t.recordedAt})`,
    ),
    check(
      'subscription_cancellation_audit_confirmation_check',
      sql`(${t.confirmedAt} is null and ${t.endedStatus} is null) or (${t.confirmedAt} is not null and ${t.endedStatus} is not null and ${t.endedStatus} in ('CANCELED','EXPIRED') and ${t.confirmedAt} >= ${t.recordedAt})`,
    ),
    check(
      'subscription_cancellation_audit_observed_check',
      sql`${t.origin} not in ('EXTERNAL','SCHEDULE_COMPLETED') or ${t.confirmedAt} is not null`,
    ),
    check(
      'subscription_cancellation_audit_schedule_check',
      sql`${t.origin} <> 'SCHEDULE_COMPLETED' or (${t.actorId} = 'system:subscription-schedule' and ${t.endedStatus} = 'EXPIRED')`,
    ),
    check(
      'subscription_cancellation_audit_withdrawal_check',
      sql`(${t.withdrawnAt} is null and ${t.withdrawalReason} is null) or (${t.withdrawnAt} is not null and ${t.withdrawalReason} is not null and ${t.origin} = 'NONPAYMENT' and ${t.confirmedAt} is null and ${t.withdrawalReason} in ('RECOVERED','OPERATOR_REVIEW') and ${t.withdrawnAt} >= ${t.recordedAt})`,
    ),
    check(
      'subscription_cancellation_audit_superseded_check',
      sql`((${t.supersededBy} is null and ${t.supersededAt} is null) or (${t.supersededBy} is not null and ${t.supersededAt} is not null and ${t.supersededBy} <> ${t.id} and ${t.supersededAt} >= ${t.recordedAt})) and (${t.supersedesId} is null or ${t.supersedesId} <> ${t.id})`,
    ),
  ],
)

export const subscriptionRecoveryPolicy = paymentsSchema.table(
  'subscription_recovery_policy',
  {
    id: integer('id').primaryKey(),
    version: integer('version').notNull(),
    windowDays: integer('window_days').notNull(),
    reminderDays: jsonb('reminder_days').$type<readonly number[]>().notNull(),
    enabled: boolean('enabled').notNull().default(false),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    updatedBy: text('updated_by').notNull(),
  },
  (table) => [
    check('subscription_recovery_policy_singleton', sql`${table.id} = 1`),
    check('subscription_recovery_policy_version', sql`${table.version} > 0`),
    check('subscription_recovery_policy_window', sql`${table.windowDays} between 1 and 30`),
    check(
      'subscription_recovery_policy_reminders',
      sql`jsonb_typeof(${table.reminderDays}) = 'array'`,
    ),
    check(
      'subscription_recovery_policy_activation',
      sql`not ${table.enabled} or ${table.activatedAt} is not null`,
    ),
  ],
)

export const subscriptionRecoveryPolicyAudit = paymentsSchema.table(
  'subscription_recovery_policy_audit',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    version: integer('version').notNull(),
    actorId: text('actor_id').notNull(),
    snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex('subscription_recovery_policy_audit_version_uq').on(table.version)],
)

export const subscriptionRecoveryAdmissions = paymentsSchema.table(
  'subscription_recovery_admissions',
  {
    paymentId: uuid('payment_id')
      .primaryKey()
      .references(() => payments.id),
    policy: jsonb('policy').$type<RecoveryPolicy>().notNull(),
    activatedAt: timestamp('activated_at', { withTimezone: true }).notNull(),
    discoveredAt: timestamp('discovered_at', { withTimezone: true }).notNull(),
    state: text('state').$type<'PENDING' | 'ADMITTED' | 'REVIEW' | 'IGNORED'>().notNull(),
    reason: text('reason').$type<RecoveryAdmissionReason>(),
    caseId: uuid('case_id').references(() => subscriptionRecoveryCases.id),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    leaseId: uuid('lease_id'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
  },
  (t) => [
    index('subscription_recovery_admissions_due_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.state} = 'PENDING'`),
    check(
      'subscription_recovery_admissions_state_check',
      sql`${t.state} in ('PENDING','ADMITTED','REVIEW','IGNORED')`,
    ),
    check(
      'subscription_recovery_admissions_result_check',
      sql`(${t.state} = 'PENDING' and ${t.reason} is null and ${t.caseId} is null and ${t.nextAttemptAt} is not null) or (${t.state} = 'ADMITTED' and ${t.reason} is null and ${t.caseId} is not null and ${t.nextAttemptAt} is null) or (${t.state} in ('REVIEW','IGNORED') and ${t.reason} is not null and ${t.caseId} is null and ${t.nextAttemptAt} is null)`,
    ),
    check(
      'subscription_recovery_admissions_reason_check',
      sql`${t.reason} is null or ${t.reason} in ('AUDIENCE_UNKNOWN','LEGACY_RENEWAL','SOURCE_DATE_UNKNOWN','NO_LONGER_ELIGIBLE','CASE_EXISTS','PROVIDER_DIVERGENCE','PROVIDER_UNAVAILABLE')`,
    ),
    check(
      'subscription_recovery_admissions_lease_check',
      sql`(${t.leaseId} is null) = (${t.leaseUntil} is null)`,
    ),
    check(
      'subscription_recovery_admissions_attempts_check',
      sql`${t.attempts} >= 0 and ${t.attempts} <= 5`,
    ),
    check(
      'subscription_recovery_admissions_dates_check',
      sql`${t.activatedAt} <= ${t.discoveredAt}`,
    ),
  ],
)

/** Operational receipts only. These versions never authorize a financial creation or access. */
export const providerNotificationRequests = paymentsSchema.table(
  'provider_notification_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    targetKind: text('target_kind').$type<'TOKEN' | 'PIX'>().notNull().default('TOKEN'),
    token: text('token'),
    pixTxid: text('pix_txid'),
    requestedVersion: bigint('requested_version', { mode: 'bigint' }).notNull().default(sql`1`),
    completedVersion: bigint('completed_version', { mode: 'bigint' }).notNull().default(sql`0`),
    leasedVersion: bigint('leased_version', { mode: 'bigint' }),
    leaseId: uuid('lease_id'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).defaultNow(),
    attempts: integer('attempts').notNull().default(0),
    lastOutcome: text('last_outcome').$type<'COMPLETE' | 'RETRY' | 'REVIEW'>(),
    lastReason: text('last_reason').$type<NotificationReason>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    lastReceivedAt: timestamp('last_received_at', { withTimezone: true }).notNull().defaultNow(),
    lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }),
    lastFinishedAt: timestamp('last_finished_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('provider_notification_token_uq').on(t.provider, t.token),
    uniqueIndex('provider_notification_pix_uq').on(t.provider, t.pixTxid),
    index('provider_notification_due_idx')
      .on(t.nextAttemptAt, t.id)
      .where(sql`${t.completedVersion} < ${t.requestedVersion} and ${t.nextAttemptAt} is not null`),
    check(
      'provider_notification_identity_check',
      sql`length(${t.provider}) between 1 and 64 and ((${t.targetKind} = 'TOKEN' and ${t.token} is not null and ${t.pixTxid} is null and length(${t.token}) between 1 and 256 and ${t.token} ~ '^[a-zA-Z0-9_-]+$') or (${t.targetKind} = 'PIX' and ${t.token} is null and ${t.pixTxid} is not null and length(${t.pixTxid}) between 26 and 35 and ${t.pixTxid} ~ '^[a-zA-Z0-9]+$'))`,
    ),
    check(
      'provider_notification_versions_check',
      sql`${t.requestedVersion} > 0 and ${t.completedVersion} >= 0 and ${t.completedVersion} <= ${t.requestedVersion}`,
    ),
    check(
      'provider_notification_lease_check',
      sql`(${t.leaseId} is null and ${t.leaseUntil} is null and ${t.leasedVersion} is null) or (${t.leaseId} is not null and ${t.leaseUntil} is not null and ${t.leasedVersion} is not null and ${t.leasedVersion} > ${t.completedVersion} and ${t.leasedVersion} <= ${t.requestedVersion})`,
    ),
    check(
      'provider_notification_completed_check',
      sql`${t.completedVersion} < ${t.requestedVersion} or (${t.nextAttemptAt} is null and ${t.leaseId} is null)`,
    ),
    check('provider_notification_attempts_check', sql`${t.attempts} >= 0`),
    check(
      'provider_notification_outcome_check',
      sql`(${t.lastOutcome} is null and ${t.lastReason} is null) or (${t.lastOutcome} is not null and ((${t.lastOutcome} = 'COMPLETE' and ${t.lastReason} is null) or (${t.lastOutcome} in ('RETRY','REVIEW') and ${t.lastReason} is not null)))`,
    ),
    check(
      'provider_notification_reason_check',
      sql`${t.lastReason} is null or ${t.lastReason} in (${sql.join(
        NOTIFICATION_REASONS.map((reason) => sql.raw(`'${reason}'`)),
        sql`, `,
      )})`,
    ),
    check(
      'provider_notification_dates_check',
      sql`isfinite(${t.createdAt}) and isfinite(${t.updatedAt}) and isfinite(${t.lastReceivedAt}) and (${t.nextAttemptAt} is null or isfinite(${t.nextAttemptAt})) and (${t.leaseUntil} is null or isfinite(${t.leaseUntil})) and (${t.lastAttemptAt} is null or isfinite(${t.lastAttemptAt})) and (${t.lastFinishedAt} is null or isfinite(${t.lastFinishedAt}))`,
    ),
  ],
)

/** Permanent audit of read requests. No FK: completed operational receipts have their own retention. */
export const providerNotificationRecheckAudit = paymentsSchema.table(
  'provider_notification_recheck_audit',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorId: text('actor_id').notNull(),
    requestId: uuid('request_id').notNull(),
    receiptId: uuid('receipt_id').notNull(),
    expectedVersion: bigint('expected_version', { mode: 'bigint' }).notNull(),
    requestedVersion: bigint('requested_version', { mode: 'bigint' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('provider_notification_recheck_request_uq').on(t.actorId, t.requestId),
    index('provider_notification_recheck_receipt_idx').on(t.receiptId, t.createdAt),
    check(
      'provider_notification_recheck_actor_check',
      sql`length(${t.actorId}) between 1 and 128 and ${t.actorId} !~ '[^!-~]'`,
    ),
    check(
      'provider_notification_recheck_versions_check',
      sql`${t.expectedVersion}>0 and ${t.requestedVersion}=${t.expectedVersion}+1`,
    ),
    check('provider_notification_recheck_date_check', sql`isfinite(${t.createdAt})`),
  ],
)

/**
 * P1-05: aplicação mínima de crédito. O razão é append-only por conta do pagador; o saldo
 * disponível = emitido − aplicado − reservado. Emitir crédito (troca de plano, estorno em
 * crédito) é da P1-06/P1-07; aqui só reservar, aplicar e liberar, sem cobrança externa.
 */
export const creditLedgerEntries = paymentsSchema.table(
  'credit_ledger_entries',
  {
    id: uuid('id').primaryKey(),
    consumerId: text('consumer_id').notNull(),
    accountId: uuid('account_id').notNull(),
    kind: text('kind').$type<'issued' | 'applied' | 'reversed'>().notNull(),
    amountCents: integer('amount_cents').notNull(),
    applicationId: uuid('application_id'),
    reference: text('reference').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('credit_ledger_kind_check', sql`${t.kind} in ('issued', 'applied', 'reversed')`),
    check('credit_ledger_amount_check', sql`${t.amountCents} > 0`),
    check(
      'credit_ledger_application_check',
      sql`(${t.kind} = 'issued') = (${t.applicationId} is null)`,
    ),
    // A ficha da família lê o razão pela conta, sem o consumidor (melhoria do admin).
    index('credit_ledger_account_created_idx').on(t.accountId, t.createdAt),
    uniqueIndex('credit_ledger_issue_reference_uq')
      .on(t.consumerId, t.accountId, t.reference)
      .where(sql`${t.kind} = 'issued'`),
    uniqueIndex('credit_ledger_application_kind_uq')
      .on(t.applicationId, t.kind)
      .where(sql`${t.applicationId} is not null`),
    index('credit_ledger_account_idx').on(t.consumerId, t.accountId),
  ],
)

export const creditApplications = paymentsSchema.table(
  'credit_applications',
  {
    id: uuid('id').primaryKey(),
    consumerId: text('consumer_id').notNull(),
    accountId: uuid('account_id').notNull(),
    orderId: uuid('order_id').notNull(),
    amountCents: integer('amount_cents').notNull(),
    state: text('state')
      .$type<'reserved' | 'applied' | 'released' | 'reversed' | 'refused'>()
      .notNull(),
    operationId: uuid('operation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'credit_applications_state_check',
      sql`${t.state} in ('reserved', 'applied', 'released', 'reversed', 'refused')`,
    ),
    check('credit_applications_amount_check', sql`${t.amountCents} > 0`),
    uniqueIndex('credit_applications_operation_uq').on(t.consumerId, t.operationId),
    index('credit_applications_account_idx').on(t.consumerId, t.accountId, t.state),
    index('credit_applications_account_created_idx').on(t.accountId, t.createdAt),
  ],
)

/**
 * Contas de teste (melhoria do admin, Lote 12): ficam fora de toda leitura de negócio (receita,
 * coorte, saídas, conversões). Marcadas pela administração; desmarcar guarda quem e quando.
 */
export const metricsExclusions = paymentsSchema.table(
  'metrics_exclusions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountUserId: uuid('account_user_id'),
    email: text('email'),
    reason: text('reason').notNull(),
    markedByUserId: uuid('marked_by_user_id').notNull(),
    markedByName: text('marked_by_name').notNull(),
    markedAt: timestamp('marked_at', { withTimezone: true }).notNull().defaultNow(),
    removedByUserId: uuid('removed_by_user_id'),
    removedAt: timestamp('removed_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'metrics_exclusions_target_check',
      sql`(${t.accountUserId} is not null or ${t.email} is not null) and (${t.email} is null or ${t.email} = lower(${t.email}))`,
    ),
    check('metrics_exclusions_reason_check', sql`char_length(${t.reason}) between 3 and 200`),
    check(
      'metrics_exclusions_removed_check',
      sql`(${t.removedAt} is null) = (${t.removedByUserId} is null)`,
    ),
    uniqueIndex('metrics_exclusions_active_account_uq')
      .on(t.accountUserId)
      .where(sql`${t.removedAt} is null and ${t.accountUserId} is not null`),
    uniqueIndex('metrics_exclusions_active_email_uq')
      .on(t.email)
      .where(sql`${t.removedAt} is null and ${t.email} is not null`),
  ],
)

/**
 * O motivo que a família escolhe ao cancelar pela conta (Lote 12). Fica fora do registro do
 * cancelamento, que tem regras próprias; a origem continua na auditoria do cancelamento.
 */
export const subscriptionExitReasons = paymentsSchema.table(
  'subscription_exit_reasons',
  {
    subscriptionId: uuid('subscription_id')
      .primaryKey()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    actorId: text('actor_id').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'subscription_exit_reasons_reason_check',
      sql`${t.reason} in ('preco','pouco_uso','perdeu_interesse','sem_tempo','problema_tecnico','outro')`,
    ),
  ],
)

/**
 * Lembrete da pausa mensal da família (proposta Família): um por assinatura pausada. O worker
 * envia no `remind_at` se a assinatura terminou e a família não voltou. Sem dado pessoal: o
 * contato é lido da assinatura no envio.
 */
export const subscriptionPauseReminders = paymentsSchema.table(
  'subscription_pause_reminders',
  {
    subscriptionId: uuid('subscription_id')
      .primaryKey()
      .references(() => subscriptions.id, { onDelete: 'cascade' }),
    consumerId: text('consumer_id').notNull(),
    actorId: text('actor_id').notNull(),
    days: integer('days').notNull(),
    pausedFrom: timestamp('paused_from', { withTimezone: true }).notNull(),
    remindAt: timestamp('remind_at', { withTimezone: true }).notNull(),
    state: text('state').notNull().default('PENDING'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    leaseToken: uuid('lease_token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    messageId: text('message_id'),
    skipReason: text('skip_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (t) => [
    check('subscription_pause_reminders_days_check', sql`${t.days} in (30, 60)`),
    check(
      'subscription_pause_reminders_state_check',
      sql`${t.state} in ('PENDING','SENT','SKIPPED','FAILED')`,
    ),
    check(
      'subscription_pause_reminders_skip_check',
      sql`${t.skipReason} is null or ${t.skipReason} in ('RETURNED','NOT_ENDED','NOT_FOUND','NO_CONTACT')`,
    ),
    check('subscription_pause_reminders_dates_check', sql`${t.pausedFrom} < ${t.remindAt}`),
    check('subscription_pause_reminders_attempts_check', sql`${t.attempts} >= 0`),
    check(
      'subscription_pause_reminders_resolution_check',
      sql`(${t.state} = 'PENDING') = (${t.resolvedAt} is null) and (${t.state} = 'SENT') = (${t.messageId} is not null) and (${t.state} = 'SKIPPED') = (${t.skipReason} is not null)`,
    ),
    index('subscription_pause_reminders_due_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.state} = 'PENDING'`),
  ],
)

export const schema = {
  providerNotificationRecheckAudit,
  providerNotificationRequests,
  creditLedgerEntries,
  creditApplications,

  consumers,
  payments,
  paidPeriodRecovery,
  entitlementSourceHeads,
  entitlementSourceSnapshots,
  subscriptions,
  subscriptionPlans,
  subscriptionOperations,
  subscriptionRecoveryCases,
  subscriptionPaidCycles,
  subscriptionRecoveryResolutions,
  subscriptionRecoveryNotices,
  subscriptionRecoveryPolicy,
  subscriptionCancellationAudit,
  subscriptionRecoveryPolicyAudit,
  subscriptionRecoveryAdmissions,
  subscriptionRecoveryAdmissionReviews,
  idempotencyKeys,
  outbox,
  webhookEvents,
  webhookDeliveries,
  metricsExclusions,
  subscriptionExitReasons,
  subscriptionPauseReminders,
}
