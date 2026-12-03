import type { ProtectedRequester } from '../../domain/ports/protected-hub-report.port'
import { initialHandling } from '../../domain/ticket/automation'
import type { Ticket } from '../../domain/ticket/ticket'
import type { TicketMessage } from '../../domain/ticket/ticket-message'

/** Mesmo caso protegido: nenhum perfil fictício, e-mail infantil ou ator de sistema. */
export function protectedTicketDraft(input: {
  requester: ProtectedRequester
  ticketId: string
  messageId: string
  subject: string
  body: string
  at: Date
}) {
  const { requester: r, ticketId, subject, body, at } = input,
    child = r.kind === 'learner_profile'
  const ticket: Ticket = {
    id: ticketId,
    version: 0,
    gmailThreadId: null,
    source: 'portal',
    portal: child ? 'kids' : 'adult',
    subject,
    status: 'new',
    resolvedAt: null,
    category: 'outro',
    categoryManual: true,
    priority: 'alta',
    purpose: 'safety',
    protection: 'protected',
    subjectKind: child ? 'profile' : 'account',
    subjectId: r.id,
    requesterKind: r.kind,
    requesterProfileId: child ? r.id : null,
    requesterName: r.kind === 'adult_account' ? r.name : null,
    requesterEmail: r.kind === 'adult_account' ? r.email : null,
    requesterAccountId: r.kind === 'adult_account' ? r.id : null,
    assignedTo: null,
    assignedToName: null,
    firstMessageAt: at,
    lastMessageAt: at,
    lastInboundAt: at,
    messageCount: 1,
    aiSummary: null,
    aiSummaryAt: null,
    aiDraftRunId: null,
    aiDraft: null,
    aiDraftAt: null,
    aiDraftEdited: false,
    aiClassification: null,
    ...initialHandling(),
    aiGeneration: 1,
    aiStatus: 'skipped',
    aiNextAttemptAt: null,
    aiAttempts: 0,
    aiLastError: null,
    triage: 'human',
    triageRule: null,
    triagedAt: null,
    createdAt: at,
    updatedAt: at,
  }
  const message: TicketMessage = {
    id: input.messageId,
    ticketId,
    kind: 'portal',
    visibility: 'customer',
    gmailMessageId: null,
    rfc822MessageId: null,
    deliveryState: null,
    deliveryLastError: null,
    direction: 'inbound',
    sentVia: 'customer',
    fromEmail: r.kind === 'adult_account' ? r.email : null,
    fromName: r.kind === 'adult_account' ? r.name : null,
    toEmails: child ? [] : ['contato@sistemazero.com.br'],
    ccEmails: [],
    subject,
    bodyText: body,
    aiRunId: null,
    draftEdited: null,
    bodyHtml: null,
    snippet: body.slice(0, 500),
    attachments: [],
    isAutoreply: false,
    triage: 'human',
    triageRule: null,
    gmailInternalDate: null,
    createdBy: null,
    createdByName: null,
    createdAt: at,
  }
  return { ticket, message }
}
