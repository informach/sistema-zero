import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export * from './policy'

export const FAMILY_CONTINUITY_POLICY_VERSION = 'family-continuity-v1'
export const FAMILY_CONTINUITY_ACKNOWLEDGEMENT =
  'Confirmo que este perfil e seu histórico de aprendizagem são meus e quero continuar com acesso próprio. O acompanhamento dos responsáveis dependerá das permissões que eu escolher e poderei revogá-las.'

/** Delegar acompanhamento não delega consentimento, titularidade ou exclusão da conta adulta. */
export const ADULT_LEARNER_DELEGABLE_PERMISSIONS = [
  'read_progress',
  'communicate',
  'organize_activities',
] as const
export const AdultLearnerDelegablePermissionSchema = z.enum(ADULT_LEARNER_DELEGABLE_PERMISSIONS)
export type AdultLearnerDelegablePermission = z.infer<typeof AdultLearnerDelegablePermissionSchema>
export const AdultLearnerDelegationPermissionsSchema = z
  .array(AdultLearnerDelegablePermissionSchema)
  .max(ADULT_LEARNER_DELEGABLE_PERMISSIONS.length)
  .refine((values) => new Set(values).size === values.length, 'Permissão repetida.')

/** A conta e a sessão vêm da borda autenticada; o formulário só seleciona o vínculo. */
export const FamilyContinuityInvitationCommandSchema = z.strictObject({
  requestId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  recipientEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)),
})
export type FamilyContinuityInvitationCommand = z.infer<
  typeof FamilyContinuityInvitationCommandSchema
>

export const FamilyContinuityWithdrawCommandSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  invitationId: IdentityUuidSchema,
})
export type FamilyContinuityWithdrawCommand = z.infer<typeof FamilyContinuityWithdrawCommandSchema>

export const FamilyContinuityStudyCodeCommandSchema = z.strictObject({
  profileId: IdentityUuidSchema,
})

export const FamilyContinuityTokenCommandSchema = z.strictObject({
  token: z.string().regex(/^[a-f0-9]{64}$/),
})
export type FamilyContinuityTokenCommand = z.infer<typeof FamilyContinuityTokenCommandSchema>
export const FamilyContinuityClaimCommandSchema = FamilyContinuityTokenCommandSchema.extend({
  code: z.string().regex(/^\d{6}$/),
  policyVersion: z.literal(FAMILY_CONTINUITY_POLICY_VERSION),
  acknowledgeOwnProfile: z.literal(true),
})
export type FamilyContinuityClaimCommand = z.infer<typeof FamilyContinuityClaimCommandSchema>

export const FamilyContinuityInvitationViewSchema = z.strictObject({
  requestId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  state: z.enum(['pending', 'completed', 'withdrawn', 'expired']),
  expiresAt: InstantSchema,
  /** Disponível uma vez; o servidor conserva só o hash e nunca reconstrói o segredo. */
  token: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
})
export type FamilyContinuityInvitationView = z.infer<typeof FamilyContinuityInvitationViewSchema>

export const FamilyContinuityDirectoryQuerySchema = z.strictObject({
  cursor: IdentityUuidSchema.nullable().default(null),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
export type FamilyContinuityDirectoryQuery = z.infer<typeof FamilyContinuityDirectoryQuerySchema>

/** Apenas o necessário à confirmação nominal; sem nascimento, nome civil, contato ou atividade. */
export const FamilyContinuityDirectoryPageSchema = z
  .strictObject({
    items: z
      .array(
        z.strictObject({
          profileId: IdentityUuidSchema,
          label: z.string().min(1).max(200),
          invitation: z
            .strictObject({
              requestId: IdentityUuidSchema,
              expiresAt: InstantSchema,
              canWithdraw: z.boolean(),
            })
            .nullable(),
        }),
      )
      .max(100),
    nextCursor: IdentityUuidSchema.nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((page, ctx) => {
    const start = Date.parse(page.checkedAt),
      end = Date.parse(page.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({
        code: 'custom',
        message: 'Janela do diretório de continuidade inconsistente.',
      })
  })
export type FamilyContinuityDirectoryPage = z.infer<typeof FamilyContinuityDirectoryPageSchema>

export const AdultLearnerDelegationCommandSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  guardianUserId: IdentityUuidSchema,
  expectedVersion: z.number().int().min(0),
  /** Lista vazia é retirada explícita; não restaurar as permissões da guarda infantil. */
  permissions: AdultLearnerDelegationPermissionsSchema,
})
export type AdultLearnerDelegationCommand = z.infer<typeof AdultLearnerDelegationCommandSchema>

export const AdultLearnerOwnershipSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  confirmedAt: InstantSchema,
  version: VersionSchema,
})
export type AdultLearnerOwnership = z.infer<typeof AdultLearnerOwnershipSchema>

/** O destinatário autenticado vê só o apelido e quem confirmou o vínculo antes de aceitar. */
export const FamilyContinuityPreviewSchema = z.discriminatedUnion('state', [
  z.strictObject({
    state: z.literal('pending'),
    profileId: IdentityUuidSchema,
    label: z.string().min(1).max(200),
    confirmedBy: z.string().min(1).max(100),
    expiresAt: InstantSchema,
  }),
  z.strictObject({ state: z.literal('completed'), ownership: AdultLearnerOwnershipSchema }),
])
export type FamilyContinuityPreview = z.infer<typeof FamilyContinuityPreviewSchema>
