import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { RegularSessionActor } from '../ports/regular-session-step-up-repository.port'
import type { AccessTokenClaims } from '../ports/token-issuer.port'
import { guardianSessionFromClaims } from './guardian-session-carrier'

/** Só identifica o portador: a validade e a autoridade próprias ainda são relidas no SQL. */
export function requireOwnRegularSession(claims: AccessTokenClaims): RegularSessionActor {
  const carrier = guardianSessionFromClaims(claims)
  if (carrier?.carrier !== 'regular')
    throw new UnauthorizedError('Entre na sua própria conta para continuar.')
  return { userId: claims.sub, sessionId: carrier.sessionId }
}

/** A atestação da borda só identifica a pessoa; SQL reconfere o SID e as capacidades. */
export function requireOwnRegularActor(input: VerifiedActor): RegularSessionActor {
  const actor = VerifiedActorSchema.parse(input)
  if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
    throw new ForbiddenError('Use sua própria sessão regular para continuar.')
  return { userId: actor.actorId, sessionId: actor.sessionId }
}
