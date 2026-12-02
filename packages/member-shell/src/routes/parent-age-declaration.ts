import {
  DeclareExistingProfileAgeCommandSchema,
  ParentAgeDeclarationReceiptSchema,
  ParentAgeRegularizationViewSchema,
} from '@sistemazero/core/assurance/parent-age-declaration'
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

type Gateway = (
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; signal: AbortSignal },
) => Promise<GatewayResponse>
type Context = { params: Promise<{ id: string }> }
const unavailable = () =>
  error('SERVICE_UNAVAILABLE', 'Não conseguimos conferir a regularização agora.', 503)
const invalid = () =>
  error('VALIDATION_ERROR', 'Confira o cadastro antes de confirmar a declaração.', 400)
function upstreamError(result: GatewayResponse) {
  const raw = result.body
  const detail = raw && typeof raw === 'object' && 'error' in raw ? raw.error : null
  const code =
    detail && typeof detail === 'object' && 'code' in detail && typeof detail.code === 'string'
      ? detail.code
      : null
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403 && code === 'PARENT_REAUTH_REQUIRED')
    return error(code, 'Entre novamente como responsável para confirmar o nascimento.', 403)
  if (result.status === 403 || (result.status === 404 && code === 'PROFILE_NOT_FOUND'))
    return error('FORBIDDEN', 'Este cadastro não está disponível para sua conta.', 403)
  if (
    result.status === 409 &&
    code &&
    ['AGE_ASSESSMENT_CONFLICT', 'GUARDIAN_VERSION_CONFLICT', 'SESSION_CHANGED'].includes(code)
  )
    return error(
      code,
      'O cadastro ou as regras mudaram. Confira a versão atual antes de continuar.',
      409,
    )
  if (result.status === 400 || result.status === 422) return invalid()
  if (result.status === 429)
    return error('TOO_MANY_REQUESTS', 'Aguarde um pouco antes de tentar novamente.', 429)
  return unavailable()
}

/** Principal-only private declaration, bound to the document SID; never supplies age authority. */
export function createParentAgeDeclarationRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: Gateway,
) {
  return {
    GET: async (request: Request, context: Context) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      const id = IdentityUuidSchema.safeParse((await context.params).id)
      if (!id.success) return invalid()
      const result = await gateway(`/auth/parents/profiles/${id.data}/age-declaration`, {
        signal: request.signal,
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentAgeRegularizationViewSchema.safeParse(result.body)
      return parsed.success && parsed.data.profileId === id.data
        ? response(parsed.data)
        : unavailable()
    },
    POST: async (request: Request, context: Context) => {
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
      const id = IdentityUuidSchema.safeParse((await context.params).id)
      if (!id.success) return invalid()
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(request, 8 * 1024, request.signal)
      } catch (cause) {
        request.signal.throwIfAborted()
        return cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o tamanho permitido.', 413)
          : invalid()
      }
      const command = DeclareExistingProfileAgeCommandSchema.safeParse(body)
      if (!command.success) return invalid()
      const result = await gateway(`/auth/parents/profiles/${id.data}/age-declaration`, {
        method: 'POST',
        body: command.data,
        signal: request.signal,
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const parsed = ParentAgeDeclarationReceiptSchema.safeParse(result.body)
      return parsed.success &&
        parsed.data.requestId === command.data.requestId &&
        parsed.data.profileId === id.data &&
        parsed.data.profileAgeVersion === command.data.expectedProfileAgeVersion
        ? response(parsed.data)
        : unavailable()
    },
  }
}
