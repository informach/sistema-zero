import { familyDependentStage } from '@sistemazero/core/family-continuity'
import {
  type FamilyPageRequest,
  GuardedProfileSummarySchema,
} from '@sistemazero/core/family-identity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, asc, eq, gt, inArray, isNull, lte, or } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  guardianParentalAgeDeadline,
  guardianParentalAgePredicate,
  guardianParentalPermissions,
} from './guardian-age-state'
import {
  guardianAuthorityDeadline,
  guardianAuthorityMatchesActivation,
} from './guardian-authority-state'
import {
  guardianAuthorities,
  profileAdultDelegations,
  profileGuardians,
  profiles,
  users,
} from './schema'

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
      nickname: profiles.publicNickname,
      birthDate: profiles.birthDate,
      delegation: profileAdultDelegations,
      avatarUrl: profiles.avatarUrl,
      admission: profiles.admissionState,
      custodyKind: profiles.custodyKind,
      guardianEndsAt: profileGuardians.endsAt,
      authorityExpiresAt: guardianAuthorityDeadline(),
      guardian: {
        role: profileGuardians.role,
        permissions: profileGuardians.permissions,
        authorizationVersion: profileGuardians.authorizationVersion,
      },
    })
    .from(profileGuardians)
    .innerJoin(users, eq(users.id, profileGuardians.userId))
    .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
    .leftJoin(
      profileAdultDelegations,
      and(
        eq(profileAdultDelegations.profileId, profiles.id),
        eq(profileAdultDelegations.guardianUserId, userId),
      ),
    )
    .innerJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .where(guardedProfileDirectoryPredicate(userId, now, page, profileId))
    .orderBy(asc(profiles.id))
    .limit(page.limit + 1)
  return rows.map(
    ({ guardianEndsAt, authorityExpiresAt, birthDate, nickname, delegation, ...summary }) => ({
      summary: GuardedProfileSummarySchema.parse({
        ...summary,
        label:
          familyDependentStage(birthDate, saoPauloDayKey(now)) === 'adult_dependent'
            ? (nickname ?? 'Criador(a)')
            : summary.label,
        guardian: {
          ...summary.guardian,
          permissions: guardianParentalPermissions(
            summary.guardian.permissions,
            birthDate,
            now,
            delegation?.permissions ?? null,
          ),
          authorizationVersion: summary.guardian.authorizationVersion + (delegation?.version ?? 0),
        },
      }),
      validUntil: Math.min(
        guardianEndsAt?.getTime() ?? Infinity,
        authorityExpiresAt?.getTime() ?? Infinity,
        guardianParentalAgeDeadline(birthDate, now, delegation?.expiresAt ?? null)?.getTime() ??
          Infinity,
      ),
    }),
  )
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
    guardianAuthorityMatchesActivation(now),
    eq(guardianAuthorities.state, 'confirmed'),
    lte(guardianAuthorities.assessedAt, now),
    or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
    guardianParentalAgePredicate(userId, now, { permissions: profileGuardians.permissions }),
  )
}
