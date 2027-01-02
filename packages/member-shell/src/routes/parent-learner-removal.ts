import {
  LearnerRemovalListSchema,
  LearnerRemovalReplySchema,
  RequestLearnerRemovalSchema,
} from '@sistemazero/core/account-removal/learner'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { isSameOriginRequest } from '../lib/csrf'
import type { GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'

type RemovalGateway = (
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; signal: AbortSignal },
) => Promise<GatewayResponse>

function unavailable() {
  return error('SERVICE_UNAVAILABLE', 'Não conseguimos abrir a exclusão agora.', 503)
}
function invalid() {
  return error('VALIDATION_ERROR', 'Confirme que entendeu antes de pedir a exclusão.', 400)
}
function upstreamCode(result: GatewayResponse) {
  const body = result.body
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const detail = body.error
  if (!detail || typeof detail !== 'object' || !('code' in detail)) return null
  return typeof detail.code === 'string' ? detail.code : null
}
function upstreamError(result: GatewayResponse) {
  const code = upstreamCode(result)
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403) {
    if (code === 'PARENT_REAUTH_REQUIRED')
      return error('PARENT_REAUTH_REQUIRED', 'Entre novamente para confirmar a exclusão.', 403)
    if (code === 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED')
      return error(
        code,
        'Só o responsável principal da criança pode pedir ou cancelar a exclusão.',
        403,
      )
    return error('FORBIDDEN', 'Este perfil não está disponível para sua conta.', 403)
  }
  if (result.status === 404 && code === 'LEARNER_REMOVAL_DISABLED')
    return error(code, 'A exclusão de perfis está desativada.', 404)
  if (result.status === 404)
    return error('PROFILE_NOT_FOUND', 'Este perfil não está disponível.', 404)
  if (result.status === 409) {
    const messages: Record<string, string> = {
      LEARNER_REMOVAL_CONFLICT: 'A exclusão deste perfil mudou. Abra a página de novo.',
      LEARNER_REMOVAL_SCHOOL_LINKED:
        'A criança está ligada a uma escola pelo Sistema Zero. Peça à escola para encerrar o vínculo antes de excluir o perfil.',
    }
    const message = code ? messages[code] : undefined
    if (code && message) return error(code, message, 409)
  }
  return unavailable()
}
function sameOrigin(request: Request) {
  return isSameOriginRequest({
    secFetchSite: request.headers.get('sec-fetch-site'),
    origin: request.headers.get('origin'),
    host:
      request.headers.get('x-forwarded-host') ??
      request.headers.get('host') ??
      new URL(request.url).host,
  })
}

/**
 * Exclusão definitiva do perfil da criança no Família: ver o estado, pedir (só o responsável
 * principal, com login recente) e cancelar dentro dos 7 dias. Quem decide é o Auth.
 */
export function createParentLearnerRemovalRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: RemovalGateway,
) {
  const reply = async (
    request: Request,
    result: GatewayResponse,
    profileId: string,
    operationId?: string,
    expectedState?: 'cancelled',
  ) => {
    request.signal.throwIfAborted()
    if (result.status !== 200) return upstreamError(result)
    const parsed = LearnerRemovalReplySchema.safeParse(result.body)
    if (!parsed.success) return unavailable()
    if (parsed.data.removal && parsed.data.removal.target.profileId !== profileId)
      return unavailable()
    if (operationId && parsed.data.removal?.operationId !== operationId) return unavailable()
    if (expectedState && parsed.data.removal?.state !== expectedState) return unavailable()
    return response(parsed.data)
  }
  return {
    /** As exclusões em andamento das crianças da conta (o perfil some da lista da família). */
    list: {
      GET: async (request: Request) => {
        const parent = await readParentDocumentSession(session, request)
        if (parent instanceof Response) return parent
        const result = await gateway('/auth/parents/removals', { signal: request.signal })
        request.signal.throwIfAborted()
        if (result.status !== 200) return upstreamError(result)
        const parsed = LearnerRemovalListSchema.safeParse(result.body)
        return parsed.success ? response(parsed.data) : unavailable()
      },
    },
    removal: {
      GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const parent = await readParentDocumentSession(session, request)
        if (parent instanceof Response) return parent
        const profileId = IdentityUuidSchema.safeParse((await context.params).id)
        if (!profileId.success) return error('PROFILE_NOT_FOUND', 'Perfil não encontrado.', 404)
        const result = await gateway(`/auth/parents/profiles/${profileId.data}/removal`, {
          signal: request.signal,
        })
        return reply(request, result, profileId.data)
      },
      POST: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const parent = await readParentDocumentSession(session, request)
        if (parent instanceof Response) return parent
        if (!sameOrigin(request))
          return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
        const profileId = IdentityUuidSchema.safeParse((await context.params).id)
        if (!profileId.success) return error('PROFILE_NOT_FOUND', 'Perfil não encontrado.', 404)
        let body: unknown
        try {
          body = await readJsonBodyWithLimit(request, 2 * 1024, request.signal)
        } catch (cause) {
          request.signal.throwIfAborted()
          return cause instanceof RequestBodyTooLargeError
            ? error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o tamanho permitido.', 413)
            : invalid()
        }
        const command = RequestLearnerRemovalSchema.safeParse(body)
        if (!command.success) return invalid()
        const result = await gateway(`/auth/parents/profiles/${profileId.data}/removal`, {
          method: 'POST',
          signal: request.signal,
          body: command.data,
        })
        return reply(request, result, profileId.data, command.data.operationId)
      },
    },
    cancel: {
      POST: async (
        request: Request,
        context: { params: Promise<{ id: string; operationId: string }> },
      ) => {
        const parent = await readParentDocumentSession(session, request)
        if (parent instanceof Response) return parent
        if (!sameOrigin(request))
          return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
        const params = await context.params
        const profileId = IdentityUuidSchema.safeParse(params.id),
          operationId = IdentityUuidSchema.safeParse(params.operationId)
        if (!profileId.success || !operationId.success)
          return error('PROFILE_NOT_FOUND', 'Perfil não encontrado.', 404)
        const result = await gateway(
          `/auth/parents/profiles/${profileId.data}/removal/${operationId.data}/cancel`,
          { method: 'POST', signal: request.signal },
        )
        return reply(request, result, profileId.data, operationId.data, 'cancelled')
      },
    },
  }
}
