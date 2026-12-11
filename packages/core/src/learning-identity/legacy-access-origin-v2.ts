import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { LearnerProfileActorSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { LearnerStorageIdentitySchema } from './storage-identity'

/** Fato financeiro V1 explícito; não concede licença, guarda ou namespace adulto de aprendizagem. */
export const LearnerLegacyAccessOriginV2RequestSchema = z
  .strictObject({
    purpose: z.literal('learner_legacy_access_origin_v2'),
    actor: LearnerProfileActorSchema,
    /** Course and own-tool authorities request the current commercial waiver; learning identity and pedagogical permissions never come from it. */
    includeTeamAccess: z.literal(true).optional(),
  })
  .readonly()
export type LearnerLegacyAccessOriginV2Request = z.infer<
  typeof LearnerLegacyAccessOriginV2RequestSchema
>
export const LearnerLegacyFinancialOriginV2Schema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('family_legacy'),
      accountId: IdentityUuidSchema.nullable(),
      familyId: IdentityUuidSchema,
    }),
    z.strictObject({ kind: z.literal('legacy_private'), accountId: IdentityUuidSchema }),
    // Proveniência comercial explícita do perfil; a custódia não fornece um pagador legado.
    z.strictObject({
      kind: z.literal('profile_allocation'),
      accountId: z.null(),
      familyId: IdentityUuidSchema.nullable(),
    }),
  ])
  .readonly()
export const LearnerLegacyAccessOriginV2ScopeSchema = z
  .discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('denied'),
      request: LearnerLegacyAccessOriginV2RequestSchema,
    }),
    z
      .strictObject({
        state: z.literal('resolved'),
        request: LearnerLegacyAccessOriginV2RequestSchema,
        identity: LearnerStorageIdentitySchema,
        authorizationVersion: VersionSchema,
        family: z
          .strictObject({
            familyId: IdentityUuidSchema,
            legacyAccountId: IdentityUuidSchema.nullable(),
          })
          .readonly()
          .nullable(),
        financialOrigin: LearnerLegacyFinancialOriginV2Schema,
        /** Current account permission, separate from financial origin and learner identity. */
        teamAccess: z
          .strictObject({
            accountId: IdentityUuidSchema,
            role: z.enum(['admin', 'superadmin', 'staff']),
            userVersion: z.number().int().nonnegative(),
          })
          .readonly()
          .optional(),
        checkedAt: InstantSchema,
        validUntil: InstantSchema,
      })
      .superRefine((proof, ctx) => {
        const start = Date.parse(proof.checkedAt),
          end = Date.parse(proof.validUntil),
          origin = proof.financialOrigin
        if (
          proof.teamAccess &&
          (proof.request.includeTeamAccess !== true ||
            proof.teamAccess.accountId !== proof.request.actor.userId)
        )
          ctx.addIssue({ code: 'custom', message: 'Acesso da equipe exige o ator atual da Study.' })
        if (
          proof.identity.profileId !== proof.request.actor.profileId ||
          end <= start ||
          end > start + 2000
        )
          ctx.addIssue({
            code: 'custom',
            message: 'Identidade ou janela financeira inconsistente.',
          })
        if (origin.kind === 'family_legacy') {
          if (
            !proof.family ||
            origin.familyId !== proof.family.familyId ||
            origin.accountId !== proof.family.legacyAccountId
          )
            ctx.addIssue({
              code: 'custom',
              message: 'Origem financeira não corresponde à família factual.',
            })
        } else if (origin.kind === 'profile_allocation') {
          if (origin.familyId !== (proof.family?.familyId ?? null))
            ctx.addIssue({
              code: 'custom',
              message: 'A alocação não corresponde à custódia factual do perfil.',
            })
        } else if (
          proof.family !== null ||
          origin.accountId !== proof.request.actor.userId ||
          origin.accountId !== proof.identity.creatorAccountSnapshotId
        )
          ctx.addIssue({
            code: 'custom',
            message: 'Origem privada exige o ator e criador originais atestados.',
          })
      }),
  ])
  .readonly()
export type LearnerLegacyAccessOriginV2Scope = z.infer<
  typeof LearnerLegacyAccessOriginV2ScopeSchema
>
