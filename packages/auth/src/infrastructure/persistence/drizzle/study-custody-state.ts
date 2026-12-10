import {
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq, isNotNull, isNull, or, type SQLWrapper, sql } from 'drizzle-orm'
import { adultLearnerOwnerPredicate, readAdultLearnerStudyScope } from './adult-learner-study-state'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { guardianMinorAgePredicate, guardianParentalAgeDeadline } from './guardian-age-state'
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
): Promise<{
  kind: 'own' | 'guardian' | 'legacy'
  validUntil: Date | null
  authorizationVersion: number
} | null> {
  await beforeRead?.()
  const own = await readAdultLearnerStudyScope(db, accountUserId, profileId, now)
  if (own) {
    const milestones = familyContinuityMilestones(own.profile.birthDate)
    return familyDependentStage(own.profile.birthDate, saoPauloDayKey(now)) === 'adult_dependent' &&
      milestones
      ? {
          kind: 'own',
          authorizationVersion: own.authorizationVersion,
          validUntil: new Date(milestones.dependentUntil),
        }
      : null
  }
  if (profile.custodyKind === null) {
    if (profile.hasGuardianHistory || profile.accountUserId !== accountUserId) return null
    await beforeRead?.()
    const [minor] = await db
      .select({ birthDate: profiles.birthDate })
      .from(profiles)
      .where(and(eq(profiles.id, profileId), guardianMinorAgePredicate(now)))
      .limit(1)
    return minor
      ? {
          kind: 'legacy',
          validUntil: guardianParentalAgeDeadline(minor.birthDate, now, null),
          authorizationVersion: 1,
        }
      : null
  }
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
        kind: 'guardian',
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

export function profileStudyCustodyPredicate(authorizer: string | SQLWrapper, now: Date) {
  return or(
    adultLearnerOwnerPredicate(authorizer, now),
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

export function deviceBindingPredicate(now: Date) {
  return or(
    and(
      isNull(studyDevices.familyId),
      eq(studyDevices.accountUserId, studyGrants.accountUserId),
      adultLearnerOwnerPredicate(studyGrants.accountUserId, now),
    ),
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
