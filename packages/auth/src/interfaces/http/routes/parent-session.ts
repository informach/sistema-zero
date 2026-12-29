import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import { resolveGatewayActor, resolveGatewayGuardianSession } from '../auth'
import { requireInternalToken } from '../internal-auth'

/**
 * Sessão do responsável nas rotas da área dos pais: a adulta do Kids ou a regular própria do
 * adulto (`resolveGatewayGuardianSession`). O serviço relê a família no banco; a guarda de
 * cada criança continua sendo conferida por quem usa o ator devolvido.
 */
export async function resolveParentGatewaySession(
  headers: Record<string, string | undefined>,
  deps: { service: GuardianService; internalToken: string | undefined },
) {
  if (!deps.internalToken?.trim()) throw new UnauthorizedError('Origem interna inválida.')
  requireInternalToken(headers, deps.internalToken)
  const actor = resolveGatewayActor(headers)
  if (actor?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
  const session = resolveGatewayGuardianSession(headers)
  if (!session) throw new ForbiddenError('Use a sessão do responsável na área dos pais.')
  return deps.service.resolveParentSession(actor.id, session.sessionId)
}
