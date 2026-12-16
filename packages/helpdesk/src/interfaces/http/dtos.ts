import {
  CUSTOMER_TICKET_QUEUES,
  KNOWLEDGE_AUDIENCES,
  KNOWLEDGE_PRODUCTS,
  TICKET_CATEGORIES,
  TICKET_PORTALS,
  TICKET_PRIORITIES,
  TICKET_PURPOSES,
  TICKET_STATUSES,
  TRIAGE_FILTERS,
} from '@sistemazero/helpdesk-contracts'
import { t } from 'elysia'

// Ids que vão a colunas `uuid` validam o FORMATO na borda — um id lixo chegaria
// ao Postgres como 22P02 e viraria 500 INTERNAL_ERROR (padrão do members/hub).
const UUID_PATTERN = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
const UUID = t.String({ pattern: UUID_PATTERN })

export const IdParams = t.Object({ id: UUID })

const VERSION = t.Integer({ minimum: 0 })

// ── Tickets ──────────────────────────────────────────────────────────────────
const TICKET_STATUS = t.Union(TICKET_STATUSES.map((value) => t.Literal(value)))

const TICKET_CATEGORY = t.Union(TICKET_CATEGORIES.map((value) => t.Literal(value)))

const TICKET_PRIORITY = t.Union(TICKET_PRIORITIES.map((value) => t.Literal(value)))

// Fila do cliente (lote 6): os três cartões "Falar com a equipe" da Ajuda adulta.
const CUSTOMER_TICKET_QUEUE = t.Union(CUSTOMER_TICKET_QUEUES.map((value) => t.Literal(value)))

// Área do aluno que abriu o chamado (espelha o `audience` do member-shell).
const TICKET_PORTAL = t.Union(TICKET_PORTALS.map((value) => t.Literal(value)))
// P1-14: canal próprio escolhido no portal; o servidor classifica a finalidade.
const TICKET_PURPOSE = t.Union(TICKET_PURPOSES.map((value) => t.Literal(value)))
const TICKET_SLA_FILTER = t.Union([
  t.Literal('attention'),
  t.Literal('at_risk'),
  t.Literal('breached'),
])
const TICKET_ASSIGNMENT_FILTER = t.Union([t.Literal('assigned'), t.Literal('unassigned')])
const TICKET_QUEUE_FILTER = t.Literal('unassigned')
// Ausente = `human` (a fila padrão esconde os triados); `automated` mostra só eles.
const TICKET_TRIAGE_FILTER = t.Union(TRIAGE_FILTERS.map((value) => t.Literal(value)))
// Só as duas decisões humanas entram de fora (nunca `bounce`/`bulk`/… à mão).
const TICKET_TRIAGE_DECISION = t.Union([t.Literal('human'), t.Literal('system')])

export const TicketsQuery = t.Object({
  handlingMode: t.Optional(t.Union([t.Literal('human'), t.Literal('assistant')])),
  status: t.Optional(TICKET_STATUS),
  category: t.Optional(TICKET_CATEGORY),
  triage: t.Optional(TICKET_TRIAGE_FILTER),
  sla: t.Optional(TICKET_SLA_FILTER),
  assignment: t.Optional(TICKET_ASSIGNMENT_FILTER),
  queue: t.Optional(TICKET_QUEUE_FILTER),
  q: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  requesterEmail: t.Optional(
    t.String({ minLength: 3, maxLength: 320, pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' }),
  ),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  cursor: t.Optional(t.String({ minLength: 1, maxLength: 1024 })),
  protection: t.Optional(t.Union([t.Literal('standard'), t.Literal('protected')])),
})

/** P1-14: afastar uma pessoa da equipe de um caso protegido (citada ou em conflito). */
export const TicketExclusionBody = t.Object(
  {
    accountId: UUID,
    reason: t.Union([t.Literal('accused'), t.Literal('conflict')]),
  },
  { additionalProperties: false },
)

export const TicketPatchBody = t.Object({
  status: t.Optional(TICKET_STATUS),
  category: t.Optional(t.Union([TICKET_CATEGORY, t.Null()])),
  priority: t.Optional(t.Union([TICKET_PRIORITY, t.Null()])),
  assignToMe: t.Optional(t.Boolean()),
  triage: t.Optional(TICKET_TRIAGE_DECISION),
  version: VERSION,
})

export const ReplyBody = t.Object({
  draftRunId: t.Optional(t.Union([UUID, t.Null()])),
  body: t.String({ minLength: 1, maxLength: 50_000 }),
  version: VERSION,
})

export const DeliveryParams = t.Object({ id: UUID, messageId: UUID })
/** Confirmação explícita: a equipe aceita o risco residual antes de reenviar. */
export const DeliveryDiscardBody = t.Object({
  confirmation: t.Literal('delivery-not-confirmed'),
})

export const NoteBody = t.Object({
  body: t.String({ minLength: 1, maxLength: 10_000 }),
})

// ── Portal do responsável ───────────────────────────────────────────────────
export const CustomerTicketsQuery = t.Object({
  status: t.Optional(TICKET_STATUS),
  queue: t.Optional(CUSTOMER_TICKET_QUEUE),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 50 })),
  cursor: t.Optional(t.String({ minLength: 1, maxLength: 256 })),
})

