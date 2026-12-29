import type {
  ConnectionView as SharedConnectionView,
  CustomerTicketMessageView as SharedCustomerMessageView,
  CustomerTicketView as SharedCustomerTicketView,
  KbArticleView as SharedKbArticleView,
  MessageView as SharedMessageView,
  SettingsView as SharedSettingsView,
  TicketView as SharedTicketView,
} from '@sistemazero/helpdesk-contracts'
import {
  HANDOFF_REASONS,
  type PublicCitation,
  queueOfTicket,
} from '@sistemazero/helpdesk-contracts'
import type { GmailConnection } from '../domain/connection/gmail-connection'
import type { KbArticle } from '../domain/kb/kb-article'
import type { HelpdeskSettings } from '../domain/settings/settings'
import type { Ticket } from '../domain/ticket/ticket'
import type { TicketMessage } from '../domain/ticket/ticket-message'
import { ticketSla } from '../domain/ticket/ticket-sla'

const iso = (d: Date | null): string | null => (d ? d.toISOString() : null)

export function toTicketView(ticket: Ticket, now?: Date): SharedTicketView {
  const sla = now ? ticketSla(ticket, now) : null
  return {
    replyChannel: ticket.source === 'portal' && ticket.gmailThreadId === null ? 'portal' : 'email',
    handlingMode: ticket.handlingMode,
    handoffReason: ticket.handoffReason,
    id: ticket.id,
    version: ticket.version,
    source: ticket.source,
    subject: ticket.subject,
    status: ticket.status,
    category: ticket.category,
    categoryManual: ticket.categoryManual,
    priority: ticket.priority,
    purpose: ticket.purpose,
    protection: ticket.protection,
    requesterKind: ticket.requesterKind,
    requesterName: ticket.requesterName,
    requesterEmail: ticket.requesterEmail,
    assignedTo: ticket.assignedTo,
    assignedToName: ticket.assignedToName,
    firstMessageAt: ticket.firstMessageAt.toISOString(),
    lastMessageAt: ticket.lastMessageAt.toISOString(),
    lastInboundAt: iso(ticket.lastInboundAt),
    messageCount: ticket.messageCount,
    aiSummary: ticket.aiSummary,
    aiSummaryAt: iso(ticket.aiSummaryAt),
    aiDraftRunId: ticket.aiDraftRunId,
    aiDraft: ticket.aiDraft,
    aiDraftAt: iso(ticket.aiDraftAt),
    aiDraftEdited: ticket.aiDraftEdited,
    aiClassification: ticket.aiClassification,
    aiGeneration: ticket.aiGeneration,
    aiStatus: ticket.aiStatus,
    sla: sla
      ? {
          state: sla.state,
          priority: sla.priority,
          targetMinutes: sla.targetMinutes,
          deadlineAt: sla.deadlineAt.toISOString(),
          remainingMinutes: sla.remainingMinutes,
        }
      : null,
    triage: ticket.triage,
    triageRule: ticket.triageRule,
    triagedAt: iso(ticket.triagedAt),
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  }
}
export type TicketView = SharedTicketView

export function toMessageView(message: TicketMessage): SharedMessageView {
  return {
    aiRunId: message.aiRunId,
    draftEdited: message.draftEdited,
    id: message.id,
    ticketId: message.ticketId,
    kind: message.kind,
    visibility: message.visibility,
    direction: message.direction,
    triage: message.triage,
    triageRule: message.triageRule,
    sentVia: message.sentVia,
    deliveryState: message.deliveryState,
    deliveryLastError: message.deliveryLastError,
    fromEmail: message.fromEmail,
    fromName: message.fromName,
    toEmails: message.toEmails,
    ccEmails: message.ccEmails,
    subject: message.subject,
    bodyText: message.bodyText,
    bodyHtml: message.bodyHtml,
    snippet: message.snippet,
    attachments: message.attachments,
    gmailInternalDate: iso(message.gmailInternalDate),
    createdBy: message.createdBy,
    createdByName: message.createdByName,
    createdAt: message.createdAt.toISOString(),
  }
}
export type MessageView = SharedMessageView

