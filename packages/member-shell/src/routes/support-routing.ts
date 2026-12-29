import 'server-only'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { createLogger } from '@sistemazero/core/logging'
import {
  GuardianConversationSchema,
  GuardianConversationSummarySchema,
  GuardianConversationWithdrawCommandSchema,
  HelpRequestResultSchema,
  HelpRequestViewSchema,
} from '@sistemazero/core/support-routing'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { readParentSession } from '../lib/parent-session'
import type { SessionUser } from '../lib/types'

const logger = createLogger({ level: 'error' })
type Method = 'GET' | 'POST'
type Gateway = (
  path: string,
  options: {
    method: Method
    signal: AbortSignal
    timeoutMs: number
    body?: unknown
    query?: Record<string, string | undefined>
  },
) => Promise<{ status: number; body: unknown }>
type Session = { getSession(): Promise<SessionUser | null> }
type Params<T> = { params: Promise<T> }

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
const failure = (code: string, message: string, status: number) =>
  reply({ error: { code, message } }, status)
const UNAVAILABLE = () =>
  failure('HELP_UNAVAILABLE', 'Não deu para falar com a equipe agora. Tente de novo.', 503)

/** Erros do Members que a tela mostra como estão (mensagens já em português e sem dado alheio). */
function upstreamError(result: { status: number; body: unknown }) {
  const parsed = z
    .object({ error: z.object({ code: z.string().max(100), message: z.string().max(400) }) })
    .safeParse(result.body)
  if (result.status === 401) return failure('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
  if (parsed.success && [400, 403, 404, 409, 422, 423, 429].includes(result.status))
    return failure(parsed.data.error.code, parsed.data.error.message, result.status)
  return UNAVAILABLE()
}

async function guarded<T>(request: Request, work: () => Promise<T>, fallback: string) {
  try {
    return await work()
  } catch (cause) {
    request.signal.throwIfAborted()
    logger.error(fallback, { error: cause instanceof Error ? cause.name : 'unknown' })
    return UNAVAILABLE()
  }
}

const ListSchema = z.object({ requests: z.array(HelpRequestViewSchema) })
const ConversationsSchema = z.object({
  conversations: z.array(GuardianConversationSummarySchema),
  hasMore: z.boolean(),
})

/**
 * "Preciso de ajuda" da criança (P1-14), com o JWT da própria sessão de estudo. O corpo vai como
 * veio (o Members o valida pelo schema estrito do Core: destino, dono, perfil ou família no corpo
 * são recusados); a resposta é remontada pelo contrato antes de chegar à tela.
 */
export function createChildHelpRoutes(deps: { session: Session; gateway: Gateway }) {
  async function child(write: boolean) {
    const user = await deps.session.getSession()
    if (!user) return failure('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
    if (user.status !== 'active' || user.kids?.kind !== 'student' || !user.activeProfile)
      return failure('STUDENT_SESSION_REQUIRED', 'O pedido de ajuda é feito pela criança.', 403)
    if (write && user.act)
      return failure('READ_ONLY_SESSION', 'Esta sessão de suporte só consulta.', 403)
    return null
  }
  return {
    collection: {
      GET: (request: Request) =>
        guarded(
          request,
          async () => {
            const refused = await child(false)
            if (refused) return refused
            const result = await deps.gateway('/members/help-requests', {
              method: 'GET',
              signal: request.signal,
              timeoutMs: 15_000,
            })
            if (result.status !== 200) return upstreamError(result)
            const parsed = ListSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'help.requests.list_unavailable',
        ),
      POST: (request: Request) =>
        guarded(
          request,
          async () => {
            const refused = await child(true)
            if (refused) return refused
            const body: unknown = await request.json().catch(() => null)
            const result = await deps.gateway('/members/help-requests', {
              method: 'POST',
              signal: request.signal,
              timeoutMs: 20_000,
              body,
            })
            if (result.status !== 200) return upstreamError(result)
            const parsed = HelpRequestResultSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'help.requests.create_unavailable',
        ),
    },
    action: {
      POST: (request: Request, context: Params<{ id: string; action: string }>) =>
        guarded(
          request,
          async () => {
            const refused = await child(true)
            if (refused) return refused
            const { id, action } = await context.params
            if (!IdentityUuidSchema.safeParse(id).success || !['retry', 'cancel'].includes(action))
              return failure('VALIDATION_ERROR', 'Pedido inválido.', 400)
            const body: unknown = await request.json().catch(() => null)
            const result = await deps.gateway(`/members/help-requests/${id}/${action}`, {
              method: 'POST',
              signal: request.signal,
              timeoutMs: 20_000,
              body,
            })
            if (result.status !== 200) return upstreamError(result)
            const parsed =
              action === 'retry'
                ? HelpRequestResultSchema.safeParse(result.body)
                : HelpRequestViewSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'help.requests.action_unavailable',
        ),
    },
    /**
     * "Quero contar algo que me incomodou": vai ao canal protegido do Atendimento. Só o recibo
     * volta; nada fica listado no aparelho (que pode ser usado pelo responsável).
     */
    report: {
      POST: (request: Request) =>
        guarded(
          request,
          async () => {
            const refused = await child(true)
            if (refused) return refused
            const body: unknown = await request.json().catch(() => null)
            const result = await deps.gateway('/helpdesk/learner/protected-reports', {
              method: 'POST',
              signal: request.signal,
              timeoutMs: 20_000,
              body,
            })
            if (result.status !== 201) return upstreamError(result)
            return reply({ received: true }, 201)
          },
          'help.protected_report_unavailable',
        ),
    },
  }
}

/**
 * Responsável lendo os recados do filho e os pedidos guardados (P1-14). Sessão própria do
 * responsável; o Members confere `communicate` no Auth a cada pedido. Somente leitura, exceto
 * cancelar um pedido guardado e (lote 6) o pedido já entregue que a equipe ainda não respondeu.
 */
export function createGuardianHelpRoutes(deps: { session: Session; gateway: Gateway }) {
  async function parent(write: boolean) {
    const user = await deps.session.getSession()
    if (!user) return failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
    const verdict = readParentSession(user, { allowSupport: true })
    if (!verdict.ok)
      return verdict.reason === 'unauthorized'
        ? failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
        : failure('PARENT_SESSION_REQUIRED', 'Use a própria sessão do responsável.', 403)
    if (write && user.act)
      return failure('READ_ONLY_SESSION', 'Esta sessão de suporte só consulta.', 403)
    return null
  }
  const profileOf = async (context: Params<{ id: string }>) => {
    const id = IdentityUuidSchema.safeParse((await context.params).id)
    return id.success ? id.data : null
  }
  return {
    conversations: {
      GET: (request: Request, context: Params<{ id: string }>) =>
        guarded(
          request,
          async () => {
            const refused = await parent(false)
            if (refused) return refused
            const profileId = await profileOf(context)
            if (!profileId) return failure('VALIDATION_ERROR', 'Criança inválida.', 400)
            const page = new URL(request.url).searchParams.get('page') ?? undefined
            if (page !== undefined && !/^\d{1,4}$/.test(page))
              return failure('VALIDATION_ERROR', 'Página inválida.', 400)
            const result = await deps.gateway(
              `/members/parents/children/${profileId}/conversations`,
              {
                method: 'GET',
                signal: request.signal,
                timeoutMs: 15_000,
                query: { page },
              },
            )
            if (result.status !== 200) return upstreamError(result)
            const parsed = ConversationsSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'guardian.help.conversations_unavailable',
        ),
    },
    conversation: {
      GET: (request: Request, context: Params<{ id: string; threadId: string }>) =>
        guarded(
          request,
          async () => {
            const refused = await parent(false)
            if (refused) return refused
            const params = await context.params
            const profileId = IdentityUuidSchema.safeParse(params.id)
            const threadId = IdentityUuidSchema.safeParse(params.threadId)
            if (!profileId.success || !threadId.success)
              return failure('VALIDATION_ERROR', 'Recado inválido.', 400)
            const before = new URL(request.url).searchParams.get('before') ?? undefined
            const result = await deps.gateway(
              `/members/parents/children/${profileId.data}/conversations/${threadId.data}`,
              {
                method: 'GET',
                signal: request.signal,
                timeoutMs: 15_000,
                query: { before: before?.slice(0, 200) },
              },
            )
            if (result.status !== 200) return upstreamError(result)
            const parsed = GuardianConversationSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'guardian.help.conversation_unavailable',
        ),
    },
    requests: {
      GET: (request: Request, context: Params<{ id: string }>) =>
        guarded(
          request,
          async () => {
            const refused = await parent(false)
            if (refused) return refused
            const profileId = await profileOf(context)
            if (!profileId) return failure('VALIDATION_ERROR', 'Criança inválida.', 400)
            const result = await deps.gateway(
              `/members/parents/children/${profileId}/help-requests`,
              {
                method: 'GET',
                signal: request.signal,
                timeoutMs: 15_000,
              },
            )
            if (result.status !== 200) return upstreamError(result)
            const parsed = ListSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'guardian.help.requests_unavailable',
        ),
    },
    cancel: {
      POST: (request: Request, context: Params<{ id: string; requestId: string }>) =>
        guarded(
          request,
          async () => {
            const refused = await parent(true)
            if (refused) return refused
            const params = await context.params
            const profileId = IdentityUuidSchema.safeParse(params.id)
            const requestId = IdentityUuidSchema.safeParse(params.requestId)
            if (!profileId.success || !requestId.success)
              return failure('VALIDATION_ERROR', 'Pedido inválido.', 400)
            const body: unknown = await request.json().catch(() => null)
            const result = await deps.gateway(
              `/members/parents/children/${profileId.data}/help-requests/${requestId.data}/cancel`,
              { method: 'POST', signal: request.signal, timeoutMs: 15_000, body },
            )
            if (result.status !== 200) return upstreamError(result)
            const parsed = HelpRequestViewSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'guardian.help.cancel_unavailable',
        ),
    },
    /**
     * Cancelar o pedido JÁ ENTREGUE à equipe (Mesa da família, lote 6). O corpo leva o estado que
     * o responsável viu (`expected`); o Members confere `communicate`, a criança e que a equipe
     * ainda não respondeu. Mudou desde a leitura: 409 com o código do Members.
     */
    withdraw: {
      POST: (request: Request, context: Params<{ id: string; threadId: string }>) =>
        guarded(
          request,
          async () => {
            const refused = await parent(true)
            if (refused) return refused
            const params = await context.params
            const profileId = IdentityUuidSchema.safeParse(params.id)
            const threadId = IdentityUuidSchema.safeParse(params.threadId)
            const command = GuardianConversationWithdrawCommandSchema.safeParse(
              await request.json().catch(() => null),
            )
            if (!profileId.success || !threadId.success || !command.success)
              return failure('VALIDATION_ERROR', 'Pedido inválido.', 400)
            const result = await deps.gateway(
              `/members/parents/children/${profileId.data}/conversations/${threadId.data}/withdraw`,
              { method: 'POST', signal: request.signal, timeoutMs: 15_000, body: command.data },
            )
            if (result.status !== 200) return upstreamError(result)
            const parsed = GuardianConversationSummarySchema.safeParse(result.body)
            return parsed.success && parsed.data.id === threadId.data
              ? reply(parsed.data)
              : UNAVAILABLE()
          },
          'guardian.help.withdraw_unavailable',
        ),
    },
  }
}
