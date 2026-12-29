import { sql } from 'drizzle-orm'

/** Pure projection of explicit custody; caller binds profile alias p. NULL never falls back to creator. */
export function learnerProfileCustodySql() {
  return sql`case p.custody_kind when 'family_account' then jsonb_build_object('kind',p.custody_kind,'familyId',p.family_id)
    when 'institutional_provisional' then jsonb_build_object('kind',p.custody_kind,'institutionId',p.custody_institution_id,'registrationId',p.custody_registration_id)
    when 'recovery_pending' then jsonb_build_object('kind',p.custody_kind,'recoveryCaseId',p.recovery_case_id) else null end`
}
