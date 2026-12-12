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

/** Same command order as the persisted invitation request hash. */
export const IssueGuardianInvitationSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  recipientEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  permissions: PermissionsSchema,
  requestId: IdentityUuidSchema,
  replaces: z
    .strictObject({ invitationId: IdentityUuidSchema, expectedVersion: VersionSchema })
    .nullable(),
})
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
    invitationId: IdentityUuidSchema,
    version: VersionSchema,
    delivery: z.strictObject({ token: GuardianInvitationTokenSchema }).nullable(),
  })
  .readonly()
export const WithdrawGuardianInvitationSchema = z.strictObject({
  invitationId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export const AcceptGuardianInvitationSchema = z.strictObject({
  token: GuardianInvitationTokenSchema,
  requestId: IdentityUuidSchema,
})
export const GuardianInvitationPreviewSchema = z
  .strictObject({
    invitationId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    profileLabel: z.string().trim().min(1).max(200),
    inviterLabel: z.string().trim().min(1).max(240),
    permissions: PermissionsSchema,
    expiresAt: InstantSchema,
    state: z.enum(['pending', 'accepted']),
  })
  .readonly()
export type GuardianInvitationPreview = z.infer<typeof GuardianInvitationPreviewSchema>
