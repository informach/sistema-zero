import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'

export type GuardianRoutesDependencies = {
  session: Pick<SessionModule, 'getSession'>
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>
  logger: Logger
}

/** Sessão documental, origem, corpo limitado e recusa privada comuns às rotas de responsáveis. */
export function createGuardianRouteBoundary(deps: GuardianRoutesDependencies) {
  const agreementRequired = () =>
    error(
      'GUARDIAN_AGREEMENT_REQUIRED',
      'Peça a alteração na gestão dos responsáveis. A outra pessoa precisa confirmar na própria conta.',
      409,
    )
  const unavailable = () =>
      error(
        'FAMILY_AUTHORITY_UNAVAILABLE',
        'Não conseguimos conferir os responsáveis agora. Tente novamente.',
        503,
      ),
    invalid = () => error('VALIDATION_ERROR', 'Confira as informações antes de continuar.', 400)
  function upstream(result: GatewayResponse) {
    const parsed = z.object({ error: z.object({ code: z.string() }) }).safeParse(result.body),
      code = parsed.success ? parsed.data.error.code : null
    if (result.status === 401)
      return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
    if (result.status === 403)
      return code === 'PARENT_REAUTH_REQUIRED'
        ? error(code, 'Entre novamente para confirmar esta alteração.', 403)
        : error('FORBIDDEN', 'Esta ação ou convite não está disponível para sua conta.', 403)
    if (result.status === 404 && code === 'PROFILE_NOT_FOUND')
      return error('PROFILE_NOT_FOUND', 'Não encontramos este acesso.', 404)
    if (result.status === 409) {
      if (code === 'GUARDIAN_SCOPE_REVIEW_REQUIRED')
        return error(
          code,
          'Esta ampliação exige nova confirmação do vínculo pelo atendimento protegido.',
          409,
        )
      if (code === 'GUARDIAN_AGREEMENT_REQUIRED') return agreementRequired()
      if (code === 'SESSION_CHANGED') return error(code, 'A sessão mudou. Reabra esta página.', 409)
      if (code === 'FAMILY_STATE_CONFLICT')
        return error(code, 'O vínculo precisa de regularização antes desta alteração.', 409)
      if (code === 'GUARDIAN_VERSION_CONFLICT')
        return error(
          code,
          'As informações mudaram. Confira o estado atual antes de continuar.',
          409,
        )
    }
    if (result.status === 429)
      return error('TOO_MANY_REQUESTS', 'Aguarde um pouco antes de tentar novamente.', 429)
    return unavailable()
  }
  async function checked<T>(
    request: Request,
    path: string,
    options: CallOpts,
    schema: z.ZodType<T>,
    successStatus = 200,
  ) {
    const result = await deps.gateway(path, {
      ...options,
      signal: request.signal,
      timeoutMs: 15000,
    })
    request.signal.throwIfAborted()
    if (result.status !== successStatus) return upstream(result)
    const parsed = schema.safeParse(result.body)
    return parsed.success ? response(parsed.data, successStatus) : unavailable()
  }
  function run(
    request: Request,
    work: (parent: { userId: string; sessionId: string }) => Promise<Response>,
  ) {
    return (async () => {
      try {
        const parent = await readParentDocumentSession(deps.session, request)
        if (parent instanceof Response) return parent
        if (
          request.method !== 'GET' &&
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
        request.signal.throwIfAborted()
        return await work(parent)
      } catch (cause) {
        request.signal.throwIfAborted()
        if (cause instanceof RequestBodyTooLargeError)
          return error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o limite permitido.', 413)
        if (cause instanceof InvalidJsonBodyError) return invalid()
        deps.logger.error('family.guardians.unavailable', {
          error: cause instanceof Error ? cause.name : 'unknown',
        })
        return unavailable()
      }
    })()
  }
  const body = (request: Request) => readJsonBodyWithLimit(request, 8192, request.signal)
  return { run, checked, body, invalid, unavailable, upstream, agreementRequired }
}
