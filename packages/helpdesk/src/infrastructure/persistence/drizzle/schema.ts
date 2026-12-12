import {
  MAX_TEAM_QUEUE_DEADLINE_HOURS,
  MAX_USD_BRL_RATE_CENTS,
  MIN_USD_BRL_RATE_CENTS,
  TEAM_HOUR_FRONTS,
  TEAM_QUEUE_KEYS,
  type TeamCapacityMember,
  type TeamHourFront,
  type TeamQueueKey,
  type WeeklyAgreementState,
  type WeeklySignals,
} from '@sistemazero/core/team-operations'
import {
  type AiFeedbackKind,
  type AiRunView,
  type AutomationEvaluation,
  type AutomationPolicy,
  DEFAULT_AUTOMATION_POLICY,
  type HandoffReason,
  KNOWLEDGE_AUDIENCES,
  KNOWLEDGE_INDEX_STATES,
  KNOWLEDGE_PRODUCTS,
  TICKET_PROTECTIONS,
  TICKET_PURPOSES,
  TICKET_REQUESTER_KINDS,
  TRIAGE_KINDS,
} from '@sistemazero/helpdesk-contracts'
import type { ProtectedHubStoredEvidence } from '@sistemazero/helpdesk-contracts/protected-reports'
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigserial,
  boolean,
  check,
  date,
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
import { DEFAULT_TRIAGE_RULES, type TriageRules } from '../../../domain/mail/triage'
import type { SendEmailInput } from '../../../domain/ports/messaging-gateway.port'
import type { AiClassification, Ticket } from '../../../domain/ticket/ticket'
import type { AttachmentMeta } from '../../../domain/ticket/ticket-message'

// Compartilha o MESMO Postgres dos demais serviços, mas é dono do schema
// `helpdesk` (isolamento por `pgSchema`). Sem FK cross-schema: `created_by`/
// `assigned_to` etc. são snapshots do auth (equipe), com `*_name` snapshot.
export const helpdesk = pgSchema('helpdesk')

// ── Enums ────────────────────────────────────────────────────────────────────
export const connectionStatusEnum = helpdesk.enum('connection_status', [
  'connected',
  'needs_reauth',
  'revoked',
  'disabled',
])
export const ticketStatusEnum = helpdesk.enum('ticket_status', [
  'new',
  'open',
  'waiting',
  'resolved',
  'closed',
])
export const ticketSourceEnum = helpdesk.enum('ticket_source', ['email', 'portal'])
export const ticketPortalEnum = helpdesk.enum('ticket_portal', ['adult', 'kids'])
export const ticketCategoryEnum = helpdesk.enum('ticket_category', [
  'curso_acesso',
  'problema_tecnico',
  'studio',
  'pagamento_reembolso',
  'parceria_comercial',
  'outro',
])
export const ticketPriorityEnum = helpdesk.enum('ticket_priority', ['baixa', 'normal', 'alta'])
// P1-14: finalidade (canais próprios), proteção e quem abriu. Ver `helpdesk-contracts`.
export const ticketPurposeEnum = helpdesk.enum('ticket_purpose', [...TICKET_PURPOSES])
export const ticketProtectionEnum = helpdesk.enum('ticket_protection', [...TICKET_PROTECTIONS])
export const ticketRequesterKindEnum = helpdesk.enum('ticket_requester_kind', [
  ...TICKET_REQUESTER_KINDS,
])
export const aiStatusEnum = helpdesk.enum('ai_status', [
  'idle',
  'pending',
  'processing',
  'done',
  'failed',
  'skipped',
])
export const handlingModeEnum = helpdesk.enum('handling_mode', ['human', 'assistant'])
export const automationJobStateEnum = helpdesk.enum('automation_job_state', [
  'pending',
  'processing',
  'completed',
  'handoff',
  'superseded',
])
export const messageKindEnum = helpdesk.enum('message_kind', ['email', 'note', 'portal'])
export const messageVisibilityEnum = helpdesk.enum('message_visibility', ['customer', 'internal'])
export const messageDirectionEnum = helpdesk.enum('message_direction', ['inbound', 'outbound'])
export const messageSentViaEnum = helpdesk.enum('message_sent_via', [
  'customer',
  'human',
  'ai',
  'gmail',
])
export const messageDeliveryStateEnum = helpdesk.enum('message_delivery_state', [
  'pending',
  'sent',
  'unknown',
  'failed',
])
export const portalNotificationStatusEnum = helpdesk.enum('portal_notification_status', [
  'pending',
  'processing',
  'sent',
])
// Construído a partir do contrato (não literal duplicado): o teste de conformidade
// confere `enumValues` == TRIAGE_KINDS. Adicionar valor = migration `ADD VALUE`
// (⚠️ nunca escrever o valor novo na mesma transação que o cria).
export const triageKindEnum = helpdesk.enum('triage_kind', TRIAGE_KINDS)
export const knowledgeAudienceEnum = helpdesk.enum('knowledge_audience', KNOWLEDGE_AUDIENCES)
export const knowledgeProductEnum = helpdesk.enum('knowledge_product', KNOWLEDGE_PRODUCTS)
export const knowledgeIndexStateEnum = helpdesk.enum(
  'knowledge_index_state',
  KNOWLEDGE_INDEX_STATES,
)

