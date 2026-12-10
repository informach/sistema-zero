import { type KidsSessionClaim, parseKidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { ownedProfilePredicate, requireProfileOwner } from './owned-profile'
import { profiles, refreshTokenFamilies, studyDevices, studyGrants, users } from './schema'
import {
  deviceBindingPredicate,
  deviceStudyCustodyPredicate,
  profileDelegationScope,
  profileStudyCustodyPredicate,
} from './study-custody-state'

type ReadDb = Pick<Database, 'select'>
type StudentSession = { claim: Extract<KidsSessionClaim, { kind: 'student' }>; expiresAt: Date }

/** Lê o contexto que existe no Auth; o navegador não escolhe grant ou aparelho. */
export async function readCurrentStudentSession(
  db: ReadDb,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<StudentSession | null> {
  const [row] = await db
    .select({ session: refreshTokenFamilies })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .where(
      and(
        eq(refreshTokenFamilies.id, sessionId),
        eq(refreshTokenFamilies.userId, userId),
        activeAccountPredicate(),
        isNull(refreshTokenFamilies.revokedAt),
        isNull(refreshTokenFamilies.impersonatorUserId),
        isNull(refreshTokenFamilies.desktopContext),
        gt(refreshTokenFamilies.expiresAt, now),
      ),
    )
    .limit(1)
  if (!row) return null
  const claim = parseKidsSessionClaim(row.session.kidsContext)
  return claim?.kind === 'student' && claim.sessionId === sessionId
    ? { claim, expiresAt: row.session.expiresAt }
    : null
}

/** Predicados compartilhados com entrada, reconhecimento e validação de JWT do estudo. */
export async function readCurrentStudyAuthorization(
  db: ReadDb,
  userId: string,
  profileId: string,
  session: StudentSession,
  now: Date,
  beforeRead?: (validUntil?: Date) => Promise<void>,
) {
  const { claim } = session
  await beforeRead?.()
  const [grant] = await db
    .select({
      profile: profiles,
      hasGuardianHistory: profileHasGuardianHistory(),
      grantExpiresAt: studyGrants.expiresAt,
      deviceExpiresAt: studyDevices.expiresAt,
    })
    .from(studyGrants)
    .innerJoin(studyDevices, eq(studyDevices.id, studyGrants.deviceId))
    .innerJoin(profiles, eq(profiles.id, studyGrants.profileId))
    .where(
      and(
        eq(studyGrants.id, claim.grantId),
        eq(studyGrants.profileId, profileId),
        eq(studyGrants.accountUserId, userId),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        // E5: o estudo é da família; o perfil provisório da escola (sem conta) nunca entra aqui.
        ownedProfilePredicate(),
        profileStudyCustodyPredicate(userId),
        eq(studyDevices.id, claim.deviceId),
        deviceBindingPredicate(),
        deviceStudyCustodyPredicate(),
        eq(studyDevices.activeSessionId, claim.sessionId),
        or(isNull(studyDevices.activeGrantId), eq(studyDevices.activeGrantId, claim.grantId)),
        gt(studyDevices.expiresAt, now),
        isNull(studyGrants.revokedAt),
        gt(studyGrants.expiresAt, now),
      ),
    )
    .limit(1)
  if (!grant) return null
  await beforeRead?.(
    new Date(
      Math.min(
        session.expiresAt.getTime(),
        grant.grantExpiresAt.getTime(),
        grant.deviceExpiresAt.getTime(),
      ),
    ),
  )
  const delegation = await profileDelegationScope(
    db,
    userId,
    profileId,
    { ...grant.profile, hasGuardianHistory: grant.hasGuardianHistory },
    now,
    beforeRead,
  )
  if (!delegation) return null
  return {
    profile: { ...grant.profile, accountUserId: requireProfileOwner(grant.profile.accountUserId) },
    authorizationVersion: delegation.authorizationVersion,
    validUntil: new Date(
      Math.min(
        session.expiresAt.getTime(),
        grant.grantExpiresAt.getTime(),
        grant.deviceExpiresAt.getTime(),
        delegation.validUntil?.getTime() ?? Infinity,
      ),
    ),
  }
}
