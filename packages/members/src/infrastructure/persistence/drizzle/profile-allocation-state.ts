import { and, eq, gt, isNull, or, sql } from 'drizzle-orm'
import {
  type ProfileCapacityConflictCode,
  ProfileCapacityConflictError,
} from '../../../domain/access-rights/profile-capacity.errors'
import type { AllocateAccessProfile } from '../../../domain/access-rights/source-command'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import { type AccessSourceTransaction, sourceKey } from './access-source-ledger'
import { accessGrantSources, accessGrants, profileAllocations } from './schema'

/** Caller holds operation then source locks. A reservation uses this same capacity counter. */
export async function allocateProfileInSource(
  tx: AccessSourceTransaction,
  command: AllocateAccessProfile,
  now: Date,
  scope?: { familyId: string; replayVersion: number | null },
) {
  function conflict(code: ProfileCapacityConflictCode, message: string): never {
    throw scope
      ? new ProfileCapacityConflictError(code, message)
      : new EntitlementConflictError(message)
  }
  const [source] = await tx.select().from(accessGrantSources).where(sourceKey(command.source))
  if (
    source?.state !== 'confirmed' ||
    source.version !== command.source.version ||
    source.profileCapacity === null ||
    (scope && (source.beneficiaryKind !== 'family' || source.beneficiaryId !== scope.familyId))
  )
    conflict('PROFILE_SOURCE_UNAVAILABLE', 'A fonte não está disponível para esta alocação.')
  const available = await tx
    .select({ endsAt: accessGrants.endsAt })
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
  const validUntil = available.some((grant) => grant.endsAt === null)
    ? null
    : new Date(Math.max(...available.map((grant) => grant.endsAt?.getTime() ?? -Infinity)))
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
      existing.beneficiaryId !== scope.familyId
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
        eq(profileAllocations.state, 'active'),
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
  })
  return { validUntil }
}
