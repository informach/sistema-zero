import { type SQLWrapper, sql } from 'drizzle-orm'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../domain/commerce/purchase-delivery'
import { accessGrantSources, accessGrants, profileAllocations } from './schema'

/** Static invariants must remain visible to PostgreSQL when it plans bound queries generically. */
export function activeFamilyDependentAllocationPredicate() {
  return sql<boolean>`${profileAllocations.state} = 'active'
    and ${profileAllocations.sourceKind} = 'purchase'
    and ${profileAllocations.beneficiaryKind} = 'family'`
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
  return sql<boolean>`${source.kind} = 'purchase' and ${source.beneficiaryKind} = 'family' and exists (
    select 1 from ${accessGrants} dependency_grant
    where dependency_grant.source_kind = ${source.kind}
      and dependency_grant.source_id = ${source.id}
      and dependency_grant.source_version = ${source.version}
      and dependency_grant.policy_version = ${PURCHASE_FULFILLMENT_POLICY}
      and dependency_grant.resource = ${JSON.stringify({ kind: 'digital_catalog', audience: 'family' })}::jsonb
  )`
}
