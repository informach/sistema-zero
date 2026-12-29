import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { LearnerProfileActorSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { LearnerStorageIdentitySchema } from './storage-identity'

/** Origem factual V1 para preservar o guard em sombra; não é licença nem fonte positiva nova. */
export const LearnerLegacyAccessOriginRequestSchema = z
  .strictObject({
    purpose: z.literal('learner_legacy_access_origin'),
    actor: LearnerProfileActorSchema,
  })
  .readonly()
export type LearnerLegacyAccessOriginRequest = z.infer<
  typeof LearnerLegacyAccessOriginRequestSchema
>
export const LearnerLegacyAccessOriginScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: LearnerLegacyAccessOriginRequestSchema }),
    z
      .strictObject({
        state: z.literal('resolved'),
        request: LearnerLegacyAccessOriginRequestSchema,
        identity: LearnerStorageIdentitySchema,
        authorizationVersion: VersionSchema,
        family: z
          .strictObject({
            familyId: IdentityUuidSchema,
            legacyAccountId: IdentityUuidSchema.nullable(),
          })
          .readonly()
          .nullable(),
        checkedAt: InstantSchema,
        validUntil: InstantSchema,
      })
      .superRefine((proof, ctx) => {
        const start = Date.parse(proof.checkedAt),
          until = Date.parse(proof.validUntil)
        if (
          proof.identity.profileId !== proof.request.actor.profileId ||
          until <= start ||
          until > start + 2000
        )
          ctx.addIssue({ code: 'custom', message: 'Origem ou janela legada inconsistente.' })
      }),
  ])
  .readonly()
export type LearnerLegacyAccessOriginScope = z.infer<typeof LearnerLegacyAccessOriginScopeSchema>
