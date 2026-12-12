import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { SchoolLearningDeliveryActorSchema } from './school-scope'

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

/** Lesson-specific union; account/general actor consumers stay account authenticated. */
export const NativeLearningDeliveryActorSchema = z
  .union([LearningDeliveryActorSchema, SchoolLearningDeliveryActorSchema])
  .readonly()
export type NativeLearningDeliveryActor = z.infer<typeof NativeLearningDeliveryActorSchema>
