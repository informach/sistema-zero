import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { json, jsonError } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import { familyOrderErrorResponse } from './http-errors'
import type { RecurringRiders } from './recurring-riders'

const READ_ROLES: ReadonlySet<string> = new Set(TEAM_ROLES)
const WRITE_ROLES: ReadonlySet<string> = new Set(TEAM_ADMIN_ROLES)
const MAX_BODY_BYTES = 2048

/**
 * POST /api/internal/family-rider-reviews/:action — a criança extra em conferência, pela equipe
 * (proposta Família, extra acompanhando a mensalidade). Só pela borda: o Gateway confere o JWT e
 * o papel, injeta o token interno e a identidade; aqui a mesma régua de novo (defesa em
 * profundidade). Sessão de suporte e acesso assistido nunca mexem na mensalidade. Ações:
 * `rider-reviews` (lista, equipe), `rider-review-retry` e `rider-review-end` (administração).
 */
export async function handleRiderReviewAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    riders: Pick<RecurringRiders, 'reviews' | 'retryReview' | 'endReview'>
  }>,
): Promise<Response> {
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  const actorId = request.headers.get('x-auth-user-id')?.trim() ?? ''
  const role = request.headers.get('x-auth-user-role') ?? ''
  const status = request.headers.get('x-auth-user-status')
  if (!actorId || !role || !status)
    return jsonError('Autenticação necessária.', 401, 'UNAUTHORIZED')
  if (
    status !== 'active' ||
    request.headers.has('x-auth-impersonator-id') ||
    request.headers.has('x-auth-account-id')
  )
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  const run =
    action === 'rider-reviews'
      ? () => deps.riders.reviews()
      : action === 'rider-review-retry'
        ? (body: unknown) => deps.riders.retryReview(body, actorId)
        : action === 'rider-review-end'
          ? (body: unknown) => deps.riders.endReview(body, actorId)
          : null
  if (!run) return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
  const write = action !== 'rider-reviews'
  if (!(write ? WRITE_ROLES : READ_ROLES).has(role))
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  let body: unknown = {}
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES)
      return jsonError('Pedido grande demais.', 413, 'PAYLOAD_TOO_LARGE')
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  try {
    return json(await run(body), 200, { 'cache-control': 'private, no-store' })
  } catch (error) {
    const response = familyOrderErrorResponse(error)
    if (response) return response
    throw error
  }
}
