import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { json } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import type { EarlyExits } from './early-exit'
import {
  EarlyExitAuthorityDeniedError,
  EarlyExitAuthorityUnavailableError,
  type EarlyExitHumanAuthority,
} from './early-exit-authority'
import { familyOrderErrorResponse } from './http-errors'

function jsonError(message: string, status: number, code = 'ERROR') {
  return json({ error: { code, message } }, status, { 'cache-control': 'private, no-store' })
}
const READ_ROLES: ReadonlySet<string> = new Set(TEAM_ROLES)
const WRITE_ROLES: ReadonlySet<string> = new Set(TEAM_ADMIN_ROLES)

/**
 * POST /api/internal/family-early-exits/:action — saída antecipada pela equipe (proposta Família,
 * devolução por componente). Só pela borda: o Gateway confere o JWT e o papel, injeta o token
 * interno e a identidade; aqui a mesma régua de novo (defesa em profundidade). Sessão de suporte
 * nunca devolve dinheiro. Ações: `early-exits` (componentes e saídas da família, equipe),
 * `early-exit` (pede ou retoma pela mesma operação, administração) e `early-exit-resume`.
 */
export async function handleEarlyExitAction(
  request: Request,
  action: string,
  deps: Readonly<{
    authority: EarlyExitHumanAuthority
    internalToken: string
    exits: Pick<EarlyExits, 'overview' | 'request' | 'resume'>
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
    request.headers.has('x-auth-account-id') ||
    request.headers.has('x-auth-impersonation-mode') ||
    request.headers.has('x-auth-kids-session-id') ||
    request.headers.has('x-auth-parent-session-id')
  )
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  const write = action !== 'early-exits'
  if (!(write ? WRITE_ROLES : READ_ROLES).has(role))
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  let body: unknown = {}
  try {
    const raw = await request.text()
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  try {
    if (!['early-exits', 'early-exit', 'early-exit-resume'].includes(action))
      return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
    const sessionId = request.headers.get(REGULAR_SESSION_HEADER),
      sessionExpiresAt = request.headers.get(SESSION_EXPIRATION_HEADER)
    if (!sessionId || !sessionExpiresAt) throw new EarlyExitAuthorityDeniedError()
    const authority = await deps.authority.capture(
      { userId: actorId, sessionId, sessionExpiresAt },
      action === 'early-exits'
        ? 'early-exits'
        : action === 'early-exit'
          ? 'early-exit'
          : 'early-exit-resume',
      body,
    )
    const result =
      action === 'early-exits'
        ? await deps.exits.overview(body, authority)
        : action === 'early-exit'
          ? await deps.exits.request(body, actorId, authority)
          : action === 'early-exit-resume'
            ? await deps.exits.resume(body, authority)
            : null
    if (result === null) return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
    authority.assertCurrent()
    return json(result, 200, { 'cache-control': 'private, no-store' })
  } catch (error) {
    if (error instanceof EarlyExitAuthorityDeniedError)
      return jsonError(error.message, 403, error.code)
    if (error instanceof EarlyExitAuthorityUnavailableError)
      return jsonError(error.message, 503, error.code)
    const response = familyOrderErrorResponse(error)
    if (response) {
      response.headers.set('cache-control', 'private, no-store')
      return response
    }
    throw error
  }
}
