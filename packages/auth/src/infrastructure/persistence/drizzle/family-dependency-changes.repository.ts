import { randomUUID } from 'node:crypto'
import {
  type AuthorityWindow,
  type AuthorityWindowClock,
  createAuthorityWindow,
} from '@sistemazero/core/contracts'
import { ValidationError } from '@sistemazero/core/errors'
import {
  FAMILY_DEPENDENCY_CHANGES_LEASE_MS,
  FamilyDependencyChangesAckRequestSchema,
  FamilyDependencyChangesAckResponseSchema,
  FamilyDependencyChangesClaimRequestSchema,
  FamilyDependencyChangesClaimResponseSchema,
} from '@sistemazero/core/family-continuity'
import { and, eq, gt, or, sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { Database } from './db'
import { familyDependencyChanges } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Claim/ACK change scheduling only; every actual reconciliation still needs current Auth facts. */
export class DrizzleFamilyDependencyChangesRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  claim(input: unknown) {
    const parsed = FamilyDependencyChangesClaimRequestSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Consulta de alterações financeiras inválida.')
    const request = parsed.data
    return this.write(request.window, async (tx, window, budget) => {
      const at = window.current().toISOString(),
        claimId = randomUUID()
      const leaseUntil = new Date(Date.parse(at) + FAMILY_DEPENDENCY_CHANGES_LEASE_MS).toISOString()
      await budget()
      const records = await tx.execute<{
        profileId: string
        profileAgeVersion: number
        claimId: string
        leaseUntil: string
      }>(sql`
        with pending as (
          select profile_id from ${familyDependencyChanges}
          where lease_until is null or lease_until <= ${at}::timestamptz
          order by changed_at, profile_id limit ${request.limit} for update skip locked
        )
        update ${familyDependencyChanges} as q set claim_id=${claimId}::uuid, lease_until=${leaseUntil}::timestamptz
        from pending where q.profile_id=pending.profile_id
        returning q.profile_id as "profileId",q.profile_age_version as "profileAgeVersion",q.claim_id as "claimId",
          to_char(q.lease_until at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "leaseUntil"
      `)
      return FamilyDependencyChangesClaimResponseSchema.parse({
        source: 'auth-family-dependency-changes-claim-v1',
        request,
        records: [...records],
        checkedAt: request.window.checkedAt,
        validUntil: window.validUntil,
      })
    })
  }

  ack(input: unknown) {
    const parsed = FamilyDependencyChangesAckRequestSchema.safeParse(input)
    if (!parsed.success)
      throw new ValidationError('Confirmação de alterações financeiras inválida.')
    const request = parsed.data
    return this.write(request.window, async (tx, window, budget) => {
      await budget()
      const rows = await tx
        .delete(familyDependencyChanges)
        .where(
          and(
            gt(familyDependencyChanges.leaseUntil, window.current()),
            or(
              ...request.records.map((record) =>
                and(
                  eq(familyDependencyChanges.profileId, record.profileId),
                  eq(familyDependencyChanges.profileAgeVersion, record.profileAgeVersion),
                  eq(familyDependencyChanges.claimId, record.claimId),
                ),
              ),
            ),
          ),
        )
        .returning({ id: familyDependencyChanges.profileId })
      return FamilyDependencyChangesAckResponseSchema.parse({
        source: 'auth-family-dependency-changes-ack-v1',
        request,
        acknowledged: rows.length,
        checkedAt: request.window.checkedAt,
        validUntil: window.validUntil,
      })
    })
  }

  private async write<T>(
    parent: AuthorityWindow,
    work: (
      tx: Transaction,
      window: AuthorityWindowClock,
      budget: () => Promise<void>,
    ) => Promise<T>,
  ) {
    const window = createAuthorityWindow({
      clock: this.clock,
      parent,
      unavailable: () => new FamilyAuthorityUnavailableError(),
    })
    try {
      const result = await this.db.transaction(async (tx) => {
        const budget = async () => {
          const remaining = `${window.remainingMs()}ms`
          await tx.execute(
            sql`select set_config('statement_timeout',${remaining},true),set_config('lock_timeout',${remaining},true)`,
          )
          window.current()
        }
        await budget()
        const result = await work(tx, window, budget)
        window.current()
        return result
      })
      window.current()
      return result
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new FamilyAuthorityUnavailableError()
      throw cause
    }
  }
}
