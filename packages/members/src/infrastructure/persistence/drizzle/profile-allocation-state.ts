import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import { isFamilyDependentPurchase } from '../../../domain/access-rights/family-dependency-policy'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import {
  type ProfileCapacityConflictCode,
  ProfileCapacityConflictError,
} from '../../../domain/access-rights/profile-capacity.errors'
import type { AllocateAccessProfile } from '../../../domain/access-rights/source-command'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import { type AccessSourceTransaction, sourceKey } from './access-source-ledger'
import { familyDependencyRevisionFloorSql } from './family-dependency-state'
import { lockCurrentLegacySource } from './legacy-access-source-state'
import { lockProfileAllocation } from './profile-allocation-lock'
import {
  accessGrantSources,
  accessGrants,
  profileAllocations,
  profileReservationCancellations,
} from './schema'

export { lockProfileAllocation } from './profile-allocation-lock'

/** Caller owns its operation fence; the CAS preserves terminal allocation history. */
export async function endProfileAllocation(
  tx: AccessSourceTransaction,
  allocationId: string,
  expectedVersion: number,
  now: Date,
) {
  await lockProfileAllocation(tx, allocationId)
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1 || expectedVersion >= 2_147_483_647)
    return false
  const changed = await tx
    .update(profileAllocations)
    .set({ state: 'ended', endsAt: now, version: expectedVersion + 1 })
    .where(
      and(
        eq(profileAllocations.id, allocationId),
        eq(profileAllocations.version, expectedVersion),
        eq(profileAllocations.state, 'active'),
        lte(profileAllocations.startsAt, now),
      ),
    )
    .returning({ id: profileAllocations.id })
  return changed.length === 1
}

/** Caller holds operation then source locks. A reservation uses this same capacity counter. */
export async function allocateProfileInSource(
  tx: AccessSourceTransaction,
  command: AllocateAccessProfile,
  now: Date,
  scope?: { familyId: string; replayVersion: number | null },
  dependency?: PreparedFamilyDependency,
) {
  function conflict(code: ProfileCapacityConflictCode, message: string): never {
    throw scope
      ? new ProfileCapacityConflictError(code, message)
      : new EntitlementConflictError(message)
  }
  await lockProfileAllocation(tx, command.allocationId)
  const [terminal] = await tx
    .select({ id: profileReservationCancellations.allocationId })
    .from(profileReservationCancellations)
    .where(eq(profileReservationCancellations.allocationId, command.allocationId))
  if (terminal)
    conflict(
      'PROFILE_RESERVATION_CONFLICT',
      'Identidade de alocação cancelada; use outra operação de criação.',
    )
  const [current] = await tx
    .select({
      source: accessGrantSources,
      minimumAgeVersion: familyDependencyRevisionFloorSql(sql`${command.profileId}::uuid`),
    })
    .from(accessGrantSources)
    .where(sourceKey(command.source))
  const source = current?.source
  if (source && !(await lockCurrentLegacySource(tx, source)))
    conflict(
      'PROFILE_SOURCE_UNAVAILABLE',
      'A matrícula legada precisa de qualificação atual antes de admitir outro perfil.',
    )
  if (
    source?.state !== 'confirmed' ||
    source.version !== command.source.version ||
    source.profileCapacity === null ||
    (scope && (source.beneficiaryKind !== 'family' || source.beneficiaryId !== scope.familyId))
  )
    conflict('PROFILE_SOURCE_UNAVAILABLE', 'A fonte não está disponível para esta alocação.')
  const available = await tx
    .select({
      endsAt: accessGrants.endsAt,
      resource: accessGrants.resource,
      policyVersion: accessGrants.policyVersion,
    })
    .from(accessGrants)
    .where(
      and(
        eq(accessGrants.sourceKind, source.kind),
        eq(accessGrants.sourceId, source.id),
        eq(accessGrants.sourceVersion, source.version),
        eq(accessGrants.status, 'active'),
        or(gt(accessGrants.endsAt, now), isNull(accessGrants.endsAt)),
      ),
    )
    .limit(1_001)
  if (!available.length || available.length > 1_000)
    conflict('PROFILE_SOURCE_UNAVAILABLE', 'Não há concessão vigente ou futura nesta fonte.')
  let validUntil = available.some((grant) => grant.endsAt === null)
    ? null
    : new Date(Math.max(...available.map((grant) => grant.endsAt?.getTime() ?? -Infinity)))
  let familyDependency: ReturnType<PreparedFamilyDependency['allocation']> | null = null
  if (isFamilyDependentPurchase(source, available)) {
    if (!dependency || !current) throw new FamilyDependencyUnavailableError()
    familyDependency = dependency.allocation(
      command.source,
      command.profileId,
      source.beneficiaryId,
      current.minimumAgeVersion,
    )
    if (validUntil === null || familyDependency.familyDependentUntil < validUntil)
      validUntil = familyDependency.familyDependentUntil
  }
  if (scope?.replayVersion !== null && scope?.replayVersion !== undefined) {
    const [existing] = await tx
      .select()
      .from(profileAllocations)
      .where(eq(profileAllocations.id, command.allocationId))
    if (
      existing?.state !== 'active' ||
      existing.version !== scope.replayVersion ||
      existing.sourceKind !== source.kind ||
      existing.sourceId !== source.id ||
      existing.profileId !== command.profileId ||
      existing.beneficiaryKind !== 'family' ||
      existing.beneficiaryId !== scope.familyId ||
      (familyDependency !== null &&
        (existing.familyDependencyAgeVersion !== familyDependency.familyDependencyAgeVersion ||
          existing.familyDependentUntil?.getTime() !==
            familyDependency.familyDependentUntil.getTime()))
    )
      conflict(
        'PROFILE_RESERVATION_CONFLICT',
        'A reserva não está mais disponível para este perfil.',
      )
    return { validUntil }
  }
  const [allocations] = await tx
    .select({
      count: sql<number>`count(*)::int`,
      alreadyAssigned: sql<
        boolean | null
      >`bool_or(${profileAllocations.profileId} = ${command.profileId})`,
    })
    .from(profileAllocations)
    .where(
      and(
        eq(profileAllocations.sourceKind, source.kind),
        eq(profileAllocations.sourceId, source.id),
        activeProfileAllocation(),
      ),
    )
  if (allocations?.alreadyAssigned)
    conflict('PROFILE_RESERVATION_CONFLICT', 'O perfil já tem alocação ativa nesta fonte.')
  if ((allocations?.count ?? 0) >= source.profileCapacity)
    conflict('PROFILE_CAPACITY_FULL', 'Todas as vagas desta fonte estão alocadas.')
  const [used] = await tx
    .select({ id: profileAllocations.id })
    .from(profileAllocations)
    .where(eq(profileAllocations.id, command.allocationId))
  if (used) conflict('PROFILE_RESERVATION_CONFLICT', 'Identidade de alocação já utilizada.')
  await tx.insert(profileAllocations).values({
    id: command.allocationId,
    sourceKind: source.kind,
    sourceId: source.id,
    beneficiaryKind: source.beneficiaryKind,
    beneficiaryId: source.beneficiaryId,
    profileId: command.profileId,
    version: 1,
    state: 'active',
    startsAt: now,
    ...(familyDependency ?? {}),
    ...(familyDependency && dependency
      ? { familyDependencyProbedAt: new Date(dependency.checkedAt) }
      : {}),
  })
  return { validUntil }
}

/** Only a physical, source-locked/CAS closure frees capacity; cached age never does. */
export function activeProfileAllocation() {
  return eq(profileAllocations.state, 'active')
}
