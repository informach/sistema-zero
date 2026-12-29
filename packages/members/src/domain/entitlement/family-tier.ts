import {
  type FamilyTierEntitlement,
  type FamilyTierView,
  familyTierView,
} from '@sistemazero/core/family-tier'
import type { EntitlementState } from './entitlement.aggregate'

/**
 * O que a régua do degrau da família (`@sistemazero/core/family-tier`, lote 12) lê de uma
 * matrícula: tipo de acesso, origem, a chave (`courseRef`) e o produto e a oferta congelados no
 * snapshot. Snapshot antigo sem SKU ou sem oferta conta como "outra matrícula" (abre como antes).
 */
export function familyTierEntitlementOf(
  entitlement: Pick<EntitlementState, 'accessType' | 'sourceId' | 'courseRef' | 'snapshot'>,
): FamilyTierEntitlement {
  const snapshot = entitlement.snapshot as Partial<EntitlementState['snapshot']> | null
  return {
    accessType: entitlement.accessType,
    sourceId: entitlement.sourceId,
    courseRef: entitlement.courseRef,
    productSku: typeof snapshot?.sku === 'string' ? snapshot.sku : null,
    offerSlug: typeof snapshot?.offerSlug === 'string' ? snapshot.offerSlug : null,
  }
}

/** O degrau da CONTA a partir das matrículas ATIVAS dela (quem chama já filtrou). */
export function familyTierOfEntitlements(
  active: readonly Pick<EntitlementState, 'accessType' | 'sourceId' | 'courseRef' | 'snapshot'>[],
): FamilyTierView {
  return familyTierView(active.map(familyTierEntitlementOf))
}
