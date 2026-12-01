import { type SQL, type SQLWrapper, sql } from 'drizzle-orm'
import {
  entitlementAccessWindowAt,
  entitlementResourceWindowAt,
} from './entitlement-access.predicate'

type LifecycleRow = Readonly<{
  id: SQLWrapper
  userId: SQLWrapper
  accessType: SQLWrapper
  courseRef: SQLWrapper
  productId: SQLWrapper
  expiresAt: SQLWrapper
}>

/** A receipt's promised end is a message identity, never proof of a natural resource end.
 * Check the last included instant (Postgres microsecond precision) against current authority.
 * A cut, unknown receipt, touching renewal or permanent alternative prevents the claim. */
export function provedResourceDeadline(
  row: LifecycleRow,
  asOf: Date,
  phase: 'upcoming' | 'ended',
): SQL<boolean> {
  const edge = sql`${row.expiresAt} - interval '1 microsecond'`
  const ownEdge = entitlementAccessWindowAt(row, asOf, edge)
  const resource = entitlementResourceWindowAt(row, asOf, phase === 'ended' ? edge : asOf)
  const current = entitlementResourceWindowAt(row, asOf)
  return sql<boolean>`exists (
    select 1 from ${ownEdge} own_edge
    cross join lateral ${resource} resource_window
    where own_edge.status = 'active' and own_edge.ends_at = ${row.expiresAt}
      and resource_window.status = 'active' and resource_window.complete_proof
      and resource_window.ends_at = ${row.expiresAt}
      ${
        phase === 'ended'
          ? sql`and exists (
        select 1 from ${current} current_window
        where current_window.status = 'inactive' and current_window.complete_proof
      )`
          : sql``
      }
  )`
}
