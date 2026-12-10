import type { AdultRemovalPreflightRequest } from '@sistemazero/core/account-removal'
import { type SQL, sql } from 'drizzle-orm'
import { learnerProfileCustodySql } from './learner-profile-custody'
import {
  accountDeletionPreparations,
  familyAccounts,
  familyMembers,
  institutionLinks,
  profileAdultOwners,
  profileGuardians,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'

type View =
  | { kind: 'whole' }
  | { kind: 'page'; cursors: AdultRemovalPreflightRequest['cursors']; limit: number }
function utc(value: SQL) {
  return sql`to_char(${value} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
}
function inventoryPage(
  from: SQL,
  id: SQL,
  predicate: SQL,
  fact: SQL,
  after: string | null,
  limit: number,
) {
  return sql`(
    with candidates as(select ${id} as id,${fact} as fact from ${from} where ${predicate}),
      selected as(select * from candidates ${after ? sql`where id>${after}::uuid` : sql``} order by id limit ${limit + 1})
    select jsonb_build_object(
      'items',(select coalesce(jsonb_agg(exposed.fact order by exposed.id),'[]'::jsonb) from(select * from selected order by id limit ${limit}) exposed),
      'total',(select count(*)::int from candidates),
      'nextCursor',(select case when count(*)>${limit} then (array_agg(id order by id))[${limit}] else null end from selected)
    )
  )`
}
/** Same factual projections. Whole capture is one O(N) query, never a concatenation of HTTP pages. */
export function adultRemovalInventoryDocument(target: string, view: View) {
  const collect = (
      from: SQL,
      id: SQL,
      predicate: SQL,
      fact: SQL,
      key: keyof AdultRemovalPreflightRequest['cursors'],
    ) =>
      view.kind === 'page'
        ? inventoryPage(from, id, predicate, fact, view.cursors[key], view.limit)
        : sql`(select coalesce(jsonb_agg(${fact} order by ${id}),'[]'::jsonb) from ${from} where ${predicate})`,
    guardianHistory = sql`exists(select 1 from ${profileGuardians} g where g.profile_id=p.id and g.user_id=${target}::uuid)`,
    protectedProfiles = collect(
      sql`${profiles} p left join ${profileAdultOwners} own on own.profile_id=p.id and own.user_id=${target}::uuid`,
      sql`p.id`,
      sql`p.account_user_id=${target}::uuid or ${guardianHistory} or own.profile_id is not null`,
      sql`jsonb_build_object(
      'profileId',p.id,'creatorAccountSnapshotId',p.account_user_id,'status',p.status,'admissionState',p.admission_state,
      'detailsVersion',p.details_version,'createdAt',${utc(sql`p.created_at`)},'custody',${learnerProfileCustodySql()},
      'relations',jsonb_build_object('historicalCreator',p.account_user_id=${target}::uuid,'guardianshipHistory',${guardianHistory}))
      || case when own.profile_id is not null then jsonb_build_object('adultOwnership',jsonb_build_object(
        'userId',own.user_id,'version',own.version,'confirmedAt',${utc(sql`own.confirmed_at`)})) else '{}'::jsonb end`,
      'profiles',
    ),
    guardianships = collect(
      sql`${profileGuardians} g`,
      sql`g.profile_id`,
      sql`g.user_id=${target}::uuid`,
      sql`jsonb_build_object(
      'profileId',g.profile_id,'role',g.role,'state',g.state,'permissions',g.permissions,'authorizationVersion',g.authorization_version,
      'authorityDecisionRef',g.authority_decision_ref,'startsAt',${utc(sql`g.starts_at`)},'endsAt',${utc(sql`g.ends_at`)})`,
      'guardianships',
    ),
    financialFamilies = collect(
      sql`${familyAccounts} f`,
      sql`f.id`,
      sql`f.principal_user_id=${target}::uuid`,
      sql`jsonb_build_object(
      'familyId',f.id,'principalUserId',f.principal_user_id,'state',f.state,'version',f.version,'createdAt',${utc(sql`f.created_at`)})`,
      'financialFamilies',
    ),
    memberships = collect(
      sql`${familyMembers} m`,
      sql`m.family_id`,
      sql`m.user_id=${target}::uuid`,
      sql`jsonb_build_object(
      'familyId',m.family_id,'permissions',m.permissions,'version',m.version,'startsAt',${utc(sql`m.starts_at`)},'endsAt',${utc(sql`m.ends_at`)})`,
      'memberships',
    ),
    links = collect(
      sql`${institutionLinks} l`,
      sql`l.id`,
      sql`l.subject_id=${target}::uuid and l.subject_kind='account'`,
      sql`jsonb_build_object(
      'id',l.id,'subject',jsonb_build_object('kind','adult_account','accountId',l.subject_id),'institutionId',l.institution_id,
      'institutionKind',l.institution_kind,'role',l.role,'status',l.status,'startsAt',${utc(sql`l.starts_at`)},'endsAt',${utc(sql`l.ends_at`)})`,
      'adultInstitutionLinks',
    )
  return sql`jsonb_build_object(
    'account',(select jsonb_build_object('accountId',u.id,'role',u.role,'status',u.status,'version',u.version,'createdAt',${utc(sql`u.created_at`)}) from ${users} u where u.id=${target}::uuid),
    'legacyDeletion',jsonb_build_object('prepared',exists(select 1 from ${accountDeletionPreparations} d where d.user_id=${target}::uuid),
      'completed',exists(select 1 from ${userDeletionReceipts} d where d.user_id=${target}::uuid)),
    'profiles',${protectedProfiles},'guardianships',${guardianships},'financialFamilies',${financialFamilies},'memberships',${memberships},'adultInstitutionLinks',${links}
  )`
}
