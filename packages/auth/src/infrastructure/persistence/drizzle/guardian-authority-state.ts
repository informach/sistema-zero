import { and, eq, gt, isNull, lte, or, type SQLWrapper, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import { guardianAuthorities, profileGuardians, profiles } from './schema'

/** Relação nominal corrente. O leitor acrescenta ciclo do perfil e limite etário por finalidade. */
export function currentGuardianAuthorityPredicate(
  userId: string | SQLWrapper,
  profileId: string | SQLWrapper,
  now: Date,
) {
  return and(
    eq(profileGuardians.profileId, profileId),
    eq(profileGuardians.userId, userId),
    eq(profileGuardians.state, 'active'),
    activeAccountPredicate(),
    lte(profileGuardians.startsAt, now),
    or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
    guardianAuthorityMatchesActivation(),
    eq(guardianAuthorities.state, 'confirmed'),
    lte(guardianAuthorities.assessedAt, now),
    or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
  )
}

/** Qualquer relação explícita impede a ponte pelo dono antigo, inclusive revogada ou restrita. */
export function profileHasGuardianHistory() {
  return sql<boolean>`exists (select 1 from ${profileGuardians} where ${profileGuardians.profileId} = ${profiles.id})`
}

/** A real declaration remains scoped to its reviewed policy, including after supersession. */
function initialDeclarationValid(authorityId: SQLWrapper, permissions: SQLWrapper) {
  return sql<boolean>`exists (
    select 1 from auth.guardian_authorities initial_proof
    join auth.guardian_creation_declarations initial_decl
      on initial_decl.id = initial_proof.creation_declaration_ref
      and initial_decl.id = initial_proof.evidence_ref
      and initial_decl.profile_id = initial_proof.profile_id
      and initial_decl.user_id = initial_proof.user_id
    join auth.guardianship_policies initial_policy
      on initial_policy.id = initial_decl.policy_id
      and initial_policy.body_sha256 = initial_decl.body_sha256
      and initial_policy.publication_ref = initial_decl.policy_review_ref
    join auth.profiles initial_profile on initial_profile.id = initial_proof.profile_id
      and initial_profile.family_id = initial_decl.family_id
      and initial_profile.custody_kind = 'family_account'
    where initial_proof.id = ${authorityId}
      and initial_proof.method = 'parental_declaration'
      and initial_proof.purpose = 'initial_profile_guardianship'
      and initial_proof.state = 'confirmed'
      and initial_proof.policy_version = initial_policy.policy_version
      and initial_proof.assessed_at = initial_decl.accepted_at
      and initial_policy.state in ('published','superseded')
      and initial_policy.canonical_body::jsonb #>> '{rules,declarationResult}' = 'accept_scoped_declaration'
      and to_jsonb(${permissions}) <@ (initial_policy.canonical_body::jsonb #> '{rules,permissions}')
      and initial_proof.expires_at is not distinct from
        (case when initial_policy.canonical_body::jsonb #>> '{rules,validitySeconds}' is null then null
          else initial_decl.accepted_at + ((initial_policy.canonical_body::jsonb #>> '{rules,validitySeconds}')::integer * interval '1 second') end)
  )`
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
      // An invitation cannot outlive explicit withdrawal of its initial declaration policy.
      sql`not exists (
        select 1 from auth.guardian_authorities invitation_origin
        where invitation_origin.id = ${guardianAuthorities.parentAuthorityId}
          and invitation_origin.method = 'parental_declaration'
          and not ${initialDeclarationValid(sql`invitation_origin.id`, profileGuardians.permissions)}
      )`,
    ),
    and(
      eq(profileGuardians.activationBasis, 'verified_transfer'),
      eq(guardianAuthorities.method, 'manual_review'),
      eq(guardianAuthorities.purpose, 'profile_guardianship'),
    ),
    and(
      eq(profileGuardians.activationBasis, 'accepted_creation_declaration'),
      eq(profileGuardians.role, 'principal'),
      eq(guardianAuthorities.method, 'parental_declaration'),
      eq(guardianAuthorities.purpose, 'initial_profile_guardianship'),
      sql`${profileGuardians.acceptedAt} = ${guardianAuthorities.assessedAt}`,
      initialDeclarationValid(guardianAuthorities.id, profileGuardians.permissions),
    ),
  )
}
