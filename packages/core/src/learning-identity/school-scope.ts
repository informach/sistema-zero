import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { InstitutionalLearnerStorageIdentitySchema } from './institutional-provenance'
import { LearnerStorageIdentitySchema } from './storage-identity'

export const SchoolLearningScopeRequestSchema = z
  .strictObject({
    purpose: z.literal('school_learning_scope_v1'),
    profileId: IdentityUuidSchema,
    sessionId: IdentityUuidSchema,
    institutionId: IdentityUuidSchema,
  })
  .readonly()
export type SchoolLearningScopeRequest = z.infer<typeof SchoolLearningScopeRequestSchema>

/** Private Auth fact. It supplies neither a lesson license nor a parental or staff account. */
export const SchoolLearningScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ state: z.literal('denied'), request: SchoolLearningScopeRequestSchema }),
    z
      .strictObject({
        state: z.literal('resolved'),
        request: SchoolLearningScopeRequestSchema,
        identity: z.union([
          LearnerStorageIdentitySchema,
          InstitutionalLearnerStorageIdentitySchema,
        ]),
        principal: z.strictObject({
          kind: z.literal('learner_profile'),
          profileId: IdentityUuidSchema,
        }),
        generationCreatedAt: z.iso.datetime({ precision: 6 }),
        registrationId: IdentityUuidSchema,
        deviceId: IdentityUuidSchema,
        badgeId: IdentityUuidSchema,
        checkedAt: InstantSchema,
        validUntil: InstantSchema,
      })
      .superRefine((scope, context) => {
        const start = Date.parse(scope.checkedAt),
          end = Date.parse(scope.validUntil)
        if (
          scope.request.profileId !== scope.identity.profileId ||
          scope.principal.profileId !== scope.identity.profileId ||
          Date.parse(scope.generationCreatedAt) > start ||
          !(end > start && end <= start + 2000)
        )
          context.addIssue({ code: 'custom', message: 'Sujeito ou janela escolar inconsistente.' })
      }),
  ])
  .readonly()
export type SchoolLearningScope = z.infer<typeof SchoolLearningScopeSchema>
