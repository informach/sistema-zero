import {
  type FamilyPageRequest,
  GuardedProfileSummarySchema,
} from '@sistemazero/core/family-identity'
import { and, asc, eq, gt, inArray, isNull, lte, or } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { guardianAuthorityMatchesActivation } from './guardian-authority-state'
import { guardianAuthorities, profileGuardians, profiles, users } from './schema'

/** Shared query only; caller owns the current-parent RR snapshot and its final temporal guard. */
export async function readGuardedProfileDirectoryRows(
  db: Pick<Database, 'select'>,
  userId: string,
  now: Date,
  page: FamilyPageRequest,
  profileId?: string,
) {
  const rows = await db
    .select({
      profileId: profiles.id,
      label: profiles.name,
      avatarUrl: profiles.avatarUrl,
      admission: profiles.admissionState,
      custodyKind: profiles.custodyKind,
      guardianEndsAt: profileGuardians.endsAt,
      authorityExpiresAt: guardianAuthorities.expiresAt,
      guardian: {
        role: profileGuardians.role,
        permissions: profileGuardians.permissions,
        authorizationVersion: profileGuardians.authorizationVersion,
      },
    })
    .from(profileGuardians)
    .innerJoin(users, eq(users.id, profileGuardians.userId))
    .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
    .innerJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .where(guardedProfileDirectoryPredicate(userId, now, page, profileId))
    .orderBy(asc(profiles.id))
    .limit(page.limit + 1)
  return rows.map(({ guardianEndsAt, authorityExpiresAt, ...summary }) => ({
    summary: GuardedProfileSummarySchema.parse(summary),
    validUntil: Math.min(
      guardianEndsAt?.getTime() ?? Infinity,
      authorityExpiresAt?.getTime() ?? Infinity,
    ),
  }))
}

/** Mesmo predicado factual; o chamador mantém a RR e o prazo original. */
export function guardedProfileDirectoryPredicate(
  userId: string,
  now: Date,
  page: FamilyPageRequest,
  profileId?: string,
) {
  return and(
    eq(profileGuardians.userId, userId),
    activeAccountPredicate(),
    eq(profileGuardians.state, 'active'),
    eq(profiles.status, 'active'),
    inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
    page.after ? gt(profiles.id, page.after) : undefined,
    profileId ? eq(profiles.id, profileId) : undefined,
    lte(profileGuardians.startsAt, now),
    or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
    guardianAuthorityMatchesActivation(),
    eq(guardianAuthorities.state, 'confirmed'),
    lte(guardianAuthorities.assessedAt, now),
    or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
  )
}
