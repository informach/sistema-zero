import {
  isFamilyBaseDelivery,
  type PurchasedOfferSnapshotV2,
} from '@sistemazero/core/family-commerce'
import { familyBonusBasisMetadata } from '@sistemazero/core/referrals'

/**
 * Proposta Família: a base do bônus do embaixador vai no `metadata` da cobrança que leva o plano
 * principal (lista do componente, dinheiro novo da linha cotada e ciclo). As outras cobranças, e a
 * base fora de 1 ou 12 meses, não levam nada. O anual à vista informa seus 12 meses de acesso;
 * renovar uma licença com novo aceite não é aquisição e não leva base de bônus.
 */
export function familyReferralBasisMetadata(
  snapshot: PurchasedOfferSnapshotV2,
  componentIds: readonly string[],
): Record<string, string> {
  const base = snapshot.components.find(
    (item) => componentIds.includes(item.id) && isFamilyBaseDelivery(item.delivery),
  )
  if (!base || base.acquisition.kind === 'renew_license') return {}
  const cycleMonths =
    base.duration.kind === 'billing_cycle'
      ? base.duration.intervalMonths
      : base.duration.kind === 'calendar_months'
        ? base.duration.months
        : null
  if (cycleMonths !== 1 && cycleMonths !== 12) return {}
  const line = snapshot.pricingQuoteSnapshot.lines.find((item) => item.componentId === base.id)
  if (!line || line.newMoneyCents > base.grossCents) return {}
  return familyBonusBasisMetadata({
    offerId: base.sourceOffer.offerId,
    listPriceCents: base.grossCents,
    eligiblePaidCents: line.newMoneyCents,
    cycleMonths,
  })
}
