import { GUARDIAN_REVIEW_POLICY } from '@sistemazero/core/family-identity/guardian-review'
import { and, eq, gt, isNull, lte, or, type SQLWrapper, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import { guardianAuthorities, profileGuardians, profiles } from './schema'

export const GUARDIAN_INVITATION_MAX_DEPTH = 8

/** Relação nominal corrente. O leitor acrescenta ciclo do perfil e limite etário por finalidade. */
export function currentGuardianAuthorityPredicate(
  userId: string | SQLWrapper,
  profileId: string | SQLWrapper,
  now: Date,
  invitationDepth = GUARDIAN_INVITATION_MAX_DEPTH,
) {
  return and(
    eq(profileGuardians.profileId, profileId),
    eq(profileGuardians.userId, userId),
    eq(profileGuardians.state, 'active'),
    activeAccountPredicate(),
    lte(profileGuardians.startsAt, now),
    or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
    guardianAuthorityMatchesActivation(now, invitationDepth),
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

/** Novas provas manuais exigem o recibo da revisão e do aceite, mesmo em uma cadeia. */
function reviewedManualAuthorityValid(authorityId: SQLWrapper, permissions: SQLWrapper) {
  return sql<boolean>`exists (
    select 1 from auth.guardian_authorities reviewed_proof
    where reviewed_proof.id=${authorityId} and reviewed_proof.method='manual_review'
      and reviewed_proof.purpose='profile_guardianship' and reviewed_proof.verified_by is not null
      and reviewed_proof.parent_authority_id is null
      and (reviewed_proof.policy_version<>${GUARDIAN_REVIEW_POLICY} or exists (
        select 1 from auth.guardian_review_cases reviewed_case
        where reviewed_case.id=reviewed_proof.evidence_ref
          and reviewed_case.profile_id=reviewed_proof.profile_id
          and reviewed_case.target_user_id=reviewed_proof.user_id
          and reviewed_case.operation='recognize_guardianship' and reviewed_case.state='approved'
          and reviewed_case.result_authority_ref=reviewed_proof.id
          and reviewed_case.review_decision='approve'
          and reviewed_case.reviewed_by_user_id=reviewed_proof.verified_by
          and reviewed_case.reviewed_by_session_id is not null and reviewed_case.inspection_hash is not null
          and reviewed_case.review_hash is not null
          and reviewed_case.accepted_by_user_id=reviewed_proof.user_id
          and reviewed_case.accepted_by_session_id is not null and reviewed_case.acceptance_hash is not null
          and reviewed_case.reviewed_at<=reviewed_case.accepted_at
          and reviewed_case.accepted_at=reviewed_proof.assessed_at
          and reviewed_proof.expires_at is null
          and to_jsonb(${permissions}) <@ to_jsonb(reviewed_case.proposed_permissions)
      ))
  )`
}

/** A mesma caminhada por PK serve à validade e ao menor prazo da resposta. */
function guardianAuthorityLineage(invitationDepth: number) {
  if (
    !Number.isInteger(invitationDepth) ||
    invitationDepth < 0 ||
    invitationDepth > GUARDIAN_INVITATION_MAX_DEPTH
  )
    throw new Error('Limite da cadeia nominal inválido.')
  // A âncora é SQL qualificado: em SELECT de tabela única, Drizzle retiraria o
  // qualificador da coluna interpolada e a comparação passaria a usar a própria leaf.
  return sql`with recursive lineage as (
          select leaf.*, 0 as depth, array[leaf.id] as visited
          from auth.guardian_authorities leaf where leaf.id=auth.guardian_authorities.id
          union all
          select parent.*, child.depth+1, child.visited || parent.id
          from lineage child
          join auth.guardian_authorities parent
            on parent.id=child.parent_authority_id and parent.profile_id=child.profile_id
          where child.method='invitation_chain' and child.depth < ${invitationDepth}
            and not parent.id=any(child.visited)
        )`
}

export function guardianAuthorityDeadline(invitationDepth = GUARDIAN_INVITATION_MAX_DEPTH) {
  return sql<Date | null>`case when ${guardianAuthorities.method}='invitation_chain' then (
    ${guardianAuthorityLineage(invitationDepth)}
    select min(expires_at) from lineage
  ) else ${guardianAuthorities.expiresAt} end`.mapWith((value: unknown) => {
    if (value === null) return null
    return value instanceof Date ? value : new Date(String(value))
  })
}

/** Uma prova só vale para a base pela qual a guarda foi ativada, conservando a finalidade original. */
export function guardianAuthorityMatchesActivation(
  now: Date,
  invitationDepth = GUARDIAN_INVITATION_MAX_DEPTH,
) {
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
      // A saída do vínculo não revoga a prova. Fraude, prazo, política e escopo são
      // reconferidos em toda a linhagem, numa consulta limitada por PK e sem ciclos.
      sql`exists (
        ${guardianAuthorityLineage(invitationDepth)}
        select 1 where
          exists(select 1 from lineage root where root.method <> 'invitation_chain')
          and not exists (
            select 1 from lineage node where
              node.profile_id <> ${profileGuardians.profileId}
              or node.state <> 'confirmed' or node.assessed_at > ${now.toISOString()}::timestamptz
              or (node.expires_at is not null and node.expires_at <= ${now.toISOString()}::timestamptz)
              or not (case node.method
                when 'invitation_chain' then node.purpose='profile_guardianship'
                  and exists (
                    select 1 from auth.guardian_invitations accepted
                    where accepted.id=node.id and accepted.id=node.evidence_ref
                      and accepted.profile_id=node.profile_id and accepted.accepted_by=node.user_id
                      and accepted.state='accepted' and accepted.issuer_authority_ref=node.parent_authority_id
                      and to_jsonb(${profileGuardians.permissions}) <@ to_jsonb(accepted.permissions)
                  )
                when 'parental_declaration' then ${initialDeclarationValid(sql`node.id`, profileGuardians.permissions)}
                when 'legacy_owner_record' then node.purpose='preserve_existing_profile_administration'
                  and node.parent_authority_id is null
                when 'manual_review' then ${reviewedManualAuthorityValid(sql`node.id`, profileGuardians.permissions)}
                else false end)
          )
      )`,
    ),
    and(
      eq(profileGuardians.activationBasis, 'verified_transfer'),
      eq(guardianAuthorities.method, 'manual_review'),
      eq(guardianAuthorities.purpose, 'profile_guardianship'),
      reviewedManualAuthorityValid(sql`auth.guardian_authorities.id`, profileGuardians.permissions),
      sql`(${guardianAuthorities.policyVersion}<>${GUARDIAN_REVIEW_POLICY} or ${profileGuardians.acceptedAt}=${guardianAuthorities.assessedAt})`,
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
