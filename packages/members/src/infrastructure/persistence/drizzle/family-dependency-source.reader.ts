import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { and, eq, gt, isNull, or, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import type {
  FamilyDependencySource,
  FamilyDependencySourceReader,
} from '../../../domain/ports/family-dependency-facts.port'
import { sourceKey } from './access-source-ledger'
import type { Database } from './db'
import { accessGrantSources, accessGrants } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

/** Compra atual do catálogo familiar; uma concessão manual ou histórica não vira dependência. */
export class DrizzleFamilyDependencySourceReader implements FamilyDependencySourceReader {
  constructor(private readonly db: Database) {}

  async requiresDependency(source: FamilyDependencySource, window: AuthorityWindowClock) {
    window.current()
    if (source.kind !== 'purchase') return false
    try {
      const required = await this.db.transaction(
        async (tx) => {
          const left = window.remainingMs()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${left}ms`},true),set_config('lock_timeout',${`${left}ms`},true)`,
          )
          const now = window.current()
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
          window.current()
          return rows.length === 1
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
