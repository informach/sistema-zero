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
import { PURCHASE_FULFILLMENT_POLICY } from '../commerce/purchase-delivery'
import { TRIAL_POLICY } from './family-trial'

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

/** Complementos da conta antiga. A mesma seleção vale no inventário, na decisão e
 * na releitura. licenseCoverage verifica origem, vigência, alocação, versão e ação. */
export function familyCourseSupplements(
  evidence: readonly GrantEvidence[],
  profileId: string,
  familyId: string | null,
) {
  return evidence.filter(({ grant, allocation }) => {
    if (grant.source.kind === 'manual' && grant.policyVersion === TRIAL_POLICY)
      return (
        grant.beneficiary.kind === 'family' &&
        grant.beneficiary.familyId === familyId &&
        grant.endsAt !== null &&
        allocation?.profileId === profileId &&
        allocation.owner.kind === 'family' &&
        allocation.owner.familyId === familyId &&
        (grant.resource.kind === 'journey' || grant.resource.kind === 'digital_catalog')
      )
    if (grant.source.kind === 'manual')
      return (
        grant.resource.kind === 'course' &&
        grant.beneficiary.kind === 'profile' &&
        grant.beneficiary.profileId === profileId &&
        grant.endsAt !== null &&
        allocation === null
      )

    // A vaga paga cobre a Jornada e, quando contratado, o catálogo digital da família.
    // A Jornada sozinha não cobre cursos exclusivos do Kids. Não inferir um item do outro.
    return (
      familyId !== null &&
      grant.source.kind === 'purchase' &&
      grant.policyVersion === PURCHASE_FULFILLMENT_POLICY &&
      ((grant.resource.kind === 'journey' && grant.resource.audience === 'kids') ||
        grant.resource.kind === 'digital_catalog') &&
      grant.beneficiary.kind === 'family' &&
      grant.beneficiary.familyId === familyId &&
      allocation?.profileId === profileId &&
      allocation.owner.kind === 'family' &&
      allocation.owner.familyId === familyId
    )
  })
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
