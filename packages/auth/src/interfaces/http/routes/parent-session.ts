import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import { resolveGatewayActor, resolveGatewayKidsContext } from '../auth'
import { requireInternalToken } from '../internal-auth'
export async function resolveParentGatewaySession(
  headers: Record<string, string | undefined>,
  deps: { service: GuardianService; internalToken: string | undefined },
) {
  if (!deps.internalToken?.trim()) throw new UnauthorizedError('Origem interna inválida.')
  requireInternalToken(headers, deps.internalToken)
  const actor = resolveGatewayActor(headers)
  if (actor?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
  if (
    resolveGatewayKidsContext(headers)?.kind !== 'parent' ||
    headers['x-auth-account-id'] ||
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-desktop-device-id']
  )
    throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
  return deps.service.resolveParentSession(actor.id, headers[KIDS_IDENTITY_HEADERS.sessionId] ?? '')
}
