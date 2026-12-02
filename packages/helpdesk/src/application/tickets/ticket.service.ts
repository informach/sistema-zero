import type { TicketDetailResponse } from '@sistemazero/helpdesk-contracts'
import {
  ConcurrencyConflictError,
  InvalidTicketStateError,
  TicketCursorInvalidError,
  TicketNotFoundError,
} from '../../domain/helpdesk-errors'
import type { MessageRepository } from '../../domain/ports/message-repository.port'
import type {
  ListTicketsFilter,
  TicketOperationalPatch,
  TicketRepository,
  TicketViewer,
} from '../../domain/ports/ticket-repository.port'
import type {
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../domain/ticket/ticket'
import { isTerminalTicketStatus } from '../../domain/ticket/ticket'
import type { TicketMessage } from '../../domain/ticket/ticket-message'
import type { TicketStats } from '../../domain/ticket/ticket-stats'
import {
  demoteTicket,
  MANUAL_DEMOTED_RULE,
  MANUAL_PROMOTED_RULE,
  promoteTicket,
} from '../../domain/ticket/ticket-triage'
import type { Actor } from '../actor'
import { type MessageView, type TicketView, toMessageView, toTicketView } from '../views'
import { decodeMessageCursor, encodeMessageCursor } from './message-cursor'
import { decodeTicketCursor, encodeTicketCursor } from './ticket-cursor'

export interface PatchTicketInput {
  status?: TicketStatus
  category?: TicketCategory | null
  priority?: TicketPriority | null
  /** null = desatribuir; string = atribuir ao próprio ator (assignToMe). */
  assignToMe?: boolean
  /**
   * Decisão humana de triagem: `human` = "É atendimento" (volta para a fila);
   * `system` = "Não é atendimento" (sai da fila). Só esses dois entram de fora;
   * a decisão fica gravada como `manual:*` e a ingestão nunca a desfaz.
   */
  triage?: 'human' | 'system'
  version: number
}

export interface ListTicketsInput extends Omit<ListTicketsFilter, 'cursor'> {
  cursor?: string
}

export interface TicketServiceConfig {
  /** Promover re-arma a IA só quando o grupo está configurado. */
  aiEnabled: boolean
}

export class TicketService {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly messages: MessageRepository,
    private readonly config: TicketServiceConfig,
    private readonly now: () => Date,
    private readonly idGen: () => string,
  ) {}

  async list(filter: ListTicketsInput): Promise<{
    items: TicketView[]
    total: number
    hasMore: boolean
    nextCursor: string | null
  }> {
    const cursor = decodeTicketCursor(filter.cursor)
    if (filter.cursor !== undefined && !cursor) throw new TicketCursorInvalidError()
    const snapshotAt = cursor?.snapshotAt ?? this.now()
    const page = await this.tickets.list({ ...filter, cursor }, snapshotAt)
    const items = page.items.slice(0, filter.limit)
    const last = items.at(-1)
    const hasMore = page.items.length > filter.limit
    return {
      items: items.map((ticket) => toTicketView(ticket, snapshotAt)),
      total: page.total,
      hasMore,
      nextCursor: hasMore && last ? encodeTicketCursor(last, snapshotAt) : null,
    }
  }

  /** Agregados do painel (contagens, resolvidos e série de volume). */
  async stats(viewer?: TicketViewer): Promise<TicketStats> {
    return this.tickets.stats(this.now(), viewer)
  }

  async byId(id: string): Promise<TicketDetailResponse> {
    return this.page(id, { limit: 50 })
  }
  async page(
    id: string,
    input: { limit: number; before?: string; after?: string },
  ): Promise<TicketDetailResponse> {
    if (input.before && input.after) throw new TicketCursorInvalidError()
    const ticket = await this.requireTicket(id)
    const rows = await this.messages.page(id, {
      limit: input.limit,
      before: decodeMessageCursor(input.before),
      after: decodeMessageCursor(input.after),
    })
    const selected = rows.slice(0, input.limit)
    if (!input.after) selected.reverse()
    return {
      ticket: toTicketView(ticket, this.now()),
      messages: selected.map(toMessageView),
      hasOlder: !input.after && rows.length > input.limit,
      hasMore: !!input.after && rows.length > input.limit,
      olderCursor: selected[0] ? encodeMessageCursor(selected[0]) : (input.before ?? null),
      latestCursor: selected.at(-1) ? encodeMessageCursor(selected.at(-1)!) : (input.after ?? null),
    }
  }

  async patch(actor: Actor, id: string, input: PatchTicketInput): Promise<TicketView> {
    const ticket = await this.requireTicket(id)
    const now = this.now()
    const changes: TicketOperationalPatch = {}
    const promotes = input.triage === 'human' && ticket.triage !== 'human'
    // Triagem primeiro: só um atendimento humano aceita estado operacional.
    if (input.triage === 'human' && ticket.triage !== 'human') {
      promoteTicket(ticket, {
        rule: MANUAL_PROMOTED_RULE,
        at: now,
        lastHumanInboundAt: await this.lastHumanInboundAt(id),
        aiEnabled: this.config.aiEnabled,
      })
    } else if (input.triage === 'system') {
      // Vale também em ticket já triado: a decisão vira `manual:*` e fica sticky.
      demoteTicket(ticket, { kind: 'system', rule: MANUAL_DEMOTED_RULE, at: now })
    }
    if (promotes || input.triage === 'system') {
      Object.assign(changes, {
        triage: ticket.triage,
        triageRule: ticket.triageRule,
        triagedAt: ticket.triagedAt,
        status: ticket.status,
        resolvedAt: ticket.resolvedAt,
        aiGeneration: ticket.aiGeneration,
        aiStatus: ticket.aiStatus,
        aiNextAttemptAt: ticket.aiNextAttemptAt,
      })
      if (promotes)
        Object.assign(changes, {
          lastInboundAt: ticket.lastInboundAt,
          aiSummary: null,
          aiSummaryAt: null,
          aiDraftRunId: null,
          aiDraft: null,
          aiDraftAt: null,
          aiDraftEdited: false,
          aiClassification: null,
          aiAttempts: 0,
          aiLastError: null,
        })
    }
    if (input.status !== undefined && ticket.triage === 'human') {
      ticket.status = input.status
      if (isTerminalTicketStatus(input.status)) {
        // Preserva o instante original ao editar outro campo de um ticket já
        // encerrado; uma transição nova recebe a hora real do encerramento.
        ticket.resolvedAt ??= now
      } else {
        ticket.resolvedAt = null
      }
    }
    if (ticket.triage !== 'human') {
      ticket.status = 'closed'
      ticket.resolvedAt ??= now
    }
    if (input.status !== undefined || ticket.triage !== 'human') {
      changes.status = ticket.status
      changes.resolvedAt = ticket.resolvedAt
    }
    if (input.category !== undefined) {
      ticket.category = input.category
      // Escolha humana de categoria trava a reclassificação automática.
      ticket.categoryManual = input.category !== null
      changes.category = ticket.category
      changes.categoryManual = ticket.categoryManual
    }
    if (input.priority !== undefined) changes.priority = input.priority
    if (input.assignToMe !== undefined) {
      ticket.assignedTo = input.assignToMe ? actor.userId : null
      ticket.assignedToName = input.assignToMe ? actor.displayName : null
      changes.assignedTo = ticket.assignedTo
      changes.assignedToName = ticket.assignedToName
    }
    ticket.updatedAt = now
    const saved = await this.tickets.patch(id, input.version, changes, now)
    if (!saved) throw new ConcurrencyConflictError()
    return toTicketView(saved, now)
  }

  /** Nota INTERNA (não vira e-mail): só aparece na thread para a equipe. */
  async addNote(actor: Actor, id: string, body: string): Promise<MessageView> {
    await this.requireTicket(id)
    const at = this.now()
    const note: TicketMessage = {
      id: this.idGen(),
      ticketId: id,
      kind: 'note',
      visibility: 'internal',
      gmailMessageId: null,
      rfc822MessageId: null,
      deliveryState: null,
      deliveryLastError: null,
      direction: null,
      sentVia: null,
      fromEmail: null,
      fromName: null,
      toEmails: [],
      ccEmails: [],
      subject: null,
      bodyText: body.trim(),
      aiRunId: null,
      draftEdited: null,
      bodyHtml: null,
      snippet: null,
      attachments: [],
      isAutoreply: false,
      triage: 'human',
      triageRule: null,
      gmailInternalDate: null,
      createdBy: actor.userId,
      createdByName: actor.displayName,
      createdAt: at,
    }
    if (!(await this.tickets.appendNote(note, at))) throw new TicketNotFoundError()
    return toMessageView(note)
  }

  /**
   * Instante do último inbound HUMANO (o SLA parte dele ao promover). Nunca
   * `firstMessageAt`: num thread aberto por nós, a primeira mensagem é a NOSSA.
   */
  private async lastHumanInboundAt(ticketId: string): Promise<Date | null> {
    const thread = await this.messages.byTicketId(ticketId)
    const last = [...thread]
      .reverse()
      .find((message) => message.direction === 'inbound' && message.triage === 'human')
    return last ? (last.gmailInternalDate ?? last.createdAt) : null
  }

  /**
   * P1-14: toda rota da equipe por id passa aqui. Caso protegido fora do alcance responde como
   * inexistente (404), sem revelar que o caso existe.
   */
  async assertReadable(id: string, viewer: TicketViewer): Promise<void> {
    if ((await this.tickets.readAccess(id, viewer)) !== 'allowed') throw new TicketNotFoundError()
  }

  /** P1-14: admin afasta uma pessoa (citada ou em conflito) de um caso protegido. */
  async exclude(
    viewer: TicketViewer,
    id: string,
    input: { accountId: string; reason: 'accused' | 'conflict' },
  ): Promise<{ excluded: true }> {
    if (!viewer.canReadProtected) throw new TicketNotFoundError()
    // Quem afasta continua no caso: o caso nunca fica sem ninguém da equipe protegida.
    if (input.accountId.toLowerCase() === viewer.userId.toLowerCase())
      throw new InvalidTicketStateError('Não é possível afastar a si mesmo do caso')
    const outcome = await this.tickets.addExclusion({
      ticketId: id,
      accountId: input.accountId,
      reason: input.reason,
      createdBy: viewer.userId,
      at: this.now(),
    })
    if (outcome === 'missing') throw new TicketNotFoundError()
    if (outcome === 'not_protected')
      throw new InvalidTicketStateError('Afastamento só existe em caso protegido')
    return { excluded: true }
  }

  private async requireTicket(id: string): Promise<Ticket> {
    const ticket = await this.tickets.byId(id)
    if (!ticket) throw new TicketNotFoundError()
    return ticket
  }
}
