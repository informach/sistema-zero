import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import type { SessionUser } from './types'

/** Nenhum SID é criado nesta ponte: só claims do documento verificado seguem ao Auth de novo. */
export function learningDeliveryActor(user: SessionUser) {
  if (user.act || user.status !== 'active' || !user.sessionExpiresAt) return null
  const input =
    user.kids?.kind === 'student' && user.activeProfile
      ? {
          kind: 'learner_profile',
          actor: {
            userId: user.activeProfile.accountId,
            profileId: user.id,
            sessionId: user.kids.sessionId,
          },
          sessionExpiresAt: user.sessionExpiresAt,
        }
      : !user.kids && !user.activeProfile
        ? {
            kind: 'adult_account',
            accountId: user.id,
            sessionId: user.regularSessionId,
            sessionExpiresAt: user.sessionExpiresAt,
          }
        : null
  const parsed = LearningDeliveryActorSchema.safeParse(input)
  return parsed.success ? parsed.data : null
}
