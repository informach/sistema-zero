import {
  type AdultRemovalPreflight,
  AdultRemovalPreflightFactsSchema,
  type AdultRemovalPreflightRequest,
  AdultRemovalPreflightRequestSchema,
  AdultRemovalPreflightSchema,
  canonicalAdultRemovalPreflight,
} from '@sistemazero/core/account-removal'
import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { type SQL, sql } from 'drizzle-orm'
import type { AdultRemovalPreflightRepository } from '../../../domain/ports/adult-removal-preflight.port'
import { AdultRemovalPreflightUnavailableError } from '../../../domain/user/adult-removal-preflight.errors'
import type { Database } from './db'
import { learnerProfileCustodySql } from './learner-profile-custody'
import {
  accountDeletionPreparations,
  familyAccounts,
  familyMembers,
  institutionLinks,
  profileGuardians,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'
import { isSqlWindowFailure } from './sql-window-failure'
import { readCurrentStaffSession } from './staff-session-state'

function utc(value: SQL) {
  return sql`to_char(${value} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
}
/** A bounded page with total before cursor; the extra row is metadata, not a returned record. */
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

/** Actual Auth relations only: no locks, materialization, account suspension or deletion. */
export class DrizzleAdultRemovalPreflightRepository implements AdultRemovalPreflightRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: AdultRemovalPreflightRequest): Promise<AdultRemovalPreflight> {
    const request = AdultRemovalPreflightRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (
        !Number.isFinite(started) ||
        !Number.isFinite(at) ||
        !Number.isFinite(deadline) ||
        at < started ||
        at >= deadline
      )
        throw new AdultRemovalPreflightUnavailableError()
      return at
    }
    assertCurrent()
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const operator = await readCurrentStaffSession(tx, request, new Date(started))
          if (operator?.role !== 'superadmin')
            throw new ForbiddenError('Este inventário exige sessão própria atual de superadmin.')
          deadline = Math.min(deadline, operator.expiresAt.getTime())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const target = request.target.accountId,
            cursors = request.cursors,
            limit = request.limit,
            guardianHistory = sql`exists(select 1 from ${profileGuardians} g where g.profile_id=p.id and g.user_id=${target}::uuid)`,
            protectedProfiles = inventoryPage(
              sql`${profiles} p`,
              sql`p.id`,
              sql`p.account_user_id=${target}::uuid or ${guardianHistory}`,
              sql`jsonb_build_object(
            'profileId',p.id,'creatorAccountSnapshotId',p.account_user_id,'status',p.status,'admissionState',p.admission_state,
            'detailsVersion',p.details_version,'createdAt',${utc(sql`p.created_at`)},'custody',${learnerProfileCustodySql()},
            'relations',jsonb_build_object('historicalCreator',p.account_user_id=${target}::uuid,'guardianshipHistory',${guardianHistory}))`,
              cursors.profiles,
              limit,
            ),
            guardianships = inventoryPage(
              sql`${profileGuardians} g`,
              sql`g.profile_id`,
              sql`g.user_id=${target}::uuid`,
              sql`jsonb_build_object(
            'profileId',g.profile_id,'role',g.role,'state',g.state,'permissions',g.permissions,'authorizationVersion',g.authorization_version,
            'authorityDecisionRef',g.authority_decision_ref,'startsAt',${utc(sql`g.starts_at`)},'endsAt',${utc(sql`g.ends_at`)})`,
              cursors.guardianships,
              limit,
            ),
            financialFamilies = inventoryPage(
              sql`${familyAccounts} f`,
              sql`f.id`,
              sql`f.principal_user_id=${target}::uuid`,
              sql`jsonb_build_object(
            'familyId',f.id,'principalUserId',f.principal_user_id,'state',f.state,'version',f.version,'createdAt',${utc(sql`f.created_at`)})`,
              cursors.financialFamilies,
              limit,
            ),
            memberships = inventoryPage(
              sql`${familyMembers} m`,
              sql`m.family_id`,
              sql`m.user_id=${target}::uuid`,
              sql`jsonb_build_object(
            'familyId',m.family_id,'permissions',m.permissions,'version',m.version,'startsAt',${utc(sql`m.starts_at`)},'endsAt',${utc(sql`m.ends_at`)})`,
              cursors.memberships,
              limit,
            ),
            links = inventoryPage(
              sql`${institutionLinks} l`,
              sql`l.id`,
              sql`l.subject_id=${target}::uuid and l.subject_kind='account'`,
              sql`jsonb_build_object(
            'id',l.id,'subject',jsonb_build_object('kind','adult_account','accountId',l.subject_id),'institutionId',l.institution_id,
            'institutionKind',l.institution_kind,'role',l.role,'status',l.status,'startsAt',${utc(sql`l.starts_at`)},'endsAt',${utc(sql`l.ends_at`)})`,
              cursors.adultInstitutionLinks,
              limit,
            ),
            [row] = await tx.execute<{ facts: unknown }>(sql`select jsonb_build_object(
            'operator',jsonb_build_object('userId',${request.actor.userId}::uuid,'role','superadmin','userVersion',${operator.version}::int),
            'account',(select jsonb_build_object('accountId',u.id,'role',u.role,'status',u.status,'version',u.version,'createdAt',${utc(sql`u.created_at`)}) from ${users} u where u.id=${target}::uuid),
            'legacyDeletion',jsonb_build_object('prepared',exists(select 1 from ${accountDeletionPreparations} d where d.user_id=${target}::uuid),
              'completed',exists(select 1 from ${userDeletionReceipts} d where d.user_id=${target}::uuid)),
            'profiles',${protectedProfiles},'guardianships',${guardianships},'financialFamilies',${financialFamilies},'memberships',${memberships},'adultInstitutionLinks',${links}
          ) as facts`)
          if (!row) throw new AdultRemovalPreflightUnavailableError()
          const facts = AdultRemovalPreflightFactsSchema.safeParse(row.facts)
          if (!facts.success) throw new AdultRemovalPreflightUnavailableError()
          const parsed = AdultRemovalPreflightSchema.safeParse({
            source: 'auth-adult-removal-preflight-v1',
            request,
            facts: facts.data,
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(deadline).toISOString(),
            snapshotHash: sha256Hex(canonicalAdultRemovalPreflight({ request, facts: facts.data })),
          })
          if (!parsed.success) throw new AdultRemovalPreflightUnavailableError()
          assertCurrent()
          return parsed.data
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new AdultRemovalPreflightUnavailableError()
      throw cause
    }
  }
}
