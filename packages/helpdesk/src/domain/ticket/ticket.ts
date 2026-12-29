import {
  type AiClassificationView,
  type AiStatus,
  type HandlingMode,
  type HandoffReason,
  TICKET_CATEGORIES as SHARED_TICKET_CATEGORIES,
  TICKET_STATUSES as SHARED_TICKET_STATUSES,
  type TicketCategory,
  type TicketPortal,
  type TicketPriority,
  type TicketProtection,
  type TicketPurpose,
  type TicketRequesterKind,
  type TicketSource,
  type TicketStatus,
  type TriageKind,
} from '@sistemazero/helpdesk-contracts'

export type {
  AiStatus,
  KbCoverage,
  Sentiment,
  TicketCategory,
  TicketPortal,
  TicketPriority,
  TicketProtection,
  TicketPurpose,
  TicketRequesterKind,
  TicketSource,
  TicketStatus,
  TriageKind,
} from '@sistemazero/helpdesk-contracts'

/** Saída estruturada da classificação (persistida como jsonb). */
export type AiClassification = AiClassificationView

export interface Ticket {
  handlingMode: HandlingMode
  handlingEpoch: number
  humanTakeover: boolean
  automationStartedAt: Date | null
  humanSlaStartedAt: Date | null
  handoffReason: HandoffReason | null
  automationReplies: number
  automationClarifications: number
  id: string
  version: number
  /** Thread do Gmail quando a conversa já passou por e-mail (unique quando presente). */
  gmailThreadId: string | null
  source: TicketSource
  /**
   * App que abriu o chamado pelo portal — decide o link do aviso de resposta
   * (os dois levam à Ajuda do Família desde o corte da área dos pais). Injetado pelo BFF, nunca lido do
   * corpo do cliente. Nulo em e-mail e no legado (o aviso cai no adulto).
   */
  portal: TicketPortal | null
  subject: string
  status: TicketStatus
  /** Instante da transição para terminal; não muda em patches/IA posteriores. */
  resolvedAt: Date | null
  category: TicketCategory | null
  /** Categoria escolhida por humano NUNCA é sobrescrita pela IA. */
  categoryManual: boolean
  priority: TicketPriority | null
  /** P1-14: canal próprio. Privacidade e denúncia são protegidos (só admin, sem IA). */
  purpose: TicketPurpose
  protection: TicketProtection
  /** Sujeito do atendimento formal: a conta (padrão) ou o perfil no relato da criança. */
  subjectKind: 'account' | 'family' | 'profile' | 'order' | 'security_case'
  subjectId: string | null
  requesterKind: TicketRequesterKind
  /** Só no relato protegido da criança: o perfil que relatou, nunca a conta responsável. */
  requesterProfileId: string | null
  requesterName: string | null
  /** Nulo só no relato protegido da criança (sem e-mail e sem resposta por e-mail). */
  requesterEmail: string | null
  /** Conta autenticada que abriu o chamado no portal; nunca vem do corpo HTTP. */
  requesterAccountId: string | null
  assignedTo: string | null
  assignedToName: string | null
  firstMessageAt: Date
  lastMessageAt: Date
  lastInboundAt: Date | null
  messageCount: number
  aiSummary: string | null
  aiSummaryAt: Date | null
  aiDraftRunId: string | null
  aiDraft: string | null
  aiDraftAt: Date | null
  aiDraftEdited: boolean
  aiClassification: AiClassification | null
  /** Revisão da conversa usada como compare-and-set das escritas assíncronas da IA. */
  aiGeneration: number
  aiStatus: AiStatus
  aiNextAttemptAt: Date | null
  aiAttempts: number
  aiLastError: string | null
  /**
   * `human` = atendimento (fila, SLA, IA, painel). Qualquer outro valor = ticket
   * triado na chegada ou rebaixado pela equipe: nasce/fica `closed`, sem SLA nem
   * IA, visível só no filtro "Automáticos". Ver `ticket-triage.ts`.
   */
  triage: TriageKind
  /** Regra que decidiu; `manual:*` é decisão humana e nunca é re-triada. */
  triageRule: string | null
  /** Instante da triagem para fora da fila; null em atendimento. */
  triagedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

/** Escopo do chamado comum (e-mail e portal de atendimento geral). */
export const STANDARD_TICKET_SCOPE = {
  purpose: 'support' as TicketPurpose,
  protection: 'standard' as TicketProtection,
  subjectKind: 'account' as Ticket['subjectKind'],
  subjectId: null as string | null,
  requesterKind: 'adult_account' as TicketRequesterKind,
  requesterProfileId: null as string | null,
}

/** Caso protegido: fora da IA, da resposta automática e da equipe comum. */
export function isProtectedTicket(ticket: Pick<Ticket, 'protection'>): boolean {
  return ticket.protection === 'protected'
}

export const TICKET_STATUSES = SHARED_TICKET_STATUSES
export const TICKET_CATEGORIES = SHARED_TICKET_CATEGORIES

export function isTerminalTicketStatus(status: TicketStatus): boolean {
  return status === 'resolved' || status === 'closed'
}

/**
 * Mensagem HUMANA do cliente num ticket de atendimento: aguardando/encerrado
 * volta a aberto. Fonte única da regra que o SQL da ingestão e do portal replica.
 */
export function statusOnInbound(current: TicketStatus): TicketStatus {
  return current === 'waiting' || current === 'resolved' || current === 'closed' ? 'open' : current
}

/** Resposta da equipe: novo/aberto passam a aguardar o cliente. */
export function statusOnOutbound(current: TicketStatus): TicketStatus {
  return current === 'new' || current === 'open' ? 'waiting' : current
}
