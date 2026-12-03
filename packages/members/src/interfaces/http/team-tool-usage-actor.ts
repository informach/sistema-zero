import { InstantSchema } from '@sistemazero/core/contracts'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ROLES } from '@sistemazero/core/identity'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'

/** Counts-only team entry point. Current role/session are revalidated by the named usage purpose. */
export function teamToolUsageActor(headers: Record<string, string | undefined>) {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-impersonation-mode',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  if (!TEAM_ROLES.some((role) => role === headers['x-auth-user-role']))
    throw new ForbiddenError('Só a equipe consulta o uso das ferramentas.')
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER]),
    expires = InstantSchema.safeParse(headers[SESSION_EXPIRATION_HEADER])
  if (!user.success || !sid.success || !expires.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  return { userId: user.data, sessionId: sid.data, jwtExpiresAt: expires.data }
}
