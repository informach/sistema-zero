import {
  FamilyRiderReviewEndRequestSchema,
  FamilyRiderReviewPageRequestSchema,
  FamilyRiderReviewRetryRequestSchema,
} from '@sistemazero/core/commerce/family-order'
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
import { jsonError as httpJsonError, json } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import {
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
} from './account-authority'
import { familyOrderErrorResponse } from './http-errors'
import type { RecurringRiders } from './recurring-riders'
import {
  type RiderReviewAuthoritySource,
  RiderReviewRoleDeniedError,
} from './rider-review-authority'

const MAX_BODY_BYTES = 2048
const PRIVATE = { 'cache-control': 'private, no-store' }
function jsonError(...args: Parameters<typeof httpJsonError>) {
  const response = httpJsonError(...args)
  response.headers.set('cache-control', 'private, no-store')
  return response
}

/**
 * POST /api/internal/family-rider-reviews/:action — a criança extra em conferência, pela equipe
 * (proposta Família, extra acompanhando a mensalidade). A borda injeta a sessão/exp original;
 * o Auth relê SID e papel, e a capacidade nominal fecha a mesma janela até a TX.
 * Sessão de suporte e acesso assistido nunca mexem na mensalidade. Ações:
 * `rider-reviews` (lista, equipe), `rider-review-retry` e `rider-review-end` (administração).
 */
export async function handleRiderReviewAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    riders: Pick<RecurringRiders, 'reviews' | 'retryReview' | 'endReview'>
    authority: RiderReviewAuthoritySource
  }>,
): Promise<Response> {
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  const actorId = request.headers.get('x-auth-user-id')?.trim() ?? ''
  const status = request.headers.get('x-auth-user-status')
  if (!actorId || !status) return jsonError('Autenticação necessária.', 401, 'UNAUTHORIZED')
  if (
    status !== 'active' ||
    request.headers.has('x-auth-impersonator-id') ||
    request.headers.has('x-auth-account-id')
  )
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  if (
    action !== 'rider-reviews' &&
    action !== 'rider-review-retry' &&
    action !== 'rider-review-end'
  )
    return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
  const carrierHeaders: Record<string, string> = {}
  request.headers.forEach((value, key) => {
    carrierHeaders[key] = value
  })
  const carrier = guardianSessionFromGatewayHeaders(carrierHeaders)
  const expiration = InstantSchema.safeParse(request.headers.get(SESSION_EXPIRATION_HEADER))
  if (carrier?.carrier !== 'regular' || !expiration.success)
    return json(
      { error: { code: 'UNAUTHENTICATED', message: 'Use sua sessão regular atual.' } },
      401,
      PRIVATE,
    )
  let body: unknown = {}
  try {
    body = await readJsonBodyWithLimit(request, MAX_BODY_BYTES, request.signal)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError)
      return jsonError('Pedido grande demais.', 413, 'PAYLOAD_TOO_LARGE')
    if (!(error instanceof InvalidJsonBodyError)) throw error
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  try {
    const command =
      action === 'rider-reviews'
        ? FamilyRiderReviewPageRequestSchema.parse(body)
        : action === 'rider-review-retry'
          ? FamilyRiderReviewRetryRequestSchema.parse(body)
          : FamilyRiderReviewEndRequestSchema.parse(body)
    const authority = await deps.authority.capture(
      { userId: actorId, sessionId: carrier.sessionId, sessionExpiresAt: expiration.data },
      action,
      command,
    )
    const result =
      action === 'rider-reviews'
        ? await deps.riders.reviews(command, authority)
        : action === 'rider-review-retry'
          ? await deps.riders.retryReview(command, authority)
          : await deps.riders.endReview(command, authority)
    authority.assertCurrent()
    return json(result, 200, PRIVATE)
  } catch (error) {
    if (error instanceof RiderReviewRoleDeniedError)
      return json({ error: { code: error.code, message: error.message } }, 403, PRIVATE)
    if (error instanceof FamilyAccountAuthorityDeniedError)
      return json({ error: { code: 'UNAUTHENTICATED', message: error.message } }, 401, PRIVATE)
    if (error instanceof FamilyAccountAuthorityUnavailableError)
      return json({ error: { code: error.code, message: error.message } }, 503, PRIVATE)
    const response = familyOrderErrorResponse(error)
    if (response) {
      response.headers.set('cache-control', 'private, no-store')
      return response
    }
    throw error
  }
}
