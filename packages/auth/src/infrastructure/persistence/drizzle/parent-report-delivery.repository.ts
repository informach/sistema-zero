import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorization,
  type ParentReportAuthorizationRequest,
  ParentReportAuthorizationRequestSchema,
  ParentReportAuthorizationSchema,
  ParentReportCandidatePageSchema,
  type ParentReportCandidatesQuery,
  ParentReportCandidatesQuerySchema,
} from '@sistemazero/core/parent-report-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNull, lte, or, type SQL, sql } from 'drizzle-orm'
import type { ParentReportDeliveryRepository } from '../../../domain/ports/parent-report-delivery.port'
import { ParentReportDeliveryUnavailableError } from '../../../domain/profile/parent-report-delivery.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  guardianAuthorityDeadline,
  guardianAuthorityMatchesActivation,
} from './guardian-authority-state'
import { legacyProfileRegistrationPredicate } from './legacy-profile-read'
import {
  guardianAuthorities,
  profileGuardians,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Result = ParentReportAuthorization['result']
const utc6 = (column: SQL) =>
  sql`to_char(${column} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`

/** Both branches are current Auth facts. Custody/history prevents fallback to the creator. */
function eligible(now: Date) {
  const openAccount = and(
    activeAccountPredicate(),
    sql`not exists (select 1 from ${userDeletionReceipts} where ${userDeletionReceipts.userId}=${users.id})`,
  )
  const projection = sql`${users.id} as guardian_id,${profiles.id} as profile_id,
    ${users.email} as email,${users.firstName} as guardian_name,${utc6(sql`${users.createdAt}`)} as guardian_created_at,
    ${profiles.name} as profile_name,${profiles.accountUserId} as creator_id,
    ${utc6(sql`${profiles.createdAt}`)} as profile_created_at`
  return sql`
    select ${projection},${profileGuardians.authorizationVersion} as authorization_version,
      'guardian'::text as basis,${profileGuardians.endsAt} as guardian_ends_at,
      ${guardianAuthorityDeadline()} as authority_expires_at
    from ${profileGuardians}
    join ${users} on ${users.id}=${profileGuardians.userId}
    join ${profiles} on ${profiles.id}=${profileGuardians.profileId}
    join ${guardianAuthorities} on ${guardianAuthorities.id}=${profileGuardians.authorityDecisionRef}
    where ${and(
      openAccount,
      eq(profiles.status, 'active'),
      eq(profiles.admissionState, 'ready'),
      inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
      eq(profileGuardians.state, 'active'),
      lte(profileGuardians.startsAt, now),
      or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
      sql`'read_progress'=any(${profileGuardians.permissions})`,
      eq(guardianAuthorities.profileId, profiles.id),
      eq(guardianAuthorities.userId, users.id),
      eq(guardianAuthorities.state, 'confirmed'),
      lte(guardianAuthorities.assessedAt, now),
      or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
      guardianAuthorityMatchesActivation(now),
    )}
    union all
    select ${projection},(${users.version}+1)::integer as authorization_version,
      'legacy_private'::text as basis,null::timestamptz as guardian_ends_at,
      null::timestamptz as authority_expires_at
    from ${profiles} join ${users} on ${users.id}=${profiles.accountUserId}
    where ${and(openAccount, legacyProfileRegistrationPredicate(false))}`
}

/** Read-only source for a scheduled delivery. Never fabricates a regular, Parent or Study SID. */
export class DrizzleParentReportDeliveryRepository implements ParentReportDeliveryRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  candidates(input: ParentReportCandidatesQuery) {
    const query = ParentReportCandidatesQuerySchema.parse(input)
    return this.read(null, async (tx, at, beforeSql) => {
      await beforeSql()
      const rows = await tx.execute<{ guardianId: string; profileId: string }>(sql`
        select guardian_id as "guardianId",profile_id as "profileId" from (${eligible(at)}) candidates
        where ${query.after ? sql`(guardian_id,profile_id)>(${query.after.guardianId}::uuid,${query.after.profileId}::uuid)` : sql`true`}
        order by guardian_id,profile_id limit ${query.limit + 1}`)
      const candidates = Array.from(rows).slice(0, query.limit)
      return ParentReportCandidatePageSchema.parse({
        candidates,
        nextCursor: rows.length > query.limit ? candidates.at(-1) : null,
      })
    })
  }
  authorize(input: ParentReportAuthorizationRequest) {
    const request = ParentReportAuthorizationRequestSchema.parse(input)
    return this.read(request.window, async (tx, at, beforeSql, originalDeadline, narrowUntil) => {
      await beforeSql()
      const ids = sql.join(
        request.profileIds.map((id) => sql`${id}::uuid`),
        sql`, `,
      )
      const rows = await tx.execute<{
        guardian_id: string
        profile_id: string
        email: string
        guardian_name: string
        guardian_created_at: string
        profile_name: string
        creator_id: string
        profile_created_at: string
        authorization_version: number
        basis: 'guardian' | 'legacy_private'
        guardian_ends_at: Date | null
        authority_expires_at: Date | null
      }>(sql`select * from (${eligible(at)}) candidates
        where guardian_id=${request.guardianId}::uuid
        order by array_position(array[${ids}]::uuid[],profile_id),profile_id limit 101`)
      let result: Result = { state: 'denied' },
        deadline = originalDeadline
      if (
        rows.length === request.profileIds.length &&
        rows.every((row, index) => row.profile_id === request.profileIds[index])
      ) {
        const first = rows[0]
        if (!first) throw new ParentReportDeliveryUnavailableError()
        for (const row of rows) {
          if (row.guardian_ends_at)
            deadline = Math.min(deadline, new Date(row.guardian_ends_at).getTime())
          if (row.authority_expires_at)
            deadline = Math.min(deadline, new Date(row.authority_expires_at).getTime())
        }
        result = {
          state: 'authorized',
          recipient: {
            accountId: first.guardian_id,
            email: first.email,
            name: first.guardian_name || 'Responsável',
            generationCreatedAt: first.guardian_created_at,
          },
          children: Array.from(rows).map((row) => ({
            identity: {
              kind: 'learner_profile',
              profileId: row.profile_id,
              creatorAccountSnapshotId: row.creator_id,
            },
            generationCreatedAt: row.profile_created_at,
            name: row.profile_name,
            authorizationVersion: row.authorization_version,
            basis: row.basis,
          })),
        }
      }
      narrowUntil(deadline)
      return ParentReportAuthorizationSchema.parse({
        source: 'auth-weekly-parent-report-v1',
        request,
        result,
        validUntil: new Date(deadline).toISOString(),
        snapshotHash: sha256Hex(canonicalParentReportAuthorization({ request, result })),
      })
    })
  }
  private async read<T>(
    window: ParentReportAuthorizationRequest['window'] | null,
    work: (
      tx: Tx,
      at: Date,
      beforeSql: () => Promise<void>,
      deadline: number,
      narrowUntil: (deadline: number) => void,
    ) => Promise<T>,
  ): Promise<T> {
    const at = this.clock(),
      started = at.getTime()
    let deadline = Math.min(started + 2000, window ? Date.parse(window.validUntil) : Infinity),
      last = started,
      closed = false
    const assertCurrent = () => {
      const now = this.clock().getTime()
      if (
        closed ||
        ![started, now, deadline].every(Number.isFinite) ||
        (window && Date.parse(window.checkedAt) > started) ||
        now < last ||
        now >= deadline
      ) {
        closed = true
        throw new ParentReportDeliveryUnavailableError()
      }
      last = now
      return now
    }
    try {
      assertCurrent()
      const result = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const ms = `${Math.max(1, Math.floor(deadline - assertCurrent()))}ms`
            await tx.execute(
              sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true)`,
            )
            assertCurrent()
          }
          const value = await work(tx, at, beforeSql, deadline, (until) => {
            if (!Number.isFinite(until) || until > deadline)
              throw new ParentReportDeliveryUnavailableError()
            deadline = until
            assertCurrent()
          })
          assertCurrent()
          return value
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return result
    } catch {
      closed = true
      throw new ParentReportDeliveryUnavailableError()
    }
  }
}
