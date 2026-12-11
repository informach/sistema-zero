import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { and, asc, eq, gt, isNull, or } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import type {
  FamilyDependencySource,
  FamilyDependencySourceReader,
} from '../../../domain/ports/family-dependency-facts.port'
import { sourceKey } from './access-source-ledger'
import { setAccessSqlBudget } from './access-sql-budget'
import { familyDependentSourcePredicate } from './family-dependency-state'
import type { Database } from './db'
import { accessGrantSources, accessGrants, profileAllocations } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

/** Mesma classificação na pré-leitura e, sob a trava da fonte, na seleção comercial. */
export async function requiresFamilyDependencyOn(
  tx: Pick<Database, 'select'>,
  source: FamilyDependencySource,
  now: Date,
) {
  if (source.kind !== 'purchase') return false
  const rows = await tx
    .select({ id: accessGrantSources.id })
    .from(accessGrantSources)
    .innerJoin(
      accessGrants,
      and(
        eq(accessGrants.sourceKind, accessGrantSources.kind),
        eq(accessGrants.sourceId, accessGrantSources.id),
        eq(accessGrants.sourceVersion, accessGrantSources.version),
        eq(accessGrants.beneficiaryKind, accessGrantSources.beneficiaryKind),
        eq(accessGrants.beneficiaryId, accessGrantSources.beneficiaryId),
      ),
    )
    .where(
      and(
        sourceKey(source),
        eq(accessGrantSources.state, 'confirmed'),
        eq(accessGrantSources.beneficiaryKind, 'family'),
        eq(accessGrants.status, 'active'),
        eq(accessGrants.policyVersion, PURCHASE_FULFILLMENT_POLICY),
        eq(accessGrants.resource, { kind: 'digital_catalog', audience: 'family' }),
        or(isNull(accessGrants.endsAt), gt(accessGrants.endsAt, now)),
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
  ) {
    window.current()
    if (source.kind !== 'purchase' || limit === 0) return []
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      throw new FamilyDependencyUnavailableError()
    try {
      const rows = await this.db.transaction(
        async (tx) => {
          await setAccessSqlBudget(tx, window.remainingMs())
          const rows = await tx
            .select({
              allocationId: profileAllocations.id,
              allocationVersion: profileAllocations.version,
              sourceVersion: accessGrantSources.version,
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
            .where(
              and(
                sourceKey(source),
                eq(profileAllocations.state, 'active'),
                familyDependentSourcePredicate(),
              ),
            )
            .orderBy(asc(profileAllocations.familyDependencyProbedAt), asc(profileAllocations.id))
            .limit(limit)
          window.current()
          return rows.map((row) => ({ ...row, startsAt: row.startsAt.toISOString() }))
        },
        { accessMode: 'read only' },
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
          const now = window.current()
          const required = await requiresFamilyDependencyOn(tx, source, now)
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
