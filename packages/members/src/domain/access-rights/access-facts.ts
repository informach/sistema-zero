import {
  ACCESS_ACTIONS,
  AccessActionSchema,
  AccessGrantSchema,
  AccessIdentityScopeSchema,
  GrantSourceSchema,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { InstantSchema, VersionSchema } from '@sistemazero/core/contracts'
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

export const GrantEvidenceSchema = z
  .strictObject({
    grant: AccessGrantSchema,
    allocation: GrantAllocationSchema.nullable(),
    source: GrantSourceSchema.extend({
      state: z.enum(['confirmed', 'revoked', 'unknown', 'unavailable']),
    }).readonly(),
  })
  .readonly()
export type GrantEvidence = z.infer<typeof GrantEvidenceSchema>

/** Complemento explícito da conta antiga. Vigência, ação e revogação continuam em licenseCoverage. */
export function manualProfileCourses(evidence: readonly GrantEvidence[], profileId: string) {
  return evidence.filter(
    ({ grant, allocation }) =>
      grant.source.kind === 'manual' &&
      grant.resource.kind === 'course' &&
      grant.beneficiary.kind === 'profile' &&
      grant.beneficiary.profileId === profileId &&
      grant.endsAt !== null &&
      allocation === null,
  )
}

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
