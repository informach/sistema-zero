import {
  GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS,
  guardianSessionFromGatewayHeaders,
  isRecentGuardianAuth,
} from '@sistemazero/core/security'
import { json, jsonError } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import { familyOrderErrorResponse } from './http-errors'
import type { RecurringRiders } from './recurring-riders'

const BODY_LIMIT_BYTES = 2 * 1024
const PRIVATE = { 'cache-control': 'private, no-store' } as const

function headerRecord(headers: Headers): Record<string, string> {
  const record: Record<string, string> = {}
  headers.forEach((value, name) => {
    record[name] = value
  })
  return record
}

/**
 * POST /api/internal/family-account/:action — a CONTA da sessão do Família cuidando das extras da
 * mensalidade (proposta Família: "Remover um extra interrompe a renovação daquele componente e
 * mantém o período pago"). Só pela borda: o Gateway confere o JWT, injeta o token interno e a
 * identidade. Aqui, de novo: conta ativa e sessão REGULAR própria do adulto (nunca perfil, Kids,
 * suporte ou desktop). A família vem do Auth pela conta; o corpo só diz qual extra.
 *
 * Ações: `recurring-riders` (lista) e `recurring-rider-leave` (retirar; mexe na cobrança, então
 * pede login recente: sem ele, 403 `PARENT_REAUTH_REQUIRED`, o mesmo código das outras ações
 * sensíveis do responsável, e o Família abre o "confirmar a identidade").
 */
export async function handleFamilyAccountAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    riders: Pick<RecurringRiders, 'listForAccount' | 'leaveForAccount'>
    clock?: () => Date
  }>,
): Promise<Response> {
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  const accountId = request.headers.get('x-auth-user-id')?.trim() ?? ''
  const status = request.headers.get('x-auth-user-status')
  if (!accountId || !status) return jsonError('Autenticação necessária.', 401, 'UNAUTHORIZED')
  const carrier = guardianSessionFromGatewayHeaders(headerRecord(request.headers))
  if (status !== 'active' || carrier?.carrier !== 'regular')
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  if (action !== 'recurring-riders' && action !== 'recurring-rider-leave')
    return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
  if (
    action === 'recurring-rider-leave' &&
    !isRecentGuardianAuth(carrier.authenticatedAt, (deps.clock ?? (() => new Date()))())
  )
    return json(
      {
        error: {
          code: 'PARENT_REAUTH_REQUIRED',
          message: 'Confirme sua identidade para mudar a mensalidade.',
          maxAgeSeconds: GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS,
        },
      },
      403,
      PRIVATE,
    )
  let body: unknown = {}
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).byteLength > BODY_LIMIT_BYTES)
      return jsonError('Pedido grande demais.', 413, 'PAYLOAD_TOO_LARGE')
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  try {
    const result =
      action === 'recurring-riders'
        ? await deps.riders.listForAccount(accountId)
        : await deps.riders.leaveForAccount(accountId, body)
    return json(result, 200, PRIVATE)
  } catch (error) {
    const response = familyOrderErrorResponse(error)
    if (response) return response
    throw error
  }
}
