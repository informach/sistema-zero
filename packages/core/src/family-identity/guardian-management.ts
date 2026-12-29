import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { PROFILE_GUARDIAN_PERMISSIONS, ProfileGuardianPermissionSchema } from './index'

const PermissionsSchema = z
  .array(ProfileGuardianPermissionSchema)
  .min(1)
  .max(PROFILE_GUARDIAN_PERMISSIONS.length)
  .refine((permissions) => new Set(permissions).size === permissions.length)

export const GuardianManagementRequestSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    limit: z.number().int().min(1).max(100).default(25),
    guardiansAfter: IdentityUuidSchema.nullable().default(null),
    invitationsAfter: IdentityUuidSchema.nullable().default(null),
  })
  .readonly()
export type GuardianManagementRequest = z.infer<typeof GuardianManagementRequestSchema>

export const GuardianManagementViewSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    authorizationVersion: VersionSchema,
    guardians: z
      .array(
        z
          .strictObject({
            userId: IdentityUuidSchema,
            label: z.string().trim().min(1).max(240),
            role: z.enum(['principal', 'companion']),
            state: z.enum(['pending', 'active', 'revoked']),
            current: z.boolean(),
            permissions: PermissionsSchema,
            authorizationVersion: VersionSchema,
            /**
             * Quando a guarda começou: o aceite do convite ou, sem aceite registrado (o principal
             * preservado), o início da guarda (Mesa da família, lote 3, 16/12/2026). Opcional
             * para o Auth antigo.
             */
            acceptedAt: InstantSchema.nullable().optional(),
          })
          .readonly(),
      )
      .max(100)
      .readonly(),
    guardiansNextCursor: IdentityUuidSchema.nullable(),
    invitations: z
      .array(
        z
          .strictObject({
            id: IdentityUuidSchema,
            recipientEmail: z.email().max(254),
            permissions: PermissionsSchema,
            state: z.enum(['pending', 'accepted', 'withdrawn', 'expired']),
            expiresAt: InstantSchema,
            version: VersionSchema,
            /** Quando a pessoa aceitou (só no aceito; o "Precisa de você" do Família, 12/12/2026). */
            acceptedAt: InstantSchema.nullable().optional(),
          })
          .readonly(),
      )
      .max(100)
      .readonly(),
    invitationsNextCursor: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type GuardianManagementView = z.infer<typeof GuardianManagementViewSchema>

/** Quantas crianças cabem num convite só (um link para todas). */
export const GUARDIAN_INVITATION_MAX_PROFILES = 10

/**
 * Same command order as the persisted invitation request hash.
 *
 * Um convite para uma criança (`profileId`, o BFF antigo) ou para várias num link só
 * (`profileIds`, Mesa da família, lote 3, 16/12/2026): exatamente um dos dois. Cada criança
 * recebe as mesmas `permissions`, conferidas uma a uma contra quem convida. `replaces` (gerar
 * um link novo para um convite existente) só vale para uma criança.
 */
export const IssueGuardianInvitationSchema = z
  .strictObject({
    profileId: IdentityUuidSchema.optional(),
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(GUARDIAN_INVITATION_MAX_PROFILES)
      .refine((ids) => new Set(ids).size === ids.length, 'Crianças repetidas.')
      .optional(),
    recipientEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    permissions: PermissionsSchema,
    requestId: IdentityUuidSchema,
    replaces: z
      .strictObject({ invitationId: IdentityUuidSchema, expectedVersion: VersionSchema })
      .nullable(),
  })
  .refine((command) => (command.profileId === undefined) !== (command.profileIds === undefined), {
    message: 'Escolha a criança do convite.',
    path: ['profileIds'],
  })
  .refine(
    (command) =>
      command.profileIds === undefined ||
      command.profileIds.length === 1 ||
      command.replaces === null,
    { message: 'Um link novo vale para uma criança só.', path: ['replaces'] },
  )
export type IssueGuardianInvitation = z.infer<typeof IssueGuardianInvitationSchema>

/** As crianças do convite, na ordem do pedido (o `profileId` antigo vira lista de uma). */
export function guardianInvitationProfileIds(
  command: Pick<IssueGuardianInvitation, 'profileId' | 'profileIds'>,
): readonly string[] {
  return command.profileIds ?? (command.profileId === undefined ? [] : [command.profileId])
}
/**
 * Mudar o que quem acompanha pode fazer, sem encerrar o vínculo (F11, redesenho do Realizador,
 * 12/12/2026). A lista inteira nova; a versão de autorização confere a concorrência.
 */
export const UpdateGuardianPermissionsSchema = z.strictObject({
  permissions: PermissionsSchema,
  expectedVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export type UpdateGuardianPermissions = z.infer<typeof UpdateGuardianPermissionsSchema>
export const GuardianInvitationTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
export const GuardianInvitationIssuedSchema = z
  .strictObject({
    /** Com várias crianças, o convite da primeira (o link é um só para todas). */
    invitationId: IdentityUuidSchema,
    version: VersionSchema,
    delivery: z.strictObject({ token: GuardianInvitationTokenSchema }).nullable(),
    /**
     * Só quando o pedido veio com `profileIds`: o convite de cada criança, que aparece na lista
     * de convites dela e pode ser retirado sozinho.
     */
    invitations: z
      .array(
        z.strictObject({
          profileId: IdentityUuidSchema,
          invitationId: IdentityUuidSchema,
          version: VersionSchema,
        }),
      )
      .min(1)
      .max(GUARDIAN_INVITATION_MAX_PROFILES)
      .optional(),
  })
  .readonly()
export type GuardianInvitationIssued = z.infer<typeof GuardianInvitationIssuedSchema>
export const WithdrawGuardianInvitationSchema = z.strictObject({
  invitationId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export const AcceptGuardianInvitationSchema = z.strictObject({
  token: GuardianInvitationTokenSchema,
  requestId: IdentityUuidSchema,
})
/**
 * Resposta do aceite. No link de várias crianças, `profileId`/`authorizationVersion` são os da
 * primeira e `profiles` traz todas (a guarda nasce em todas juntas ou em nenhuma).
 */
export const GuardianInvitationAcceptedSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    authorizationVersion: VersionSchema,
    profiles: z
      .array(z.strictObject({ profileId: IdentityUuidSchema, authorizationVersion: VersionSchema }))
      .min(1)
      .max(GUARDIAN_INVITATION_MAX_PROFILES)
      .optional(),
  })
  .readonly()
export type GuardianInvitationAccepted = z.infer<typeof GuardianInvitationAcceptedSchema>
export const GuardianInvitationPreviewSchema = z
  .strictObject({
    invitationId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    profileLabel: z.string().trim().min(1).max(200),
    inviterLabel: z.string().trim().min(1).max(240),
    permissions: PermissionsSchema,
    expiresAt: InstantSchema,
    state: z.enum(['pending', 'accepted']),
    /**
     * Só no link de várias crianças: cada criança do convite (a primeira repete os campos de
     * cima). Convite retirado de uma delas não aparece.
     */
    profiles: z
      .array(
        z.strictObject({
          invitationId: IdentityUuidSchema,
          profileId: IdentityUuidSchema,
          profileLabel: z.string().trim().min(1).max(200),
          permissions: PermissionsSchema,
        }),
      )
      .min(1)
      .max(GUARDIAN_INVITATION_MAX_PROFILES)
      .optional(),
  })
  .readonly()
export type GuardianInvitationPreview = z.infer<typeof GuardianInvitationPreviewSchema>
