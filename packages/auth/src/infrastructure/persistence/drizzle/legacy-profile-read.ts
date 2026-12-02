import { and, eq, isNull, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { profiles } from './schema'

/** Requires a users join. An explicit custody or any guardian history excludes the legacy namespace. */
export function legacyProfileReadPredicate(accountUserId: string, includePending: boolean) {
  return and(
    eq(profiles.accountUserId, accountUserId),
    activeAccountPredicate(),
    eq(profiles.status, 'active'),
    includePending ? undefined : eq(profiles.admissionState, 'ready'),
    isNull(profiles.custodyKind),
    sql`not (${profileHasGuardianHistory()})`,
  )
}
