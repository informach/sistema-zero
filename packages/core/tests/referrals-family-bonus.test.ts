import { describe, expect, test } from 'bun:test'
import {
  FAMILY_BONUS_BASIS_KEYS,
  FAMILY_REFERRAL_BONUS,
  familyBonusBasisMetadata,
  proportionalReferralBonusCents,
  readFamilyBonusBasis,
} from '../src/referrals'

const OFFER = '0b6f1c2e-4a5d-4e8f-9a1b-2c3d4e5f6a7b'

describe('proposta Família: bônus do embaixador proporcional ao dinheiro elegível', () => {
  test('base inteira paga rende o bônus da tabela; parcial, a proporção; teto na lista', () => {
    const full = {
      offerId: OFFER,
      listPriceCents: 29700,
      eligiblePaidCents: 29700,
      cycleMonths: 1 as const,
    }
    expect(proportionalReferralBonusCents(FAMILY_REFERRAL_BONUS.monthly, full)).toBe(9000)
    // Crédito do avulso de R$ 197: a família paga R$ 100 da primeira base.
    expect(
      proportionalReferralBonusCents(FAMILY_REFERRAL_BONUS.monthly, {
        ...full,
        eligiblePaidCents: 10000,
      }),
    ).toBe(3030)
    expect(
      proportionalReferralBonusCents(FAMILY_REFERRAL_BONUS.annual, {
        offerId: OFFER,
        listPriceCents: 319000,
        eligiblePaidCents: 319000,
        cycleMonths: 12,
      }),
    ).toBe(26000)
    expect(
      proportionalReferralBonusCents(FAMILY_REFERRAL_BONUS.monthly, {
        ...full,
        eligiblePaidCents: 0,
      }),
    ).toBe(0)
  })

  test('o metadata da cobrança vai e volta; parcial ou acima da lista não vira bônus', () => {
    const metadata = familyBonusBasisMetadata({
      offerId: OFFER,
      listPriceCents: 29700,
      eligiblePaidCents: 25000,
      cycleMonths: 1,
    })
    expect(readFamilyBonusBasis({ ...metadata, familyOrderId: 'x' })).toEqual({
      offerId: OFFER,
      listPriceCents: 29700,
      eligiblePaidCents: 25000,
      cycleMonths: 1,
    })
    expect(readFamilyBonusBasis({})).toBeNull()
    const { [FAMILY_BONUS_BASIS_KEYS.cycleMonths]: _cycle, ...partial } = metadata
    expect(readFamilyBonusBasis(partial)).toBeNull()
    expect(
      readFamilyBonusBasis({ ...metadata, [FAMILY_BONUS_BASIS_KEYS.eligiblePaidCents]: '29701' }),
    ).toBeNull()
    expect(
      readFamilyBonusBasis({ ...metadata, [FAMILY_BONUS_BASIS_KEYS.cycleMonths]: '6' }),
    ).toBeNull()
    expect(
      readFamilyBonusBasis({ ...metadata, [FAMILY_BONUS_BASIS_KEYS.listPriceCents]: '0' }),
    ).toBeNull()
    expect(
      readFamilyBonusBasis({ ...metadata, [FAMILY_BONUS_BASIS_KEYS.listPriceCents]: 29700 }),
    ).toBeNull()
    expect(
      readFamilyBonusBasis({ ...metadata, [FAMILY_BONUS_BASIS_KEYS.offerId]: 'oferta' }),
    ).toBeNull()
    expect(() =>
      familyBonusBasisMetadata({
        offerId: OFFER,
        listPriceCents: 100,
        eligiblePaidCents: 200,
        cycleMonths: 1,
      }),
    ).toThrow()
  })
})
