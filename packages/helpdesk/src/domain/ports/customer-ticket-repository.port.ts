import type { CustomerTicketQueue } from '@sistemazero/helpdesk-contracts'
import type { Ticket, TicketStatus } from '../ticket/ticket'
import type { TicketMessage } from '../ticket/ticket-message'

/** Identidade da conta responsável, resolvida pelo gateway — jamais pelo corpo HTTP. */
export interface CustomerTicketOwner {
  accountId: string
  email: string
}

export interface CustomerTicketsFilter extends CustomerTicketOwner {
  status?: TicketStatus
  /** Lote 6: fila do cliente (`customerTicketQueueConditions`), aplicada no WHERE e no total. */
  queue?: CustomerTicketQueue
  limit: number
  /** Último item já visto, na ordem `lastMessageAt DESC, id ASC`. */
  cursor: CustomerTicketCursor | null
}

export interface CustomerTicketCursor {
  lastMessageAt: Date
  id: string
}

/**
 * Persistência transacional da área do cliente. O adapter aplica ownership no
 * próprio SQL para que um id de ticket nunca atravesse a fronteira da conta.
 */
export interface CustomerTicketRepository {
  command(input: {
    ticketId: string
    owner: CustomerTicketOwner
    action: 'handoff' | 'resolve'
    commandKey: string
    at: Date
  }): Promise<Ticket | null>
  createWithInitialMessage(input: {
    ticket: Ticket
    message: TicketMessage
    commandKey: string
    commandHash: string
    aiEnabled: boolean
  }): Promise<{ ticket: Ticket; message: TicketMessage }>
  /**
   * P1-14: relato protegido da criança. Idempotente por (perfil, chave); sem conta dona e sem
   * automação. Repetir com outro conteúdo é conflito.
   */
  createLearnerReport(input: {
    ticket: Ticket
    message: TicketMessage
    ownerKey: string
    commandKey: string
    commandHash: string
  }): Promise<{ ticketId: string }>
  listOwned(filter: CustomerTicketsFilter): Promise<{ items: Ticket[]; total: number }>
  byIdOwned(id: string, owner: CustomerTicketOwner): Promise<Ticket | null>
  appendCustomerMessage(input: {
    ticketId: string
    owner: CustomerTicketOwner
    message: TicketMessage
    at: Date
    aiEnabled: boolean
    commandKey: string
    commandHash: string
  }): Promise<{ ticket: Ticket; message: TicketMessage } | null>
}
