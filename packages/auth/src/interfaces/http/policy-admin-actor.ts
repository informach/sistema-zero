import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { resolveGatewayActor } from './auth'
import { requireInternalToken } from './internal-auth'

/** Browser headers never constitute approval. Gateway and current DB role are both required. */
export function policyAdminActor(
  headers: Record<string, string | undefined>,
  internalToken: string | undefined,
) {
  if (!internalToken) throw new UnauthorizedError('Origem interna inválida.')
  requireInternalToken(headers, internalToken)
  const actor = resolveGatewayActor(headers)
  if (actor?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
  if (
    !['admin', 'superadmin'].includes(actor.role) ||
    Object.keys(headers).some(
      (key) =>
        ['x-auth-account-id', 'x-auth-impersonator-id', 'x-auth-desktop-device-id'].includes(key) ||
        key.startsWith('x-auth-kids-'),
    )
  )
    throw new ForbiddenError('Use sua conta de gestão no painel administrativo.')
  const id = IdentityUuidSchema.safeParse(actor.id)
  if (!id.success) throw new UnauthorizedError('Sessão inválida.')
  return id.data
}
