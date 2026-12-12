import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { and, asc, eq, inArray, notInArray, type SQL, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type {
  FamilyDependencySource,
  FamilyDependencySourceReader,
} from '../../../domain/ports/family-dependency-facts.port'
import { sourceKey } from './access-source-ledger'
import { setAccessSqlBudget } from './access-sql-budget'
import type { Database } from './db'
import {
  activeFamilyDependentAllocationPredicate,
  familyDependentSourcePredicate,
} from './family-dependency-state'
import { accessGrantSources, familyDependencyDirtyProfiles, profileAllocations } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

/** Mesma classificação na pré-leitura e, sob a trava da fonte, na seleção comercial. */
export async function requiresFamilyDependencyOn(
  tx: Pick<Database, 'select'>,
  source: FamilyDependencySource,
) {
  if (source.kind !== 'purchase') return false
  const rows = await tx
    .select({ id: accessGrantSources.id })
    .from(accessGrantSources)
    .where(
      and(
        sourceKey(source),
        eq(accessGrantSources.state, 'confirmed'),
        familyDependentSourcePredicate(),
      ),
    )
    .limit(1)
  return rows.length === 1
}

/** Compra atual do catálogo familiar; uma concessão manual ou histórica não vira dependência. */
export class DrizzleFamilyDependencySourceReader implements FamilyDependencySourceReader {
  constructor(private readonly db: Database) {}

  async allocationCandidates(
    source: FamilyDependencySource,
    window: AuthorityWindowClock,
    limit: number,
    priorityProfileIds: readonly string[] = [],
  ) {
    window.current()
    if (source.kind !== 'purchase' || limit === 0) return []
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new FamilyDependencyUnavailableError()
    if (priorityProfileIds.length > 100) throw new FamilyDependencyUnavailableError()
    try {
      const rows = await this.db.transaction(
        async (tx) => {
          const select = async (filter: SQL, count: number) => {
            await setAccessSqlBudget(tx, window.remainingMs())
            const rows = await tx
              .select({
                allocationId: profileAllocations.id,
                allocationVersion: profileAllocations.version,
                sourceVersion: accessGrantSources.version,
                hintVersion: sql<number>`coalesce(${familyDependencyDirtyProfiles.profileAgeVersion},0)`,
                profileId: profileAllocations.profileId,
                familyId: profileAllocations.beneficiaryId,
                startsAt: profileAllocations.startsAt,
              })
              .from(profileAllocations)
              .innerJoin(
                accessGrantSources,
                and(
                  eq(accessGrantSources.kind, profileAllocations.sourceKind),
                  eq(accessGrantSources.id, profileAllocations.sourceId),
                  eq(accessGrantSources.beneficiaryKind, profileAllocations.beneficiaryKind),
                  eq(accessGrantSources.beneficiaryId, profileAllocations.beneficiaryId),
                ),
              )
              .leftJoin(
                familyDependencyDirtyProfiles,
                eq(familyDependencyDirtyProfiles.profileId, profileAllocations.profileId),
              )
              .where(
                and(
                  sourceKey(source),
                  activeFamilyDependentAllocationPredicate(),
                  familyDependentSourcePredicate(),
                  filter,
                ),
              )
              .orderBy(asc(profileAllocations.familyDependencyProbedAt), asc(profileAllocations.id))
              .limit(count)
            window.current()
            return rows
          }
          const priority = priorityProfileIds.length
            ? await select(inArray(profileAllocations.profileId, [...priorityProfileIds]), limit)
            : []
          const rest =
            priority.length < limit
              ? await select(
                  priorityProfileIds.length
                    ? notInArray(profileAllocations.profileId, [...priorityProfileIds])
                    : sql`true`,
                  limit - priority.length,
                )
              : []
          const rows = [...priority, ...rest]
          window.current()
          return rows.map((row) => ({ ...row, startsAt: row.startsAt.toISOString() }))
        },
        { accessMode: 'read only', isolationLevel: 'repeatable read' },
      )
      window.current()
      return rows
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    }
  }

  async requiresDependency(source: FamilyDependencySource, window: AuthorityWindowClock) {
    window.current()
    if (source.kind !== 'purchase') return false
    try {
      const required = await this.db.transaction(
        async (tx) => {
          const left = window.remainingMs()
          await setAccessSqlBudget(tx, left)
          window.current()
          const required = await requiresFamilyDependencyOn(tx, source)
          window.current()
          return required
        },
        { accessMode: 'read only' },
      )
      window.current()
      return required
    } catch (cause) {
      if (transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    }
  }
}
