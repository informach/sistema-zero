import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

export const PublicationSpaceSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('public'), id: z.null() }),
  z.strictObject({ kind: z.literal('family'), id: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('institution'), id: IdentityUuidSchema }),
])

/** Structural contract only. Successful parsing never proves ownership or grants hosting. */
export const PublicationBindingSchema = z.strictObject({
  publicationId: IdentityUuidSchema,
  revision: z.string().min(1).max(160),
  accountId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
  ownershipVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  space: PublicationSpaceSchema,
})
export type PublicationBinding = z.infer<typeof PublicationBindingSchema>
export const PublicationBindingCandidateSchema = PublicationBindingSchema.omit({
  ownershipVersion: true,
})
export type PublicationBindingCandidate = z.infer<typeof PublicationBindingCandidateSchema>
export type PublicationSpace = z.infer<typeof PublicationSpaceSchema>

/** Existing private publication owner serialization. This material is not a credential. */
export function studioPublicationOwnerMaterial(userId: string, accountId: string): string {
  return JSON.stringify(['studio-publication-v1', accountId, userId])
}
