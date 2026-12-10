import type { SchoolSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNotNull, isNull, sql } from 'drizzle-orm'
import type { Database } from './db'
import {
  institutionBadges as badges,
  institutionDevices as devices,
  institutionLearnerProfiles as learners,
  profiles,
  institutionSchoolSessions as sessions,
} from './schema'

type Reader = Pick<Database, 'select'>
/** Same current badge/device/profile predicates for validation, renewal and learning identity. */
export function currentSchoolSession(
  db: Reader,
  claim: SchoolSessionClaim,
  profileId: string,
  now: Date,
  opts: { deviceTokenHash?: string } = {},
) {
  return db
    .select({
      id: sessions.id,
      expiresAt: sessions.expiresAt,
      nickname: badges.nickname,
      institutionId: sessions.institutionId,
      deviceId: sessions.deviceId,
      badgeId: sessions.badgeId,
      registrationId: learners.registrationId,
      idleExpiresAt: sessions.idleExpiresAt,
      deviceExpiresAt: devices.expiresAt,
      badgeExpiresAt: badges.validUntil,
      creatorAccountId: profiles.accountUserId,
      authorizationVersion: profiles.detailsVersion,
      profileCreatedAt: sql<string>`to_char(${profiles.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(sessions)
    .innerJoin(devices, eq(devices.id, sessions.deviceId))
    .innerJoin(badges, eq(badges.id, sessions.badgeId))
    .innerJoin(
      learners,
      and(
        eq(learners.institutionId, badges.institutionId),
        eq(learners.registrationId, badges.registrationId),
      ),
    )
    .innerJoin(profiles, eq(profiles.id, sessions.profileId))
    .where(
      and(
        eq(sessions.id, claim.sessionId),
        eq(sessions.deviceId, claim.deviceId),
        eq(sessions.badgeId, claim.badgeId),
        eq(sessions.institutionId, claim.institutionId),
        eq(sessions.profileId, profileId),
        isNull(sessions.endedAt),
        gt(sessions.idleExpiresAt, now),
        gt(sessions.expiresAt, now),
        eq(devices.institutionId, claim.institutionId),
        isNotNull(devices.tokenHash),
        isNull(devices.revokedAt),
        gt(devices.expiresAt, now),
        opts.deviceTokenHash ? eq(devices.tokenHash, opts.deviceTokenHash) : undefined,
        eq(badges.institutionId, claim.institutionId),
        eq(badges.profileId, profileId),
        eq(badges.state, 'active'),
        gt(badges.validUntil, now),
        eq(learners.profileId, profileId),
        isNull(learners.endedAt),
        eq(profiles.status, 'active'),
      ),
    )
    .limit(1)
}
