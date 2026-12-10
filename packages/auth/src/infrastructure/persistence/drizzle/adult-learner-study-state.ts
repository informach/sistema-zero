import { and, eq, isNull, or, type SQLWrapper, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileAdultOwners, profiles, userDeletionReceipts, users } from './schema'

/** Vínculo próprio confirmado. Não usa coincidência com o snapshot histórico do criador. */
export function adultLearnerOwnerPredicate(userId: string | SQLWrapper, now: Date) {
  return and(
    or(isNull(profiles.custodyKind), eq(profiles.custodyKind, 'family_account')),
    sql`exists (
      select 1 from ${profileAdultOwners}
      join ${users} on ${users.id} = ${profileAdultOwners.userId}
      where ${profileAdultOwners.profileId} = ${profiles.id}
        and ${profileAdultOwners.userId} = ${userId}
        and ${profileAdultOwners.confirmedAt} <= ${now.toISOString()}::timestamptz
        and ${activeAccountPredicate()}
        and not exists (select 1 from ${userDeletionReceipts}
          where ${userDeletionReceipts.userId} = ${profileAdultOwners.userId})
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
  return row
    ? { profile: row.profile, authorizationVersion: row.authorizationVersion, validUntil: null }
    : null
}
