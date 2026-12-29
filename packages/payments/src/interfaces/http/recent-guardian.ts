import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  guardianSessionFromGatewayHeaders,
  isRecentGuardianAuth,
  KIDS_IDENTITY_HEADERS,
} from '@sistemazero/core/security'
import { ParentReauthRequiredError } from '../../domain/family-billing/family-billing'

type Headers = Record<string, string | undefined>

/**
 * A sessão PRÓPRIA do adulto nas rotas de cobrança da conta: nunca perfil da criança
 * (`x-auth-account-id`), suporte (`x-auth-impersonator-id`), desktop nem contexto Kids. Lê a conta
 * do `x-auth-user-id` injetado pelo Gateway (o token interno já foi conferido por quem chama).
 */
export function requireOwnAdultSession(headers: Headers): { accountId: string } {
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-desktop-device-id'] ||
    Object.values(KIDS_IDENTITY_HEADERS).some((name) => headers[name] !== undefined)
  )
    throw new ForbiddenError(
      'Entre com a própria conta do responsável ou titular para administrar a assinatura.',
    )
  const accountId = headers['x-auth-user-id']?.trim().toLowerCase() ?? ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(accountId))
    throw new UnauthorizedError('Autenticação necessária')
  return { accountId }
}

/**
 * "Confirmar que é você" (Mesa da família, lote 6): pausar, cancelar, trocar o cartão e pagar de
 * novo pedem login real nos últimos 15 minutos, pela hora que o Gateway repassa
 * (`x-auth-session-auth-time`, só ao lado do `x-auth-regular-session-id`). Sem a sessão regular,
 * sem a hora, hora 0 ou antiga → 403 `PARENT_REAUTH_REQUIRED` com `maxAgeSeconds` (o Família abre
 * o "confirmar" e repete). Perfil, suporte, desktop e Kids recebem 403 `FORBIDDEN` antes.
 */
export function requireRecentGuardian(
  headers: Headers,
  now: Date,
  message?: string,
): { accountId: string; regularSessionId: string } {
  const own = requireOwnAdultSession(headers)
  const carrier = guardianSessionFromGatewayHeaders(headers)
  if (!carrier || !isRecentGuardianAuth(carrier.authenticatedAt, now))
    throw new ParentReauthRequiredError(message)
  // As rotas da família levam o SID ao Auth, que confere a sessão viva e a hora no banco.
  return { ...own, regularSessionId: carrier.sessionId }
}
