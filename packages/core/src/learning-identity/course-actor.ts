import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningDeliveryActorSchema } from './delivery-actor'

/** Origem HMAC da confirmação de material. A sessão parental é própria e não vira Study infantil. */
export const LearningCourseDeliveryActorSchema = z
  .union([
    LearningDeliveryActorSchema,
    z
      .strictObject({
        kind: z.literal('parent_account'),
        accountId: IdentityUuidSchema,
        parentSessionId: IdentityUuidSchema,
        sessionExpiresAt: InstantSchema,
      })
      .readonly(),
  ])
  .readonly()
export type LearningCourseDeliveryActor = z.infer<typeof LearningCourseDeliveryActorSchema>
