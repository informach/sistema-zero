import type { FamilyProfileSourceView } from '@sistemazero/core/profile-admission'
export type VagasDoPacote = { kind: 'pacote'; limite: number; usadas: number; fim: string | null }

export function assinaturaDaFamilia(item?: FamilyProfileSourceView) {
  return (
    item?.source.kind === 'purchase' &&
    item.resources.some((r) => r.kind === 'digital_catalog' && r.audience === 'family')
  )
}

/** Apenas o pacote da casa. Bolsa, escola e compras com prazos distintos
 * continuam selecionáveis na etapa de escolha da vaga, sem misturar saldos. */
export function resumirVagas(
  fontes: readonly FamilyProfileSourceView[],
  agora = Date.now(),
): VagasDoPacote | { kind: 'cadastro' } | null {
  const vigentes = fontes.filter((item) => !item.endsAt || Date.parse(item.endsAt) > agora)
  if (!vigentes.length) return null
  const [item] = vigentes
  if (!item || vigentes.length !== 1 || !assinaturaDaFamilia(item)) return { kind: 'cadastro' }
  return { kind: 'pacote', limite: item.profileCapacity, usadas: item.allocated, fim: item.endsAt }
}
export function pacoteLotado(vagas: VagasDoPacote) {
  return vagas.usadas >= vagas.limite
}

export function textoDasVagas({ limite, usadas }: VagasDoPacote) {
  const livres = limite - usadas
  if (livres <= 0) return 'Todas as vagas do pacote estão em uso.'
  return livres === 1
    ? 'Seu pacote tem 1 vaga livre para uma criança.'
    : `Seu pacote tem ${livres} vagas livres para crianças.`
}
