import { GrantSourceSchema } from '@sistemazero/core/access-rights'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { and, asc, eq, lt, lte, or } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import type { FamilyDependencySource } from '../../../domain/ports/family-dependency-facts.port'
import type { FamilyDependencyReconciliationRepository } from '../../../domain/ports/family-dependency-reconciliation.port'
import { lockSource } from './access-source-ledger'
import { setAccessSqlBudget } from './access-sql-budget'
import type { Database } from './db'
import { reconcilePreparedFamilyDependencyOn } from './family-dependency-reconciliation'
import { familyDependentSourcePredicate } from './family-dependency-state'
import { accessGrantSources, profileAllocations } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

const SourceSchema = GrantSourceSchema.omit({ version: true })
const RECHECK_INTERVAL_MS = 86_400_000
const UNKNOWN_DUE_RETRY_MS = 300_000

export class DrizzleFamilyDependencyReconciliationRepository
  implements FamilyDependencyReconciliationRepository
{
  constructor(private readonly db: Database) {}

  async dueSources(window: AuthorityWindowClock, limit: number) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new RangeError('Invalid source batch')
    try {
      const rows = await this.db.transaction(
        async (tx) => {
          await setAccessSqlBudget(tx, window.remainingMs())
          const rows = await tx
            .select({ kind: profileAllocations.sourceKind, id: profileAllocations.sourceId })
            .from(profileAllocations)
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
                eq(profileAllocations.sourceKind, 'purchase'),
                eq(profileAllocations.beneficiaryKind, 'family'),
                eq(accessGrantSources.state, 'confirmed'),
                or(
                  lt(
                    profileAllocations.familyDependencyProbedAt,
                    new Date(window.current().getTime() - RECHECK_INTERVAL_MS),
                  ),
                  and(
                    lte(profileAllocations.familyDependentUntil, window.current()),
                    lt(
                      profileAllocations.familyDependencyProbedAt,
                      new Date(window.current().getTime() - UNKNOWN_DUE_RETRY_MS),
                    ),
                  ),
                ),
                familyDependentSourcePredicate(),
              ),
            )
            .orderBy(asc(profileAllocations.familyDependencyProbedAt), asc(profileAllocations.id))
            .limit(100)
          window.current()
          return rows
        },
        { accessMode: 'read only' },
      )
      window.current()
      return [
        ...new Map(
          rows.map((row) => {
            const source = SourceSchema.parse(row)
            return [`${source.kind}:${source.id}`, source]
          }),
        ).values(),
      ].slice(0, limit)
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    }
  }

  async reconcile(input: FamilyDependencySource, dependency: PreparedFamilyDependency) {
    const source = SourceSchema.parse({ kind: input.kind, id: input.id })
    try {
      const result = await this.db.transaction(async (tx) => {
        const budget = async () => {
          await setAccessSqlBudget(tx, dependency.remainingMs())
          dependency.assertCurrent()
        }
        await lockSource(tx, source, budget)
        await budget()
        const ended = await reconcilePreparedFamilyDependencyOn(tx, source, dependency)
        await budget()
        return ended
      })
      dependency.assertCurrent()
      return result
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    }
  }
}