// ── Conexão Gmail (tokens CIFRADOS — AES-256-GCM) ────────────────────────────
export const gmailConnections = helpdesk.table(
  'gmail_connections',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    emailAddress: text('email_address').notNull(),
    // `sub` do id_token do Google — identidade estável da conta.
    externalId: text('external_id').notNull(),
    // NUNCA em claro: formato versionado `v1.<iv>.<tag>.<ct>` (secret-box).
    accessTokenEnc: text('access_token_enc'),
    refreshTokenEnc: text('refresh_token_enc'),
    tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }),
    scopes: text('scopes').array().notNull().default([]),
    status: connectionStatusEnum('status').notNull().default('connected'),
    // uint64 do Gmail — SEMPRE text (nunca int). Null = próximo tick faz backfill.
    lastHistoryId: text('last_history_id'),
    lastSyncAt: timestamp('last_sync_at', { withTimezone: true }),
    // Claim/lease do gmail-sync-worker (espelha o send-worker do messaging).
    syncNextAt: timestamp('sync_next_at', { withTimezone: true }).notNull(),
    syncAttempts: integer('sync_attempts').notNull().default(0),
    lastSyncError: text('last_sync_error'),
    connectedBy: uuid('connected_by').notNull(),
    connectedByName: text('connected_by_name'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('gmail_connections_external_uq').on(t.externalId),
    // Uma constante indexada com predicado parcial torna impossível manter duas
    // caixas elegíveis para o worker, mesmo por um escritor futuro indevido.
    uniqueIndex('gmail_connections_single_active_uq')
      .on(sql`(1)`)
      .where(sql`${t.status} in ('connected', 'needs_reauth')`),
    index('gmail_connections_claim_idx').on(t.status, t.syncNextAt),
  ],
)

