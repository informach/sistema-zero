import {
  ACCESS_ACTIONS,
  AccessActionSchema,
  AccessGrantSchema,
  AccessIdentityScopeSchema,
  GrantSourceSchema,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { AuthorityWindowSchema, InstantSchema, VersionSchema } from '@sistemazero/core/contracts'
import { KnownFamilyDependencyFactSchema } from '@sistemazero/core/family-continuity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

export const AccessSelectionSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    resource: ResourceRefSchema,
    action: AccessActionSchema,
  })
  .readonly()
export type AccessSelection = z.infer<typeof AccessSelectionSchema>

export { AccessIdentityScopeSchema }
export type AccessIdentityScope = z.infer<typeof AccessIdentityScopeSchema>

export const GrantAllocationSchema = z
  .strictObject({
    grantId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    owner: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('family'), familyId: IdentityUuidSchema }),
      z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
    ]),
    state: z.enum(['active', 'ended']),
    startsAt: InstantSchema,
    endsAt: InstantSchema.nullable(),
    version: VersionSchema,
  })
  .refine(
    (allocation) =>
      allocation.endsAt === null || Date.parse(allocation.endsAt) > Date.parse(allocation.startsAt),
    'Vigência da alocação inválida.',
  )
  .readonly()
export type GrantAllocation = z.infer<typeof GrantAllocationSchema>

/** Fato financeiro da alocação ou da origem da continuidade; null preserva fontes independentes. */
export const FamilyDependencyLicenseSchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('unavailable') }),
  KnownFamilyDependencyFactSchema.extend({ window: AuthorityWindowSchema }),
])
export type FamilyDependencyLicense = z.infer<typeof FamilyDependencyLicenseSchema>

export const CurrentGrantSourceSchema = GrantSourceSchema.extend({
  state: z.enum(['confirmed', 'revoked', 'unknown', 'unavailable']),
}).readonly()

export const GrantEvidenceSchema = z
  .strictObject({
    grant: AccessGrantSchema,
    allocation: GrantAllocationSchema.nullable(),
    familyDependency: FamilyDependencyLicenseSchema.nullable(),
    source: CurrentGrantSourceSchema,
  })
  .readonly()
export type GrantEvidence = z.infer<typeof GrantEvidenceSchema>

export const AccessPolicyFactsSchema = z
  .strictObject({
    state: z.literal('available'),
    actions: z
      .array(AccessActionSchema)
      .max(ACCESS_ACTIONS.length)
      .refine((actions) => new Set(actions).size === actions.length)
      .readonly(),
    validUntil: InstantSchema,
  })
  .readonly()
export type AccessPolicyFacts = z.infer<typeof AccessPolicyFactsSchema>

/** Fatos atuais fornecidos pelos adapters internos; não são um comando aceito do navegador. */
export type CurrentAccessFacts = Readonly<{
  identity: AccessIdentityScope | null
  policy: AccessPolicyFacts | null
  grants: readonly GrantEvidence[] | null
}>
