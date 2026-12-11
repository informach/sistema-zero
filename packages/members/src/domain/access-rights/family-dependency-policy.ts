import type { AccessGrant } from '@sistemazero/core/access-rights'
import { PURCHASE_FULFILLMENT_POLICY } from '../commerce/purchase-delivery'

/** O corte civil vale na leitura mesmo antes de o worker encerrar a linha física. */
export function effectiveProfileAllocationEnd(endsAt: Date | null, dependentUntil: Date | null) {
  if (endsAt === null) return dependentUntil
  if (dependentUntil === null) return endsAt
  return endsAt.getTime() <= dependentUntil.getTime() ? endsAt : dependentUntil
}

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