// ⚠️ SEM `additionalProperties: false`: o Elysia normaliza e DESCARTA campo fora do
// DTO, e é isso que deixa app e helpdesk deployarem em qualquer ordem (o BFF
// manda `portal` antes de o helpdesk conhecê-lo → ignorado, não 422).
export const CustomerTicketCreateBody = t.Object({
  idempotencyKey: UUID,
  subject: t.String({ minLength: 3, maxLength: 300 }),
  body: t.String({ minLength: 1, maxLength: 10_000 }),
  category: t.Optional(TICKET_CATEGORY),
  // Injetado pelo BFF a partir da config compilada do app (o cliente não escolhe).
  portal: t.Optional(TICKET_PORTAL),
  purpose: t.Optional(TICKET_PURPOSE),
  // Lote 6: a fila escolhida no cartão. O serviço converte para purpose + category; se vier
  // junto de purpose/category que apontam para outro lugar, 400 CUSTOMER_TICKET_QUEUE_MISMATCH.
  queue: t.Optional(CUSTOMER_TICKET_QUEUE),
})

/**
 * P1-14: relato protegido da criança. Estrito: nada de acusado, responsável ou destinatário no
 * corpo; a equipe protegida faz a triagem.
 */
export const LearnerReportBody = t.Object(
  {
    idempotencyKey: UUID,
    body: t.String({ minLength: 1, maxLength: 4_000 }),
    about: t.Optional(
      t.Union([t.Literal('adult'), t.Literal('child'), t.Literal('content'), t.Literal('other')]),
    ),
  },
  { additionalProperties: false },
)

export const CustomerTicketMessageBody = t.Object({
  idempotencyKey: UUID,
  body: t.String({ minLength: 1, maxLength: 10_000 }),
})

// ── Base de conhecimento ─────────────────────────────────────────────────────
export const KbQuery = t.Object({
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Numeric({ minimum: 0, maximum: 1_000_000 })),
})

const KnowledgeFields = {
  audience: t.Optional(t.Union(KNOWLEDGE_AUDIENCES.map((v) => t.Literal(v)))),
  product: t.Optional(t.Union(KNOWLEDGE_PRODUCTS.map((v) => t.Literal(v)))),
  ownerName: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
  origin: t.Optional(t.String({ minLength: 1, maxLength: 1000 })),
  validUntil: t.Optional(t.Union([t.String({ format: 'date-time' }), t.Null()])),
}
export const KbCreateBody = t.Object(
  {
    title: t.String({ minLength: 1, maxLength: 300 }),
    content: t.String({ minLength: 1, maxLength: 50_000 }),
    ...KnowledgeFields,
  },
  { additionalProperties: false },
)

export const KbPatchBody = t.Object(
  {
    title: t.Optional(t.String({ minLength: 1, maxLength: 300 })),
    content: t.Optional(t.String({ minLength: 1, maxLength: 50_000 })),
    ...KnowledgeFields,
    version: VERSION,
  },
  { additionalProperties: false },
)
export const KbPublishBody = t.Object(
  { revisionId: UUID, version: VERSION },
  { additionalProperties: false },
)
export const KbRetryBody = t.Object({ revisionId: UUID }, { additionalProperties: false })
export const KbVersionBody = t.Object({ version: VERSION }, { additionalProperties: false })
export const KbSearchQuery = t.Object({
  query: t.String({ minLength: 1, maxLength: 2000 }),
  audience: t.Union(KNOWLEDGE_AUDIENCES.map((v) => t.Literal(v))),
  product: t.Union(KNOWLEDGE_PRODUCTS.map((v) => t.Literal(v))),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 12 })),
})

// ── OAuth / Conexão ──────────────────────────────────────────────────────────
export const ProviderParams = t.Object({
  provider: t.String({ minLength: 1, maxLength: 20, pattern: '^[a-z]+$' }),
})

// O Google anexa params extras (scope/authuser/prompt) — não rejeitar.
export const OAuthCallbackQuery = t.Object(
  {
    code: t.Optional(t.String({ maxLength: 2000 })),
    state: t.Optional(t.String({ maxLength: 200 })),
    error: t.Optional(t.String({ maxLength: 200 })),
  },
  { additionalProperties: true },
)

// ── Configurações ────────────────────────────────────────────────────────────
// Forma na borda; a semântica (endereço ou `@dominio`, minúsculas, duplicatas,
// domínio interno obrigatório) é do service (`normalizeTriageRules` → 400).
const TriageRulesBody = t.Object(
  {
    ignoredSenders: t.Array(t.String({ maxLength: 254 }), { maxItems: 500 }),
    internalDomains: t.Array(t.String({ maxLength: 254 }), { maxItems: 100 }),
  },
  { additionalProperties: false },
)

export const SettingsPatchBody = t.Object(
  {
    signature: t.Optional(t.String({ maxLength: 2000 })),
    triageRules: t.Optional(TriageRulesBody),
  },
  { additionalProperties: false },
)
