import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { STUDY_CODE_TTL_MS, StudyCodeSchema } from '../study-access'

export * from './dependency-changes'
export * from './dependency-facts'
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

export const FamilyContinuityStudyCodeReceiptSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    code: StudyCodeSchema,
    issuedAt: InstantSchema,
    codeExpiresAt: InstantSchema,
    durationDays: z.literal(30),
  })
  .refine((value) => {
    const issued = Date.parse(value.issuedAt),
      end = Date.parse(value.codeExpiresAt)
    return end > issued && end <= issued + STUDY_CODE_TTL_MS
  }, 'Vigência do código inválida.')
export type FamilyContinuityStudyCodeReceipt = z.infer<
  typeof FamilyContinuityStudyCodeReceiptSchema
>

export const AdultLearnerStudyGrantsQuerySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  cursor: IdentityUuidSchema.nullable().default(null),
  limit: z.coerce.number().int().min(1).max(25).default(20),
})
export type AdultLearnerStudyGrantsQuery = z.infer<typeof AdultLearnerStudyGrantsQuerySchema>

/** Somente acessos próprios ainda abertos; sem identidade do aparelho ou do autorizador. */
export const AdultLearnerStudyGrantsPageSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    grants: z
      .array(
        z.strictObject({
          id: IdentityUuidSchema,
          label: z.string().min(1).max(60),
          createdAt: InstantSchema,
          expiresAt: InstantSchema,
          lastUsedAt: InstantSchema.nullable(),
        }),
      )
      .max(25),
    nextCursor: IdentityUuidSchema.nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((page, ctx) => {
    const checked = Date.parse(page.checkedAt),
      until = Date.parse(page.validUntil)
    if (
      until <= checked ||
      until > checked + 2000 ||
      new Set(page.grants.map((grant) => grant.id)).size !== page.grants.length ||
      (page.nextCursor !== null && page.nextCursor !== page.grants.at(-1)?.id) ||
      page.grants.some(
        (grant) =>
          Date.parse(grant.createdAt) > checked ||
          Date.parse(grant.expiresAt) < until ||
          (grant.lastUsedAt !== null && Date.parse(grant.lastUsedAt) > checked),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Página de acessos próprios inconsistente.' })
  })
export type AdultLearnerStudyGrantsPage = z.infer<typeof AdultLearnerStudyGrantsPageSchema>

export const AdultLearnerRevokeStudyGrantCommandSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  grantId: IdentityUuidSchema,
})
export type AdultLearnerRevokeStudyGrantCommand = z.infer<
  typeof AdultLearnerRevokeStudyGrantCommandSchema
>
export const AdultLearnerRevokeStudyGrantReceiptSchema =
  AdultLearnerRevokeStudyGrantCommandSchema.extend({
    revoked: z.literal(true),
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

/** Versão zero confirma retirada sem escolha anterior; nenhuma linha ou autoridade é criada. */
export const AdultLearnerDelegationReceiptSchema = z.strictObject({
  version: z.number().int().nonnegative(),
})

export const AdultLearnerOwnershipSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  confirmedAt: InstantSchema,
  version: VersionSchema,
})
export type AdultLearnerOwnership = z.infer<typeof AdultLearnerOwnershipSchema>
export const AdultLearnerOwnershipReplySchema = z.strictObject({
  ownership: AdultLearnerOwnershipSchema.nullable(),
})

export const AdultLearnerPreferencesQuerySchema = FamilyContinuityDirectoryQuerySchema.extend({
  profileId: IdentityUuidSchema,
})
export type AdultLearnerPreferencesQuery = z.infer<typeof AdultLearnerPreferencesQuerySchema>

/** O calendário limita o estudo Kids; esta leitura não afirma vigência de uma licença financeira. */
export const AdultLearnerPreferencesSchema = z
  .strictObject({
    ownership: AdultLearnerOwnershipSchema,
    label: z.string().min(1).max(200),
    stage: z.enum(['adult_dependent', 'independent', 'review_required']),
    dependentUntil: InstantSchema.nullable(),
    guardians: z
      .array(
        z.strictObject({
          userId: IdentityUuidSchema,
          label: z.string().min(1).max(100),
          version: z.number().int().min(0),
          permissions: AdultLearnerDelegationPermissionsSchema,
          canDelegate: z.boolean(),
          canWithdraw: z.boolean(),
          expiresAt: InstantSchema.nullable(),
        }),
      )
      .max(100),
    nextCursor: IdentityUuidSchema.nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((view, ctx) => {
    const start = Date.parse(view.checkedAt),
      end = Date.parse(view.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela de preferências inconsistente.' })
    const dependentEnd = view.dependentUntil === null ? null : Date.parse(view.dependentUntil)
    if (
      (view.stage === 'adult_dependent' &&
        (dependentEnd === null || dependentEnd <= start || end > dependentEnd)) ||
      (view.stage === 'independent' && (dependentEnd === null || dependentEnd > start))
    )
      ctx.addIssue({ code: 'custom', message: 'Marco de continuidade inconsistente.' })
    const ids = new Set<string>()
    for (const guardian of view.guardians) {
      if (ids.has(guardian.userId) || guardian.userId === view.ownership.userId)
        ctx.addIssue({ code: 'custom', message: 'Responsável repetido ou igual ao titular.' })
      ids.add(guardian.userId)
      if (
        (guardian.canDelegate || guardian.permissions.length > 0) &&
        view.stage !== 'adult_dependent'
      )
        ctx.addIssue({ code: 'custom', message: 'Acompanhamento fora do período permitido.' })
      if (
        (guardian.version === 0) !== (guardian.expiresAt === null) ||
        (guardian.canWithdraw && guardian.version === 0)
      )
        ctx.addIssue({ code: 'custom', message: 'Versão de acompanhamento inconsistente.' })
      if (
        guardian.permissions.length > 0 &&
        (!guardian.canWithdraw ||
          guardian.expiresAt === null ||
          Date.parse(guardian.expiresAt) <= start ||
          Date.parse(guardian.expiresAt) < end ||
          dependentEnd === null ||
          Date.parse(guardian.expiresAt) > dependentEnd)
      )
        ctx.addIssue({ code: 'custom', message: 'Vigência de acompanhamento inconsistente.' })
    }
    if (view.nextCursor !== null && view.guardians.at(-1)?.userId !== view.nextCursor)
      ctx.addIssue({ code: 'custom', message: 'Cursor de acompanhamento inconsistente.' })
  })
export type AdultLearnerPreferences = z.infer<typeof AdultLearnerPreferencesSchema>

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
