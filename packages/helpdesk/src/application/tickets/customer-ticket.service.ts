import {
  CUSTOMER_TICKET_QUEUE_CATEGORIES,
  type CustomerTicketDetail,
  type CustomerTicketQueue,
  customerTicketQueueTarget,
  isProtectedTicketPurpose,
  type TicketPurpose,
} from '@sistemazero/helpdesk-contracts'
import {
  CustomerTicketCursorInvalidError,
  CustomerTicketQueueMismatchError,
  SourceUnavailableError,
  TicketNotFoundError,
} from '../../domain/helpdesk-errors'
import type {
  CustomerTicketOwner,
  CustomerTicketRepository,
} from '../../domain/ports/customer-ticket-repository.port'
import type { MessageRepository } from '../../domain/ports/message-repository.port'
import { commandHash, initialHandling } from '../../domain/ticket/automation'
import type { TicketCategory, TicketPortal, TicketStatus } from '../../domain/ticket/ticket'
import type { TicketMessage } from '../../domain/ticket/ticket-message'
import {
  type CustomerMessageView,
  type CustomerTicketView,
  toCustomerMessageView,
  toCustomerTicketView,
} from '../views'
import { decodeCustomerTicketCursor, encodeCustomerTicketCursor } from './customer-ticket-cursor'
import { decodeMessageCursor, encodeMessageCursor } from './message-cursor'
import { protectedTicketDraft } from './protected-ticket-draft'

export interface CustomerRequester extends CustomerTicketOwner {
  name: string | null
}

export interface CreateCustomerTicketInput {
  idempotencyKey: string
  subject: string
  body: string
  category?: TicketCategory
  /** Qual app abriu o chamado — vem do BFF (config do app), nunca do cliente. */
  portal?: TicketPortal
  /**
   * P1-14: canal próprio escolhido pela pessoa (cobrança, privacidade, denúncia). O servidor
   * classifica: privacidade e denúncia viram caso protegido; cobrança vira pagamento.
   */
  purpose?: TicketPurpose
  /**
   * Lote 6 (16/12/2026): a fila do cartão "Falar com a equipe". Vira `purpose` + `category`
   * (`customerTicketQueueTarget`); `purpose`/`category` que apontem para outro lugar → 400.
   */
  queue?: CustomerTicketQueue
}

/** Relato protegido da criança (P1-14): só o texto e o tipo, nunca dados do acusado. */
export interface CreateLearnerReportInput {
  idempotencyKey: string
  body: string
  about?: 'adult' | 'child' | 'content' | 'other'
}

const LEARNER_REPORT_SUBJECT = 'Relato protegido da criança'
const LEARNER_REPORT_ABOUT: Record<NonNullable<CreateLearnerReportInput['about']>, string> = {
  adult: 'sobre uma pessoa adulta',
  child: 'sobre outra criança',
  content: 'sobre algo visto na plataforma',
  other: 'sobre outra coisa',
}

export interface CustomerTicketListInput {
  status?: TicketStatus
  /** Lote 6: só os chamados daquela fila (mesma régua de `queueOfTicket`). */
  queue?: CustomerTicketQueue
  limit: number
  cursor?: string
}

/** Casos de uso do portal: uma conta só enxerga e escreve os próprios tickets. */
export class CustomerTicketService {
  constructor(
    private readonly tickets: CustomerTicketRepository,
    private readonly messages: MessageRepository,
    private readonly config: { aiEnabled: boolean },
    private readonly now: () => Date,
    private readonly idGen: () => string,
  ) {}

  async list(
    requester: CustomerRequester,
    input: CustomerTicketListInput,
  ): Promise<{
    items: CustomerTicketView[]
    total: number
    hasMore: boolean
    nextCursor: string | null
  }> {
    const cursor = decodeCustomerTicketCursor(input.cursor)
    if (input.cursor !== undefined && !cursor) throw new CustomerTicketCursorInvalidError()
    const page = await this.tickets.listOwned({
      ...input,
      cursor,
      accountId: requester.accountId,
      email: requester.email,
    })
    const items = page.items.slice(0, input.limit)
    const last = items.at(-1)
    const hasMore = page.items.length > input.limit
    return {
      items: items.map(toCustomerTicketView),
      total: page.total,
      hasMore,
      nextCursor: hasMore && last ? encodeCustomerTicketCursor(last) : null,
    }
  }

  async byId(requester: CustomerRequester, id: string): Promise<CustomerTicketDetail> {
    return this.page(requester, id, { limit: 50 })
  }

