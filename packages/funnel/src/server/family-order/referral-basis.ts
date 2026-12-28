import {
  FAMILY_CASH_ALLOCATION_KEY,
  FamilyCashAllocationSchema,
  familyCashAllocationCanonical,
} from '@sistemazero/core/commerce/family-refund-attribution'
import {
  isFamilyBaseDelivery,
  type PurchasedOfferSnapshotV2,
} from '@sistemazero/core/family-commerce'
import { familyBonusBasisMetadata, PAYMENT_ORIGIN_CODE_KEY } from '@sistemazero/core/referrals'

/** Caixa da cobrança única, por componente do snapshot aceito; não é crédito nem preço de hoje. */
export function familyCashAllocationMetadata(
  snapshot: PurchasedOfferSnapshotV2,
  charge: { id: string; componentIds: readonly string[]; amountCents: number },
  familyId: string,
): Record<string, string> {
  const components = charge.componentIds
    .map((id) => {
      const component = snapshot.components.find((item) => item.id === id),
        line = snapshot.pricingQuoteSnapshot.lines.find((item) => item.componentId === id)
      if (!component || !line) throw new Error('Componente financeiro ausente.')
      return {
        componentId: id,
        offerId: component.sourceOffer.offerId,
        role: isFamilyBaseDelivery(component.delivery)
          ? ('base' as const)
          : component.delivery.kind === 'family_profile_extension'
            ? ('extra' as const)
            : ('other' as const),
        cashCents: line.newMoneyCents,
      }
    })
    .sort((a, b) => a.componentId.localeCompare(b.componentId))
  const allocation = FamilyCashAllocationSchema.parse({
    version: 1,
    familyId,
    orderId: snapshot.orderId,
    chargeId: charge.id,
    chargeKind: 'one_time',
    components,
  })
  if (components.reduce((sum, item) => sum + item.cashCents, 0) !== charge.amountCents)
    throw new Error('Caixa por componente diverge da cobrança.')
  return { [FAMILY_CASH_ALLOCATION_KEY]: familyCashAllocationCanonical(allocation) }
}

/**
 * Proposta Família: a base do bônus do embaixador vai no `metadata` da cobrança que leva o plano
 * principal (lista do componente, dinheiro novo da linha cotada e ciclo). As outras cobranças, e a
 * base fora de 1 ou 12 meses, não levam nada. O anual à vista informa seus 12 meses de acesso;
 * renovar uma licença com novo aceite não é aquisição e não leva base de bônus.
 */
export function familyReferralBasisMetadata(
  snapshot: PurchasedOfferSnapshotV2,
  componentIds: readonly string[],
  referral?: { code: string; accountId: string },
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
  const basis = familyBonusBasisMetadata({
    offerId: base.sourceOffer.offerId,
    listPriceCents: base.grossCents,
    eligiblePaidCents: line.newMoneyCents,
    cycleMonths,
  })
  return referral
    ? { ...basis, [PAYMENT_ORIGIN_CODE_KEY]: referral.code, accountUserId: referral.accountId }
    : basis
}
