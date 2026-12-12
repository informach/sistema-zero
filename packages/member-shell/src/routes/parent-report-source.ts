import { parentReportFailure } from '../lib/parent-report-source'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'

type ReportTarget = {
  path: string
  /** Síncrona na maioria; assíncrona quando a resposta precisa de link curto (os desenhos). */
  parse: (body: unknown) => unknown | null | Promise<unknown | null>
}
const unavailable = () =>
  error('PARENT_PROGRESS_UNAVAILABLE', 'Não conseguimos consultar o progresso agora.', 503)
function sourceFailure(result: GatewayResponse) {
  const kind = parentReportFailure(result)
  if (kind === 'unauthorized')
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (kind === 'forbidden')
    return error('FORBIDDEN', 'Esta consulta não está disponível nesta sessão.', 403)
  if (kind === 'not_found')
    return error('PARENT_PROGRESS_NOT_FOUND', 'Este progresso não está disponível.', 404)
  if (kind === 'pending')
    return error(
      'PARENT_PROGRESS_PENDING',
      'O histórico desta criança ainda está sendo preparado.',
      409,
    )
  return unavailable()
}

/** Shared private report transport. The resolver validates concrete target identity and response. */
export function createParentReportRoute<Params>(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
  resolve: (params: Params, request: Request) => ReportTarget | null,
  queryKeys: readonly string[] = [],
) {
  return {
    GET: async (request: Request, context: { params: Promise<Params> }) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      const target = resolve(await context.params, request)
      request.signal.throwIfAborted()
      if (
        !target ||
        [...new URL(request.url).searchParams.keys()].some((key) => !queryKeys.includes(key))
      )
        return error('VALIDATION_ERROR', 'A consulta de progresso é inválida.', 400)
      let result: GatewayResponse
      try {
        result = await gateway(target.path, { signal: request.signal, timeoutMs: 10_000 })
      } catch {
        request.signal.throwIfAborted()
        return unavailable()
      }
      request.signal.throwIfAborted()
      if (result.status !== 200) return sourceFailure(result)
      const parsed = await target.parse(result.body)
      request.signal.throwIfAborted()
      return parsed === null ? unavailable() : response(parsed)
    },
  }
}
