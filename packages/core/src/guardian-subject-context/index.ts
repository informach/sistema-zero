import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { LearnerCustodySchema, ParentProfileActorSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'
import { LearnerProfileLifecycleSchema } from '../learning-identity/profile-lifecycle'

export const GUARDIAN_SUBJECT_CONTEXT_PATH = '/auth/internal/guardian-subject-context'
/** Leitura e alteração conservam a mesma permissão dos controles V1. Papel não a substitui. */
export const GUARDIAN_SUBJECT_PERMISSION = 'manage_consents' as const
export const GuardianSubjectActionSchema = z.enum(['read_controls', 'write_controls'])
export const GuardianSubjectContextRequestSchema = z
  .strictObject({
    purpose: z.literal('guardian_subject_context_v1'),
    operationId: IdentityUuidSchema,
    actor: ParentProfileActorSchema,
    profileId: IdentityUuidSchema,
    action: GuardianSubjectActionSchema,
    sessionExpiresAt: InstantSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((request, ctx) => {
    const start = Date.parse(request.checkedAt),
      end = Date.parse(request.validUntil)
    if (end <= start || end > start + 2000 || end > Date.parse(request.sessionExpiresAt))
      ctx.addIssue({ code: 'custom', message: 'Janela parental original inválida.' })
  })
  .readonly()
export type GuardianSubjectContextRequest = z.infer<typeof GuardianSubjectContextRequestSchema>
const ProfileSchema = LearnerProfileLifecycleSchema.safeExtend({
  status: z.literal('active'),
  registrationKind: z.enum(['custody', 'legacy_private']),
})
export const GuardianSubjectDecisionSchema = z
  .union([
    z.strictObject({ state: z.literal('denied') }),
    z.strictObject({
      state: z.literal('resolved'),
      profile: ProfileSchema,
      authority: z.discriminatedUnion('kind', [
        z.strictObject({
          kind: z.literal('guardianship'),
          permission: z.literal(GUARDIAN_SUBJECT_PERMISSION),
          role: z.enum(['principal', 'companion']),
          authorizationVersion: VersionSchema,
          authorityDecisionRef: IdentityUuidSchema,
        }),
        z.strictObject({
          kind: z.literal('legacy_private'),
          userVersion: z.number().int().min(0).max(2147483647),
        }),
      ]),
    }),
  ])
  .readonly()
export type GuardianSubjectDecision = z.infer<typeof GuardianSubjectDecisionSchema>
const PayloadSchema = z
  .strictObject({
    source: z.literal('auth-guardian-subject-context-v1'),
    request: GuardianSubjectContextRequestSchema,
    decision: GuardianSubjectDecisionSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((frame, ctx) => {
    const start = Date.parse(frame.checkedAt),
      end = Date.parse(frame.validUntil)
    if (
      start < Date.parse(frame.request.checkedAt) ||
      end <= start ||
      end > start + 2000 ||
      end > Date.parse(frame.request.validUntil)
    )
      ctx.addIssue({ code: 'custom', message: 'A fonte não pode renovar a janela original.' })
    const decision = frame.decision
    if (decision.state === 'resolved') {
      const profile = decision.profile,
        legacy = decision.authority.kind === 'legacy_private'
      if (
        profile.profileId !== frame.request.profileId ||
        Date.parse(profile.createdAt) > start ||
        (legacy
          ? profile.registrationKind !== 'legacy_private' ||
            profile.custody !== null ||
            profile.admissionState !== 'ready' ||
            profile.creatorAccountSnapshotId !== frame.request.actor.userId
          : profile.registrationKind !== 'custody' ||
            profile.custody === null ||
            !['family_account', 'recovery_pending'].includes(profile.custody.kind))
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Registro ou autoridade parental incompatíveis com o alvo.',
        })
    }
  })
export const GuardianSubjectContextSchema = PayloadSchema.safeExtend({
  snapshotHash: Sha256Schema,
}).readonly()
export type GuardianSubjectContextFrame = z.infer<typeof GuardianSubjectContextSchema>
/** Canonicalização de metadados; o hash não substitui o transporte privado autenticado. */
export function canonicalGuardianSubjectContext(input: unknown) {
  return JSON.stringify(PayloadSchema.parse(input))
}
export { LearnerCustodySchema }
