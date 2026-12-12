import { and, eq, isNull, or, type SQLWrapper, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileAutonomousAgePredicate } from './guardian-age-state'
import { profileAdultOwners, profiles, userDeletionReceipts, users } from './schema'

/** Vínculo próprio confirmado. Não usa coincidência com o snapshot histórico do criador. */
export function adultLearnerOwnerPredicate(userId: string | SQLWrapper, now: Date) {
  const owner = alias(profileAdultOwners, 'current_adult_owner')
  return and(
    profileAutonomousAgePredicate(now),
    or(isNull(profiles.custodyKind), eq(profiles.custodyKind, 'family_account')),
    sql`exists (
      select 1 from ${profileAdultOwners} as "current_adult_owner"
      join ${users} on ${users.id} = ${owner.userId}
      where ${owner.profileId} = ${profiles.id}
        and ${owner.userId} = ${userId}
        and ${owner.confirmedAt} <= ${now.toISOString()}::timestamptz
        and ${activeAccountPredicate()}
        and not exists (select 1 from ${userDeletionReceipts}
          where ${userDeletionReceipts.userId} = ${owner.userId})
    )`,
  )
}

export async function readAdultLearnerStudyScope(
  db: Pick<Database, 'select'>,
  userId: string,
  profileId: string,
  now: Date,
) {
  const [row] = await db
    .select({ profile: profiles, authorizationVersion: profileAdultOwners.version })
    .from(profiles)
    .innerJoin(profileAdultOwners, eq(profileAdultOwners.profileId, profiles.id))
    .where(
      and(
        eq(profiles.id, profileId),
        eq(profileAdultOwners.userId, userId),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        adultLearnerOwnerPredicate(userId, now),
      ),
    )
    .limit(1)
  if (!row) return null
  return { profile: row.profile, authorizationVersion: row.authorizationVersion, validUntil: null }
}
