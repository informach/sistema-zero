import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import type { LearningSubject } from './learning-subject'
import { SchoolLearningDeliveryActorSchema } from './school-scope'

/** Selection intent only. The receiving service must obtain current Auth ownership. */
export const OWNED_LEARNING_PROFILE_HEADER = 'x-learning-profile-id'

/** Claims do documento autenticado no BFF; o consumidor S2S ainda precisa revalidar a sessão no Auth. */
export const LearningDeliveryActorSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('learner_profile'),
      actor: z
        .strictObject({
          userId: IdentityUuidSchema,
          profileId: IdentityUuidSchema,
          sessionId: IdentityUuidSchema,
        })
        .readonly(),
      sessionExpiresAt: InstantSchema,
    }),
    z.strictObject({
      kind: z.literal('adult_account'),
      accountId: IdentityUuidSchema,
      sessionId: IdentityUuidSchema,
      sessionExpiresAt: InstantSchema,
    }),
    z.strictObject({
      kind: z.literal('owned_learner_profile'),
      accountId: IdentityUuidSchema,
      profileId: IdentityUuidSchema,
      sessionId: IdentityUuidSchema,
      sessionExpiresAt: InstantSchema,
    }),
  ])
  .readonly()
export type LearningDeliveryActor = z.infer<typeof LearningDeliveryActorSchema>

/** Physical subject only; authentication kind does not rename the stored subject. */
export function learningDeliverySubject(actor: LearningDeliveryActor): LearningSubject {
  return actor.kind === 'adult_account'
    ? { kind: 'adult_account', accountId: actor.accountId }
    : {
        kind: 'learner_profile',
        profileId: actor.kind === 'learner_profile' ? actor.actor.profileId : actor.profileId,
      }
}

/** Auth principal coordinates, independent from the effective learning subject. */
export function learningDeliveryAccountActor(actor: LearningDeliveryActor) {
  return actor.kind === 'learner_profile'
    ? { userId: actor.actor.userId, sessionId: actor.actor.sessionId }
    : { userId: actor.accountId, sessionId: actor.sessionId }
}

/** Lesson-specific union; account/general actor consumers stay account authenticated. */
export const NativeLearningDeliveryActorSchema = z
  .union([LearningDeliveryActorSchema, SchoolLearningDeliveryActorSchema])
  .readonly()
export type NativeLearningDeliveryActor = z.infer<typeof NativeLearningDeliveryActorSchema>
