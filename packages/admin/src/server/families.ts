import 'server-only'
import {
  type FamilyDirectoryItem,
  familyDirectoryDetailSchema,
  familyDirectoryPageSchema,
  familyOfUserSchema,
} from '@sistemazero/core/family-directory'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import type { CursorPage, TicketView } from '@sistemazero/helpdesk-contracts'
import type { z } from 'zod'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Família não encontrada.' } },
} as const
const OFF_CONTRACT = {
  status: 502,
  body: { error: { code: 'UPSTREAM_CONTRACT', message: 'A família veio fora do contrato.' } },
} as const

async function project<T>(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType<T>,
): Promise<GatewayResponse<T | unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success ? { status: result.status, body: parsed.data } : OFF_CONTRACT
}

/** O que parece identificador de cobrança: um UUID ou um código longo, sem espaço. */
function looksLikeOrder(q: string): boolean {
  return UUID.test(q) || /^[A-Za-z0-9]{8,}$/.test(q)
}

/**
 * Busca única de famílias: nome ou e-mail de responsável, nome ou apelido de criança e, quando
 * o texto parece número de pedido, a família de quem pagou aquele pedido (pelo e-mail da
 * cobrança). A busca por pedido é melhor esforço: se a cobrança não achar ninguém, vale só a
 * busca normal.
 */
export async function searchFamilies(params: {
  q: string | null
  limit: number
  offset: number
}): Promise<GatewayResponse<unknown>> {
  const direct = await project(
    gatewayFetch('/auth/admin/families', {
      query: { q: params.q ?? undefined, limit: params.limit, offset: params.offset },
    }),
    familyDirectoryPageSchema,
  )
  if (direct.status >= 400 || !params.q || !looksLikeOrder(params.q) || params.offset > 0)
    return direct
  const payments = await gatewayFetch<{
    items?: {
      id?: string
      txid?: string | null
      providerPaymentId?: string | null
      customer?: { email?: string } | null
    }[]
  }>('/payments/admin/payments', { query: { q: params.q, limit: 5 } }).catch(() => null)
  // Só a cobrança cujo identificador é EXATAMENTE o digitado (a busca do Payments casa pedaço).
  const target = params.q.toLowerCase()
  const emails = [
    ...new Set(
      (payments?.status === 200 ? (payments.body?.items ?? []) : [])
        .filter((item) =>
          [item.id, item.txid, item.providerPaymentId].some(
            (value) => value?.toLowerCase() === target,
          ),
        )
        .map((item) => item.customer?.email?.trim().toLowerCase())
        .filter((email): email is string => Boolean(email)),
    ),
  ].slice(0, 3)
  const page = direct.body as z.infer<typeof familyDirectoryPageSchema>
  const extra: FamilyDirectoryItem[] = []
  for (const email of emails) {
    const byEmail = await project(
      gatewayFetch('/auth/admin/families', { query: { q: email, limit: 5 } }),
      familyDirectoryPageSchema,
    )
    // E só a família em que um responsável tem exatamente aquele e-mail.
    if (byEmail.status === 200)
      extra.push(
        ...(byEmail.body as z.infer<typeof familyDirectoryPageSchema>).items.filter((item) =>
          item.guardians.some((guardian) => guardian.email.toLowerCase() === email),
        ),
      )
  }
  const merged = [...page.items]
  for (const item of extra)
    if (!merged.some((existing) => existing.familyId === item.familyId)) merged.push(item)
  return { status: 200, body: { items: merged, total: Math.max(page.total, merged.length) } }
}

export function getFamily(familyId: string) {
  if (!UUID.test(familyId)) return Promise.resolve(NOT_FOUND)
  return project(gatewayFetch(`/auth/admin/families/${familyId}`), familyDirectoryDetailSchema)
}

export function getFamilyOfUser(userId: string) {
  if (!UUID.test(userId)) return Promise.resolve(NOT_FOUND)
  return project(gatewayFetch(`/auth/admin/users/${userId}/family`), familyOfUserSchema)
}

/** De onde vem o acesso da família (Members, com a autoridade atestada da equipe). */
export function getFamilyAccess(familyId: string) {
  if (!UUID.test(familyId)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch(`/members/admin/access-rights/families/${familyId}`)
}

/** Saída antecipada do anual (funil): o que a família pode encerrar hoje e as saídas já pedidas. */
export function getFamilyEarlyExits(familyId: string) {
  if (!UUID.test(familyId)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch('/funnel/internal/family-early-exits/early-exits', {
    method: 'POST',
    body: { familyId },
  })
}

/** Pede (ou retoma pela mesma operação) a saída antecipada com devolução por componente. */
export function requestFamilyEarlyExit(body: unknown) {
  return gatewayFetch('/funnel/internal/family-early-exits/early-exit', {
    method: 'POST',
    body,
    timeoutMs: 50_000,
  })
}

/** Retoma uma saída parada (Members sem resposta, devolução ainda sem liquidação). */
export function resumeFamilyEarlyExit(operationId: string) {
  if (!UUID.test(operationId)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch('/funnel/internal/family-early-exits/early-exit-resume', {
    method: 'POST',
    body: { operationId },
    timeoutMs: 50_000,
  })
}

/** Crédito disponível por origem, movimentos e aplicações de uma conta (Payments). */
export function getAccountCredits(accountId: string) {
  if (!UUID.test(accountId)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch(`/payments/admin/credits/accounts/${accountId}`)
}

export interface FamilyTicketView {
  id: string
  subject: string
  status: string
  createdAt: string
  lastMessageAt: string
}

/**
 * Chamados do Atendimento de um e-mail (os últimos 10), só o que a ficha mostra: nunca o
 * rascunho nem o resumo da IA. Casos protegidos não aparecem aqui (o Helpdesk só os entrega à
 * administração, e a ficha não é o lugar deles).
 */
export async function listTicketsOfEmail(
  email: string,
): Promise<GatewayResponse<{ tickets: FamilyTicketView[] } | unknown>> {
  const q = email.trim().toLowerCase()
  if (!q.includes('@') || q.length > 320) return { status: 200, body: { tickets: [] } }
  const result = await gatewayFetch<CursorPage<TicketView>>('/helpdesk/tickets', {
    // A fonte aplica igualdade antes de contar/paginar; o filtro abaixo é defesa adicional.
    query: { requesterEmail: q, protection: 'standard', limit: 10 },
  })
  if (result.status >= 400 || !result.body) return result
  return {
    status: 200,
    body: {
      tickets: result.body.items
        .filter(
          (ticket) =>
            ticket.protection === 'standard' && ticket.requesterEmail?.trim().toLowerCase() === q,
        )
        .slice(0, 10)
        .map((ticket) => ({
          id: ticket.id,
          subject: ticket.subject,
          status: ticket.status,
          createdAt: ticket.createdAt,
          lastMessageAt: ticket.lastMessageAt,
        })),
    },
  }
}