// ── Tickets (um por thread do Gmail) ─────────────────────────────────────────
export const tickets = helpdesk.table(
  'tickets',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    gmailThreadId: text('gmail_thread_id'),
    handlingMode: handlingModeEnum('handling_mode').notNull().default('human'),
    handlingEpoch: integer('handling_epoch').notNull().default(0),
    humanTakeover: boolean('human_takeover').notNull().default(false),
    automationStartedAt: timestamp('automation_started_at', { withTimezone: true }),
    humanSlaStartedAt: timestamp('human_sla_started_at', { withTimezone: true }),
    handoffReason: text('handoff_reason').$type<HandoffReason>(),
    automationReplies: integer('automation_replies').notNull().default(0),
    automationClarifications: integer('automation_clarifications').notNull().default(0),
    source: ticketSourceEnum('source').notNull().default('email'),
    // App que abriu o chamado pelo portal (link do aviso de resposta). Nulo em
    // e-mail e no legado; imutável depois de criado.
    portal: ticketPortalEnum('portal'),
    subject: text('subject').notNull().default(''),
    status: ticketStatusEnum('status').notNull().default('new'),
    // Fonte de verdade dos indicadores de resolução; `updated_at` muda também
    // com IA, classificação e demais patches que não encerram o chamado.
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    // Null = ainda não classificado (nem pela IA nem por humano).
    category: ticketCategoryEnum('category'),
    // Categoria escolhida por humano NUNCA é sobrescrita pela IA.
    categoryManual: boolean('category_manual').notNull().default(false),
    priority: ticketPriorityEnum('priority'),
    // P1-14: canal próprio. Privacidade e denúncia são protegidos (CHECK abaixo).
    purpose: ticketPurposeEnum('purpose').notNull().default('support'),
    protection: ticketProtectionEnum('protection').notNull().default('standard'),
    /** Sujeito do atendimento formal: a conta (padrão) ou o perfil no relato da criança. */
    subjectKind: text('subject_kind').$type<Ticket['subjectKind']>().notNull().default('account'),
    subjectId: uuid('subject_id'),
    requesterKind: ticketRequesterKindEnum('requester_kind').notNull().default('adult_account'),
    /** Só no relato protegido da criança: o perfil que relatou (nunca a conta responsável). */
    requesterProfileId: uuid('requester_profile_id'),
    requesterName: text('requester_name'),
    requesterEmail: text('requester_email'),
    requesterAccountId: uuid('requester_account_id'),
    assignedTo: uuid('assigned_to'),
    assignedToName: text('assigned_to_name'),
    firstMessageAt: timestamp('first_message_at', { withTimezone: true }).notNull(),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).notNull(),
    lastInboundAt: timestamp('last_inbound_at', { withTimezone: true }),
    messageCount: integer('message_count').notNull().default(0),
    // IA (classificação/resumo/rascunho). `ai_classification` guarda a saída
    // estruturada completa; category/priority são materializados dela.
    aiSummary: text('ai_summary'),
    aiSummaryAt: timestamp('ai_summary_at', { withTimezone: true }),
    aiDraft: text('ai_draft'),
    aiDraftRunId: uuid('ai_draft_run_id'),
    aiDraftAt: timestamp('ai_draft_at', { withTimezone: true }),
    aiDraftEdited: boolean('ai_draft_edited').notNull().default(false),
    aiClassification: jsonb('ai_classification').$type<AiClassification>(),
    // CAS lógico: cada inbound atual incrementa; workers antigos não podem
    // publicar resultados calculados sobre uma conversa que já mudou.
    aiGeneration: integer('ai_generation').notNull().default(0),
    // Fila de IA embutida (sem tabela de jobs): claim por SKIP LOCKED.
    aiStatus: aiStatusEnum('ai_status').notNull().default('idle'),
    aiNextAttemptAt: timestamp('ai_next_attempt_at', { withTimezone: true }),
    aiAttempts: integer('ai_attempts').notNull().default(0),
    aiLastError: text('ai_last_error'),
    // Triagem: `human` é atendimento; o resto fica fora da fila/SLA/IA/painel
    // (nasce `closed`). `triage_rule` diz por quê; `manual:*` é decisão humana.
    triage: triageKindEnum('triage').notNull().default('human'),
    triageRule: text('triage_rule'),
    triagedAt: timestamp('triaged_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('tickets_gmail_thread_uq').on(t.gmailThreadId),
    // Filtro "Automáticos" (parcial: a fila padrão é `triage = 'human'`, que é a
    // maioria e já entra pelos índices de status).
    index('tickets_triage_idx').on(t.triage).where(sql`${t.triage} <> 'human'`),
    index('tickets_status_last_msg_idx').on(t.status, t.lastMessageAt),
    index('tickets_resolved_at_idx').on(t.resolvedAt),
    // Ownership legado usa lower(email); o índice simples anterior não servia
    // essa expressão.
    index('tickets_requester_email_lower_idx')
      .on(sql`lower(${t.requesterEmail})`)
      .where(sql`${t.requesterAccountId} is null`),
    // Mesma expressão da busca livre com ILIKE; pg_trgm é habilitado pela
    // migration custom anterior à criação deste índice.
    index('tickets_search_trgm_idx').using(
      'gin',
      sql`(coalesce(${t.subject}, '') || ' ' || coalesce(${t.requesterEmail}, '') || ' ' || coalesce(${t.requesterName}, '')) gin_trgm_ops`,
    ),
    index('tickets_requester_account_idx').on(t.requesterAccountId, t.lastMessageAt),
    index('tickets_category_idx').on(t.category),
    // Fila do ai-worker (parcial: só o que está aguardando/rodando).
    index('tickets_ai_claim_idx')
      .on(t.aiStatus, t.aiNextAttemptAt)
      .where(sql`${t.aiStatus} in ('pending', 'processing')`),
    index('tickets_protection_idx')
      .on(t.protection, t.lastMessageAt)
      .where(sql`${t.protection} = 'protected'`),
    check(
      'tickets_protection_check',
      sql`(${t.purpose} in ('privacy', 'safety')) = (${t.protection} = 'protected')`,
    ),
    check(
      'tickets_subject_check',
      sql`${t.subjectKind} in ('account', 'family', 'profile', 'order', 'security_case') and (${t.subjectKind} = 'account' or ${t.subjectId} is not null)`,
    ),
    // A criança só abre relato protegido, sem e-mail e sem conta dona (não aparece no portal
    // do responsável); o adulto sempre tem e-mail.
    check(
      'tickets_requester_check',
      sql`(${t.requesterKind} = 'adult_account' and ${t.requesterEmail} is not null and ${t.requesterProfileId} is null) or (${t.requesterKind} = 'learner_profile' and ${t.requesterEmail} is null and ${t.requesterAccountId} is null and ${t.requesterProfileId} is not null and ${t.protection} = 'protected' and ${t.source} = 'portal' and ${t.subjectKind} = 'profile' and ${t.subjectId} = ${t.requesterProfileId})`,
    ),
    // Caso protegido nunca entra na IA nem na resposta automática.
    check(
      'tickets_protected_ai_check',
      sql`${t.protection} = 'standard' or (${t.aiStatus} in ('idle', 'skipped') and ${t.aiSummary} is null and ${t.aiDraft} is null and ${t.aiClassification} is null and ${t.handlingMode} = 'human')`,
    ),
  ],
)

/**
 * P1-14: pessoa da equipe afastada de um caso protegido (citada ou com conflito de interesse).
 * O afastado não vê o caso na fila, no detalhe, nas notas nem nas contagens por caso.
 */
export const ticketAccessExclusions = helpdesk.table(
  'ticket_access_exclusions',
  {
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    accountId: uuid('account_id').notNull(),
    reason: text('reason').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.ticketId, t.accountId] }),
    check('ticket_access_exclusions_reason_check', sql`${t.reason} in ('accused', 'conflict')`),
    index('ticket_access_exclusions_account_idx').on(t.accountId),
  ],
)

