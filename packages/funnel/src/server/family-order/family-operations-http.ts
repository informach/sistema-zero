import { InstantSchema } from '@sistemazero/core/contracts'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import {
  guardianSessionFromGatewayHeaders,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { json } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import {
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
  FamilyAccountReauthenticationRequiredError,
} from './account-authority'
import {
  type CurrentFamilyOperationsAuthority,
  type FamilyOperationsAction,
  type FamilyOperationsAuthoritySource,
  FamilyOperationsRoleDeniedError,
} from './family-operations-authority'
import { familyOrderErrorResponse } from './http-errors'

const PRIVATE = { 'cache-control': 'private, no-store' }
type PreparedOperation = {
  command: unknown
  execute(authority: CurrentFamilyOperationsAuthority): Promise<unknown>
}
export type FamilyOperationsHttpDependencies = Readonly<{
  internalToken: string
  authority: FamilyOperationsAuthoritySource
  forbiddenCode?: string
  operations: Readonly<
    Record<
      string,
      {
        action: FamilyOperationsAction
        prepare(raw: unknown): PreparedOperation
      }
    >
  >
}>

/** Uma única borda para operações nominais da equipe; nenhum papel vem do corpo ou do JWT. */
export async function handleFamilyOperationsAction(
  request: Request,
  action: string,
  deps: FamilyOperationsHttpDependencies,
): Promise<Response> {
  const fail = (message: string, status: number, code: string) =>
    json({ error: { code, message } }, status, PRIVATE)
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return fail('Não autorizado.', 401, 'UNAUTHORIZED')
  const actorId = request.headers.get('x-auth-user-id')?.trim() ?? ''
  const status = request.headers.get('x-auth-user-status')
  if (!actorId || !status) return fail('Autenticação necessária.', 401, 'UNAUTHORIZED')
  if (
    status !== 'active' ||
    request.headers.has('x-auth-impersonator-id') ||
    request.headers.has('x-auth-account-id')
  )
    return fail('Permissão insuficiente.', 403, 'FORBIDDEN')
  const operation = Object.hasOwn(deps.operations, action) ? deps.operations[action] : undefined
  if (!operation) return fail('Ação desconhecida.', 404, 'NOT_FOUND')
  const headers: Record<string, string> = {}
  request.headers.forEach((value, key) => {
    headers[key] = value
  })
  const carrier = guardianSessionFromGatewayHeaders(headers)
  const expiration = InstantSchema.safeParse(request.headers.get(SESSION_EXPIRATION_HEADER))
  if (carrier?.carrier !== 'regular' || !expiration.success)
    return fail('Use sua sessão regular atual.', 401, 'UNAUTHENTICATED')
  try {
    const raw = await readJsonBodyWithLimit(request, 2048, request.signal)
    const prepared = operation.prepare(raw)
    const authority = await deps.authority.capture(
      { userId: actorId, sessionId: carrier.sessionId, sessionExpiresAt: expiration.data },
      operation.action,
      prepared.command,
    )
    const result = await prepared.execute(authority)
    authority.assertCurrent()
    return json(result, 200, PRIVATE)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError)
      return fail('Pedido grande demais.', 413, 'PAYLOAD_TOO_LARGE')
    if (error instanceof InvalidJsonBodyError) return fail('JSON inválido.', 400, 'BAD_REQUEST')
    if (error instanceof FamilyOperationsRoleDeniedError)
      return fail(error.message, 403, deps.forbiddenCode ?? error.code)
    if (error instanceof FamilyAccountReauthenticationRequiredError)
      return fail(error.message, 403, error.code)
    if (error instanceof FamilyAccountAuthorityDeniedError)
      return fail(error.message, 401, 'UNAUTHENTICATED')
    if (error instanceof FamilyAccountAuthorityUnavailableError)
      return fail(error.message, 503, error.code)
    const response = familyOrderErrorResponse(error)
    if (response) {
      response.headers.set('cache-control', 'private, no-store')
      return response
    }
    throw error
  }
}
