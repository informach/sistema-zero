import { expect, test } from 'bun:test'
import { bonusAfterPartialRefundCents } from '../../src/domain/partial-refund-bonus'

// Proposta Família: "Devolução integral cancela o bônus; parcial reduz na mesma proporção."
test('reduz na proporção do que foi devolvido, para baixo, sempre a partir do combinado', () => {
  const bonus = (refundedCents: bigint) =>
    bonusAfterPartialRefundCents({ agreedCents: 26_000, paidCents: 372_900n, refundedCents })
  expect(bonus(0n)).toBe(26_000)
  // O exemplo da proposta: a extra devolve R$ 132,91 de R$ 3.729,00.
  expect(bonus(13_291n)).toBe(25_073) // 26000 × 359609 ÷ 372900 = 25073,3…
  expect(bonus(186_450n)).toBe(13_000)
  expect(bonus(372_900n)).toBe(0)
  expect(bonus(400_000n)).toBe(0)
})

test('bônus zero, combinado inválido ou pagamento sem valor dão zero', () => {
  for (const agreedCents of [0, -1, 1.5, Number.NaN])
    expect(bonusAfterPartialRefundCents({ agreedCents, paidCents: 100n, refundedCents: 0n })).toBe(
      0,
    )
  expect(bonusAfterPartialRefundCents({ agreedCents: 100, paidCents: 0n, refundedCents: 0n })).toBe(
    0,
  )
})
