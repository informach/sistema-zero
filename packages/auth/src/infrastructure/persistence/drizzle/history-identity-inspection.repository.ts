import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import type { HistoryIdentityInspectionRepository } from '../../../domain/ports/history-identity-inspection.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import {
  accountDeletionPreparations,
  profileCreationIntents,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'
import { readCurrentStaffSession, throwStaffAuthoritySqlError } from './staff-session-state'

/** Administrative source facts only, never classification, custody, license or attendance authorization. */
export class DrizzleHistoryIdentityInspectionRepository
  implements HistoryIdentityInspectionRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async inspect(input: HistoryIdentityInspectionRequest): Promise<HistoryIdentityInspection> {
    const request = HistoryIdentityInspectionRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new StaffAuthorityUnavailableError()
    let deadline = started + 2000
    const assertCurrent = () => {
      const current = this.clock().getTime()
      if (!Number.isFinite(current) || current < started || current >= deadline)
        throw new StaffAuthorityUnavailableError()
      return current
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          const remaining = Math.max(1, deadline - assertCurrent()),
            at = new Date(started),
            staffRequest = { actor: request.actor, action: 'manage' as const }
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
          await tx.execute(sql`set local time zone 'UTC'`)
          const operator = await readCurrentStaffSession(tx, staffRequest, at)
          if (!operator || !(TEAM_ADMIN_ROLES as readonly string[]).includes(operator.role))
            throw new ForbiddenError('Esta inspeção exige uma sessão administrativa atual.')
          deadline = Math.min(deadline, operator.expiresAt.getTime())
          assertCurrent()
          await tx.execute(
            sql`select set_config('statement_timeout', ${`${Math.max(1, deadline - assertCurrent())}ms`}, true)`,
          )
          const idParameters = sql.join(
              request.ids.map((id) => sql`${id}::uuid`),
              sql`, `,
            ),
            rows = await tx.execute<HistoryIdentityRecord & Record<string, unknown>>(sql`
            with wanted as (
              select id, ord from unnest(array[${idParameters}]::uuid[]) with ordinality as requested(id,ord)
            )
            select wanted.id,
              case when u.id is null then null else jsonb_build_object(
                'id',u.id,'createdAt',to_char(u.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
                'status',u.status,'version',u.version,
                'removalMarked',exists(select 1 from ${accountDeletionPreparations} a where a.user_id=u.id)
                  or exists(select 1 from ${userDeletionReceipts} r where r.user_id=u.id)
              ) end as account,
              case when p.id is null then null else jsonb_build_object(
                'id',p.id,'recordCreatorAccountId',p.account_user_id,
                'createdAt',to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
                'status',p.status,'detailsVersion',p.details_version
              ) end as profile,
              case when i.profile_id is null then null else jsonb_build_object(
                'profileId',i.profile_id,'creatorAccountId',i.user_id,'requestId',i.request_id,
                'createdAt',to_char(i.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
              ) end as creation
            from wanted left join ${users} u on u.id=wanted.id
              left join ${profiles} p on p.id=wanted.id
              left join ${profileCreationIntents} i on i.profile_id=wanted.id
            order by wanted.ord`)
          const records = Array.from(rows),
            result = HistoryIdentityInspectionSchema.parse({
              request,
              operator: {
                state: 'resolved',
                request: staffRequest,
                role: operator.role,
                userVersion: operator.version,
                checkedAt: at.toISOString(),
                validUntil: new Date(deadline).toISOString(),
              },
              records,
              snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
            })
          assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      throwStaffAuthoritySqlError(cause)
    }
  }
}
