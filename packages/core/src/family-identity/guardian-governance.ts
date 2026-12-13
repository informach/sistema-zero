import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { UpdateGuardianPermissionsSchema } from './guardian-management'

/** Cada concordância vem da sessão regular atual; o corpo só seleciona a alteração. */
export const RequestGuardianRemovalSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  targetUserId: IdentityUuidSchema,
  expectedGuardianVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export const RequestGuardianPermissionsSchema = UpdateGuardianPermissionsSchema.extend({
  profileId: IdentityUuidSchema,
  guardianUserId: IdentityUuidSchema,
})
export type RequestGuardianPermissions = z.infer<typeof RequestGuardianPermissionsSchema>
export const RespondGuardianRemovalSchema = z.strictObject({
  changeId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
  decision: z.enum(['approve', 'decline']),
  requestId: IdentityUuidSchema,
})
export const WithdrawGuardianRemovalSchema = z.strictObject({
  changeId: IdentityUuidSchema,
  expectedVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export const LeaveGuardianshipSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  expectedGuardianVersion: VersionSchema,
  requestId: IdentityUuidSchema,
})
export type RequestGuardianRemoval = z.infer<typeof RequestGuardianRemovalSchema>
export type RespondGuardianRemoval = z.infer<typeof RespondGuardianRemovalSchema>
export type WithdrawGuardianRemoval = z.infer<typeof WithdrawGuardianRemovalSchema>
export type LeaveGuardianship = z.infer<typeof LeaveGuardianshipSchema>

export const GuardianGovernanceReceiptSchema = z
  .strictObject({
    changeId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    kind: z.enum(['removal', 'self_leave', 'permissions']),
    permissions: UpdateGuardianPermissionsSchema.shape.permissions.optional(),
    requestedByUserId: IdentityUuidSchema,
    targetUserId: IdentityUuidSchema,
    state: z.enum(['pending', 'approved', 'declined', 'withdrawn', 'expired']),
    version: VersionSchema,
    guardianAuthorizationVersion: VersionSchema,
    createdAt: InstantSchema,
    expiresAt: InstantSchema.nullable(),
    completedAt: InstantSchema.nullable(),
  })
  .refine((receipt) => {
    if ((receipt.kind === 'permissions') !== (receipt.permissions !== undefined)) return false
    const created = Date.parse(receipt.createdAt)
    if (receipt.completedAt !== null && Date.parse(receipt.completedAt) < created) return false
    if (
      ['approved', 'declined', 'withdrawn'].includes(receipt.state) &&
      receipt.completedAt === null
    )
      return false
    if (receipt.state === 'pending' && receipt.completedAt !== null) return false
    if (receipt.kind === 'self_leave')
      return (
        receipt.requestedByUserId === receipt.targetUserId &&
        receipt.state === 'approved' &&
        receipt.expiresAt === null
      )
    return (
      receipt.requestedByUserId !== receipt.targetUserId &&
      receipt.expiresAt !== null &&
      Date.parse(receipt.expiresAt) > created
    )
  }, 'Recibo de alteração dos responsáveis inválido.')
  .readonly()
export type GuardianGovernanceReceipt = z.infer<typeof GuardianGovernanceReceiptSchema>

export const GuardianGovernanceQuerySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  after: IdentityUuidSchema.nullable().default(null),
  limit: z.number().int().min(1).max(25).default(25),
})
export type GuardianGovernanceQuery = z.infer<typeof GuardianGovernanceQuerySchema>

export const GuardianGovernanceViewSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    canLeave: z.boolean(),
    changes: z
      .array(
        z.strictObject({
          receipt: GuardianGovernanceReceiptSchema,
          actions: z
            .array(z.enum(['approve', 'decline', 'withdraw']))
            .max(3)
            .refine((actions) => new Set(actions).size === actions.length)
            .readonly(),
        }),
      )
      .max(25),
    page: z.strictObject({
      limit: z.number().int().min(1).max(25),
      nextCursor: IdentityUuidSchema.nullable(),
    }),
  })
  .readonly()
export type GuardianGovernanceView = z.infer<typeof GuardianGovernanceViewSchema>
