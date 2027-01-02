import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { GuardianActionAuthorizationSchema } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'

/** Shared fresh request/decision correlation. A billing relationship never supplies this authority. */
export async function authorizeGuardianAction(
  authority: GuardianAuthorizationAuthority | undefined,
  clock: () => Date,
  input: GuardianAuthorizationRequest,
) {
  const request = GuardianAuthorizationRequestSchema.parse(input)
  if (!authority) throw new ParentAuthorityUnavailableError()
  let decision: ReturnType<typeof GuardianAuthorizationDecisionSchema.parse>
  try {
    decision = GuardianAuthorizationDecisionSchema.parse(await authority.authorize(request))
  } catch (cause) {
    throw new ParentAuthorityUnavailableError(cause)
  }
  const now = clock().getTime(),
    until = Date.parse(decision.validUntil)
  if (
    !Number.isFinite(now) ||
    until <= now ||
    until > now + 2000 ||
    decision.actor.userId !== request.actor.userId ||
    decision.actor.sessionId !== request.actor.sessionId ||
    decision.profileId !== request.profileId ||
    decision.permission !== request.permission
  )
    throw new ParentAuthorityUnavailableError()
  if (!decision.allowed) throw new ContentNotFoundError('Perfil não encontrado.')
  if (decision.authorizationVersion === null) throw new ParentAuthorityUnavailableError()
  return GuardianActionAuthorizationSchema.parse({
    actor: request.actor,
    profileId: request.profileId,
    permission: request.permission,
    ...(request.activityFamily && decision.activityFamilyAccountId
      ? { activityFamilyAccountId: decision.activityFamilyAccountId }
      : {}),
    validUntil: decision.validUntil,
    authorizationVersion: decision.authorizationVersion,
  })
}
