import { z } from 'zod'
import { AuthorityWindowSchema, InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Durable scheduling hints only. No date of birth, current financial fact or parental authority. */
export const FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH = '/auth/internal/family-dependency-changes/claim'
export const FAMILY_DEPENDENCY_CHANGES_ACK_PATH = '/auth/internal/family-dependency-changes/ack'
export const FAMILY_DEPENDENCY_CHANGES_LEASE_MS = 300_000

export const FamilyDependencyChangesClaimRequestSchema = z.strictObject({
  purpose: z.literal('family_dependency_changes_claim_v1'),
  limit: z.number().int().min(1).max(100),
  window: AuthorityWindowSchema,
})
export type FamilyDependencyChangesClaimRequest = z.infer<
  typeof FamilyDependencyChangesClaimRequestSchema
>

export const FamilyDependencyChangeClaimSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  profileAgeVersion: VersionSchema,
  claimId: IdentityUuidSchema,
  leaseUntil: InstantSchema,
})
export type FamilyDependencyChangeClaim = z.infer<typeof FamilyDependencyChangeClaimSchema>

function boundWindow(frame: {
  request: { window: { checkedAt: string; validUntil: string } }
  checkedAt: string
  validUntil: string
}) {
  return (
    frame.checkedAt === frame.request.window.checkedAt &&
    Date.parse(frame.validUntil) > Date.parse(frame.checkedAt) &&
    Date.parse(frame.validUntil) <= Date.parse(frame.request.window.validUntil)
  )
}
export const FamilyDependencyChangesClaimResponseSchema = z
  .strictObject({
    source: z.literal('auth-family-dependency-changes-claim-v1'),
    request: FamilyDependencyChangesClaimRequestSchema,
    records: z.array(FamilyDependencyChangeClaimSchema).max(100),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .refine(
    (frame) =>
      boundWindow(frame) &&
      frame.records.length <= frame.request.limit &&
      new Set(frame.records.map((record) => record.profileId)).size === frame.records.length &&
      frame.records.every(
        (record) =>
          Date.parse(record.leaseUntil) > Date.parse(frame.checkedAt) &&
          Date.parse(record.leaseUntil) <=
            Date.parse(frame.request.window.validUntil) + FAMILY_DEPENDENCY_CHANGES_LEASE_MS,
      ),
    'Dicas fora do pedido ou da janela.',
  )
export type FamilyDependencyChangesClaimResponse = z.infer<
  typeof FamilyDependencyChangesClaimResponseSchema
>

export const FamilyDependencyChangesAckRequestSchema = z.strictObject({
  purpose: z.literal('family_dependency_changes_ack_v1'),
  records: z
    .array(FamilyDependencyChangeClaimSchema.omit({ leaseUntil: true }))
    .min(1)
    .max(100)
    .refine(
      (records) => new Set(records.map((record) => record.profileId)).size === records.length,
      'Dica repetida.',
    ),
  window: AuthorityWindowSchema,
})
export type FamilyDependencyChangesAckRequest = z.infer<
  typeof FamilyDependencyChangesAckRequestSchema
>
export const FamilyDependencyChangesAckResponseSchema = z
  .strictObject({
    source: z.literal('auth-family-dependency-changes-ack-v1'),
    request: FamilyDependencyChangesAckRequestSchema,
    acknowledged: z.number().int().min(0).max(100),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .refine(
    (frame) => boundWindow(frame) && frame.acknowledged <= frame.request.records.length,
    'Confirmação fora do pedido ou da janela.',
  )
export type FamilyDependencyChangesAckResponse = z.infer<
  typeof FamilyDependencyChangesAckResponseSchema
>
