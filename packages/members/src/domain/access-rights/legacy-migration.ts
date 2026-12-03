import type { AccessAction, GrantBeneficiary, ResourceRef } from '@sistemazero/core/access-rights'
import { InstantSchema } from '@sistemazero/core/contracts'
import type { LegacyFamilyBridgeRecord } from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { EntitlementState } from '../entitlement/entitlement.aggregate'
import { legacyToolOf } from './legacy-coverage'

export const LegacyMigrationInputSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  entitlementId: IdentityUuidSchema,
  expectedEntitlementVersion: z.number().int().min(0).max(2_147_483_646),
  profileIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length),
})
export type LegacyMigrationInput = z.infer<typeof LegacyMigrationInputSchema>
export type LegacyProjection = Readonly<{
  beneficiary: GrantBeneficiary
  profileCapacity: number | null
  profileIds: readonly string[]
  resource: ResourceRef
  actions: readonly AccessAction[]
  startsAt: string
  endsAt: string | null
}>
export type LegacyQualification =
  | Readonly<{ state: 'qualified'; projection: LegacyProjection }>
  | Readonly<{ state: 'needs_review'; reason: string }>

/** Só projeta fatos congelados. Não consulta preços, catálogo comercial nem deduz plano completo. */
export function qualifyLegacyEntitlement(
  row: EntitlementState,
  records: readonly LegacyFamilyBridgeRecord[],
  courseId: string | null,
): LegacyQualification {
  const review = (reason: string): LegacyQualification => ({ state: 'needs_review', reason })
  // O V1 registra a revogação, mas não congela se a causa foi comercial ou de segurança.
  if (row.status === 'revoked') return review('revocation_cause_unresolved')
  if (row.status === 'pending' || row.snapshot.giftAudience === 'adult')
    return review('not_active_child_scope')
  if (row.sourceId.startsWith('institution:')) return review('institution_origin')
  if (
    row.snapshot.accessType !== row.accessType ||
    row.snapshot.courseRef !== row.courseRef ||
    row.snapshot.productId !== row.productId
  )
    return review('snapshot_mismatch')
  if (
    row.snapshot.fulfillment &&
    (row.snapshot.fulfillment.accessType !== row.accessType ||
      (row.snapshot.fulfillment.courseRef ?? null) !== row.courseRef)
  )
    return review('fulfillment_mismatch')
  // NULL no legado também pode significar período de assinatura ainda não comprovado.
  if (row.subscriptionId && row.expiresAt === null) return review('subscription_period_unknown')
  if (row.expiresAt === null && row.snapshot.accessPolicy?.mode !== 'lifetime')
    return review('unbounded_period_unknown')
  const startsAt = row.snapshot.accessStartsAt ?? row.grantedAt.toISOString()
  if (
    !InstantSchema.safeParse(startsAt).success ||
    (row.expiresAt !== null &&
      (!Number.isFinite(row.expiresAt.getTime()) ||
        row.expiresAt.getTime() <= Date.parse(startsAt)))
  )
    return review('invalid_period')
  const valid = records.filter(
    (record) =>
      record.found &&
      record.custody === 'family_account' &&
      record.familyId &&
      !['pending', 'needs_review'].includes(record.backfill ?? ''),
  )
  if (valid.length !== records.length) return review('family_bridge_unresolved')
  const historical = valid.filter((record) => record.legacyAccountUserId === row.userId)
  const familyId = historical[0]?.familyId
  // Igualdade de UUID entre namespaces não prova benefício pessoal da criança.
  if (!familyId || valid.some((record) => record.familyId !== familyId))
    return review(
      valid.some((record) => record.profileId === row.userId)
        ? 'beneficiary_namespace_unresolved'
        : 'historical_owner_unresolved',
    )
  if (historical.length !== valid.length) return review('mixed_legacy_origin')
  const capacity = row.snapshot.fulfillment?.maxProfiles
  if (
    !Number.isInteger(capacity) ||
    capacity === undefined ||
    capacity < 1 ||
    capacity > 100_000 ||
    row.snapshot.fulfillment?.extraProfiles
  )
    return review('family_capacity_requires_qualification')
  const beneficiary: GrantBeneficiary = { kind: 'family', familyId }
  const profileCapacity = capacity
  const profileIds = valid
    .filter((record) => record.status === 'active')
    .map((record) => record.profileId)
    .sort()
  if (profileCapacity !== null && profileIds.length > profileCapacity)
    return review('allocation_exceeds_purchased_capacity')
  let resource: ResourceRef
  let actions: readonly AccessAction[] = ['start', 'continue', 'read', 'execute']
  if (row.accessType === 'all_kids_courses') resource = { kind: 'journey', audience: 'kids' }
  else if (row.accessType === 'course' && courseId && row.snapshot.fulfillment?.maxProfiles)
    resource = { kind: 'course', courseId }
  else if (row.accessType === 'community' && row.courseRef && legacyToolOf(row.courseRef)) {
    const tool = legacyToolOf(row.courseRef)
    if (!tool) return review('resource_unknown')
    resource = { kind: 'free_tool', tool }
    actions = ['start', 'continue', 'edit', 'execute', 'read', 'export', 'publish', 'assist']
  } else return review('resource_requires_qualification')
  return {
    state: 'qualified',
    projection: {
      beneficiary,
      profileCapacity,
      profileIds,
      resource,
      actions,
      startsAt,
      endsAt: row.expiresAt?.toISOString() ?? null,
    },
  }
}
