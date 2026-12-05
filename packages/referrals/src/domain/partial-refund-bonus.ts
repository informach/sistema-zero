/**
 * Bônus depois de uma devolução PARCIAL do pagamento (proposta Família: "Devolução integral
 * cancela o bônus; parcial reduz na mesma proporção."). Sempre a partir do bônus COMBINADO na
 * conversão, nunca do já reduzido: várias devoluções do mesmo pagamento, entregues em qualquer
 * ordem e repetidas, dão o mesmo resultado. Arredonda para baixo; tudo devolvido dá zero.
 */
export function bonusAfterPartialRefundCents(input: {
  agreedCents: number
  paidCents: bigint
  refundedCents: bigint
}): number {
  const { agreedCents, paidCents, refundedCents } = input
  if (!Number.isSafeInteger(agreedCents) || agreedCents <= 0 || paidCents <= 0n) return 0
  if (refundedCents <= 0n) return agreedCents
  if (refundedCents >= paidCents) return 0
  return Number((BigInt(agreedCents) * (paidCents - refundedCents)) / paidCents)
}