/**
 * Projeção do PORTAL do cliente. Deliberadamente estreita: o `toTicketView` é a
 * ficha da EQUIPE e carrega coisa que o cliente não pode ver — o rascunho da IA
 * (uma resposta que humano nenhum aprovou), o resumo e a classificação
 * (confiança, sentimento, flags), o responsável interno, a prioridade e o SLA.
 * ⚠️ O repositório do portal faz `select()` sem projeção, então o filtro tem que
 * ser AQUI; e o BFF do member-shell repassa o corpo verbatim, então o que entra
 * nesta função é exatamente o que chega ao navegador do cliente. A forma espelha
 * `CustomerTicketView` do member-shell, que é o contrato do único consumidor.
 */
export function toCustomerTicketView(ticket: Ticket): SharedCustomerTicketView {
  return {
    handlingMode: ticket.handlingMode,
    assistantState: ['resolved', 'closed'].includes(ticket.status)
      ? 'resolved'
      : ticket.handlingMode === 'assistant'
        ? ticket.status === 'waiting'
          ? 'waiting_customer'
          : 'thinking'
        : 'human',
    handoffMessage: ticket.handoffReason ? HANDOFF_REASONS[ticket.handoffReason] : null,
    id: ticket.id,
    version: ticket.version,
    source: ticket.source,
    subject: ticket.subject,
    status: ticket.status,
    category: ticket.category,
    purpose: ticket.purpose,
    // Lote 6 (16/12/2026): a fila do cliente é derivada, não gravada.
    queue: queueOfTicket(ticket),
    lastMessageAt: ticket.lastMessageAt.toISOString(),
    messageCount: ticket.messageCount,
    createdAt: ticket.createdAt.toISOString(),
  }
}
export type CustomerTicketView = SharedCustomerTicketView

/**
 * Mensagem como o cliente a vê. Fora ficam os campos de bastidor: `sentVia`,
 * `deliveryState`/`deliveryLastError` (texto de erro interno), o `createdBy` da
 * equipe, os cabeçalhos de e-mail e o `gmailInternalDate`. A visibilidade
 * `internal` já é barrada antes, no service — esta função é a segunda tranca.
 */
export function toCustomerMessageView(
  message: TicketMessage,
  citations: PublicCitation[] = [],
): SharedCustomerMessageView {
  if (message.visibility !== 'customer' || message.kind === 'note') {
    throw new Error('Mensagem interna não pode ser projetada para o portal')
  }
  return {
    authorKind:
      message.direction !== 'outbound'
        ? 'customer'
        : message.sentVia === 'ai'
          ? 'assistant'
          : 'team',
    citations,
    id: message.id,
    ticketId: message.ticketId,
    kind: message.kind,
    visibility: message.visibility,
    direction: message.direction,
    fromName: message.fromName,
    bodyText: message.bodyText,
    createdAt: message.createdAt.toISOString(),
  }
}
export type CustomerMessageView = SharedCustomerMessageView

export function toKbArticleView(article: KbArticle): SharedKbArticleView {
  return {
    id: article.id,
    version: article.version,
    title: article.title,
    content: article.content,
    published: article.publishedRevisionId !== null,
    draftRevisionId: article.draftRevisionId,
    publishedRevisionId: article.publishedRevisionId,
    audience: article.audience,
    product: article.product,
    ownerName: article.ownerName,
    origin: article.origin,
    validUntil: iso(article.validUntil),
    archived: article.archived,
    createdBy: article.createdBy,
    createdByName: article.createdByName,
    createdAt: article.createdAt.toISOString(),
    updatedAt: article.updatedAt.toISOString(),
  }
}
export type KbArticleView = SharedKbArticleView

export function toSettingsView(settings: HelpdeskSettings): SharedSettingsView {
  return {
    signature: settings.signature,
    triageRules: {
      ignoredSenders: [...settings.triageRules.ignoredSenders],
      internalDomains: [...settings.triageRules.internalDomains],
    },
    updatedAt: iso(settings.updatedAt),
  }
}
export type SettingsView = SharedSettingsView

/** NUNCA expõe `*_enc` (tokens cifrados ficam no banco e na memória do serviço). */
export function toConnectionView(connection: GmailConnection | null): SharedConnectionView {
  if (!connection || connection.status === 'revoked' || connection.status === 'disabled') {
    return { connected: false as const }
  }
  return {
    connected: true as const,
    emailAddress: connection.emailAddress,
    status: connection.status,
    lastSyncAt: iso(connection.lastSyncAt),
    lastSyncError: connection.lastSyncError,
    connectedAt: connection.createdAt.toISOString(),
  }
}
export type ConnectionView = SharedConnectionView
