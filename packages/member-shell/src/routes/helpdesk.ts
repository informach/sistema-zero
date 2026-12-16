import 'server-only'
import {
  CUSTOMER_TICKET_QUEUES,
  TICKET_CATEGORIES,
  TICKET_PURPOSES,
  TICKET_STATUSES,
} from '@sistemazero/helpdesk-contracts'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import type { MembersAudience } from '../server/clients'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'

export type HelpdeskRoutes = ReturnType<typeof createHelpdeskRoutes>

const UUID = z.string().uuid()
const TicketStatus = z.enum(TICKET_STATUSES)
const TicketCategory = z.enum(TICKET_CATEGORIES)
// Lote 6 (16/12/2026): fila do cliente, opcional. O Kids não manda; o Helpdesk converte.
const TicketQueue = z.enum(CUSTOMER_TICKET_QUEUES)
const TicketListQuery = z
  .object({
    status: TicketStatus.optional(),
    queue: TicketQueue.optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
    cursor: z.string().min(1).max(256).optional(),
  })
  .strict()
const TicketCreateBody = z
  .object({
    idempotencyKey: UUID,
    subject: z.string().trim().min(3).max(300),
    body: z.string().trim().min(1).max(10_000),
    category: TicketCategory.optional(),
    // P1-14: canal próprio (cobrança, privacidade, denúncia); o Helpdesk classifica no servidor.
    purpose: z.enum(TICKET_PURPOSES).optional(),
    queue: TicketQueue.optional(),
  })
  .strict()
const TicketMessageBody = z
  .object({ idempotencyKey: UUID, body: z.string().trim().min(1).max(10_000) })
  .strict()

const invalidInput = () => NextResponse.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })

function upstream(result: GatewayResponse) {
  const headers = result.retryAfter ? { 'retry-after': result.retryAfter } : undefined
  if (result.body !== null && result.body !== undefined) {
    return NextResponse.json(result.body, { status: result.status, headers })
  }
  return NextResponse.json(
    { error: { code: 'HELPDESK_UNAVAILABLE' } },
    { status: result.status >= 200 && result.status < 300 ? 502 : result.status, headers },
  )
}

async function json(req: Request): Promise<unknown> {
  return req.json().catch(() => null)
}

async function ticketId(ctx: { params: Promise<{ id: string }> }): Promise<string | null> {
  const { id } = await ctx.params
  const parsed = UUID.safeParse(id)
  return parsed.success ? parsed.data : null
}

/**
 * BFF do portal de atendimento. O Helpdesk é a autoridade para identidade e
 * posse do ticket; esta borda valida a forma, usa a sessão HttpOnly e preserva
 * a proibição de mutações em impersonação somente-leitura.
 */
export function createHelpdeskRoutes(deps: {
  gateway: GatewayModule
  session: SessionModule
  /**
   * Vitrine deste app (`adult` = community, `kids` = community-kids). Vira o
   * `portal` do chamado no Helpdesk, que monta o link do aviso de resposta
   * (/ajuda vs /pais/ajuda/atendimento). Vem da config COMPILADA do app — o cliente
   * não escolhe (o Zod `.strict()` abaixo recusa `portal` no corpo).
   */
  audience: MembersAudience
}) {
  const { gateway, session, audience } = deps

  async function requireWritableSession(): Promise<NextResponse | null> {
    const user = await session.getSession()
    if (!isReadonlyImpersonation(user)) return null
    return NextResponse.json(
      {
        error: {
          code: 'IMPERSONATION_READONLY',
          message: 'Sessão de suporte é somente-leitura.',
        },
      },
      { status: 403 },
    )
  }

  const helpdeskTickets = {
    GET: async (req: Request) => {
      const url = new URL(req.url)
      const parsed = TicketListQuery.safeParse({
        status: url.searchParams.get('status') ?? undefined,
        queue: url.searchParams.get('queue') ?? undefined,
        limit: url.searchParams.get('limit') ?? undefined,
        cursor: url.searchParams.get('cursor') ?? undefined,
      })
      if (!parsed.success) return invalidInput()
      return upstream(
        await gateway.gatewayFetch('/helpdesk/portal/tickets', {
          query: parsed.data,
        }),
      )
    },
    POST: async (req: Request) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const parsed = TicketCreateBody.safeParse(await json(req))
      if (!parsed.success) return invalidInput()
      return upstream(
        await gateway.gatewayFetch('/helpdesk/portal/tickets', {
          method: 'POST',
          body: { ...parsed.data, portal: audience },
        }),
      )
    },
  }

  const helpdeskTicket = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await ticketId(ctx)
      if (!id) return invalidInput()
      return upstream(await gateway.gatewayFetch(`/helpdesk/portal/tickets/${id}`))
    },
  }

  const helpdeskTicketMessages = {
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await ticketId(ctx)
      if (!id) return invalidInput()
      const parsed = z
        .object({
          limit: z.coerce.number().int().min(1).max(50).optional(),
          before: z.string().max(256).optional(),
          after: z.string().max(256).optional(),
        })
        .strict()
        .refine((q) => !(q.before && q.after))
        .safeParse(Object.fromEntries(new URL(req.url).searchParams))
      if (!parsed.success) return invalidInput()
      return upstream(
        await gateway.gatewayFetch(`/helpdesk/portal/tickets/${id}/messages`, {
          query: parsed.data,
        }),
      )
    },
    POST: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const id = await ticketId(ctx)
      if (!id) return invalidInput()
      const parsed = TicketMessageBody.safeParse(await json(req))
      if (!parsed.success) return invalidInput()
      return upstream(
        await gateway.gatewayFetch(`/helpdesk/portal/tickets/${id}/messages`, {
          method: 'POST',
          body: parsed.data,
        }),
      )
    },
  }

  const command = (action: 'handoff' | 'resolve') => ({
    POST: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const readonly = await requireWritableSession()
      if (readonly) return readonly
      const id = await ticketId(ctx)
      if (!id) return invalidInput()
      const parsed = z
        .object({ idempotencyKey: UUID })
        .strict()
        .safeParse(await json(req))
      if (!parsed.success) return invalidInput()
      return upstream(
        await gateway.gatewayFetch(`/helpdesk/portal/tickets/${id}/${action}`, {
          method: 'POST',
          body: parsed.data,
        }),
      )
    },
  })
  const helpdeskTicketSource = {
    GET: async (_req: Request, ctx: { params: Promise<{ id: string; citationId: string }> }) => {
      const { id, citationId } = await ctx.params
      if (!UUID.safeParse(id).success || !UUID.safeParse(citationId).success) return invalidInput()
      return upstream(
        await gateway.gatewayFetch(`/helpdesk/portal/tickets/${id}/sources/${citationId}`),
      )
    },
  }
  return {
    helpdeskTickets,
    helpdeskTicket,
    helpdeskTicketMessages,
    helpdeskTicketHandoff: command('handoff'),
    helpdeskTicketResolve: command('resolve'),
    helpdeskTicketSource,
  }
}
