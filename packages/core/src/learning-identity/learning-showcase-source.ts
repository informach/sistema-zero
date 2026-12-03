import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningDeliveryActorSchema } from './delivery-actor'
import { LearningStorageIdentitySchema } from './storage-identity'

export const LearningShowcaseRequestSchema = z
  .strictObject({
    actor: LearningDeliveryActorSchema,
    lessonId: IdentityUuidSchema,
    blockId: IdentityUuidSchema,
  })
  .readonly()
export const LearningShowcasePayloadSchema = z
  .strictObject({
    eligible: z.boolean(),
    title: z.string(),
    summary: z.string(),
    defaultCoverUrl: z.string().nullable(),
    chain: z.string().nullable(),
    courseId: IdentityUuidSchema,
    audience: z.enum(['kids', 'adult']),
  })
  .readonly()

/** Fato privado de uma leitura atual; o consumidor conserva a mesma janela até seu próprio efeito. */
export const LearningShowcaseSourceSchema = z
  .strictObject({
    request: LearningShowcaseRequestSchema,
    identity: LearningStorageIdentitySchema,
    learnerProfileCreatedAt: z.iso.datetime({ precision: 6 }).nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    payload: LearningShowcasePayloadSchema,
  })
  .superRefine((proof, ctx) => {
    const start = Date.parse(proof.checkedAt),
      end = Date.parse(proof.validUntil),
      actor = proof.request.actor,
      consistent =
        actor.kind === 'learner_profile'
          ? proof.identity.kind === 'learner_profile' &&
            proof.identity.profileId === actor.actor.profileId
          : proof.identity.kind === 'adult_account' && proof.identity.accountId === actor.accountId
    if (
      !consistent ||
      (proof.identity.kind === 'learner_profile'
        ? proof.learnerProfileCreatedAt === null
        : proof.learnerProfileCreatedAt !== null) ||
      end <= start ||
      end > start + 2000 ||
      end > Date.parse(actor.sessionExpiresAt) ||
      (proof.identity.kind === 'learner_profile' && proof.payload.audience !== 'kids') ||
      (proof.identity.kind === 'adult_account' && proof.payload.audience !== 'adult')
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A identidade ou janela da fonte de publicação não corresponde ao pedido.',
      })
  })
  .readonly()
export type LearningShowcaseSource = z.infer<typeof LearningShowcaseSourceSchema>
export type LearningShowcaseRequest = z.infer<typeof LearningShowcaseRequestSchema>
