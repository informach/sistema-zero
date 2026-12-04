import { ForbiddenError } from '@sistemazero/core/http'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'

/** Claims verificados pelo Gateway; a fonte Auth ainda confere SID/lifecycle atuais. */
export function ownPersonaActor(headers: Record<string, string | undefined>) {
  const context = headers['x-auth-kids-context']
  if (
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-impersonation-mode'] ||
    (context && context !== 'student')
  )
    throw new ForbiddenError('Use sua sessão própria para personalizar a persona.')
  const profile = context === 'student'
  if (
    !profile &&
    headers['x-auth-account-id'] &&
    headers['x-auth-account-id'] !== headers['x-auth-user-id']
  )
    throw new ForbiddenError('A conta da sessão não corresponde à persona.')
  const result = LearningDeliveryActorSchema.safeParse(
    profile
      ? {
          kind: 'learner_profile',
          actor: {
            userId: headers['x-auth-account-id'],
            profileId: headers['x-auth-user-id'],
            sessionId: headers['x-auth-kids-session-id'],
          },
          sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
        }
      : {
          kind: 'adult_account',
          accountId: headers['x-auth-user-id'],
          sessionId: headers[REGULAR_SESSION_HEADER],
          sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
        },
  )
  if (!result.success) throw new ForbiddenError('Atualize sua sessão para personalizar a persona.')
  return result.data
}
