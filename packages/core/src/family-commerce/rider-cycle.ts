import { type PurchasedOfferComponent, PurchasedOfferComponentSchema } from './purchased-offer'

/**
 * Criança extra que entrou numa base MENSAL vigente (proposta Família: "No mensal, o próximo
 * período cobra R$ 297 e os extras ativos pelo preço previamente aceito"). A primeira entrega é o
 * componente coterminal do pedido (os dias até o fim do período, pró-rata); a cada período novo da
 * base que a família paga com a extra na mensalidade, a extra é entregue de novo como a geração
 * seguinte da MESMA fonte, com este componente derivado: o período novo da base, a versão da base
 * depois da renovação e o preço cheio aceito na compra (`grossCents` do coterminal é a referência
 * da memória de cálculo). Quem entrega confere tudo de novo (base, versão, período e teto de extras).
 */
export function riderCycleComponent(
  original: PurchasedOfferComponent,
  cycle: Readonly<{ licenseVersion: number; periodEndsAt: string }>,
): PurchasedOfferComponent {
  const delivery = original.delivery
  const duration = original.duration
  if (
    delivery.kind !== 'family_profile_extension' ||
    delivery.parent.kind !== 'existing_family_license' ||
    duration.kind !== 'co_termed'
  )
    throw new Error('Só a criança extra de uma base vigente acompanha a mensalidade.')
  return PurchasedOfferComponentSchema.parse({
    ...original,
    discountCents: 0,
    netCents: original.grossCents,
    delivery: {
      ...delivery,
      parent: { ...delivery.parent, expectedLicenseVersion: cycle.licenseVersion },
    },
    duration: {
      ...duration,
      parentContractVersion: cycle.licenseVersion,
      endsAt: cycle.periodEndsAt,
    },
  })
}
