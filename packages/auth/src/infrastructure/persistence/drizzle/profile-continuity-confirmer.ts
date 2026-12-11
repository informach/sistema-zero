import { and, eq, gt, isNull, lte, or } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  guardianAuthorityDeadline,
  guardianAuthorityMatchesActivation,
  profileHasGuardianHistory,
} from './guardian-authority-state'
import { guardianAuthorities, profileGuardians, profiles, users } from './schema'

/** Finalidade nominal, inclusive após os 18; não concede leitura ou gestão da vida adulta. */
export function currentContinuityGuardianPredicate(now: Date) {
  return and(
    eq(profileGuardians.profileId, profiles.id),
    eq(profileGuardians.state, 'active'),
    lte(profileGuardians.startsAt, now),
    or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
    eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    eq(guardianAuthorities.profileId, profiles.id),
    eq(guardianAuthorities.userId, profileGuardians.userId),
    guardianAuthorityMatchesActivation(now),
    eq(guardianAuthorities.state, 'confirmed'),
    lte(guardianAuthorities.assessedAt, now),
    or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
  )
}

/**
 * Fato nominal para a confirmação complementar. Não é autorização parental, não permite
 * ler atividade privada de adulto e não concede o controle do perfil ao confirmante.
 */
export async function readContinuityConfirmer(
  db: Pick<Database, 'select'>,
  userId: string,
  profileId: string,
  now: Date,
): Promise<{ guardianVersion: number; validUntil: Date | null } | null> {
  const [row] = await db
    .select({
      hasHistory: profileHasGuardianHistory(),
      custodyKind: profiles.custodyKind,
      creator: profiles.accountUserId,
      userVersion: users.version,
      guardianVersion: profileGuardians.authorizationVersion,
      endsAt: profileGuardians.endsAt,
      authorityId: guardianAuthorities.id,
      authorityEndsAt: guardianAuthorityDeadline(),
    })
    .from(profiles)
    .innerJoin(users, eq(users.id, userId))
    .leftJoin(
      profileGuardians,
      and(eq(profileGuardians.profileId, profiles.id), eq(profileGuardians.userId, userId)),
    )
    .leftJoin(guardianAuthorities, currentContinuityGuardianPredicate(now))
    .where(
      and(
        eq(profiles.id, profileId),
        eq(profiles.status, 'active'),
        eq(profiles.admissionState, 'ready'),
        activeAccountPredicate(),
      ),
    )
    .limit(1)
  if (!row) return null
  if (
    row.custodyKind === 'family_account' &&
    row.guardianVersion !== null &&
    row.authorityId !== null
  ) {
    const until = Math.min(
      row.endsAt?.getTime() ?? Infinity,
      row.authorityEndsAt?.getTime() ?? Infinity,
    )
    return {
      guardianVersion: row.guardianVersion,
      validUntil: Number.isFinite(until) ? new Date(until) : null,
    }
  }
  if (row.custodyKind === null && !row.hasHistory && row.creator === userId)
    return { guardianVersion: row.userVersion + 1, validUntil: null }
  return null
}
