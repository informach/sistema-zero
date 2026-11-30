import { and, eq, or, sql } from 'drizzle-orm'
import { guardianAuthorities, profileGuardians, profiles } from './schema'

/** Qualquer relação explícita impede a ponte pelo dono antigo, inclusive revogada ou restrita. */
export function profileHasGuardianHistory() {
  return sql<boolean>`exists (select 1 from ${profileGuardians} where ${profileGuardians.profileId} = ${profiles.id})`
}

/** Uma prova só vale para a base pela qual a guarda foi ativada, conservando a finalidade original. */
export function guardianAuthorityMatchesActivation() {
  return or(
    and(
      eq(profileGuardians.activationBasis, 'preserved_legacy_owner'),
      eq(profileGuardians.role, 'principal'),
      eq(guardianAuthorities.method, 'legacy_owner_record'),
      eq(guardianAuthorities.purpose, 'preserve_existing_profile_administration'),
    ),
    and(
      eq(profileGuardians.activationBasis, 'accepted_invitation'),
      eq(guardianAuthorities.method, 'invitation_chain'),
      eq(guardianAuthorities.purpose, 'profile_guardianship'),
    ),
    and(
      eq(profileGuardians.activationBasis, 'verified_transfer'),
      eq(guardianAuthorities.method, 'manual_review'),
      eq(guardianAuthorities.purpose, 'profile_guardianship'),
    ),
  )
}
