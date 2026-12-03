import { and, eq, isNotNull, isNull, or, sql } from 'drizzle-orm'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { familyAccounts, profiles, studyDevices, studyGrants } from './schema'
/** Legado só antes da custódia explícita. Depois dela, propriedade antiga nunca substitui guarda. */
export async function profileDelegationValid(
  db: Pick<Database, 'select'>,
  accountUserId: string,
  profileId: string,
  profile: Pick<typeof profiles.$inferSelect, 'accountUserId' | 'custodyKind'> & {
    hasGuardianHistory: boolean
  },
  now: Date,
): Promise<boolean> {
  return (await profileDelegationScope(db, accountUserId, profileId, profile, now)) !== null
}

export async function profileDelegationScope(
  db: Pick<Database, 'select'>,
  accountUserId: string,
  profileId: string,
  profile: Pick<typeof profiles.$inferSelect, 'accountUserId' | 'custodyKind'> & {
    hasGuardianHistory: boolean
  },
  now: Date,
  beforeRead?: (validUntil?: Date) => Promise<void>,
): Promise<{ validUntil: Date | null; authorizationVersion: number } | null> {
  if (profile.custodyKind === null)
    return !profile.hasGuardianHistory && profile.accountUserId === accountUserId
      ? { validUntil: null, authorizationVersion: 1 }
      : null
  if (profile.custodyKind !== 'family_account') return null
  await beforeRead?.()
  const authority = await readGuardianAuthority(
    db,
    accountUserId,
    profileId,
    'organize_activities',
    now,
    true,
  )
  return authority
    ? {
        validUntil: authority.validUntil,
        authorizationVersion: authority.guardian.authorizationVersion,
      }
    : null
}

/** Losing the financial principal does not revoke a different guardian's current study delegation. */
export function familyStudyStatePredicate() {
  return or(
    eq(familyAccounts.state, 'active'),
    and(eq(familyAccounts.state, 'recovery_pending'), isNull(familyAccounts.principalUserId)),
  )
}

export function deviceStudyCustodyPredicate() {
  return or(
    isNull(studyDevices.familyId),
    sql`exists (
    select 1 from ${familyAccounts} where ${familyAccounts.id} = ${studyDevices.familyId}
      and (${familyStudyStatePredicate()})
  )`,
  )
}

export function profileStudyCustodyPredicate() {
  return or(
    isNull(profiles.custodyKind),
    and(
      eq(profiles.custodyKind, 'family_account'),
      sql`exists (
      select 1 from ${familyAccounts} where ${familyAccounts.id} = ${profiles.familyId}
        and (${familyStudyStatePredicate()})
    )`,
    ),
  )
}

export function deviceBindingPredicate() {
  return or(
    and(
      isNotNull(studyDevices.familyId),
      eq(profiles.custodyKind, 'family_account'),
      eq(studyDevices.familyId, profiles.familyId),
    ),
    and(
      isNull(studyDevices.familyId),
      eq(studyDevices.accountUserId, profiles.accountUserId),
      eq(studyGrants.accountUserId, studyDevices.accountUserId),
    ),
  )
}
