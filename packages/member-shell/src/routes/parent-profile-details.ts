import {
  EditParentProfileDetailsCommandSchema,
  ParentProfileDetailsReceiptSchema,
  ParentProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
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

type DetailsGateway = (
  path: string,
  options: { method?: 'GET' | 'PATCH'; body?: unknown; signal: AbortSignal },
) => Promise<GatewayResponse>
type RouteContext = { params: Promise<{ id: string }> }

function unavailable() {
  return error('SERVICE_UNAVAILABLE', 'Não conseguimos abrir o cadastro agora.', 503)
}
function invalid() {
  return error('VALIDATION_ERROR', 'Revise os dados do cadastro antes de salvar.', 400)
}
function upstreamCode(result: GatewayResponse) {
  const body = result.body
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const detail = body.error
  if (!detail || typeof detail !== 'object' || !('code' in detail)) return null
  return typeof detail.code === 'string' ? detail.code : null
}
function upstreamMessage(result: GatewayResponse) {
  const body = result.body
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const detail = body.error
  if (!detail || typeof detail !== 'object' || !('message' in detail)) return null
  return typeof detail.message === 'string' && detail.message.trim() ? detail.message : null
}
function upstreamError(result: GatewayResponse) {
  const code = upstreamCode(result)
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403)
    return code === 'PARENT_REAUTH_REQUIRED'
      ? error('PARENT_REAUTH_REQUIRED', 'Entre novamente para alterar o cadastro.', 403)
      : error('FORBIDDEN', 'Este cadastro não está disponível para sua conta.', 403)
  // Any 404 means "not a canonical profile you lead": the page keeps the legacy editor.
  if (result.status === 404)
    return error('PROFILE_NOT_FOUND', 'Este cadastro não está disponível para sua conta.', 404)
  if (result.status === 409) {
    const messages: Record<string, string> = {
      SESSION_CHANGED: 'A sessão mudou. Abra esta página novamente.',
      GUARDIAN_VERSION_CONFLICT: 'A guarda mudou. Abra o cadastro de novo antes de salvar.',
      PROFILE_DETAILS_VERSION_CONFLICT:
        'O cadastro mudou em outro lugar. Abra de novo para ver a versão atual.',
      PROFILE_DETAILS_REQUEST_CONFLICT:
        'Esta tentativa já foi usada para outra alteração. Abra o cadastro de novo.',
    }
    if (code && code in messages) return error(code, messages[code] as string, 409)
  }
  if (result.status === 400 && code === 'PROFILE_AGE_RESTRICTED')
    return error(
      'PROFILE_AGE_RESTRICTED',
      upstreamMessage(result) ?? 'A data de nascimento não é aceita para um perfil infantil.',
      400,
    )
  if (result.status === 400 || result.status === 422) return invalid()
  return unavailable()
}

/** Canonical private registry of a child: only the principal guardian, current session, CAS. */
export function createParentProfileDetailsRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: DetailsGateway,
) {
  return {
    GET: async (request: Request, context: RouteContext) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      const profileId = IdentityUuidSchema.safeParse((await context.params).id)
      if (!profileId.success) return invalid()
      const result = await gateway(`/auth/parents/profiles/${profileId.data}/details`, {
        signal: request.signal,
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentProfileDetailsSchema.safeParse(result.body)
      if (!parsed.success || parsed.data.profileId !== profileId.data) return unavailable()
      return response(parsed.data)
    },
    PATCH: async (request: Request, context: RouteContext) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      if (
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host:
            request.headers.get('x-forwarded-host') ??
            request.headers.get('host') ??
            new URL(request.url).host,
        })
      )
        return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
      const profileId = IdentityUuidSchema.safeParse((await context.params).id)
      if (!profileId.success) return invalid()
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(request, 8 * 1024, request.signal)
      } catch (cause) {
        request.signal.throwIfAborted()
        return cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o tamanho permitido.', 413)
          : invalid()
      }
      const command = EditParentProfileDetailsCommandSchema.safeParse(body)
      if (!command.success) return invalid()
      const result = await gateway(`/auth/parents/profiles/${profileId.data}/details`, {
        method: 'PATCH',
        signal: request.signal,
        body: command.data,
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentProfileDetailsReceiptSchema.safeParse(result.body)
      if (
        !parsed.success ||
        parsed.data.requestId !== command.data.requestId ||
        parsed.data.profileId !== profileId.data ||
        parsed.data.detailsVersion <= command.data.expectedDetailsVersion
      )
        return unavailable()
      return response(parsed.data)
    },
  }
}
