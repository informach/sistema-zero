import { ParentProfileActorSchema } from '@sistemazero/core/family-identity'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { resolveUserId } from './auth'

/** Parent's own session only. This parses identity; Auth still authorizes every action. */
export function resolveParentActor(headers: Record<string, string | undefined>) {
  if (
    headers['x-auth-account-id'] ||
    headers['x-auth-kids-context'] !== 'parent' ||
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new AccessDeniedError('Use a sessão do responsável na área dos pais.')
  const actor = ParentProfileActorSchema.safeParse({
    userId: resolveUserId(headers),
    sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId],
  })
  if (!actor.success) throw new AccessDeniedError('Entre novamente na área dos responsáveis.')
  return actor.data
}
