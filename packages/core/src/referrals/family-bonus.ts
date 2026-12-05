/**
 * Bônus do embaixador no pacote familiar (proposta Família, 04/12/2026): o programa de
 * embaixadores que já existe, com o bônus revisto para o novo preço e proporcional ao dinheiro
 * ELEGÍVEL da base (o que a família pagou na primeira cobrança do plano principal, sem crédito,
 * extras, bibliotecas ou oficinas), com teto no preço de lista. Sem autoindicação e sem
 * renovação: quem confere isso é o serviço de indicações.
 */

/**
 * Bônus padrão por ciclo da base. O Catalog prova que é o mesmo `referral_bonus` da tabela de
 * preços (`family-pricing.source.json`); mudou lá, mude aqui.
 */
export const FAMILY_REFERRAL_BONUS: Readonly<{ monthly: number; annual: number }> = {
  monthly: 9000,
  annual: 26000,
}

/**
 * Chaves que o funil grava no `metadata` da cobrança que leva a base da família. A oferta vai em
 * chave PRÓPRIA (não em `offerId`): o Fiscal emite nota por `offerId`, e a nota do pedido
 * familiar é por componente, pelo próprio pedido.
 */
export const FAMILY_BONUS_BASIS_KEYS = {
  offerId: 'familiaBaseOfertaId',
  listPriceCents: 'familiaBaseListaCentavos',
  eligiblePaidCents: 'familiaBasePagoCentavos',
  cycleMonths: 'familiaBaseCicloMeses',
} as const

export interface FamilyBonusBasis {
  /** Oferta do plano principal no catálogo (a aquisição do embaixador guarda o id). */
  offerId: string
  /** Preço de lista do plano principal no ciclo (antes de desconto). */
  listPriceCents: number
  /** Dinheiro novo da base nesta cobrança (líquido de desconto e de crédito). */
  eligiblePaidCents: number
  cycleMonths: 1 | 12
}

const CENTS = /^(0|[1-9]\d{0,11})$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** O `metadata` (texto) da cobrança da base; valores fora da régua são recusados na escrita. */
export function familyBonusBasisMetadata(basis: FamilyBonusBasis): Record<string, string> {
  if (readFamilyBonusBasis(stringify(basis)) === null)
    throw new Error('Base do bônus familiar inválida.')
  return stringify(basis)
}

function stringify(basis: FamilyBonusBasis): Record<string, string> {
  return {
    [FAMILY_BONUS_BASIS_KEYS.offerId]: basis.offerId,
    [FAMILY_BONUS_BASIS_KEYS.listPriceCents]: String(basis.listPriceCents),
    [FAMILY_BONUS_BASIS_KEYS.eligiblePaidCents]: String(basis.eligiblePaidCents),
    [FAMILY_BONUS_BASIS_KEYS.cycleMonths]: String(basis.cycleMonths),
  }
}

/**
 * Lê a base do bônus do `metadata` do pagamento. Ausente = não é a base da família (`null`).
 * Parcial, malformada, pago acima da lista ou ciclo fora de 1/12 também é `null`: o bônus
 * familiar nunca nasce de um número que o funil não gravou inteiro.
 */
export function readFamilyBonusBasis(
  metadata: Readonly<Record<string, unknown>>,
): FamilyBonusBasis | null {
  const offerId = metadata[FAMILY_BONUS_BASIS_KEYS.offerId]
  const list = metadata[FAMILY_BONUS_BASIS_KEYS.listPriceCents]
  const paid = metadata[FAMILY_BONUS_BASIS_KEYS.eligiblePaidCents]
  const cycle = metadata[FAMILY_BONUS_BASIS_KEYS.cycleMonths]
  if (typeof offerId !== 'string' || !UUID.test(offerId)) return null
  if (typeof list !== 'string' || typeof paid !== 'string' || typeof cycle !== 'string') return null
  if (!CENTS.test(list) || !CENTS.test(paid) || (cycle !== '1' && cycle !== '12')) return null
  const listPriceCents = Number(list)
  const eligiblePaidCents = Number(paid)
  if (listPriceCents <= 0 || eligiblePaidCents > listPriceCents) return null
  return { offerId, listPriceCents, eligiblePaidCents, cycleMonths: cycle === '12' ? 12 : 1 }
}

/**
 * `floor(bônus × pago ÷ lista)`, com o pago limitado à lista. Pago zero (base inteira por
 * crédito ou benefício) não rende bônus.
 */
export function proportionalReferralBonusCents(
  bonusCents: number,
  basis: FamilyBonusBasis,
): number {
  if (!Number.isSafeInteger(bonusCents) || bonusCents < 0) throw new Error('Bônus inválido.')
  if (basis.listPriceCents <= 0) return 0
  const paid = Math.min(Math.max(basis.eligiblePaidCents, 0), basis.listPriceCents)
  return Number((BigInt(bonusCents) * BigInt(paid)) / BigInt(basis.listPriceCents))
}
