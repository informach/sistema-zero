/** Contrato puro compartilhado com o serviço e o console do Helpdesk. */

export type {
  CustomerTicketCategory,
  CustomerTicketDetail,
  CustomerTicketMessageView,
  CustomerTicketPage,
  CustomerTicketQueue,
  CustomerTicketStatus,
  CustomerTicketView,
  TicketPurpose,
} from '@sistemazero/helpdesk-contracts'
export {
  CUSTOMER_TICKET_CATEGORIES,
  CUSTOMER_TICKET_CATEGORY_LABEL,
  CUSTOMER_TICKET_QUEUE_HINT,
  CUSTOMER_TICKET_QUEUE_LABEL,
  CUSTOMER_TICKET_QUEUES,
  CUSTOMER_TICKET_STATUS_LABEL,
  customerTicketQueueTarget,
  queueOfTicket,
  TICKET_PURPOSE_LABELS,
  TICKET_PURPOSES,
} from '@sistemazero/helpdesk-contracts'
