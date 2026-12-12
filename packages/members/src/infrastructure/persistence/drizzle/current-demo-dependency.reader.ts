import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { FAMILY_DEPENDENCY_FACTS_MAX } from '@sistemazero/core/family-continuity'
import { eq, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import { FamilyDependencySnapshot } from '../../../domain/access-rights/family-dependency-snapshot'
import { demoNotFound } from '../../../domain/activity-demos/demo'
import type { CurrentDemoDependencyReader } from '../../../domain/ports/current-demo-dependency.port'
import type { CurrentFamilyDependencyReader } from '../../../domain/ports/current-family-dependency.port'
import { accessSqlBudget } from './access-sql-budget'
import type { Database } from './db'
import { familyDependentSourcePredicate } from './family-dependency-state'
import {
  accessGrantSources,
  accessGrants,
  accessWorkStarts,
  activityGuardianDemos,
  profileAllocations,
} from './schema'

/** No remote call while a SQL transaction or native owner/source lock is open. */
export class DrizzleCurrentDemoDependencyReader implements CurrentDemoDependencyReader {
  constructor(
    private readonly db: Database,
    private readonly facts: CurrentFamilyDependencyReader,
  ) {}

  async prepare(
    demoId: string,
    window: AuthorityWindowClock,
    context?: Readonly<{ accountId: string; profileId: string }>,
  ) {
    const authority = {
      remainingMs: () => window.remainingMs(),
      assertCurrent: () => window.current(),
    }
    const profiles = await this.db.transaction(
      async (tx) => {
        const budget = accessSqlBudget(tx, authority)
        await budget()
        const [demo] = await tx
          .select({ accountId: activityGuardianDemos.accountId })
          .from(activityGuardianDemos)
          .where(eq(activityGuardianDemos.id, demoId))
          .limit(1)
        if (demo && context && demo.accountId !== context.accountId) throw demoNotFound()
        const accountId = demo?.accountId ?? context?.accountId
        if (!accountId) return []
        await budget()
        const rows = await tx.execute<{ profileId: string }>(sql`
        with started_subjects as (
          select distinct ws.profile_id from ${accessWorkStarts} ws
          where ws.work=${JSON.stringify({ kind: 'activity_demo', demoId, accountId })}::jsonb
            and ws.owner=${JSON.stringify({ kind: 'adult_account', accountId })}::jsonb
          order by ws.profile_id limit 1002
        ), subjects as (
          select profile_id from started_subjects
          union ${context ? sql`select ${context.profileId}::uuid` : sql`select null::uuid where false`}
        )
        select subjects.profile_id as "profileId" from subjects
        where exists (
          select 1 from ${profileAllocations} a
          join ${accessGrantSources} s on s.kind=a.source_kind and s.id=a.source_id
          join ${accessGrants} g on g.source_kind=s.kind and g.source_id=s.id
          where a.profile_id=subjects.profile_id and a.state='active'
            and ${familyDependentSourcePredicate({ kind: sql`s.kind`, id: sql`s.id`, version: sql`g.source_version`, beneficiaryKind: sql`g.beneficiary_kind` })}
        )
        order by subjects.profile_id limit 1002
      `)
        window.current()
        if (rows.length > 1001) throw new FamilyDependencyUnavailableError()
        return [...rows].map((row) => row.profileId)
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    window.current()
    if (!profiles.length) return new FamilyDependencySnapshot(window, null)
    const chunks: string[][] = []
    for (let i = 0; i < profiles.length; i += FAMILY_DEPENDENCY_FACTS_MAX)
      chunks.push(profiles.slice(i, i + FAMILY_DEPENDENCY_FACTS_MAX))
    const outcomes = await Promise.allSettled(chunks.map((ids) => this.facts.prepare(ids, window)))
    const snapshots: FamilyDependencySnapshot[] = []
    for (const outcome of outcomes) {
      if (outcome.status === 'fulfilled') snapshots.push(outcome.value)
      else if (!(outcome.reason instanceof FamilyDependencyUnavailableError)) throw outcome.reason
    }
    window.current()
    return new FamilyDependencySnapshot(window, {
      ...window.snapshot(),
      records: snapshots.flatMap((snapshot) => snapshot.knownFacts()),
    })
  }
}
