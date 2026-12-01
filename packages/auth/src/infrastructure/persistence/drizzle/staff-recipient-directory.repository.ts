import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type StaffRecipientDirectory,
  type StaffRecipientDirectoryRecord,
  type StaffRecipientDirectoryRequest,
  StaffRecipientDirectoryRequestSchema,
  StaffRecipientDirectorySchema,
} from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import type { StaffRecipientDirectoryRepository } from '../../../domain/ports/staff-recipient-directory.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import { familyAccounts, profiles } from './schema'
import { readCurrentStaffSession, throwStaffAuthoritySqlError } from './staff-session-state'

/** No join to the historical creator's account. Current profile facts do not grant study or select eligibility. */
export class DrizzleStaffRecipientDirectoryRepository implements StaffRecipientDirectoryRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: StaffRecipientDirectoryRequest): Promise<StaffRecipientDirectory> {
    const request = StaffRecipientDirectoryRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new StaffAuthorityUnavailableError()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new StaffAuthorityUnavailableError()
      return at
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          await tx.execute(sql`set local time zone 'UTC'`)
          const actor = await readCurrentStaffSession(
            tx,
            { actor: request.actor, action: 'read' },
            new Date(started),
          )
          if (!actor)
            throw new ForbiddenError('Esta consulta exige sessão própria atual da equipe.')
          deadline = Math.min(deadline, actor.expiresAt.getTime())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const fact = sql`case when p.id is null then null else jsonb_build_object(
          'profileId',p.id,'creatorAccountSnapshotId',p.account_user_id,'displayName',coalesce(p.public_nickname,'Criador(a)'),
          'status',p.status,'admissionState',p.admission_state,'detailsVersion',p.details_version,
          'createdAt',to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
          'custody',case p.custody_kind when 'family_account' then jsonb_build_object('kind',p.custody_kind,'familyId',p.family_id)
            when 'institutional_provisional' then jsonb_build_object('kind',p.custody_kind,'institutionId',p.custody_institution_id,'registrationId',p.custody_registration_id)
            when 'recovery_pending' then jsonb_build_object('kind',p.custody_kind,'recoveryCaseId',p.recovery_case_id) else null end,
          'familyState',f.state
        ) end`,
            query = request.query
          let records: StaffRecipientDirectoryRecord[],
            total: number,
            nextCursor: string | null = null
          if (query.kind === 'select') {
            const ids = sql.join(
                query.profileIds.map((id) => sql`${id}::uuid`),
                sql`, `,
              ),
              rows = await tx.execute<StaffRecipientDirectoryRecord & Record<string, unknown>>(sql`
              with wanted as(select id,ord from unnest(array[${ids}]::uuid[]) with ordinality as target(id,ord))
              select wanted.id as "profileId",${fact} as profile from wanted left join ${profiles} p on p.id=wanted.id left join ${familyAccounts} f on f.id=p.family_id order by wanted.ord`)
            records = Array.from(rows)
            total = records.filter((record) => record.profile !== null).length
          } else {
            const pattern = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`,
              search = sql`p.status='active' ${query.q ? sql`and(p.name ilike ${pattern} or p.public_nickname ilike ${pattern})` : sql``}`,
              [count] = await tx.execute<{ total: number }>(
                sql`select count(*)::int as total from ${profiles} p where ${search}`,
              ),
              rows = await tx.execute<StaffRecipientDirectoryRecord & Record<string, unknown>>(sql`
              select p.id as "profileId",${fact} as profile from ${profiles} p left join ${familyAccounts} f on f.id=p.family_id
              where ${search} ${query.after ? sql`and p.id>${query.after}::uuid` : sql``} order by p.id limit ${query.limit + 1}`)
            records = Array.from(rows).slice(0, query.limit)
            total = count?.total ?? 0
            nextCursor =
              rows.length > query.limit ? (records[records.length - 1]?.profileId ?? null) : null
          }
          const page = { total, nextCursor },
            result = StaffRecipientDirectorySchema.parse({
              source: 'staff-recipient-directory-v1',
              request,
              operator: {
                state: 'resolved',
                request: { actor: request.actor, action: 'read' },
                role: actor.role,
                userVersion: actor.version,
                checkedAt: new Date(started).toISOString(),
                validUntil: new Date(deadline).toISOString(),
              },
              records,
              page,
              snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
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
