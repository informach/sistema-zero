import { DomainError } from '@sistemazero/core/errors'
export class SourceUnavailableError extends DomainError {
  readonly code = 'SOURCE_UNAVAILABLE'
  constructor() {
    super('Esta fonte não está mais disponível para consulta.')
  }
}

// ── Não encontrado (404) ─────────────────────────────────────────────────────
export class TicketNotFoundError extends DomainError {
  readonly code = 'TICKET_NOT_FOUND'
  constructor(message = 'Ticket não encontrado') {
    super(message)
  }
}
export class KbArticleNotFoundError extends DomainError {
  readonly code = 'KB_ARTICLE_NOT_FOUND'
  constructor(message = 'Artigo não encontrado') {
    super(message)
  }
}

// ── Validação (400) ──────────────────────────────────────────────────────────
export class CustomerTicketCursorInvalidError extends DomainError {
  readonly code = 'CUSTOMER_TICKET_CURSOR_INVALID'
  constructor(message = 'Cursor de paginação inválido; atualize a lista e tente novamente') {
    super(message)
  }
}
/** Fila do cliente (lote 6) junto de `purpose`/`category` que apontam para outro lugar. */
export class CustomerTicketQueueMismatchError extends DomainError {
  readonly code = 'CUSTOMER_TICKET_QUEUE_MISMATCH'
  constructor(message = 'O assunto escolhido não combina com o canal ou a categoria do chamado') {
    super(message)
  }
}
export class TicketCursorInvalidError extends DomainError {
  readonly code = 'TICKET_CURSOR_INVALID'
  constructor(message = 'Cursor da fila inválido; atualize a lista e tente novamente') {
    super(message)
  }
}
export class TriageRulesInvalidError extends DomainError {
  readonly code = 'TRIAGE_RULES_INVALID'
  constructor(message = 'Regras de triagem inválidas') {
    super(message)
  }
}

// ── Conflito (409) ───────────────────────────────────────────────────────────
export class ConcurrencyConflictError extends DomainError {
  readonly code = 'CONCURRENCY_CONFLICT'
  constructor(message = 'Conflito de concorrência; recarregue e tente novamente') {
    super(message)
  }
}
export class ConnectionNotConnectedError extends DomainError {
  readonly code = 'CONNECTION_NOT_CONNECTED'
  constructor(message = 'A caixa do Gmail não está conectada — conecte em Configurações') {
    super(message)
  }
}
/** P1-14: caso protegido nunca passa pela IA (resumo, rascunho, classificação ou resposta). */
export class TicketProtectedError extends DomainError {
  readonly code = 'TICKET_PROTECTED'
  constructor(message = 'Caso protegido: atendimento só por pessoas da equipe autorizada, sem IA') {
    super(message)
  }
}
/** Operação que não vale para o estado atual do chamado (ex.: afastar num caso comum). */
export class InvalidTicketStateError extends DomainError {
  readonly code = 'INVALID_TICKET_STATE'
}
/** P1-14: relato da criança não tem canal de resposta; a equipe registra notas internas. */
export class LearnerReportReplyError extends DomainError {
  readonly code = 'LEARNER_REPORT_NO_REPLY'
  constructor(
    message = 'Relato da criança: registre notas internas e siga o procedimento do caso protegido',
  ) {
    super(message)
  }
}
export class TicketNotHumanError extends DomainError {
  readonly code = 'TICKET_NOT_HUMAN'
  constructor(message = 'Ação indisponível para ticket automatizado') {
    super(message)
  }
}
// ── Falha de gateway externo (502) ───────────────────────────────────────────
export class GmailSendFailedError extends DomainError {
  readonly code = 'GMAIL_SEND_FAILED'
  constructor(message = 'Não foi possível enviar o e-mail pelo Gmail. Tente novamente') {
    super(message)
  }
}

// ── Infra indisponível (503) ─────────────────────────────────────────────────
export class GmailNotConfiguredError extends DomainError {
  readonly code = 'GMAIL_NOT_CONFIGURED'
  constructor(
    message = 'Integração com o Gmail não configurada (GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET/HELPDESK_TOKEN_ENC_KEY/OAUTH_PUBLIC_BASE_URL/HELPDESK_APP_URL)',
  ) {
    super(message)
  }
}
export class AiNotConfiguredError extends DomainError {
  readonly code = 'AI_NOT_CONFIGURED'
  constructor(message = 'IA não configurada') {
    super(message)
  }
}

// ── Operação da equipe (filas, ausências, "Passar para") ─────────────────────
export class TeamInputInvalidError extends DomainError {
  readonly code = 'TEAM_INPUT_INVALID'
  constructor(message = 'Dados da equipe inválidos') {
    super(message)
  }
}
export class WeeklyReviewClosedError extends DomainError {
  readonly code = 'WEEKLY_REVIEW_CLOSED'
  constructor(message = 'Esta semana já foi fechada.') {
    super(message)
  }
}
export class WeeklyAgreementNotFoundError extends DomainError {
  readonly code = 'WEEKLY_AGREEMENT_NOT_FOUND'
  constructor(message = 'Combinado não encontrado.') {
    super(message)
  }
}
export class TeamAbsenceNotFoundError extends DomainError {
  readonly code = 'TEAM_ABSENCE_NOT_FOUND'
  constructor(message = 'Ausência não encontrada') {
    super(message)
  }
}
