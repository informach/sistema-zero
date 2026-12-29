import {
  FAMILY_REFERRAL_BONUS,
  type FamilyBonusBasis,
  proportionalReferralBonusCents,
} from '@sistemazero/core/referrals'
import type { AcquisitionBonusTerms } from './acquisition'

/**
 * Bônus do embaixador quando a pessoa contrata a base do pacote familiar (proposta Família,
 * 04/12/2026): o programa que já existe, com o bônus revisto para o novo preço e PROPORCIONAL ao
 * dinheiro elegível da base (`FamilyBonusBasis`, gravado pelo funil na cobrança).
 * - link pessoal com a régua por plano: o bônus da tabela familiar (`FAMILY_REFERRAL_BONUS`);
 * - campanha com comissão por plano: o valor combinado na campanha para aquele ciclo;
 * - acordo fixo anterior à régua por plano: o valor fixo combinado.
 * Os três são escalados por `pago ÷ lista` (teto 1). Autoindicação, prazo e "só a primeira
 * assinatura" continuam no serviço, como para a Comunidade.
 */
export function familyBaseBonusCents(
  terms: Pick<AcquisitionBonusTerms, 'monthlyCents' | 'annualCents' | 'fixedCents'>,
  viaCampaign: boolean,
  basis: FamilyBonusBasis,
): number {
  const perPlan = terms.monthlyCents !== null && terms.annualCents !== null
  const agreed = !perPlan
    ? (terms.fixedCents ?? 0)
    : viaCampaign
      ? ((basis.cycleMonths === 12 ? terms.annualCents : terms.monthlyCents) ?? 0)
      : basis.cycleMonths === 12
        ? FAMILY_REFERRAL_BONUS.annual
        : FAMILY_REFERRAL_BONUS.monthly
  return proportionalReferralBonusCents(agreed, basis)
}
