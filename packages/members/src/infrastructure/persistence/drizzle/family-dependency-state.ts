import { Column, is, type SQLWrapper, sql } from 'drizzle-orm'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import {
  accessGrantSources,
  accessGrants,
  familyDependencyDirtyProfiles,
  profileAllocations,
} from './schema'

/** A lower bound only: neither historical versions nor a queue hint can grant a license. */
export function familyDependencyRevisionFloorSql(profileId: SQLWrapper) {
  // Drizzle strips Column qualifiers in single-table projections. Keep the outer identity
  // qualified so the correlated history filter cannot bind to its own inner profile_id.
  const target = is(profileId, Column)
    ? sql`${profileId.table}.${sql.identifier(profileId.name)}`
    : profileId
  return sql<number>`(select greatest(
    coalesce(max(dependency_history.family_dependency_age_version),0),
    coalesce(max(dependency_history.family_dependency_processed_hint_version),0),
    coalesce((select dependency_revision.profile_age_version
      from ${familyDependencyDirtyProfiles} dependency_revision
      where dependency_revision.profile_id=${target}),0))
    from ${profileAllocations} dependency_history
    where dependency_history.profile_id=${target})`
}

/** Static invariants must remain visible to PostgreSQL when it plans bound queries generically. */
export function activeFamilyDependentAllocationPredicate() {
  return sql<boolean>`(${profileAllocations.state} = 'active'
    and ${profileAllocations.sourceKind} = 'purchase'
    and ${profileAllocations.beneficiaryKind} = 'family')`
}

/** Mesma classificação factual para leituras, capacidade e reconciliação; sem inferência por SKU. */
export function familyDependentSourcePredicate(
  source: {
    kind: SQLWrapper
    id: SQLWrapper
    version: SQLWrapper
    beneficiaryKind: SQLWrapper
  } = accessGrantSources,
) {
  return sql<boolean>`(${source.kind} = 'purchase' and ${source.beneficiaryKind} = 'family' and exists (
    select 1 from ${accessGrants} dependency_grant
    where dependency_grant.source_kind = ${source.kind}
      and dependency_grant.source_id = ${source.id}
      and dependency_grant.source_version = ${source.version}
      and dependency_grant.policy_version = ${PURCHASE_FULFILLMENT_POLICY}
      and dependency_grant.resource = ${JSON.stringify({ kind: 'digital_catalog', audience: 'family' })}::jsonb
  ))`
}
