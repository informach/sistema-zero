import {
  FAMILY_AUTONOMY_AGE,
  FAMILY_DEPENDENT_END_AGE,
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { type SQLWrapper, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import {
  profileAdultDelegations,
  profileAdultOwners,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'

type PermissionSelection = { permission: ProfileGuardianPermission } | { permissions: SQLWrapper }

export function profileAutonomousAgePredicate(now: Date) {
  const today = saoPauloDayKey(now)
  return sql<boolean>`${profiles.birthDate} <= (${today}::date - ${FAMILY_AUTONOMY_AGE} * interval '1 year')::date`
}

/** A identidade privada e as decisões de menor nunca fazem parte de uma delegação adulta. */
export function guardianMinorAgePredicate(now: Date) {
  const today = saoPauloDayKey(now)
  return sql<boolean>`(
    (${profiles.birthDate} is null or
      (${profiles.birthDate} <= ${today}::date
        and not ${profileAutonomousAgePredicate(now)}))
    and not exists (select 1 from ${profileAdultOwners}
      where ${profileAdultOwners.profileId} = ${profiles.id})
  )`
}

/** A guarda deixa de autorizar aos 18. A dependência financeira até 25 não é guarda. */
export function guardianParentalAgePredicate(
  userId: string,
  now: Date,
  selection: PermissionSelection,
) {
  const today = saoPauloDayKey(now)
  const permission =
    'permission' in selection
      ? sql`${selection.permission} = any(${profileAdultDelegations.permissions})`
      : sql`${selection.permissions} && ${profileAdultDelegations.permissions}`
  return sql<boolean>`(
    ${guardianMinorAgePredicate(now)}
    or (${profileAutonomousAgePredicate(now)}
      and ${profiles.birthDate} > (${today}::date - ${FAMILY_DEPENDENT_END_AGE} * interval '1 year')::date
      and exists (
        select 1 from ${profileAdultDelegations}
        join ${profileAdultOwners} on ${profileAdultOwners.profileId} = ${profileAdultDelegations.profileId}
        join ${users} on ${users.id} = ${profileAdultOwners.userId}
        where ${profileAdultDelegations.profileId} = ${profiles.id}
          and ${profileAdultDelegations.guardianUserId} = ${userId}
          and ${profileAdultDelegations.revokedAt} is null
          and ${profileAdultDelegations.expiresAt} > ${now.toISOString()}::timestamptz
          and ${profileAdultOwners.confirmedAt} <= ${now.toISOString()}::timestamptz
          and ${permission}
          and ${activeAccountPredicate()}
          and not exists (select 1 from ${userDeletionReceipts}
            where ${userDeletionReceipts.userId} = ${profileAdultOwners.userId})
      ))
  )`
}

/** Menor prazo factual: aniversário civil ou término da delegação explícita, nunca o dia UTC. */
export function guardianParentalAgeDeadline(
  birthDate: string | null,
  now: Date,
  delegationUntil: Date | null,
): Date | null {
  const stage = familyDependentStage(birthDate, saoPauloDayKey(now))
  const milestones = familyContinuityMilestones(birthDate)
  if (stage === 'unknown' || !milestones) return null
  if (stage === 'minor') return new Date(milestones.autonomyAt)
  return new Date(
    Math.min(Date.parse(milestones.dependentUntil), delegationUntil?.getTime() ?? Infinity),
  )
}

/** Projeção das permissões já aferidas no SQL, sem reexpor as permissões da antiga guarda. */
export function guardianParentalPermissions(
  permissions: readonly ProfileGuardianPermission[],
  birthDate: string | null,
  now: Date,
  delegation: readonly string[] | null,
): ProfileGuardianPermission[] {
  const stage = familyDependentStage(birthDate, saoPauloDayKey(now))
  if (stage === 'independent') return []
  return stage === 'adult_dependent'
    ? permissions.filter(
        (permission) => permission !== 'manage_consents' && delegation?.includes(permission),
      )
    : [...permissions]
}
