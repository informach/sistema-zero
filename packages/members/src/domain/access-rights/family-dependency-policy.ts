import type { AccessGrant } from '@sistemazero/core/access-rights'
import { PURCHASE_FULFILLMENT_POLICY } from '../commerce/purchase-delivery'

/** O legado da Jornada e concessões independentes não recebem o corte financeiro da nova base. */
export function isFamilyDependentPurchase(
  source: { kind: string; beneficiaryKind: string },
  grants: readonly Pick<AccessGrant, 'resource' | 'policyVersion'>[],
) {
  return (
    source.kind === 'purchase' &&
    source.beneficiaryKind === 'family' &&
    grants.some(
      (grant) =>
        grant.policyVersion === PURCHASE_FULFILLMENT_POLICY &&
        grant.resource.kind === 'digital_catalog' &&
        grant.resource.audience === 'family',
    )
  )
}