  async page(
    requester: CustomerRequester,
    id: string,
    input: { limit: number; before?: string; after?: string },
  ): Promise<CustomerTicketDetail> {
    if (input.before && input.after) throw new CustomerTicketCursorInvalidError()
    const ticket = await this.requireOwnedTicket(requester, id)
    const rows = await this.messages.page(id, {
      limit: input.limit,
      before: decodeMessageCursor(input.before),
      after: decodeMessageCursor(input.after),
      publicOnly: true,
    })
    const extra = rows.length > input.limit
    const selected = rows.slice(0, input.limit)
    if (!input.after) selected.reverse()
    const evidence = await this.messages.evidence(selected.map((m) => m.id))
    return {
      ticket: toCustomerTicketView(ticket),
      messages: selected.map((m) =>
        toCustomerMessageView(
          m,
          evidence
            .filter((e) => e.messageId === m.id)
            .map(({ messageId, ...citation }) => citation),
        ),
      ),
      hasOlder: !input.after && extra,
      hasMore: !!input.after && extra,
      olderCursor: selected[0] ? encodeMessageCursor(selected[0]) : (input.before ?? null),
      latestCursor: selected.at(-1) ? encodeMessageCursor(selected.at(-1)!) : (input.after ?? null),
    }
  }

  async command(
    requester: CustomerRequester,
    id: string,
    action: 'handoff' | 'resolve',
    idempotencyKey: string,
  ) {
    const ticket = await this.tickets.command({
      owner: requester,
      ticketId: id,
      action,
      commandKey: idempotencyKey,
      at: this.now(),
    })
    if (!ticket) throw new TicketNotFoundError()
    return { ticket: toCustomerTicketView(ticket) }
  }

  async source(requester: CustomerRequester, id: string, citationId: string) {
    await this.requireOwnedTicket(requester, id)
    const source = await this.messages.publicSource(id, citationId, this.now())
    if (!source) throw new SourceUnavailableError()
    return source
  }

  async create(
    requester: CustomerRequester,
    input: CreateCustomerTicketInput,
  ): Promise<{ ticket: CustomerTicketView; message: CustomerMessageView }> {
    const at = this.now()
    const ticketId = this.idGen()
    const subject = input.subject.trim()
    const body = input.body.trim()
    const routed = resolveQueue(input)
    const purpose = routed.purpose ?? 'support'
    const protectedCase = isProtectedTicketPurpose(purpose)
    // Cobrança é tratada como pagamento: escolher o canal não abre suporte pedagógico direto.
    const category =
      routed.category ?? (purpose === 'financial' ? ('pagamento_reembolso' as const) : undefined)
    const ai = this.config.aiEnabled && !protectedCase
    const ticket = {
      id: ticketId,
      version: 0,
      gmailThreadId: null,
      source: 'portal' as const,
      portal: input.portal ?? null,
      subject,
      status: 'new' as const,
      resolvedAt: null,
      category: category ?? null,
      categoryManual: category !== undefined,
      priority: purpose === 'safety' ? ('alta' as const) : null,
      purpose,
      protection: protectedCase ? ('protected' as const) : ('standard' as const),
      subjectKind: 'account' as const,
      subjectId: null,
      requesterKind: 'adult_account' as const,
      requesterProfileId: null,
      requesterName: requester.name,
      requesterEmail: requester.email,
      requesterAccountId: requester.accountId,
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
      // Caso protegido nunca entra na IA (também barrado por CHECK no banco).
      aiStatus: ai ? ('pending' as const) : ('skipped' as const),
      aiNextAttemptAt: ai ? at : null,
      aiAttempts: 0,
      aiLastError: null,
      // Portal é sempre atendimento: pessoa autenticada escrevendo para a equipe.
      triage: 'human' as const,
      triageRule: null,
      triagedAt: null,
      createdAt: at,
      updatedAt: at,
    }
    const message = this.customerMessage({ ticketId, body, requester, subject, at })
    const saved = await this.tickets.createWithInitialMessage({
      ticket,
      message,
      commandKey: input.idempotencyKey,
      // `purpose` só entra no hash fora do padrão: replays antigos continuam iguais.
      commandHash: commandHash([
        'create',
        subject,
        body,
        routed.category ?? null,
        input.portal ?? null,
        ...(purpose === 'support' ? [] : [purpose]),
        // `queue` só entra quando veio: replays de antes do lote 6 continuam iguais.
        ...(input.queue ? ['queue', input.queue] : []),
      ]),
      aiEnabled: ai,
    })
    return {
      ticket: toCustomerTicketView(saved.ticket),
      message: toCustomerMessageView(saved.message),
    }
  }