// ── Mensagens do ticket (e-mails + notas internas) ───────────────────────────
export const ticketMessages = helpdesk.table(
  'ticket_messages',
  {
    position: bigserial('position', { mode: 'number' }).notNull(),
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    kind: messageKindEnum('kind').notNull().default('email'),
    visibility: messageVisibilityEnum('visibility').notNull().default('customer'),
    // Dedupe forte da ingestão (unique tolera N nulls — notas internas).
    gmailMessageId: text('gmail_message_id'),
    // Header `Message-ID` RFC 2822 — base do In-Reply-To/References da resposta.
    rfc822MessageId: text('rfc822_message_id'),
    /** Estado de entrega para outbound criado pelo console; notas não têm estado. */
    deliveryState: messageDeliveryStateEnum('delivery_state'),
    deliveryLastError: text('delivery_last_error'),
    direction: messageDirectionEnum('direction'),
    sentVia: messageSentViaEnum('sent_via'),
    fromEmail: text('from_email'),
    fromName: text('from_name'),
    toEmails: text('to_emails').array().notNull().default([]),
    ccEmails: text('cc_emails').array().notNull().default([]),
    subject: text('subject'),
    bodyText: text('body_text').notNull(),
    bodyHtml: text('body_html'),
    aiRunId: uuid('ai_run_id'),
    automationGeneration: integer('automation_generation'),
    draftEdited: boolean('draft_edited'),
    snippet: text('snippet'),
    // SÓ metadados (filename/mime/size/gmail_attachment_id) — bytes no Gmail.
    attachments: jsonb('attachments').$type<AttachmentMeta[]>().notNull().default([]),
    // Legado (= triage <> 'human'), mantido para leitores antigos; a decisão
    // mora em `triage`/`triage_rule`. Nunca aciona resposta automática.
    isAutoreply: boolean('is_autoreply').notNull().default(false),
    // Veredito da triagem desta mensagem (`domain/mail/triage.ts`).
    triage: triageKindEnum('triage').notNull().default('human'),
    triageRule: text('triage_rule'),
    gmailInternalDate: timestamp('gmail_internal_date', { withTimezone: true }),
    createdBy: uuid('created_by'),
    createdByName: text('created_by_name'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('ticket_messages_page_idx').on(t.ticketId, t.position),
    uniqueIndex('ticket_messages_gmail_uq').on(t.gmailMessageId),
    uniqueIndex('ticket_messages_auto_generation_uq').on(t.ticketId, t.automationGeneration),
    index('ticket_messages_rfc822_idx')
      .on(t.rfc822MessageId)
      .where(sql`${t.rfc822MessageId} is not null and ${t.direction} = 'outbound'`),
    index('ticket_messages_delivery_idx').on(t.ticketId, t.deliveryState, t.createdAt),
    index('ticket_messages_ticket_idx').on(t.ticketId, t.createdAt),
  ],
)

// ── Outbox do aviso de resposta no portal ──────────────────────────────────
export const portalNotificationOutbox = helpdesk.table(
  'portal_notification_outbox',
  {
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id')
      .notNull()
      .references(() => ticketMessages.id, { onDelete: 'cascade' }),
    payload: jsonb('payload').$type<SendEmailInput>().notNull(),
    status: portalNotificationStatusEnum('status').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    // Retry e lease permanecem separados para diagnóstico operacional.
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    leaseExpiresAt: timestamp('lease_expires_at', { withTimezone: true }),
    lastError: text('last_error'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('portal_notification_outbox_message_uq').on(t.messageId),
    index('portal_notification_outbox_pending_idx')
      .on(t.nextAttemptAt, t.createdAt)
      .where(sql`${t.status} = 'pending'`),
    index('portal_notification_outbox_lease_idx')
      .on(t.leaseExpiresAt, t.createdAt)
      .where(sql`${t.status} = 'processing'`),
  ],
)

// ── Base de conhecimento (artigos editáveis; publicados entram no prompt) ────
export const kbArticles = helpdesk.table(
  'kb_articles',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    title: text('title').notNull(),
    content: text('content').notNull(),
    draftRevisionId: uuid('draft_revision_id').references((): AnyPgColumn => kbRevisions.id),
    publishedRevisionId: uuid('published_revision_id').references(
      (): AnyPgColumn => kbRevisions.id,
    ),
    audience: knowledgeAudienceEnum('audience').notNull().default('staff_only'),
    product: knowledgeProductEnum('product').notNull().default('all'),
    ownerName: text('owner_name').notNull().default(''),
    origin: text('origin').notNull().default('manual'),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    archived: boolean('archived').notNull().default(false),
    createdBy: uuid('created_by').notNull(),
    createdByName: text('created_by_name'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('kb_articles_published_revision_idx').on(t.publishedRevisionId)],
)

/** Cada revisão possui um único trabalho durável de indexação; conteúdo não é regravado. */
export const kbRevisions = helpdesk.table(
  'kb_revisions',
  {
    id: uuid('id').primaryKey(),
    articleId: uuid('article_id')
      .notNull()
      .references((): AnyPgColumn => kbArticles.id),
    number: integer('number').notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    audience: knowledgeAudienceEnum('audience').notNull(),
    product: knowledgeProductEnum('product').notNull(),
    ownerName: text('owner_name').notNull(),
    origin: text('origin').notNull(),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    contentHash: text('content_hash').notNull(),
    indexVersion: integer('index_version').notNull(),
    indexState: knowledgeIndexStateEnum('index_state').notNull().default('pending'),
    indexAttempts: integer('index_attempts').notNull().default(0),
    indexNextAt: timestamp('index_next_at', { withTimezone: true }).notNull(),
    indexLeaseToken: uuid('index_lease_token'),
    indexLeaseExpiresAt: timestamp('index_lease_expires_at', { withTimezone: true }),
    indexError: text('index_error'),
    createdBy: uuid('created_by').notNull(),
    createdByName: text('created_by_name'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('kb_revision_number_uq').on(t.articleId, t.number),
    index('kb_revision_claim_idx').on(t.indexState, t.indexNextAt),
  ],
)

export const kbChunks = helpdesk.table(
  'kb_chunks',
  {
    id: uuid('id').primaryKey(),
    revisionId: uuid('revision_id')
      .notNull()
      .references(() => kbRevisions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    section: text('section').notNull(),
    text: text('text').notNull(),
  },
  (t) => [
    uniqueIndex('kb_chunk_position_uq').on(t.revisionId, t.position),
    index('kb_chunk_search_idx').using(
      'gin',
      sql`to_tsvector('portuguese'::regconfig, ${t.section} || ' ' || ${t.text})`,
    ),
  ],
)

export const kbPublicationEvents = helpdesk.table('kb_publication_events', {
  id: uuid('id').primaryKey(),
  articleId: uuid('article_id')
    .notNull()
    .references(() => kbArticles.id),
  revisionId: uuid('revision_id').references(() => kbRevisions.id),
  action: text('action').$type<'publish' | 'withdraw' | 'archive'>().notNull(),
  actorId: uuid('actor_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})

// ── Configuração (linha única, PK fixo `default`; get-or-create no repo) ─────
export const settings = helpdesk.table('settings', {
  id: text('id').primaryKey(),
  signature: text('signature').notNull().default(''),
  // Regras editáveis da triagem (remetentes ignorados + domínios internos).
  triageRules: jsonb('triage_rules').$type<TriageRules>().notNull().default(DEFAULT_TRIAGE_RULES),
  updatedBy: uuid('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
})

// ── OAuth: state + PKCE (single-use, TTL curto) ──────────────────────────────
export const oauthStates = helpdesk.table(
  'oauth_states',
  {
    state: text('state').primaryKey(),
    provider: text('provider').notNull().default('google'),
    codeVerifier: text('code_verifier'),
    createdBy: uuid('created_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('oauth_states_expires_idx').on(t.expiresAt)],
)

export const aiRuns = helpdesk.table(
  'ai_runs',
  {
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id').references(() => tickets.id, { onDelete: 'cascade' }),
    generation: integer('generation'),
    detail: jsonb('detail').$type<AiRunView>().notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolvedArticleId: uuid('resolved_article_id').references(() => kbArticles.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('ai_runs_ticket_idx').on(t.ticketId, t.generation),
    index('ai_runs_retention_idx').on(t.createdAt),
  ],
)

export const automationPolicy = helpdesk.table('automation_policy', {
  id: text('id').primaryKey(),
  version: integer('version').notNull().default(0),
  policy: jsonb('policy').$type<AutomationPolicy>().notNull().default(DEFAULT_AUTOMATION_POLICY),
  updatedBy: uuid('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }),
})
export const automationPolicyEvents = helpdesk.table('automation_policy_events', {
  id: uuid('id').primaryKey(),
  version: integer('version').notNull(),
  policy: jsonb('policy').$type<AutomationPolicy>().notNull(),
  actorId: uuid('actor_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})
export const automationEvaluations = helpdesk.table('automation_evaluations', {
  id: uuid('id').primaryKey(),
  detail: jsonb('detail').$type<AutomationEvaluation>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})
export const automationJobs = helpdesk.table(
  'automation_jobs',
  {
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    generation: integer('generation').notNull(),
    epoch: integer('epoch').notNull(),
    policyVersion: integer('policy_version').notNull(),
    mode: text('mode').$type<'shadow' | 'pilot'>().notNull(),
    state: automationJobStateEnum('state').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    nextAt: timestamp('next_at', { withTimezone: true }).notNull(),
    deadlineAt: timestamp('deadline_at', { withTimezone: true }).notNull(),
    leaseToken: uuid('lease_token'),
    leaseExpiresAt: timestamp('lease_expires_at', { withTimezone: true }),
    runId: uuid('run_id'),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('automation_jobs_generation_uq').on(t.ticketId, t.generation),
    index('automation_jobs_due_idx').on(t.state, t.nextAt),
    index('automation_jobs_deadline_idx').on(t.state, t.deadlineAt),
  ],
)
export const automationReservations = helpdesk.table(
  'automation_reservations',
  {
    id: uuid('id').primaryKey(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => automationJobs.id, { onDelete: 'cascade' }),
    attempt: integer('attempt').notNull(),
    accountId: uuid('account_id').notNull(),
    reservedMicros: integer('reserved_micros').notNull(),
    knownMicros: integer('known_micros'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('automation_reservations_attempt_uq').on(t.jobId, t.attempt),
    index('automation_reservations_date_idx').on(t.createdAt, t.accountId),
  ],
)
export const customerCommands = helpdesk.table(
  'customer_commands',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    key: uuid('key').notNull(),
    hash: text('hash').notNull(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id').references(() => ticketMessages.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('customer_commands_key_uq').on(t.accountId, t.key)],
)

/** Intenção e evidência privadas; conflito automático não finge afastamento por um operador. */
export const protectedHubReports = helpdesk.table(
  'protected_hub_reports',
  {
    requesterKind: text('requester_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    requesterId: uuid('requester_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    commandHash: text('command_hash').notNull(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    evidence: jsonb('evidence').$type<ProtectedHubStoredEvidence>().notNull(),
    evidenceSha256: text('evidence_sha256').notNull(),
    automaticConflicts: uuid('automatic_conflicts').array().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.requesterKind, t.requesterId, t.operationId] }),
    uniqueIndex('protected_hub_report_ticket_uq').on(t.ticketId),
    index('protected_hub_report_profile_reporter_idx')
      .on(sql`((${t.evidence}->'reporter'->>'subjectId')::uuid)`)
      .where(sql`${t.evidence}->'reporter'->>'subjectKind'='learner_profile'`),
    check(
      'protected_hub_report_kind_ck',
      sql`${t.requesterKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'protected_hub_report_hash_ck',
      sql`${t.commandHash} ~ '^[0-9a-f]{64}$' and ${t.evidenceSha256} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'protected_hub_report_reporter_ck',
      sql`((
        ${t.evidence}->'reporter'->>'subjectKind'=${t.requesterKind}
        and (${t.evidence}->'reporter'->>'subjectId')::uuid=${t.requesterId}
      ) or (
        ${t.requesterKind}='adult_account'
        and ${t.evidence}->'reporter'->>'subjectKind'='learner_profile'
        and (${t.evidence}->'reporter'->>'subjectId')::uuid is not null
        and ${t.evidence}->'reporter'->>'subjectCreatedAt' is not null
      )) is true`,
    ),
    check(
      'protected_hub_report_conflict_ck',
      sql`(${t.automaticConflicts}=case when ${t.evidence}->'evidence'->'author'->>'subjectKind'='adult_account' then array[(${t.evidence}->'evidence'->'author'->>'subjectId')::uuid] else array[]::uuid[] end) is true`,
    ),
  ],
)

export const aiFeedback = helpdesk.table(
  'ai_feedback',
  {
    id: uuid('id').primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .references(() => aiRuns.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id').notNull(),
    kind: text('kind').$type<AiFeedbackKind>().notNull(),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('ai_feedback_run_actor_kind_uq').on(t.runId, t.actorId, t.kind)],
)
export const messageEvidence = helpdesk.table(
  'message_evidence',
  {
    id: uuid('id').primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => ticketMessages.id, { onDelete: 'cascade' }),
    articleId: uuid('article_id')
      .notNull()
      .references(() => kbArticles.id),
    revisionId: uuid('revision_id')
      .notNull()
      .references(() => kbRevisions.id),
    chunkId: uuid('chunk_id')
      .notNull()
      .references(() => kbChunks.id),
    title: text('title').notNull(),
    section: text('section').notNull(),
    revisionNumber: integer('revision_number').notNull(),
  },
  (t) => [uniqueIndex('message_evidence_chunk_uq').on(t.messageId, t.chunkId)],
)

/** Human takeover is permanent for a ticket, so there is at most one handoff. */
export const automationHandoffs = helpdesk.table(
  'automation_handoffs',
  {
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    generation: integer('generation').notNull(),
    reason: text('reason').$type<HandoffReason>().notNull(),
    automationStartedAt: timestamp('automation_started_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('automation_handoffs_ticket_uq').on(t.ticketId),
    index('automation_handoffs_created_idx').on(t.createdAt),
  ],
)

export const resolutionEvents = helpdesk.table(
  'resolution_events',
  {
    id: uuid('id').primaryKey(),
    ticketId: uuid('ticket_id')
      .notNull()
      .references(() => tickets.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<'confirmed' | 'reopened'>().notNull(),
    automated: boolean('automated').notNull(),
    generation: integer('generation').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('resolution_events_created_idx').on(t.createdAt)],
)

// ── Operação da equipe (proposta de melhoria do admin, 03/12/2026) ───────────
// Dono, substituto e prazo de cada fila da Caixa; ausências com quem cobre; o "Passar para" de
// um item. Pessoas são snapshots do auth (id + nome), como `assigned_to` dos tickets.
// A lista do CHECK sai da mesma constante do core (as chaves são palavras fixas, sem aspas).
export const TEAM_QUEUE_SQL_VALUES = `(${TEAM_QUEUE_KEYS.map((key) => `'${key}'`).join(', ')})`
const TEAM_QUEUE_SQL_LIST = sql.raw(TEAM_QUEUE_SQL_VALUES)

export const teamMembers = helpdesk.table(
  'team_members',
  {
    userId: uuid('user_id').primaryKey(),
    name: text('name').notNull(),
    active: boolean('active').notNull(),
    plannedHours: integer('planned_hours').notNull(),
    reserveHours: integer('reserve_hours').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    updatedByName: text('updated_by_name').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'team_members_hours_ck',
      sql`${t.plannedHours} between 0 and 60 and ${t.reserveHours} between 0 and 60`,
    ),
    check('team_members_name_ck', sql`char_length(${t.name}) between 1 and 120`),
  ],
)

export const teamQueues = helpdesk.table(
  'team_queues',
  {
    key: text('key').$type<TeamQueueKey>().primaryKey(),
    ownerUserId: uuid('owner_user_id'),
    ownerName: text('owner_name'),
    substituteUserId: uuid('substitute_user_id'),
    substituteName: text('substitute_name'),
    deadlineHours: integer('deadline_hours').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    updatedByName: text('updated_by_name').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('team_queues_key_ck', sql`${t.key} in ${TEAM_QUEUE_SQL_LIST}`),
    check(
      'team_queues_deadline_ck',
      sql`${t.deadlineHours} between 1 and ${sql.raw(String(MAX_TEAM_QUEUE_DEADLINE_HOURS))}`,
    ),
    check('team_queues_owner_ck', sql`(${t.ownerUserId} is null) = (${t.ownerName} is null)`),
    check(
      'team_queues_substitute_ck',
      sql`(${t.substituteUserId} is null) = (${t.substituteName} is null)`,
    ),
    check(
      'team_queues_distinct_ck',
      sql`${t.ownerUserId} is null or ${t.substituteUserId} is null or ${t.ownerUserId} <> ${t.substituteUserId}`,
    ),
  ],
)

export const teamAbsences = helpdesk.table(
  'team_absences',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    userName: text('user_name').notNull(),
    startsOn: date('starts_on', { mode: 'string' }).notNull(),
    endsOn: date('ends_on', { mode: 'string' }).notNull(),
    coveredByUserId: uuid('covered_by_user_id'),
    coveredByName: text('covered_by_name'),
    note: text('note'),
    createdBy: uuid('created_by').notNull(),
    createdByName: text('created_by_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('team_absences_range_ck', sql`${t.startsOn} <= ${t.endsOn}`),
    check(
      'team_absences_cover_ck',
      sql`(${t.coveredByUserId} is null) = (${t.coveredByName} is null)`,
    ),
    check(
      'team_absences_cover_other_ck',
      sql`${t.coveredByUserId} is null or ${t.coveredByUserId} <> ${t.userId}`,
    ),
    index('team_absences_ends_idx').on(t.endsOn),
  ],
)

export const teamItemAssignments = helpdesk.table(
  'team_item_assignments',
  {
    itemKey: text('item_key').primaryKey(),
    queue: text('queue').$type<TeamQueueKey>().notNull(),
    assigneeUserId: uuid('assignee_user_id').notNull(),
    assigneeName: text('assignee_name').notNull(),
    assignedBy: uuid('assigned_by').notNull(),
    assignedByName: text('assigned_by_name').notNull(),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('team_item_assignments_queue_ck', sql`${t.queue} in ${TEAM_QUEUE_SQL_LIST}`),
    check('team_item_assignments_key_ck', sql`char_length(${t.itemKey}) between 3 and 300`),
    index('team_item_assignments_assigned_idx').on(t.assignedAt),
  ],
)

/** A configuração da equipe (uma linha só): a cotação do dólar dos custos (Lote 13). */
export const teamSettings = helpdesk.table(
  'team_settings',
  {
    key: text('key').primaryKey(),
    usdBrlRateCents: integer('usd_brl_rate_cents').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    updatedByName: text('updated_by_name').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('team_settings_key_ck', sql`${t.key} = 'equipe'`),
    check(
      'team_settings_rate_ck',
      sql`${t.usdBrlRateCents} between ${sql.raw(String(MIN_USD_BRL_RATE_CENTS))} and ${sql.raw(String(MAX_USD_BRL_RATE_CENTS))}`,
    ),
  ],
)

// ── Revisão da semana (melhoria do admin, Lote 14) ───────────────────────────
// A semana é a segunda-feira de São Paulo. A linha da semana só nasce quando ela é fechada, com
// os sinais congelados; combinados e aprendizados são gravados enquanto ela está aberta.

export const weeklyReviews = helpdesk.table(
  'weekly_reviews',
  {
    weekStart: date('week_start', { mode: 'string' }).primaryKey(),
    signals: jsonb('signals').$type<WeeklySignals>().notNull(),
    closedBy: uuid('closed_by').notNull(),
    closedByName: text('closed_by_name').notNull(),
    closedAt: timestamp('closed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('weekly_reviews_monday_ck', sql`extract(isodow from ${t.weekStart}) = 1`),
    check('weekly_reviews_signals_ck', sql`jsonb_typeof(${t.signals}) = 'object'`),
  ],
)

export const weeklyAgreements = helpdesk.table(
  'weekly_agreements',
  {
    id: uuid('id').primaryKey(),
    weekStart: date('week_start', { mode: 'string' }).notNull(),
    text: text('text').notNull(),
    ownerUserId: uuid('owner_user_id').notNull(),
    ownerName: text('owner_name').notNull(),
    dueOn: date('due_on', { mode: 'string' }),
    state: text('state').$type<WeeklyAgreementState>().notNull(),
    createdBy: uuid('created_by').notNull(),
    createdByName: text('created_by_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedBy: uuid('updated_by').notNull(),
    updatedByName: text('updated_by_name').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('weekly_agreements_monday_ck', sql`extract(isodow from ${t.weekStart}) = 1`),
    check('weekly_agreements_text_ck', sql`char_length(${t.text}) between 3 and 300`),
    check('weekly_agreements_state_ck', sql`${t.state} in ('aberto', 'feito', 'cancelado')`),
    index('weekly_agreements_week_idx').on(t.weekStart),
    index('weekly_agreements_open_idx').on(t.state, t.weekStart),
  ],
)

export const weeklyLearnings = helpdesk.table(
  'weekly_learnings',
  {
    id: uuid('id').primaryKey(),
    weekStart: date('week_start', { mode: 'string' }).notNull(),
    text: text('text').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdByName: text('created_by_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('weekly_learnings_monday_ck', sql`extract(isodow from ${t.weekStart}) = 1`),
    check('weekly_learnings_text_ck', sql`char_length(${t.text}) between 3 and 500`),
    index('weekly_learnings_week_idx').on(t.weekStart),
  ],
)

// ── Horas da equipe (melhoria do admin, Lote 15) ─────────────────────────────
// Cada pessoa registra as próprias horas por semana e frente, em décimos de hora.
export const TEAM_HOUR_FRONT_SQL_VALUES = `(${TEAM_HOUR_FRONTS.map((front) => `'${front}'`).join(', ')})`

export const teamHours = helpdesk.table(
  'team_hours',
  {
    userId: uuid('user_id').notNull(),
    userName: text('user_name').notNull(),
    weekStart: date('week_start', { mode: 'string' }).notNull(),
    front: text('front').$type<TeamHourFront>().notNull(),
    hoursTenths: integer('hours_tenths').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.weekStart, t.front] }),
    check('team_hours_monday_ck', sql`extract(isodow from ${t.weekStart}) = 1`),
    check('team_hours_front_ck', sql`${t.front} in ${sql.raw(TEAM_HOUR_FRONT_SQL_VALUES)}`),
    check('team_hours_tenths_ck', sql`${t.hoursTenths} between 0 and 600`),
    index('team_hours_week_idx').on(t.weekStart),
  ],
)

/** Base imutável capturada apenas na primeira submissão da semana corrente. */
export const teamWeekCapacity = helpdesk.table(
  'team_week_capacity',
  {
    weekStart: date('week_start', { mode: 'string' }).primaryKey(),
    capturedAt: timestamp('captured_at', { withTimezone: true })
      .notNull()
      .default(sql`clock_timestamp()`),
    members: jsonb('members').$type<TeamCapacityMember[]>().notNull(),
  },
  (t) => [
    check('team_week_capacity_monday_ck', sql`extract(isodow from ${t.weekStart}) = 1`),
    check(
      'team_week_capacity_members_ck',
      sql`jsonb_typeof(${t.members}) = 'array' and jsonb_array_length(${t.members}) between 1 and 1000`,
    ),
  ],
)

/**
 * Recibos do par helpdesk na exclusão definitiva do perfil da criança (06/12/2026). Sem FK: é o
 * registro mínimo que fica (contagens, sem conteúdo). Um por operação do Auth.
 */
export const learnerRemovalPeerReceipts = helpdesk.table(
  'learner_removal_peer_receipts',
  {
    operationId: uuid('operation_id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    requestHash: text('request_hash').notNull(),
    receipt: jsonb('receipt')
      .$type<import('@sistemazero/core/account-removal/learner').LearnerRemovalPeerReceipt>()
      .notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'helpdesk_learner_removal_receipts_ck',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and jsonb_typeof(${t.receipt})='object'`,
    ),
  ],
)

export const schema = {
  learnerRemovalPeerReceipts,
  teamMembers,
  teamSettings,
  teamHours,
  teamWeekCapacity,
  weeklyReviews,
  weeklyAgreements,
  weeklyLearnings,
  teamQueues,
  teamAbsences,
  teamItemAssignments,
  automationHandoffs,
  resolutionEvents,
  messageEvidence,
  automationPolicy,
  automationPolicyEvents,
  automationEvaluations,
  automationJobs,
  automationReservations,
  customerCommands,
  protectedHubReports,
  aiRuns,
  aiFeedback,
  gmailConnections,
  tickets,
  ticketMessages,
  portalNotificationOutbox,
  kbArticles,
  kbRevisions,
  kbChunks,
  kbPublicationEvents,
  settings,
  oauthStates,
}
