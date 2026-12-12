import { canonicalJson } from '@sistemazero/core/creations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
  learningDeliveryAccountActor,
  learningDeliverySubject,
} from '@sistemazero/core/learning-identity'
import type { SessionUser } from './types'

/** Nenhum SID é criado nesta ponte: só claims do documento verificado seguem ao Auth de novo. */
export function learningDeliveryActor(user: SessionUser, selectedProfileId: string | null = null) {
  if (user.act || user.status !== 'active' || !user.sessionExpiresAt) return null
  if (selectedProfileId !== null) {
    if (user.kids || user.activeProfile || !IdentityUuidSchema.safeParse(selectedProfileId).success)
      return null
    const selected = LearningDeliveryActorSchema.safeParse({
      kind: 'owned_learner_profile',
      accountId: user.id,
      profileId: selectedProfileId,
      sessionId: user.regularSessionId,
      sessionExpiresAt: user.sessionExpiresAt,
    })
    return selected.success ? selected.data : null
  }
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

/** Match the exact captured intent and verified account session; ownership remains with Auth. */
export function matchLearningDeliveryActor(user: SessionUser, expected?: LearningDeliveryActor) {
  const actor = learningDeliveryActor(
    user,
    expected?.kind === 'owned_learner_profile' ? expected.profileId : null,
  )
  return actor && (!expected || canonicalJson(actor) === canonicalJson(expected)) ? actor : null
}

/** JWT rotation may change expiry, while principal, authentication kind and subject stay fixed. */
export function sameLearningDeliveryScope(a: LearningDeliveryActor, b: LearningDeliveryActor) {
  return (
    a.kind === b.kind &&
    canonicalJson(learningDeliveryAccountActor(a)) ===
      canonicalJson(learningDeliveryAccountActor(b)) &&
    canonicalJson(learningDeliverySubject(a)) === canonicalJson(learningDeliverySubject(b))
  )
}
