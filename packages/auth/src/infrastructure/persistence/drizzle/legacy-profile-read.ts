import { and, eq, isNull, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { profiles } from './schema'

/** Requer JOIN à conta criadora. Custódia explícita ou qualquer histórico de guarda exclui o legado. */
export function legacyProfileRegistrationPredicate(includePending: boolean) {
  return and(
    activeAccountPredicate(),
    eq(profiles.status, 'active'),
    includePending ? undefined : eq(profiles.admissionState, 'ready'),
    isNull(profiles.custodyKind),
    sql`not (${profileHasGuardianHistory()})`,
  )
}

/** O chamador continua correlacionando o proprietário explícito da leitura parental. */
export function legacyProfileReadPredicate(accountUserId: string, includePending: boolean) {
  return and(
    eq(profiles.accountUserId, accountUserId),
    legacyProfileRegistrationPredicate(includePending),
  )
}
