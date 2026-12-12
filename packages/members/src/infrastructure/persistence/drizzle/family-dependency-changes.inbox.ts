import { GrantSourceSchema } from '@sistemazero/core/access-rights'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import {
  type FamilyDependencyChangeClaim,
  FamilyDependencyChangeClaimSchema,
} from '@sistemazero/core/family-continuity'
import { and, asc, eq, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencyChangesInbox } from '../../../domain/ports/family-dependency-changes.port'
import type { FamilyDependencySource } from '../../../domain/ports/family-dependency-facts.port'
import { setAccessSqlBudget } from './access-sql-budget'
import type { Database } from './db'
import { familyDependentSourcePredicate } from './family-dependency-state'
import { accessGrantSources, familyDependencyDirtyProfiles, profileAllocations } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const SourceSchema = GrantSourceSchema.omit({ version: true })

/** Hints select work; only the fresh Auth facts used by the source writer can close an allocation. */
export class DrizzleFamilyDependencyChangesInbox implements FamilyDependencyChangesInbox {
  constructor(private readonly db: Database) {}

  async record(input: readonly FamilyDependencyChangeClaim[], window: AuthorityWindowClock) {
    const records = FamilyDependencyChangeClaimSchema.array().max(100).parse(input)
    if (new Set(records.map((record) => record.profileId)).size !== records.length)
      throw new FamilyDependencyUnavailableError()
    if (!records.length) {
      window.current()
      return
    }
    await this.run(window, async (tx, budget) => {
      await budget()
      const receivedAt = window.current()
      await tx
        .insert(familyDependencyDirtyProfiles)
        .values(
          records.map((record) => ({
            profileId: record.profileId,
            profileAgeVersion: record.profileAgeVersion,
            receivedAt,
          })),
        )
        .onConflictDoUpdate({
          target: familyDependencyDirtyProfiles.profileId,
          set: {
            profileAgeVersion: sql`excluded.profile_age_version`,
            receivedAt: sql`excluded.received_at`,
          },
          setWhere: sql`${familyDependencyDirtyProfiles.profileAgeVersion} < excluded.profile_age_version`,
        })
    })
  }

  priorities(window: AuthorityWindowClock, limit: number) {
    this.checkLimit(limit)
    return this.run(
      window,
      async (tx, budget) => {
        await budget()
        const rows = await tx
          .select({
            kind: profileAllocations.sourceKind,
            id: profileAllocations.sourceId,
            profileId: profileAllocations.profileId,
          })
          .from(familyDependencyDirtyProfiles)
          .innerJoin(
            profileAllocations,
            eq(profileAllocations.profileId, familyDependencyDirtyProfiles.profileId),
          )
          .innerJoin(
            accessGrantSources,
            and(
              eq(accessGrantSources.kind, profileAllocations.sourceKind),
              eq(accessGrantSources.id, profileAllocations.sourceId),
            ),
          )
          .where(
            and(
              eq(profileAllocations.state, 'active'),
              eq(accessGrantSources.state, 'confirmed'),
              familyDependentSourcePredicate(),
              sql`greatest(coalesce(${profileAllocations.familyDependencyAgeVersion},0),${profileAllocations.familyDependencyProcessedHintVersion}) < ${familyDependencyDirtyProfiles.profileAgeVersion}`,
            ),
          )
          .orderBy(
            asc(familyDependencyDirtyProfiles.receivedAt),
            asc(familyDependencyDirtyProfiles.profileId),
            asc(profileAllocations.id),
          )
          .limit(100)
        const plans = new Map<string, { source: FamilyDependencySource; profileIds: string[] }>()
        for (const row of rows) {
          const source = SourceSchema.parse({ kind: row.kind, id: row.id })
          const key = `${source.kind}:${source.id}`
          const existing = plans.get(key)
          if (existing) {
            if (!existing.profileIds.includes(row.profileId))
              existing.profileIds.push(row.profileId)
          } else if (plans.size < limit) plans.set(key, { source, profileIds: [row.profileId] })
        }
        return [...plans.values()].map((plan) => ({
          ...plan,
          profileIds: plan.profileIds.slice(0, 20),
        }))
      },
      true,
    )
  }

  settle(window: AuthorityWindowClock, limit: number) {
    this.checkLimit(limit)
    return this.run(window, async (tx, budget) => {
      await budget()
      const rows = await tx.execute<{ id: string }>(sql`
        with candidates as (
          select profile_id,profile_age_version,received_at from ${familyDependencyDirtyProfiles}
          order by received_at,profile_id limit ${limit}
        )
        delete from ${familyDependencyDirtyProfiles} as d using candidates c
        where d.profile_id=c.profile_id and d.profile_age_version=c.profile_age_version and d.received_at=c.received_at
          and not exists (
            select 1 from ${profileAllocations} a join ${accessGrantSources} s on s.kind=a.source_kind and s.id=a.source_id
            where a.profile_id=d.profile_id and a.state='active' and s.state='confirmed'
              and ${familyDependentSourcePredicate({ kind: sql`s.kind`, id: sql`s.id`, version: sql`s.version`, beneficiaryKind: sql`s.beneficiary_kind` })}
              and greatest(coalesce(a.family_dependency_age_version,0),a.family_dependency_processed_hint_version) < d.profile_age_version
          ) returning d.profile_id as id
      `)
      return rows.length
    })
  }

  private checkLimit(limit: number) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new RangeError('Invalid hint batch')
  }
  private async run<T>(
    window: AuthorityWindowClock,
    work: (tx: Transaction, budget: () => Promise<void>) => Promise<T>,
    readOnly = false,
  ) {
    window.current()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            await setAccessSqlBudget(tx, window.remainingMs())
            window.current()
          }
          const result = await work(tx, budget)
          window.current()
          return result
        },
        readOnly ? { accessMode: 'read only', isolationLevel: 'repeatable read' } : undefined,
      )
      window.current()
      return result
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    }
  }
}