  async addMessage(
    requester: CustomerRequester,
    ticketId: string,
    body: string,
    idempotencyKey: string,
  ): Promise<{ ticket: CustomerTicketView; message: CustomerMessageView }> {
    const ticket = await this.requireOwnedTicket(requester, ticketId)
    const at = this.now()
    const message = this.customerMessage({
      ticketId: ticket.id,
      body: body.trim(),
      requester,
      subject: ticket.subject,
      at,
    })
    const appended = await this.tickets.appendCustomerMessage({
      ticketId: ticket.id,
      owner: requester,
      message,
      at,
      aiEnabled: this.config.aiEnabled,
      commandKey: idempotencyKey,
      commandHash: commandHash(['message', ticketId, body.trim()]),
    })
    if (!appended) throw new TicketNotFoundError()
    return {
      ticket: toCustomerTicketView(appended.ticket),
      message: toCustomerMessageView(appended.message),
    }
  }

  /**
   * Relato protegido da criança (P1-14). Nasce caso protegido com sujeito `profile`, sem e-mail e
   * sem conta dona: não aparece no portal do responsável (que pode ser o acusado), não vai para a
   * IA e não tem resposta por canal comum. A criança recebe só o recibo; nada fica listado.
   */
  async createLearnerReport(
    learner: { profileId: string },
    input: CreateLearnerReportInput,
  ): Promise<{ received: true }> {
    const at = this.now()
    const ticketId = this.idGen()
    const body = input.body.trim()
    const subject = input.about
      ? `${LEARNER_REPORT_SUBJECT}: ${LEARNER_REPORT_ABOUT[input.about]}`
      : LEARNER_REPORT_SUBJECT
    const { ticket, message } = protectedTicketDraft({
      requester: { kind: 'learner_profile', id: learner.profileId },
      ticketId,
      messageId: this.idGen(),
      subject,
      body,
      at,
    })
    await this.tickets.createLearnerReport({
      ticket,
      message,
      ownerKey: learner.profileId,
      commandKey: input.idempotencyKey,
      commandHash: commandHash(['learner-report', body, input.about ?? null]),
    })
    return { received: true }
  }

  private async requireOwnedTicket(requester: CustomerTicketOwner, id: string) {
    const ticket = await this.tickets.byIdOwned(id, requester)
    if (!ticket) throw new TicketNotFoundError()
    return ticket
  }

  private customerMessage(input: {
    ticketId: string
    body: string
    requester: CustomerRequester
    subject: string
    at: Date
  }): TicketMessage {
    return {
      id: this.idGen(),
      ticketId: input.ticketId,
      kind: 'portal',
      visibility: 'customer',
      gmailMessageId: null,
      rfc822MessageId: null,
      deliveryState: null,
      deliveryLastError: null,
      direction: 'inbound',
      sentVia: 'customer',
      fromEmail: input.requester.email,
      fromName: input.requester.name,
      toEmails: ['contato@sistemazero.com.br'],
      ccEmails: [],
      subject: input.subject,
      bodyText: input.body,
      aiRunId: null,
      draftEdited: null,
      bodyHtml: null,
      snippet: input.body.slice(0, 500),
      attachments: [],
      isAutoreply: false,
      triage: 'human',
      triageRule: null,
      gmailInternalDate: null,
      createdBy: null,
      createdByName: null,
      createdAt: input.at,
    }
  }
}

/**
 * Lote 6: converte a fila em `purpose` + `category`. Sem `queue`, devolve o pedido como veio.
 * Com `queue`, `purpose`/`category` explícitos precisam cair no mesmo par; senão é 400.
 */
function resolveQueue(input: CreateCustomerTicketInput): {
  purpose?: TicketPurpose
  category?: TicketCategory
} {
  const queue = input.queue
  if (!queue) return { purpose: input.purpose, category: input.category }
  // Sem categoria, `purpose` escolhe dentro da fila (acesso + `financial` = pagamento).
  const candidates =
    input.category !== undefined
      ? [input.category]
      : [undefined, ...CUSTOMER_TICKET_QUEUE_CATEGORIES[queue]]
  const target = candidates
    .map((category) => customerTicketQueueTarget(queue, category))
    .find((item) => item && (input.purpose === undefined || item.purpose === input.purpose))
  if (!target) throw new CustomerTicketQueueMismatchError()
  return { purpose: target.purpose, category: target.category ?? undefined }
}
